import assert from 'node:assert/strict';
import { SdkError, type ModuleWorldSnapshot, type WorldSettingResult } from '@sheet-delver/sdk';
import type { ModuleServerRequest } from '@sheet-delver/sdk/server';
import { callerCatalog, callerItemDetail, type CallerContentRuntime } from '../server/content/catalog';
import { contentRoutes } from '../server/routes/content';
import { DnD5eAdapter } from '../logic/adapter';
import info from '../../info.json';

type MutableWorld = { identity: { -readonly [K in keyof ModuleWorldSnapshot['identity']]: ModuleWorldSnapshot['identity'][K] }; settings: Record<string, WorldSettingResult> };
function world(): MutableWorld {
    return { identity: { instanceId: 'offline', worldId: 'fixture', systemId: 'dnd5e', systemVersion: '6.0.6', foundryGeneration: 14,
        foundryBuild: '367', runtimeEpoch: 1, contextRevision: 7 }, settings: Object.fromEntries(info.worldSettings.map(row => [row.key,
            { status: 'world', value: row.key === 'dnd5e.calendarConfig' ? { enabled: false, dailyRecovery: '' } : structuredClone(row.default?.value) }])) };
}
const item = (id: string, pack: string, rules = '2024') => ({ _id: id, uuid: `Compendium.${pack}.Item.${id}`, name: 'Same name', type: 'spell',
    system: { source: { rules, book: 'Synthetic', license: 'synthetic' }, description: { value: 'SECRET HTML', chat: 'SECRET CHAT' }, activities: {} },
    flags: { secret: 'SECRET FLAGS' }, ownership: { default: 0, secretUser: 3 } });
