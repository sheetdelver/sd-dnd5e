import assert from 'node:assert/strict';
import { evaluateCharacter } from '../rules/evaluate';
import { findFormulaRoll, formulaRoll, scaledDamageFormula } from '../rules/activities/formulas';
import { prepareDamageSource606 } from '../logic/preparation/damage-source';
const actor = { type: 'character', system: { abilities: { int: { value: 16 } }, attributes: { spellcasting: 'int' } }, items: [
    { _id: 'r', type: 'class', name: 'Rogue', system: { identifier: 'rogue', levels: 5, advancement: [{ type: 'ScaleValue', configuration: { identifier: 'sneak-attack', type: 'dice', scale: { 1: { number: 1, faces: 6 }, 5: { number: 3 } } } }] } },
    { _id: 's', type: 'spell', name: 'Healing', system: { level: 1, ability: 'int', activities: { heal: { type: 'heal', healing: { number: 2, denomination: 8, bonus: '@mod', scaling: { mode: 'whole', number: 2 } } } } } },
    { _id: 'f', type: 'feat', name: 'Sneak Attack', system: { activities: { roll: { type: 'utility', roll: { formula: '@scale.rogue.sneak-attack' } } } } },
] };
const before = JSON.stringify(actor), model = evaluateCharacter(actor);
const heal = findFormulaRoll(model, 'activity:s:heal:damage-0')!;
assert.equal(formulaRoll(heal), '2d8 + (3)');
assert.equal(formulaRoll(heal, { castLevel: '3' }), '6d8 + (3)');
assert.equal(formulaRoll(heal, { castLevel: '0' }), null);
assert.equal(formulaRoll(heal, { castLevel: '99' }), null);
assert.equal(formulaRoll(heal, { formula: '999d20' }), null);
assert.equal(formulaRoll(findFormulaRoll(model, 'activity:f:roll:roll')!), '(3d6)', 'Owned class dice scale is a bounded roll expression');
const custom = prepareDamageSource606({ number: 1, denomination: 8, scaling: { mode: 'half', number: 1, formula: '1d6 + 2' } }).value;
assert.equal(scaledDamageFormula(custom, 4), '3d8 + (2d6 + 4)', 'Half progression and per-term custom scaling');
assert.equal(JSON.stringify(actor), before);
console.log('Shared scaling: cast-level variants, class dice scales, custom terms and rejected caller choices PASS');
