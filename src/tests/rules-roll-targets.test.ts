import assert from 'node:assert/strict';
import {evaluateCharacter,prepareCharacterContext} from '../rules/evaluate';
import {findRoll,rollFormula} from '../rules/shared/rolls';
const change=(key:string,value:unknown)=>({key:`system.${key}`,type:'override',value});
const actor:any={type:'character',system:{abilities:{str:{value:16},dex:{value:14},con:{value:14},int:{value:12}},skills:{ath:{value:0}},tools:{thief:{ability:'dex',value:0}},
    rolls:{ability:{check:{proficiency:2},skill:{proficiency:2},save:{proficiency:1},tool:{proficiency:2}}}},items:[{_id:'class',type:'class',system:{identifier:'fighter',levels:5}}]};
const options={proficiencyMode:'bonus' as const,rulesVersion:'modern' as const,initiativeScore:'none' as const,initiativeTiebreaker:false};
const before=JSON.stringify(actor);
let model=evaluateCharacter(actor,options);
assert.equal(rollFormula(findRoll(model,'ability:str')!),'1d20+3','Non-persisted global training is initialized before effects');
assert.equal(rollFormula(findRoll(model,'skill:ath')!),'1d20+3');
assert.equal(rollFormula(findRoll(model,'save:con')!),'1d20+2');
assert.equal(JSON.stringify(actor),before);
actor.effects=[{system:{changes:[change('rolls.ability.check.proficiency',.5),change('rolls.ability.skill.proficiency',2),change('rolls.ability.save.proficiency',1),change('rolls.ability.tool.proficiency',1),
    change('rolls.ability.check.min',4),change('skills.ath.roll.min',10),change('rolls.ability.save.max',19),change('attributes.concentration.roll.min',8)]}}];
model=evaluateCharacter(actor,options);
assert.equal(rollFormula(findRoll(model,'ability:str')!),'1d20min4+4');
assert.equal(rollFormula(findRoll(model,'skill:ath')!),'1d20min10+9','Skill expertise overrides global half training');
assert.equal(rollFormula(findRoll(model,'tool:thief')!),'1d20min4+5');
assert.equal(rollFormula(findRoll(model,'save:con')!),'1d20max19+5');
assert.equal(rollFormula(findRoll(model,'session:concentration')!),'1d20min8max19+5');
assert.deepEqual(model.calculation?.issues,[]);
actor.effects[0].system.changes.push(change('rolls.ability.tool.proficiency',1.5));
assert.ok(prepareCharacterContext(actor,options).projection.issues.some(issue=>issue.includes('target schema')),'Invalid native training choice is explicit');
console.log('Direct roll targets: source initialization, global training, die limits and schema choices PASS');
