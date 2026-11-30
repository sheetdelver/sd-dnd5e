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

// Native6.1.2 rollConcentration → #rollD20Test merges one roll-data object:
// concentrationBonus sees the selected save modifier and cached proficiency.
const formulaActor = structuredClone(actor);
formulaActor.system.attributes.hp.max = 80; // Complete HP input for final preparation.
formulaActor.system.attributes.concentration.roll = {bonus:'@mod + @prof'};
formulaActor.system.rolls.ability.save.bonus = '';
formulaActor.system.abilities.con.save.roll.bonus = '';
const formulaRoll = (input:any, key='session:concentration', settings=opts) => rollFormula(findRoll(evaluateCharacter(input, settings), key)!);
assert.equal(formulaRoll(formulaActor), '1d20+16', 'CON3 + save5 + concentration(@mod3 + @prof5)');
formulaActor.effects = [{system:{changes:[{key:'system.attributes.prof',type:'add',value:1,phase:'final'}]}}];
assert.equal(formulaRoll(formulaActor), '1d20+16', 'Concentration retains the prepared save proficiency in @prof');
formulaActor.system.attributes.concentration.roll.bonus = '@attributes.prof';
assert.equal(formulaRoll(formulaActor), '1d20+14', 'Explicit actor reference sees current6 beside cached save5');
formulaActor.system.attributes.concentration.ability = 'not-an-ability';
assert.equal(formulaRoll(formulaActor), '1d20+14', 'Native defaults an invalid concentration ability to Constitution');
formulaActor.system.attributes.concentration.ability = 'wis';
formulaActor.system.abilities.wis = {value:14, proficient:0};
formulaActor.system.attributes.concentration.roll.bonus = '@mod';
assert.equal(formulaRoll(formulaActor), '1d20+9', 'Diamond Soul WIS2 + save5 + selected @mod2');
formulaActor.system.attributes.concentration.ability = 'con';
formulaActor.system.attributes.concentration.roll.bonus = '@prof';
const diceOpts = {...opts, proficiencyMode:'dice' as const};
assert.equal(formulaRoll(formulaActor, 'session:concentration', diceOpts as any)?.replace(/[()]/g,''), '1d20+3+1d10+1d10', 'Both concentration proficiency references use the cached die');
formulaActor.system.attributes.death.roll.bonus = '@prof';
formulaActor.system.rolls.ability.save.bonus = '@prof';
assert.equal(formulaRoll(formulaActor, 'session:death', diceOpts as any)?.replace(/[()]/g,''), '1d20+0+1d12+1d12+1d12', 'Diamond Soul death save and bonuses use current proficiency dice');
console.log('Session formula context: selected ability, fallback, cached/current proficiency and dice PASS');

// A selected concentration ability must rebuild the complete save context,
// not replace only the ability modifier on a Constitution-derived formula.
{
 const alternate=structuredClone(actor);
 alternate.system.abilities.wis={value:14,proficient:0,save:{roll:{bonus:'4',mode:-1}}};
 alternate.system.attributes.concentration.roll={bonus:'@mod',mode:1};
 const unchanged=JSON.stringify(alternate),descriptor=findRoll(evaluateCharacter(alternate,opts),'session:concentration')!;
 assert.equal(descriptor.choices?.initialValue,'con');
 assert.equal(rollFormula(descriptor,{ability:'wis'}),'1d20+15','WIS2 + Diamond Soul5 + WISsave4 + global2 + selected @mod2; advantage cancels disadvantage');
 assert.equal(rollFormula(descriptor,{ability:'con'}),'2d20kh1+14','CON3 + save5 + CONsave1 + global2 + selected @mod3');
 assert.equal(rollFormula(descriptor,{ability:'not-an-ability'}),null);
 assert.equal(JSON.stringify(alternate),unchanged);
}
console.log('Concentration ability choices: shared bonuses, modes and source preservation PASS');
