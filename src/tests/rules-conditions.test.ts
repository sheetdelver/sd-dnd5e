import assert from 'node:assert/strict';
import { evaluateCharacter } from '../rules/evaluate';
const condition = (type: string, level?: number) => ({ name: type, type: 'condition', statuses: [type], system: { type, level } });
const actor = { type: 'character', system: {
    abilities: { str: { value: 16 }, dex: { value: 14 }, con: { value: 14 }, int: { value: 16 }, wis: { value: 12 }, cha: { value: 10 } },
    attributes: { hp: { max: 41 }, movement: { speeds: { walk: '30', fly: '60' }, units: 'ft' } },
    skills: { prc: { value: 1, roll: { mode: 1 } } },
}, items: [{ name: 'Wizard', type: 'class', system: { identifier: 'wizard', levels: 5, spellcasting: { progression: 'full', ability: 'int' } } }],
effects: [condition('exhaustion', 2), condition('poisoned'), condition('coverHalf')] };
const before = JSON.stringify(actor);
const cells = (model: ReturnType<typeof evaluateCharacter>, id: string) => model.groups[0].sections.find(s => s.ruleId === `character/${id}`)!.cells;
const get = (model: ReturnType<typeof evaluateCharacter>, section: string, id: string) => cells(model, section).find(c => c.id === id)!;
const modern = evaluateCharacter(actor, { rulesVersion: 'modern', disableExhaustion: false });
assert.equal(get(modern, 'skills', 'prc').value, 0, 'WIS1 + proficiency3 - exhaustion4');
assert.equal(get(modern, 'skills', 'prc').rollMode, 0, 'Source advantage and Poisoned disadvantage cancel');
assert.equal(get(modern, 'passive', 'prc').value, 10);
assert.equal(get(modern, 'ability-checks', 'str').rollMode, -1);
assert.equal(get(modern, 'movement', 'walk').value, '20 ft');
assert.equal(get(modern, 'saves', 'dex').value, 0, 'DEX2 + cover2 - exhaustion4');
assert.equal(get(modern, 'defenses', 'baseAC').value, 14, 'Cover increases AC');
assert.equal(get(modern, 'casting-class', 'meleeAttack').value, 2);
assert.equal(get(modern, 'casting-class', 'saveDC').value, 14, 'Exhaustion does not reduce spell DC');
assert.equal(get(modern, 'health', 'baseMax').value, 41);
assert.deepEqual(modern.calculation?.issues, []);

const legacyActor = structuredClone(actor); legacyActor.effects[0].system.level = 4;
const legacy = evaluateCharacter(legacyActor, { rulesVersion: 'legacy', disableExhaustion: false });
assert.equal(get(legacy, 'movement', 'walk').value, '15 ft');
assert.equal(get(legacy, 'health', 'baseMax').value, 20);
assert.equal(get(legacy, 'skills', 'prc').value, 4);
assert.equal(get(legacy, 'saves', 'str').rollMode, -1);
const disabled = evaluateCharacter(legacyActor, { rulesVersion: 'legacy', disableExhaustion: true });
assert.equal(get(disabled, 'health', 'baseMax').value, 41);
assert.equal(get(disabled, 'movement', 'walk').value, '30 ft');
const prone = evaluateCharacter({ ...actor, effects: [condition('prone')] });
assert.equal(get(prone, 'movement', 'walk').value, '30 ft');
assert.equal(get(prone, 'movement', 'fly').value, '0 ft');
const restrained = evaluateCharacter({ ...actor, effects: [condition('restrained'), condition('dodging')] });
assert.equal(get(restrained, 'movement', 'walk').value, '0 ft');
assert.equal(get(restrained, 'saves', 'dex').rollMode, -1, 'No movement prevents Dodge advantage');
assert.equal(JSON.stringify(actor), before);
console.log('D&D conditions: edition-aware exhaustion, settings, checks, cover, movement and mode cancellation PASS');
