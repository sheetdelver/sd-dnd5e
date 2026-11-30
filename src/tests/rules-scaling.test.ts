import assert from 'node:assert/strict';
import { evaluateCharacter } from '../rules/evaluate';
import { findFormulaRoll, formulaRoll, scaledDamageFormula, criticalDamageFormula } from '../rules/activities/formulas';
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
assert.equal(scaledDamageFormula(custom, 4), '3d8 + (2d6+4)', 'Half progression and per-term custom scaling');
assert.equal(JSON.stringify(actor), before);
console.log('Shared scaling: cast-level variants, class dice scales, custom terms and rejected caller choices PASS');

const criticalOptions = {criticalMultiplyNumeric:false,powerfulCritical:false};
assert.equal(criticalDamageFormula('1d8+(3)+(1)', criticalOptions), '2d8+3+1');
assert.equal(criticalDamageFormula('1d8+(3)', {...criticalOptions,criticalMultiplyNumeric:true}), '2d8+6');
assert.equal(criticalDamageFormula('1d8+(-1)', {...criticalOptions,powerfulCritical:true}), '(1d8+8)-1');
assert.equal(criticalDamageFormula('2d6+3', criticalOptions, 1, '1d6'), '5d6+3+(1d6)');
assert.equal(criticalDamageFormula('2*(1d6+3)', criticalOptions), '2*((1d6+3)+(1d6+3))', 'Native duplicates complex groups without changing surrounding precedence');
assert.equal(criticalDamageFormula('1d8-(1d4+2)',criticalOptions),'2d8-((1d4+2)+(1d4+2))');
assert.equal(criticalDamageFormula('2*(1d6+3)',{...criticalOptions,powerfulCritical:true}),'2*((1d6+3)+9)');
assert.equal(criticalDamageFormula('1d8+3', {}), null, 'Never invent missing world settings');
const spellAttack = structuredClone(actor);
spellAttack.items.push({_id:'bolt',name:'Bolt',type:'spell',system:{level:1,ability:'int',activities:{attack:{type:'attack',damage:{parts:[{number:2,denomination:6,scaling:{mode:'whole',number:1}}]}}}}} as any);
const attack = findFormulaRoll(evaluateCharacter(spellAttack, criticalOptions), 'activity:bolt:attack:damage-0')!;
assert.equal(formulaRoll(attack, {castLevel:'3',damageMode:'critical'}), '8d6');
assert.equal(formulaRoll(attack, {damageMode:'quadruple'}), null);
assert.equal(formulaRoll(heal, {damageMode:'critical'}), null, 'Healing cannot critically hit');
console.log('Shared criticals: configured dice/numeric/maximized variants and cast-level composition PASS');

(spellAttack.items.at(-1)!.system as any).activities.attack.damage.critical = {bonus:'@item.level'};
assert.equal(formulaRoll(findFormulaRoll(evaluateCharacter(spellAttack, criticalOptions), 'activity:bolt:attack:damage-0')!, {castLevel:'3',damageMode:'critical'}), '8d6+(3)');

assert.equal(criticalDamageFormula('(1d6-1d6)',criticalOptions),'((1d6-1d6)+(1d6-1d6))','Equal min/max samples do not make independent dice deterministic');

// Deterministic count formulas must reach the same actual damage descriptor,
// including criticals, rather than only being accepted by a standalone parser.
const countActor:any=structuredClone(spellAttack);
countActor.items.at(-1).system.activities.attack.damage={parts:[{custom:{enabled:true,formula:'(floor((@details.level+1)/6))d6'},types:['radiant']}]};
const countBefore=structuredClone(countActor);
const countRoll=findFormulaRoll(evaluateCharacter(countActor,criticalOptions),'activity:bolt:attack:damage-0')!;
assert.equal(formulaRoll(countRoll),'1d6');
assert.equal(formulaRoll(countRoll,{damageMode:'critical'}),'2d6');
assert.deepEqual(countActor,countBefore);

const fixedHealing:any={type:'character',system:{abilities:{wis:{value:16}},attributes:{spellcasting:'wis'}},items:[
    {_id:'cleric',type:'class',system:{identifier:'cleric',levels:5}},
    {_id:'aid',name:'Aid',type:'spell',system:{level:2,ability:'wis',activities:{heal:{type:'heal',healing:{number:null,denomination:'',types:['healing'],custom:{enabled:false},scaling:{number:null,mode:'whole',formula:'5'},bonus:'5'}}}}},
]};
const fixedBefore=structuredClone(fixedHealing);
const fixedRoll=findFormulaRoll(evaluateCharacter(fixedHealing),'activity:aid:heal:damage-0');
assert.ok(fixedRoll,'Native blank denomination still permits fixed healing');
assert.equal(formulaRoll(fixedRoll),'5');
assert.equal(formulaRoll(fixedRoll,{castLevel:'3'}),'10');
assert.deepEqual(fixedHealing,fixedBefore);
