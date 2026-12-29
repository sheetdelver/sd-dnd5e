import assert from 'node:assert/strict';
import { evaluateCharacter } from '../rules/evaluate';
import { editValue } from '../rules/shared/controls';
import { simpleRollFormula, formulaRoll, findFormulaRoll } from '../rules/activities/formulas';
const actor: any = { type: 'character', system: { abilities: { con: { value: 14 }, int: { value: 16 } }, attributes: { hp: { value: 20, max: 30, temp: 5, tempmax: -5 } } },
    items: [{ _id: 'w', type: 'class', system: { identifier: 'wizard', levels: 5, spellcasting: { ability: 'int', progression: 'full' } } },
        { _id: 'f', type: 'feat', name: 'Feature', system: { uses: { max: '3', spent: 1 } } },
        { _id: 'b', type: 'spell', name: 'Cantrip', system: { level: 0, sourceItem: 'wizard', activities: { cast: { type: 'damage', damage: { parts: [{ number: 1, denomination: 10, scaling: { mode: 'whole', number: 1 } }] } } } } }] };
const before = JSON.stringify(actor), model = evaluateCharacter(actor, { rulesVersion: 'modern' });
const health = model.groups[0].sections.find(s => s.ruleId === 'character/health')!;
assert.equal(health.cells.find(c => c.id === 'max')!.value, 25);
const hp = health.cells.find(c => c.id === 'hp')!.edit!;
assert.equal(editValue(hp, '14'), 14);
assert.equal(editValue(hp, '-1'), null);
assert.equal(editValue(hp, '3.5'), null);
const uses = model.groups.find(g => g.id === 'features')!.sections[0].cells.find(c => c.id === 'uses')!.edit!;
assert.equal(uses.value, 2); assert.equal(editValue(uses, '1'), 2, 'Remaining input writes spent counter');
assert.equal(editValue(uses, '4'), null);
const spell = findFormulaRoll(model, 'activity:b:cast:damage-0')!;
assert.equal(spell.formula, '2d10', 'Level-five cantrip die-count scaling');
assert.equal(formulaRoll(spell), '2d10');
assert.equal(formulaRoll(spell, { formula: '100d100' }), null);
assert.equal(formulaRoll(spell, { advantage: 'adv' }), null);
assert.equal(simpleRollFormula('1d8+(3)'), true);
assert.equal(simpleRollFormula('1000000d20'), false);
assert.equal(simpleRollFormula('1d8 + process.exit()'), false);
assert.equal(JSON.stringify(actor), before);
console.log('Shared controls: source HP, temporary maximum, remaining/spent conversion and cantrip formula rolls PASS');
