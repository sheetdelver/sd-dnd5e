import assert from 'node:assert/strict';
import { evaluateCharacter } from '../rules/evaluate';
import { findRoll, rollAvailable, rollFormula, selectedRollCheck } from '../rules/shared/rolls';
import { DnD5eAdapter } from '../logic/adapter';

// Native6.1.2 Actor.rollSkillTool/_buildSkillToolConfig recalculates proficiency,
// ability scopes and AppliedRules for the selected ability. No source edit occurs.
const actor: any = { type: 'character', flags: { dnd5e: { remarkableAthlete: true, toolExpertise: true, reliableTalent: true } }, system: {
    abilities: { str: { value: 18 }, dex: { value: 12 }, con: { value: 12 }, int: { value: 16 }, wis: { value: 10 }, cha: { value: 14 } },
    skills: { prc: { value: 1 }, itm: { value: 0 } }, tools: { thief: { ability: 'dex', value: 1 } },
}, items: [{ _id: 'class', type: 'class', system: { identifier: 'fighter', levels: 5 } }],
effects: [{ system: { changes: [
    { key: 'system.abilities.str.mod', value: 1, type: 'add', phase: 'final' },
    { key: 'system.abilities.str.check.roll.bonus', value: 2, type: 'add', phase: 'final' },
    { key: 'system.abilities.str.check.roll.mode', value: 1, type: 'add', phase: 'final' },
    { key: 'system.abilities.str.check.roll.min', value: 9, type: 'override', phase: 'final' },
    { key: 'check', value: 3, type: 'dnd5e.bonus', phase: 'final', conditions: JSON.stringify({ o: 'AND', v: [
        { k: 'roll.ability', v: 'str' }, { k: 'roll.skill', v: 'prc' },
    ] }) },
] } }] };
const options = { rulesVersion: 'legacy' as const, proficiencyMode: 'bonus' as const, initiativeScore: 'none' as const, initiativeTiebreaker: false };
const before = JSON.stringify(actor), model = evaluateCharacter(actor, options);
const prc = findRoll(model, 'skill:prc')!, itm = findRoll(model, 'skill:itm')!, tool = findRoll(model, 'tool:thief')!;
assert.equal(prc.choices?.initialValue, 'wis');
assert.equal(prc.choices?.options.length, 6);
assert.equal(rollFormula(prc), '1d20min10+3');
assert.equal(rollFormula(prc, { ability: 'str' }), '2d20kh1min10+13', 'Alternate profile uses final modifier, mode, scopes and predicate');
assert.equal(rollFormula(itm), '1d20+2');
assert.equal(rollFormula(itm, { ability: 'str' }), '2d20kh1min9+9', 'Legacy physical check gains rounded-up Remarkable Athlete');
assert.equal(rollFormula(tool, { ability: 'int' }), '1d20min10+9', 'Tool expertise survives an ability swap');
assert.equal(selectedRollCheck(prc, { ability: 'str' })?.ability, 'str');
assert.equal(rollFormula(prc, { ability: 'unknown' }), null);
assert.equal(rollFormula(prc, { ability: '__proto__' }), null);
assert.equal(rollFormula(prc, { ability: 'str', formula: '100d20' }), null);
assert.equal(rollFormula(prc, { ability: 'str', tool: 'thief' }), '2d20kh1min10+16', 'Combined skill/tool check uses maximum training, not stacked bonuses');
assert.equal(model.groups[0].sections.find(s => s.ruleId === 'character/skills')!.cells.find(c => c.id === 'prc')!.value, 3);
assert.equal(model.groups[0].sections.find(s => s.ruleId === 'character/passive')!.cells[0].value, 13);
assert.equal(JSON.stringify(actor), before);

const adapter = new DnD5eAdapter(), prepared: any = { system: {}, derived: { lifecycle: {status: 'supported'}, catalogCharacter: model } };
assert.deepEqual(adapter.getRollData(prepared, 'catalog-check', 'skill:prc', { ability: 'str' }),
    { formula: '2d20kh1min10+13', label: 'Strength (Perception) Check' });
const partial = structuredClone(actor); delete partial.system.abilities.wis; partial.flags.dnd5e.reliableTalent = false;
const fallback = findRoll(evaluateCharacter(partial, options), 'skill:prc')!;
assert.equal(rollFormula(fallback), null);
assert.equal(rollFormula(fallback, { ability: 'str' }), '2d20kh1min9+13');
assert.ok(rollAvailable({ id: 'prc', label: 'Perception', state: 'pending', value: null, roll: fallback }), 'Known alternatives remain selectable when default is unavailable');
const dice = findRoll(evaluateCharacter(actor, { ...options, proficiencyMode: 'dice' }), 'skill:itm')!;
assert.equal(rollFormula(dice, { ability: 'str' }), '2d20kh1min9+7+ceil(1d6 / 2)');
assert.equal(rollFormula(prc,{tool:'unknown'}),null);
assert.equal(rollFormula(prc,{pace:'teleport'}),null);
assert.equal(rollFormula(prc,{pace:'slow'}),'2d20kh1min10+3');
assert.equal(rollFormula(prc,{pace:'fast'}),'2d20kl1min10+3');
assert.equal(rollFormula(prc,{tool:'thief',pace:'fast'}),'1d20min10+6','Dual proficiency advantage cancels fast travel disadvantage');
assert.equal(rollFormula(findRoll(model,'skill:ste')!,{pace:'normal'}),'2d20kl1+3');
assert.equal(rollFormula(findRoll(model,'skill:ste')!,{pace:'slow'}),'1d20+3');
assert.equal(rollFormula(tool,{skill:'prc',pace:'fast'}),'1d20min10+7','Primary tool ability and bonus scopes retained');
console.log('Check choices: current ability profiles, training, predicates, limits, dice, adapter labels and source preservation PASS');

assert.deepEqual(adapter.getRollData(prepared,'skill','prc',{ability:'str',tool:'thief'}),adapter.getRollData(prepared,'catalog-check','skill:prc',{ability:'str',tool:'thief'}));
assert.equal(adapter.getRollData(prepared,'skill','missing'),null,'Catalog absence cannot fall back to legacy calculations');
