import assert from 'node:assert/strict';
import { evaluateCharacter } from '../rules/evaluate';

const change = (key: string, value: unknown, type = 'add') => ({ key, value, type });
const actor = { type: 'character', name: 'Projected wizard', system: {
    abilities: { str: { value: 10 }, dex: { value: 12 }, con: { value: 14, proficient: 1 }, int: { value: 16 }, wis: { value: 12 }, cha: { value: 10 } },
    attributes: { hp: { value: 20 } }, skills: { prc: { value: 1 } }, traits: { languages: { value: ['common'] } },
}, items: [{ _id: 'w', type: 'class', name: 'Wizard', system: { identifier: 'wizard', levels: 5, hd: { denomination: 'd6' },
    spellcasting: { progression: 'full', ability: 'int' }, advancement: [{ type: 'HitPoints', value: { 1: 'max', 2: 'avg', 3: 'avg', 4: 'avg', 5: 'avg' } }] } }],
effects: [{ name: 'Shared effects', system: { changes: [
    change('system.abilities.dex.value', 2), change('system.abilities.con.value', 2), change('system.abilities.int.value', 2),
    change('system.attributes.ac.bonus', '1'), change('system.attributes.hp.bonuses.overall', '5'),
    change('system.traits.languages.value', 'elvish'), change('flags.dnd5e.observantFeat', true, 'override'),
] } }] };
const before = JSON.stringify(actor), model = evaluateCharacter(actor);
const value = (section: string, id: string) => model.groups[0].sections.find(s => s.ruleId === `character/${section}`)!.cells.find(c => c.id === id)?.value;
assert.equal(value('abilities', 'dex-mod'), 2);
assert.equal(value('health', 'baseMax'), 42, 'CON effect recalculates all class HP levels before overall bonus');
assert.equal(value('saves', 'con'), 6);
assert.equal(value('defenses', 'baseAC'), 13);
assert.equal(value('passive', 'prc'), 19);
assert.ok(model.groups[0].sections.find(s => s.ruleId === 'character/casting-class')!.cells.some(c => c.value === 15), 'INT change reaches casting DC');
assert.equal(model.calculation?.appliedEffects, 7);
assert.deepEqual(model.calculation?.issues, []);
assert.ok(JSON.stringify(model.groups[0].sections.find(s => s.ruleId === 'character/training')).includes('Elvish'));
assert.equal(JSON.stringify(actor), before, 'Projected values never overwrite persisted source');
console.log('D&D shared projection: effect changes propagate through HP, checks, AC, casting, flags and traits PASS');