const modern = item('firstCopy', 'dnd5e.spells24'), legacy = item('secondCopy', 'dnd5e.spells24', '2014');
const denied = item('deniedCopy', 'secret.book'), dynamic = item('optionalCopy', 'unfamiliar.homebrew');
let snapshot = world(), revoked = false, reads = 0;
const runtime: CallerContentRuntime = {
    world: { snapshot: () => snapshot, clock: { snapshot: () => ({ status: 'unavailable', reason: 'not-observed' }), assertRevision: () => { throw new SdkError('conflict', 'Clock unavailable'); } }, settings: { get: key => snapshot.settings[key] }, assertRevision: revision => {
        if (revision !== snapshot.identity.contextRevision) throw new SdkError('conflict', 'stale');
    } },
    access: { canReadPack: id => !revoked && ['dnd5e.spells24', 'unfamiliar.homebrew'].includes(id),
        packs: () => [{ id: 'dnd5e.spells24', label: 'SRD', type: 'Item' }, { id: 'unfamiliar.homebrew', label: 'Custom', type: 'Item' }] },
    compendium: { findAll: async () => { reads++; return [modern, legacy, denied, dynamic]; },
        findOne: async () => null, getById: async (_type, uuid) => { reads++; return [modern, legacy, denied, dynamic].find(row => row.uuid === uuid) ?? null; } },
    documents: { list: async (_type, _query, opts) => { assert.equal(opts?.minOwnership, 'observer'); return { rows: [], total: 0 }; },
        get: async (_type, id, opts) => { assert.equal(opts?.minOwnership, 'observer'); return { ...modern, _id: id, uuid: `Item.${id}` }; },
        fetchByUuid: async (uuid, opts) => { assert.equal(opts?.minOwnership, 'observer'); return { ...modern, _id: uuid.split('.').at(-1), uuid,
            _stats: { compendiumSource: 'Compendium.removed.book.Item.oldCopy' } }; } },
};
const catalog = await callerCatalog(runtime);
assert.deepEqual(catalog.catalog.rows.map(row => row.id), ['firstCopy', 'secondCopy']);
assert.deepEqual(catalog.catalog.rows.map(row => row.edition), ['2024', '2014']);
assert.equal(catalog.packs.find(pack => pack.id === 'unfamiliar.homebrew')?.availability, 'external-dependency-E01');
assert.doesNotMatch(JSON.stringify(catalog), /SECRET|deniedCopy|secretUser|secret.book|optionalCopy/);
const detail = await callerItemDetail(runtime, modern.uuid);
assert.equal(detail.item.uuid, modern.uuid);
assert.equal(detail.item.description.status, 'unavailable');
assert.doesNotMatch(JSON.stringify(detail), /SECRET|ownership|secretUser/);
const before = reads;
await assert.rejects(callerItemDetail(runtime, dynamic.uuid), /E01/);
await assert.rejects(callerItemDetail(runtime, denied.uuid), /unavailable/);
assert.equal(reads, before);
await assert.rejects(callerItemDetail(runtime, 'Same name'), /Canonical Item UUID/);
await assert.rejects(callerCatalog(runtime, { pageSize: 101 }), /Invalid content page/);
snapshot.settings['dnd5e.packSourceConfiguration'] = { status: 'world', value: { 'dnd5e.spells24': false } };
assert.equal((await callerCatalog(runtime)).catalog.rows.length, 0);
await assert.rejects(callerItemDetail(runtime, modern.uuid), /excluded/);
const owned = await callerItemDetail(runtime, 'Actor.fixtureActor.Item.ownedCopy');
assert.equal(owned.item.uuid, 'Actor.fixtureActor.Item.ownedCopy');
assert.equal(owned.item.provenance?.compendiumSource, 'Compendium.removed.book.Item.oldCopy');
snapshot = world();
const previousFind = runtime.compendium.findAll;
runtime.compendium.findAll = async () => [modern, { ...modern, name: 'Conflicting row' }];
const duplicate = await callerCatalog(runtime);
assert.equal(duplicate.catalog.rows.length, 0);
assert.deepEqual(duplicate.catalog.unavailable, [{ uuid: modern.uuid, reason: 'duplicate-source-identity' }]);
runtime.compendium.findAll = async () => [{ ...modern, _id: 'wrongCopy' }];
assert.deepEqual((await callerCatalog(runtime)).catalog.unavailable, [{ uuid: modern.uuid, reason: 'invalid-content-source' }]);
runtime.compendium.findAll = async () => { snapshot = { ...snapshot, identity: { ...snapshot.identity, contextRevision: 8 } }; return [modern]; };
await assert.rejects(callerCatalog(runtime), /changed/);
snapshot = world();
runtime.compendium.findAll = async () => { revoked = true; return [modern]; };
assert.equal((await callerCatalog(runtime)).catalog.rows.length, 0);
revoked = false; runtime.compendium.findAll = previousFind;
snapshot.identity.systemVersion = '5.3.3';
await assert.rejects(callerCatalog(runtime), /requires D&D 6.0.6/);
snapshot = world();
assert.equal((await new DnD5eAdapter().getSystemDataForUser(runtime) as typeof catalog).catalog.total, 2);
await assert.rejects(callerCatalog({ ...runtime, access: undefined }), /Caller content access/);
for (const role of ['limited', 'none']) {
    const restricted = { ...runtime, documents: { ...runtime.documents,
        list: async () => ({ rows: [], total: 0 }), get: async () => { throw new SdkError('permission_denied', role); } } };
    await assert.rejects(callerItemDetail(restricted, 'Item.restricted'), new RegExp(role));
}
const req = { method: 'POST', url: '/api/modules/dnd5e/content', runtime } as ModuleServerRequest;
const response = await contentRoutes.content(req, { params: Promise.resolve({ systemId: 'dnd5e', route: ['content'] }) }) as { status: number };
assert.equal(response.status, 405);
console.log('R: caller-bound content identity/policy/privacy/stale response contracts: PASS (mock host, not I/N)');

// Optional book sources use the same caller and native-policy gates. The host
// omits deselected/excluded packs from this access projection and its scoped reader.
const bookPack = 'dnd-players-handbook.spells';
const bookSpell = item('bookCopy', bookPack);
let bookVisible = true;
const bookRuntime: CallerContentRuntime = { ...runtime,
    access: { canReadPack: id => bookVisible && id === bookPack,
        packs: () => bookVisible ? [{ id: bookPack, label: 'Optional book', type: 'Item' }] : [] },
    compendium: { ...runtime.compendium, findAll: async () => bookVisible ? [bookSpell] : [],
        getById: async () => bookVisible ? bookSpell : null },
};
revoked = false; snapshot = world();
assert.deepEqual((await callerCatalog(bookRuntime)).catalog.rows.map(row => row.id), ['bookCopy']);
snapshot.settings['dnd5e.packSourceConfiguration'] = { status: 'world', value: { [bookPack]: false } };
assert.deepEqual((await callerCatalog(bookRuntime)).catalog.rows, []);
snapshot = world(); bookVisible = false;
assert.deepEqual((await callerCatalog(bookRuntime)).catalog.rows, []);
await assert.rejects(callerCatalog(bookRuntime, { packId: bookPack }), /unavailable/);

