import assert from 'node:assert/strict';
import { evaluateCharacter, prepareCharacterContext } from '../rules/evaluate';
import { findRoll, rollFormula } from '../rules/shared/rolls';

// Native6.1.2 AdvantageModeField keeps initial counts for the final pass;
// D20RollModificationField combines current scopes, while passive caches precede it.
const change = (key: string, value: unknown, type = 'add', phase = 'final', extra = {}) => ({ key: `system.${key}`, value, type, phase, ...extra });
const actor: any = { type: 'character', system: {
    abilities: Object.fromEntries(['str', 'dex', 'con', 'int', 'wis', 'cha'].map(key => [key, { value: 14 }])),
    attributes: { hp: { value: 0, max: 20 } }, skills: { prc: { value: 1 } },
    tools: { thief: { ability: 'wis', value: 1 } },
}, items: [
    { _id: 'class', type: 'class', system: { identifier: 'fighter', levels: 5 } },
    { _id: 'focus', type: 'feat', name: 'Focus', system: { activities: { hit: { type: 'attack', attack: { ability: 'wis' } } } } },
], effects: [{ name: 'Roll controls', system: { changes: [
    change('rolls.ability.check.mode', 1, 'add', 'initial'),
    change('rolls.ability.check.mode', 1, 'add', 'initial'),
    change('rolls.ability.check.mode', 1, 'subtract'),
    change('rolls.ability.check.min', 8, 'override'),
    change('skills.prc.roll.max', 15, 'override'),
    change('rolls.ability.save.mode', -1),
    change('rolls.ability.save.max', 18, 'override'),
    change('rolls.attack.mode', 1), change('rolls.attack.min', 5, 'override'),
] } }] };
const options = { rulesVersion: 'modern' as const, proficiencyMode: 'bonus' as const, initiativeScore: 'none' as const, initiativeTiebreaker: false };
const original = JSON.stringify(actor), model = evaluateCharacter(actor, options);
const roll = (key: string) => rollFormula(findRoll(model, key)!);
assert.deepEqual(model.calculation?.issues, []);
assert.equal(roll('skill:prc'), '2d20kh1min8max15+5', 'Two initial advantage sources minus one final source leaves advantage');
assert.equal(roll('ability:wis'), '2d20kh1min8+2');
assert.equal(roll('tool:thief'), '2d20kh1min8+5');
assert.equal(roll('initiative:initiative'), '2d20kh1min8+2');
assert.equal(roll('save:con'), '2d20kl1max18+2');
assert.equal(roll('session:concentration'), '2d20kl1max18+2');
assert.equal(roll('session:death'), '2d20kl1max18+0');
assert.equal(roll('attack:focus:hit'), '2d20kh1min5+5');
assert.equal(model.groups[0].sections.find(s => s.ruleId === 'character/passive')!.cells[0].value, 20);
assert.equal(rollFormula(findRoll(evaluateCharacter(actor, { ...options, initiativeScore: 'all' }), 'initiative:initiative')!), '12', 'Final controls do not rewrite prepared fixed initiative');
assert.equal(JSON.stringify(actor), original);
const ready = prepareCharacterContext(actor, options).context;
assert.equal(ready.modeStates?.['system.rolls.ability.check.mode'].advantages.count, 2, 'Initial states remain immutable');
assert.equal(ready.executionModeStates?.['system.rolls.ability.check.mode'].advantages.count, 1);

const suppressed = structuredClone(actor);
suppressed.effects[0].system.changes.push(change('skills.prc.roll.mode', 0, 'downgrade'));
assert.equal(rollFormula(findRoll(evaluateCharacter(suppressed, options), 'skill:prc')!), '1d20min8max15+5', 'Late local suppression masks global advantage');

const missing = structuredClone(actor);
missing.effects = [{ system: { changes: [change('skills.prc.roll.mode', '@origin.level'), change('attributes.death.roll.min', '@origin.level', 'override')] } }];
const pending = evaluateCharacter(missing, options);
assert.equal(rollFormula(findRoll(pending, 'skill:prc')!), null);
assert.equal(rollFormula(findRoll(pending, 'session:death')!), null, 'Unresolved range is not treated as an absent bound');
assert.equal(rollFormula(findRoll(pending, 'save:con')!), '1d20+2');

const conditional = structuredClone(actor);
conditional.effects = [{ system: { changes: [change('attributes.prof', 1),
    change('skills.prc.roll.mode', 1, 'add', 'final', { conditions: JSON.stringify({ k: 'attributes.prof', o: 'exact', v: 3 }) }),
    change('skills.prc.roll.min', '@prof', 'override'),
    change('skills.prc.roll.max', 1, 'override', 'final', { conditions: JSON.stringify({ k: 'attributes.prof', o: 'exact', v: 4 }) }),
] } }];
assert.equal(rollFormula(findRoll(evaluateCharacter(conditional, options), 'skill:prc')!), '2d20kh1min3+6', 'Predicates and bounds read phase entry, false nullable override leaves no limit');
console.log('Final modes/ranges: phase counts, suppression, all roll consumers, cached scores, scoped failures and source preservation PASS');
