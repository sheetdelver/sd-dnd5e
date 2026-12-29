import assert from 'node:assert/strict';
import { evaluateCharacter } from '../rules/evaluate';
import { buildRulesContext } from '../rules/shared/context';

// Synthetic owned-document composition, following the native 6.1.2 source shapes.
const fighterId = 'Fighter000000001', orcId = 'Species000000001';
const uses = (max: string, spent = 0, recovery: unknown[] = []) => ({ max, spent, recovery });
const scale = (identifier: string, type: string, values: Record<string, unknown>) => ({
    _id: identifier, type: 'ScaleValue', name: identifier, configuration: { identifier, type, scale: values },
});
const feature = (id: string, identifier: string, root: string, maximum: string, spent = 0, extra: object = {}) => ({
    _id: id, name: identifier, type: 'feat', flags: { dnd5e: { advancementOrigin: `${root}.grant`, advancementRoot: `${root}.grant` } },
    system: { identifier, uses: uses(maximum, spent), ...extra },
});
const actor = {
    type: 'character', name: 'Fighter and Orc', system: { details: { originalClass: fighterId } },
    items: [
        { _id: fighterId, name: 'Fighter', type: 'class', system: { identifier: 'fighter', levels: 5, advancement: [
            scale('second-wind', 'usage', { '1': { value: 2 }, '4': { value: 3 }, '10': { value: 4 } }),
            { _id: 'grant', type: 'ItemGrant', value: { added: { wind: 'Compendium.test.wind', surge: 'Compendium.test.surge' } } },
        ] } },
        { _id: orcId, name: 'Orc', type: 'race', system: { identifier: 'orc', advancement: [] } },
        feature('wind', 'second-wind', fighterId, '@scale.fighter.second-wind', 1, {
            activities: { heal: { type: 'heal', healing: { number: 1, denomination: 10, bonus: '@classes.fighter.levels', types: ['healing'] } } },
        }),
        feature('surge', 'action-surge', fighterId, '@scale.action-surge.uses', 0, {
            advancement: [scale('uses', 'usage', { '2': { value: 1, period: 'sr' }, '17': { value: 2 } })],
            uses: uses('@scale.action-surge.uses', 0, [{ period: '@scale.action-surge.uses', type: 'recoverAll' }]),
        }),
        feature('rush', 'adrenaline-rush', orcId, '@prof', 1, {
            activities: { heal: { type: 'heal', healing: { custom: { enabled: true, formula: '@prof' }, types: ['temphp'] } } },
        }),
        feature('endure', 'relentless-endurance', orcId, '1', 1),
    ],
};
const before = JSON.stringify(actor);
const model = evaluateCharacter(actor);
const cells = (title: string) => model.groups.flatMap(g => g.sections).find(s => s.title === title)!.cells;
const value = (title: string, id: string) => cells(title).find(cell => cell.id === id)?.value;
assert.equal(value('second-wind', 'uses'), '2 / 3');
assert.equal(value('second-wind', 'origin'), 'Fighter');
assert.equal(value('second-wind', 'preview'), 'second-wind · heal: Healing formula: 1d10 + (5)');
assert.equal(value('action-surge', 'uses'), '1 / 1');
assert.equal(value('action-surge', 'recovery'), 'Short rest: all uses');
assert.equal(value('adrenaline-rush', 'uses'), '2 / 3');
assert.equal(value('adrenaline-rush', 'preview'), 'adrenaline-rush · heal: Temporary HP formula: 3');
assert.equal(value('relentless-endurance', 'uses'), '0 / 1');
assert.equal(value('Fighter', 'grants'), 'second-wind, action-surge', 'Recorded links and origin flags do not duplicate grants');
assert.equal(value('Orc', 'traits'), 'adrenaline-rush, relentless-endurance');
assert.equal(JSON.stringify(actor), before);

const higher = structuredClone(actor);
(higher.items[0].system as { levels: number }).levels = 17;
const context = buildRulesContext(higher);
assert.equal(context.bindings['scale.action-surge.uses'], 2);
assert.equal(context.periods['scale.action-surge.uses'], 'sr', 'Recovery period inherits from the earlier scale step');
assert.equal(context.bindings['scale.fighter.second-wind'], 4);
assert.equal(context.proficiency, 6);

const missing = structuredClone(actor);
assert.ok('flags' in missing.items[3]);
missing.items[3].flags.dnd5e.advancementRoot = 'Missing000000001.grant';
const missingModel = evaluateCharacter(missing);
assert.equal(missingModel.groups[5].sections.find(s => s.title === 'action-surge')?.cells.find(c => c.id === 'uses')?.state, 'pending');
assert.equal(missingModel.groups[0].sections[0].cells[0].value, 5, 'One unresolved origin does not hide unrelated source/base facts');
console.log('D&D contribution table: Fighter/Orc grants, scales, formulas, resources and source preservation PASS');

// A multi-part save activity uses the exact evaluated Action cells, including unresolved inputs.
const blast:any=structuredClone(actor);
blast.items.push(feature('blast','flame-burst',fighterId,'',0,{activities:{burst:{type:'save',save:{ability:['dex'],dc:{calculation:'',formula:'15'}},damage:{parts:[{number:2,denomination:6,types:['fire']},{custom:{enabled:true,formula:'@unmapped'}}]}}}}));
const blastModel=evaluateCharacter(blast),blastSections=blastModel.groups.flatMap(g=>g.sections);
const preview=blastSections.find(s=>s.title==='flame-burst')!.cells.find(c=>c.id==='preview')!;
const action=blastSections.find(s=>s.title==='flame-burst · save')!;
assert.equal(preview.state,'pending');
assert.ok(String(preview.value).includes('Save DC: 15'));
assert.ok(String(preview.value).includes(`Damage formula: ${action.cells.find(c=>c.id==='damage-0')!.value}`));
assert.ok(String(preview.value).includes('Needs review'));
assert.ok(!JSON.stringify(preview).includes('@unmapped'));
