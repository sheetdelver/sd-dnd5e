import assert from 'node:assert/strict';
import { prepareCharacterContext } from '../rules/evaluate';
import { hitDiePlan,hitDieHealing } from '../rules/shared/hit-die';
import { HitDieCommands } from '../server/commands/hit-die';
import { CommandJournal } from '../server/commands/journal';
import { temporaryHpRuntime } from './fixtures/temporary-hp-runtime';
import { setProjectedValue } from '../rules/effects/project';
const source:any={_id:'hero',type:'character',name:'Hero',system:{abilities:{con:{value:14}},attributes:{hp:{value:10,max:20,temp:4}}},items:[{_id:'f',name:'Fighter',type:'class',system:{levels:3,hd:{denomination:'d10',spent:1}}}]};
const p=hitDiePlan(prepareCharacterContext(source,{rulesVersion:'modern'}).context,'f').plan!;
assert.equal(p.formula,'max(1,1d10+(2))');assert.equal(hitDieHealing(p,7),7);assert.equal(hitDieHealing(p,12),10);
assert.equal(hitDieHealing({...p,resistant:true,vulnerable:true},5),4,'Resistance truncates before vulnerability');
assert.equal(hitDieHealing({...p,immune:true},10),0);
assert.equal(hitDieHealing({...p,healingBonus:-20},5),0);
assert.equal(hitDieHealing({...p,threshold:10},5),0);
assert.equal(hitDieHealing({...p,healingBonus:2},0),0,'Native zero healing cannot change sign');
assert.equal(hitDiePlan(prepareCharacterContext(source,{rulesVersion:'legacy'}).context,'f').plan!.formula,'max(0,1d10+(2))');
function runtime(){
 const f=temporaryHpRuntime();Object.assign(f.actor(),structuredClone(source));let rolls=0,writes=0,fail=false;
 f.req.runtime.rolls={roll:async formula=>{rolls++;if(fail)throw Error('Roll response lost');return {formula,total:7};}};
 const write=async(target:any,patch:any)=>{writes++;for(const[path,value]of Object.entries(patch))setProjectedValue(target,path,value);return structuredClone(target);};
 f.req.runtime.documents.patch=async(_type,_id,patch)=>write(f.actor(),patch);
 f.req.runtime.documents.items={update:async(_parent,id,patch)=>write(f.actor().items!.find(i=>i._id===id),patch),create:async()=>{throw Error('Unexpected create');},delete:async()=>{throw Error('Unexpected delete');}};
 return {...f,rolls:()=>rolls,writes:()=>writes,lose:()=>{fail=true;}};
}
{
 const f=runtime(),c=new HitDieCommands(new CommandJournal());
 const result=await c.spend(f.req,'hero','f','first-spend');assert.equal(result.phase,'confirmed');assert.equal(result.healed,7);
 assert.equal((f.actor().system as any).attributes.hp.value,17);assert.equal((f.actor().system as any).attributes.hp.temp,4);
 assert.equal((f.actor().items![0].system as any).hd.spent,2);
 await c.spend(f.req,'hero','f','first-spend');assert.equal(f.rolls(),1);assert.equal(f.writes(),2);
 const second=await c.spend(f.req,'hero','f','second-spend');assert.equal(second.healed,3);assert.equal(f.rolls(),2);
 await assert.rejects(c.spend(f.req,'hero','f','third-spend'),/No available|maximum/);assert.equal(f.rolls(),2);
}
{
 const f=runtime(),c=new HitDieCommands(new CommandJournal());f.lose();
 assert.equal((await c.spend(f.req,'hero','f','lost-roll')).phase,'uncertain');assert.equal(f.writes(),0);
 await c.spend(f.req,'hero','f','lost-roll');assert.equal(f.rolls(),1,'Uncertain dice evaluation must not reroll');
 f.owner(false);await assert.rejects(c.status(f.req,'hero','lost-roll'),/ownership/);
}
{
 const f=runtime(),c=new HitDieCommands(new CommandJournal());
 Object.assign((f.actor().system as any).attributes,{hp:{value:0,max:20,temp:4},death:{success:1,failure:2}});
 assert.equal((await c.spend(f.req,'hero','f','recover-zero')).phase,'confirmed');
 assert.deepEqual((f.actor().system as any).attributes.death,{success:0,failure:0});
}
console.log('Hit-die healing: edition minimum, adjustments/cap, class spending, source preservation and no replay PASS');

// Native ClassData prepares additional hit dice once from class roll data before
// final actor effects. The sheet, healing, consumption and recovery share it.
{
 const {evaluateCharacter}=await import('../rules/evaluate');
 const {hitDicePools}=await import('../rules/shared/health');
 const {planRecovery}=await import('../rules/shared/recovery');
 const {planConsumption}=await import('../rules/activities/consumption');
 const actor:any=structuredClone(source);
 actor.items[0].system.hd={denomination:'d10',spent:7,additional:'@item.levels + @attributes.hp.max / 10'};
 actor.items.push({_id:'power',type:'feat',system:{activities:{use:{type:'utility',consumption:{targets:[{type:'hitDice',target:'largest',value:'1'}]}}}}});
 actor.effects=[{system:{changes:[{key:'system.attributes.hp.max',type:'add',phase:'final',value:'20'},{key:'system.abilities.con.mod',type:'add',phase:'final',value:'2'}]}}];
 const original=JSON.stringify(actor),options={rulesVersion:'legacy' as const},prepared=prepareCharacterContext(actor,options);
 assert.deepEqual(hitDicePools(prepared.context)?.get('d10'),{max:8,remaining:1});
 const dice=evaluateCharacter(actor,options).groups.flatMap(group=>group.sections).find(row=>row.ruleId==='character/hit-dice')!.cells[0];
 assert.equal(dice.value,1);assert.equal(dice.edit?.reverseMax,8);
 assert.equal(hitDiePlan(prepared.context,'f').plan?.formula,'max(0,1d10+(4))','Healing sees late Constitution while pool capacity stays prepared');
 const spend=planConsumption(prepared.context,prepared.sourceContext,'power','use','',prepared.actorIssues);
 assert.deepEqual(spend.issues,[]);assert.equal(spend.changes.find(row=>row.path==='system.hd.spent')?.after,8);
 assert.equal(planRecovery(actor,options,'long',false).changes.find(row=>row.path==='system.hd.spent')?.after,3,'Legacy rest recovers half the prepared eight-die pool');
 assert.equal(JSON.stringify(actor),original);
 actor.items[1].system.activities.use.consumption.targets[0].value='2';
 const costly=prepareCharacterContext(actor,options);
 assert.ok(planConsumption(costly.context,costly.sourceContext,'power','use','',costly.actorIssues).issues.includes('Not enough eligible hit dice.'));
 actor.items[0].system.hd.additional='@unavailable';
 const unknown=prepareCharacterContext(actor,options);
 assert.equal(hitDicePools(unknown.context),null);assert.ok(hitDiePlan(unknown.context,'f').reason);
 assert.ok(planRecovery(actor,options,'long',false).exclusions.some(row=>row.startsWith('Hit dice:')));
}
