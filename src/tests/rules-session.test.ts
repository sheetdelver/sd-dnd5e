import assert from 'node:assert/strict';
import { evaluateCharacter } from '../rules/evaluate';
import { findRoll, rollFormula } from '../rules/shared/rolls';
import { editValue } from '../rules/shared/controls';
const actor: any = { type: 'character', flags: { dnd5e: { diamondSoul: true } }, system: {
    attributes: { hp: { value: 0 }, death: { success: 1, failure: 0, roll: { bonus: '1' } }, concentration: { roll: { bonus: '2', mode: 1 } } },
    abilities: { con: { value: 16, proficient: 1, save: { roll: { bonus: '1' } } } }, rolls: { ability: { save: { bonus: '2' } } },
}, items: [{ _id: 'm', name: 'Monk', type: 'class', system: { identifier: 'monk', levels: 14, hd: { denomination: 'd8', spent: 3 } } }] };
const before = JSON.stringify(actor), opts = { proficiencyMode: 'bonus' as const, rulesVersion: 'modern' as const };
const model = evaluateCharacter(actor, opts);
assert.equal(rollFormula(findRoll(model, 'session:death')!), '1d20+8', 'Diamond Soul5 + death1 + global2, no ability modifier');
assert.equal(rollFormula(findRoll(model, 'session:concentration')!), '2d20kh1+13', 'Con3 + proficiency5 + save1 + global2 + concentration2');
const section = (id: string) => model.groups[0].sections.find(s => s.ruleId === `character/${id}`)!;
assert.equal(editValue(section('session').cells.find(c => c.id === 'success')!.edit!, 4), null);
assert.equal(editValue(section('hit-dice').cells[0].edit!, 10), 4, 'Remaining converts to native spent');
actor.system.attributes.hp.value = 1;
assert.equal(rollFormula(findRoll(evaluateCharacter(actor, opts), 'session:death')!), null, 'Death save disabled above zero HP');
actor.system.attributes.hp.value = 0;
assert.equal(JSON.stringify(actor), before);
console.log('Session rules: death/concentration composition, eligibility, bounded counters and hit-die pools PASS');
