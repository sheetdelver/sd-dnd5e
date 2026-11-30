import assert from 'node:assert/strict';
import {evaluateCharacter,prepareCharacterContext} from '../rules/evaluate';
import {findFormulaRoll,formulaRoll} from '../rules/activities/formulas';
import {planConsumption} from '../rules/activities/consumption';
const actor:any={type:'character',system:{abilities:{con:{value:14}},attributes:{hp:{value:10,max:10}}},items:[{_id:'c',type:'class',system:{levels:3,identifier:'fighter'}},{_id:'wind',name:'Second Wind',type:'feat',system:{uses:{max:'3',spent:0},activities:{
 heal:{_id:'heal',name:'Recover',type:'heal',consumption:{targets:[{type:'itemUses',value:'1'}]},healing:{number:1,denomination:10,bonus:'@classes.fighter.levels',types:['healing']}},
 free:{_id:'free',name:'Free recovery',type:'forward',activity:{id:'heal'},consumption:{targets:[]}},
 limited:{_id:'limited',name:'Alternate pool',type:'forward',activity:{id:'heal'},uses:{max:'1',spent:0},consumption:{targets:[{type:'activityUses',value:'1'}]}},
 missing:{_id:'missing',type:'forward',activity:{id:'absent'}},cycle:{_id:'cycle',type:'forward',activity:{id:'cycle'}}
}}}]};
const before=JSON.stringify(actor),model=evaluateCharacter(actor,{rulesVersion:'modern'});
assert.equal(formulaRoll(findFormulaRoll(model,'activity:wind:free:damage-0')!),'1d10 + (3)');
const p=prepareCharacterContext(actor,{rulesVersion:'modern'});
const free=planConsumption(p.context,p.sourceContext,'wind','free','');assert.deepEqual(free.issues,[]);assert.equal(free.changes.length,0,'Forwarding must not spend the target activity costs');
const limited=planConsumption(p.context,p.sourceContext,'wind','limited','');assert.deepEqual(limited.issues,[]);assert.equal(limited.changes[0].path,'system.activities.limited.uses.spent');assert.equal(limited.changes[0].after,1);
assert.ok(planConsumption(p.context,p.sourceContext,'wind','cycle','').issues.length);
assert.ok(planConsumption(p.context,p.sourceContext,'wind','missing','').issues.length);
assert.equal(JSON.stringify(actor),before);
actor.items[1].system.activities.chained={_id:'chained',type:'forward',activity:{id:'limited'},consumption:{targets:[]}};
const chain=prepareCharacterContext(actor,{rulesVersion:'modern'});
assert.equal(formulaRoll(findFormulaRoll(evaluateCharacter(actor,{rulesVersion:'modern'}),'activity:wind:chained:damage-0')!),'1d10 + (3)');
assert.deepEqual(planConsumption(chain.context,chain.sourceContext,'wind','chained','').changes,[],'Only the outer forward cause consumes resources');
console.log('Forward activities: shared healing rolls, replacement costs, missing/cyclic references and source preservation PASS');
