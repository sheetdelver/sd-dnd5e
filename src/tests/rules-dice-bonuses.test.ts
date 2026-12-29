import assert from 'node:assert/strict';
import {evaluateCharacter} from '../rules/evaluate';
import {findRoll,rollFormula} from '../rules/shared/rolls';
const actor:any={type:'character',system:{abilities:{str:{value:16},dex:{value:14},con:{value:14},wis:{value:12}},skills:{ath:{value:1}},attributes:{hp:{value:0}},rolls:{ability:{save:{bonus:'1d4+2'}}}},items:[
    {_id:'fighter',type:'class',system:{identifier:'fighter',levels:5}},
    {_id:'sword',type:'weapon',system:{type:{value:'martialM'},proficient:1,activities:{hit:{type:'attack',attack:{bonus:'1d6'}}}}},
],effects:[{system:{changes:[{key:'check',type:'dnd5e.bonus',value:'2'},{key:'check',type:'dnd5e.bonus',value:'1d4'}]}}]};
const before=JSON.stringify(actor),options={proficiencyMode:'bonus' as const,initiativeScore:'none' as const,initiativeTiebreaker:false};
const model=evaluateCharacter(actor,options),roll=(key:string)=>rollFormula(findRoll(model,key)!);
assert.equal(roll('skill:ath'),'1d20+6+((2 + 1d4))','Whole rule expression is omitted from static totals and retained once in the roll');
assert.equal(roll('save:con'),'1d20+2+((1d4+2))');
assert.equal(roll('session:concentration'),'1d20+2+(((1d4+2)))','Concentration inherits the save bonus once');
assert.equal(roll('session:death'),'1d20+0+((1d4+2))');
assert.equal(roll('attack:sword:hit'),'1d20+6+((1d6))');
assert.equal(rollFormula(findRoll(model,'skill:ath')!,{advantage:'adv'}),'2d20kh1+6+((2 + 1d4))');
assert.equal(model.groups[0].sections.find(s=>s.ruleId==='character/passive')!.cells[0].value,11,'Native passive scores omit nondeterministic rule expressions');
assert.equal(rollFormula(findRoll(evaluateCharacter(actor,{...options,initiativeScore:'all'}),'initiative:initiative')!),'12','Fixed initiative omits dice bonus');
const unknown=structuredClone(actor);unknown.system.rolls.ability.save.bonus='1d4+@missing';
assert.equal(rollFormula(findRoll(evaluateCharacter(unknown,options),'save:con')!),null,'Unknown references cannot become zero bonuses');
assert.equal(JSON.stringify(actor),before);
console.log('Dice-valued bonuses: native static totals, actual rolls, passives, concentration and option/unknown isolation PASS');