// Real host packs() projects native permissions for every pack. Its cost must
// not multiply by Item count; permissions still refresh after asynchronous reads.
let packLists = 0;
const equipmentPack = 'dnd-dungeon-masters-guide.equipment';
const equipment = Array.from({ length: 1500 }, (_, i) => ({ ...item(`gear${i}`, equipmentPack), type: 'equipment' }));
const unrelated = Array.from({ length: 80 }, (_, i) => ({ id: `fixture.pack${i}`, label: 'Other pack', type: 'Item' }));
let available = true;
const largeRuntime: CallerContentRuntime = { ...runtime,
    access: { canReadPack: id => available && id === equipmentPack,
        packs: () => { packLists++; return available ? [{ id: equipmentPack, label: 'Equipment', type: 'Item' }, ...unrelated] : []; } },
    compendium: { ...runtime.compendium, findAll: async () => equipment },
};
snapshot = world();
const pageTwo = await callerCatalog(largeRuntime, { inventoryOnly: true, page: 2, pageSize: 100 });
assert.equal(pageTwo.catalog.total, 1500);
assert.equal(pageTwo.catalog.rows.length, 100);
assert(packLists <= 3, `Pack enumeration must be bounded across awaits, got ${packLists} for one page`);
largeRuntime.documents = { ...runtime.documents, list: async () => { available = false; return { rows: [], total: 0 }; } };
const lostAccess = await callerCatalog(largeRuntime, { inventoryOnly: true });
assert.deepEqual(lostAccess.catalog.rows, [], 'pack revocation during world Item read must win');
assert.equal(lostAccess.catalog.total, 0);
assert.deepEqual(lostAccess.packs, []);
console.log('R: large inventory catalog bounded enumeration and late revocation: PASS');

// Search is literal, caller-scoped and applied before pagination in both sources.
available = true; snapshot = world();
const namedEquipment = equipment.map((row, i) => ({...row, name: i === 1400 ? 'Amulet of the Planes' : `Gear ${i}`}));
largeRuntime.compendium = {...runtime.compendium, findAll: async () => namedEquipment};
const worldGear = Array.from({length:105}, (_,i) => ({...item(`world${i}`, equipmentPack), uuid:`Item.world${i}`, type:'equipment', name:`World gear ${String(i).padStart(3,'0')}`}));
worldGear[104].name='Amulet (World)';
largeRuntime.documents = {...runtime.documents, list: async (_type, query, opts) => {
    assert.equal(query, undefined, 'Search must not be limited to one host page');
    assert.equal(opts?.minOwnership, 'observer');
    return {rows:worldGear, total:worldGear.length};
}};
const searched = await callerCatalog(largeRuntime, {inventoryOnly:true, search:' AMULET ', pageSize:1});
assert.deepEqual(searched.catalog.rows.map(row=>row.name), ['Amulet of the Planes']);
assert.equal(searched.catalog.total,1);
assert.deepEqual(searched.world.rows.map(row=>row.name), ['Amulet (World)']);
assert.equal(searched.world.total,1);
assert.equal((await callerCatalog(largeRuntime, {search:'.*'})).catalog.total,0, 'Search is not a regular expression');
const worldFirst=await callerCatalog(largeRuntime,{worldOnly:true,inventoryOnly:true,pageSize:100});
const worldNext=await callerCatalog(largeRuntime,{worldOnly:true,inventoryOnly:true,pageSize:100,page:2});
assert.equal(worldFirst.catalog.total,0);
assert.equal(worldFirst.world.rows.length,100);
assert.equal(worldNext.world.rows.length,5);
assert.equal(new Set([...worldFirst.world.rows,...worldNext.world.rows].map(row=>row.uuid)).size,105);
assert.equal((await callerCatalog(largeRuntime,{packId:equipmentPack,search:'amulet'})).world.total,0);
await assert.rejects(callerCatalog(largeRuntime,{search:'a'.repeat(201)}),/200 characters/);
await assert.rejects(callerCatalog(largeRuntime,{worldOnly:true,packId:equipmentPack}),/one content source/);
largeRuntime.documents = {...largeRuntime.documents, list: async () => {available=false;return {rows:[],total:0};}};
assert.equal((await callerCatalog(largeRuntime,{search:'amulet'})).catalog.total,0, 'Search does not bypass late pack revocation');
console.log('R: authorized item search, source selection and world pagination: PASS');
