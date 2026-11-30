import { MockSDKProvider } from '@sheet-delver/sdk/testing';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { catalog, classes, species } from '../rules/catalog';
import { evaluateCharacter } from '../rules/evaluate';
import { classScales } from '../rules/shared/progression';
import { CatalogGroup } from '../ui/components/layout/CatalogView';
import { DnD5eAdapter } from '../logic/adapter';
import type { ActorPreparationContext, FoundryActor } from '@sheet-delver/sdk';
import Sheet from '../ui/Sheet';
import {SheetProvider} from '../ui/components/shared/SheetContext';
import CatalogInventoryModal from '../ui/components/modals/CatalogInventoryModal';

assert.equal(classes.length, 12);
assert.equal(species.length, 15);
assert.equal(new Set(catalog.map(table => table.id)).size, catalog.length);
for (const table of catalog) {
    assert.ok(table.evidence.length, table.id);
    assert.equal(new Set(table.fields.map(field => field.id)).size, table.fields.length, table.id);
    assert.ok(table.fields.every(field => [field.path, field.pending, field.operation].filter(Boolean).length === 1), table.id);
}

const scale = { _id: 'scale1', type: 'ScaleValue', title: 'Feature uses', configuration: {
    identifier: 'uses', type: 'number', scale: { '1': { value: 2 }, '3': {}, '5': { value: 4 } },
} };
const actor = {
    _id: 'actor', type: 'character', name: 'Catalog hero',
    system: { details: { originalClass: 'fighter' }, abilities: { str: { value: 17 } }, attributes: { hp: { value: 13 } } },
    effects: [{ name: 'Unmapped enchantment', changes: [{ key: 'system.attributes.ac.bonus', value: '2' }] }],
    items: [
        { _id: 'fighter', type: 'class', name: 'Renamed fighter', system: { identifier: 'fighter', levels: 4, hd: { denomination: 'd10' }, advancement: [scale] } },
        { _id: 'wizard', type: 'class', name: 'Wizard', system: { identifier: 'wizard', levels: 3, hd: { denomination: 'd6' }, spellcasting: { progression: 'full', ability: 'int' } } },
        { _id: 'orc', type: 'race', name: 'Orc', system: { identifier: 'orc', movement: { speeds: { walk: '30' } }, senses: { ranges: { darkvision: 120 } } } },
        { _id: 'wand', type: 'equipment', name: 'Secret wand', system: { identified: false, unidentified: { name: 'Wooden stick' }, uses: { spent: 4 } } },
    ],
};
const before = JSON.stringify(actor);
const model = evaluateCharacter(actor);
const prepared = new DnD5eAdapter().prepareActorData(actor as unknown as FoundryActor, {
    worldEpoch: 1, sourceRevision: 1, systemId: 'dnd5e', systemVersion: '6.1.2', moduleId: 'dnd5e', moduleVersion: '0.4.1',
} as ActorPreparationContext);
assert.deepEqual(prepared.derived.catalogCharacter, model, 'Actual adapter publishes the same source model despite legacy gates');
const sheet = renderToStaticMarkup(createElement(MockSDKProvider, {}, createElement(Sheet, {
    actor: prepared, isOwner: true, onRoll: async () => {}, onUpdate: async () => {},
})));
assert.match(sheet, /Total class levels/);
assert.match(sheet, /Unavailable/);
assert.doesNotMatch(sheet, /See sheet diagnostics|Campaign Name/);
assert.equal(JSON.stringify(actor), before, 'Rules never mutate stored source');
const overview = model.groups[0].sections;
assert.equal(overview[0].cells.find(cell => cell.id === 'level')?.value, 7);
assert.equal(overview.find(s => s.ruleId === 'character/abilities')?.cells[0].value, 17);
assert.equal(overview.find(s => s.ruleId === 'character/defenses')?.cells[0].state, 'pending');
const fighter = model.groups[1].sections[0];
assert.equal(fighter.ruleId, 'classes/fighter', 'Identity uses identifier, never display name');
assert.equal(fighter.cells.find(cell => cell.id === 'scale-scale1')?.value, 2);
assert.equal(model.groups[2].sections[0].ruleId, 'species/orc');
assert.equal(model.groups[2].sections[0].cells.find(cell => cell.id === 'walk')?.value, '30');
assert.equal(model.groups[2].sections[0].cells.find(cell => cell.id === 'darkvision')?.value, 120);
assert.ok(!JSON.stringify(model).includes('Secret wand'));
assert.equal(model.groups[3].sections[0].cells.length, 1, 'Unidentified item exposes no hidden rule fields');

const changed = structuredClone(actor);
changed.items[0].system.levels = 5;
const updated = evaluateCharacter(changed);
assert.equal(updated.groups[1].sections[0].cells.find(cell => cell.id === 'scale-scale1')?.value, 4);
const html = renderToStaticMarkup(createElement(CatalogGroup, { group: updated.groups[1] }));
assert.match(html, /Renamed fighter/);
assert.match(html, /Feature uses \(base progression\)/);
assert.match(html, /<dd>4<\/dd>/);
assert.match(html, /Unavailable/);
assert.doesNotMatch(html, /Not mapped yet|See sheet diagnostics/);

const unknown = evaluateCharacter({ type: 'character', system: { details: { race: 'unresolved-secret-id' } }, items: [
    { _id: 'custom', type: 'class', name: 'Fighter', system: { identifier: 'custom-class', levels: 2 } },
] });
assert.equal(unknown.groups[1].sections[0].ruleId, 'classes/custom', 'Name does not grant Fighter rules');
assert.ok(!JSON.stringify(unknown).includes('unresolved-secret-id'));
assert.equal(unknown.groups[2].sections[0].cells[0].state, 'missing');

assert.equal(classScales({ system: { advancement: [{ ...scale, classRestriction: 'primary' }] } }, 5, false)[0].value, 'Not applicable to this class');
assert.equal(classScales({ system: { advancement: [{ ...scale, classRestriction: 'primary' }] } }, 5, null)[0].state, 'pending');
assert.equal(classScales({ system: { advancement: [scale] } }, null, null)[0].state, 'pending');
console.log('D&D catalog: registry, composed source model, progression and shared renderer PASS');

const inventoryMarkup=renderToStaticMarkup(createElement(MockSDKProvider, {}, createElement(SheetProvider,{actor:prepared,isOwner:true,children:createElement(CatalogInventoryModal,{items:[{id:'bag',label:'Backpack',container:'',quantity:1,destinations:[{id:'',label:'Carried directly'}]}],onClose:()=>{}})})));
assert.match(inventoryMarkup,/Inventory item/);assert.match(inventoryMarkup,/Destination container/);assert.match(inventoryMarkup,/Move item/);
