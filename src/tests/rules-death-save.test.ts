import assert from 'node:assert/strict';
import {deathSaveOutcome,keptD20} from '../rules/shared/death-save';
import {DeathSaveCommands} from '../server/commands/death-save';
import {CommandJournal} from '../server/commands/journal';
import {temporaryHpRuntime} from './fixtures/temporary-hp-runtime';
import {setProjectedValue} from '../rules/effects/project';
const state={hp:0,success:1,failure:1};
assert.equal(deathSaveOutcome(state,1,1).changes[0].after,3);
assert.equal(deathSaveOutcome(state,10,10).changes[0].after,2);
assert.equal(deathSaveOutcome({...state,success:2},15,15).outcome,'Stable at 0 HP.');
assert.deepEqual(deathSaveOutcome(state,20,20).changes.map(c=>c.after),[0,0,1]);
assert.equal(deathSaveOutcome(state,10,1).outcome,'Death save succeeded.','Native success-first ordering');
assert.equal(deathSaveOutcome(state,5,20).outcome,'Death save failed.');
const terms=[{faces:20,results:[{result:1,active:false,rerolled:true},{result:8,active:false,discarded:true},{result:20,active:true}]},{faces:6,results:[{result:2,active:true}]}];
assert.equal(keptD20({formula:'2d20r1=1kh1+1d6',total:22,terms}),20);
assert.throws(()=>keptD20({formula:'1d20',total:10,dice:[10]}),/unavailable/);
function runtime(){
 const f=temporaryHpRuntime();Object.assign(f.actor(),{_id:'hero',name:'Hero',type:'character',system:{attributes:{hp:{value:0,max:20,temp:3},death:{success:1,failure:1}}},items:[],effects:[]});
 let rolls=0,writes=0,face=20,total=20,bad=false,change=false,mode:unknown;
 f.req.runtime.rolls={roll:async(formula,_label,options)=>{rolls++;mode=options?.rollMode;if(change)(f.actor().system as any).attributes.hp.value=2;return {formula,total,terms:bad?undefined:[{faces:20,results:[{result:face,active:true}]}]};}};
 f.req.runtime.documents.patch=async(_type,_id,patch)=>{writes++;for(const[path,value]of Object.entries(patch))setProjectedValue(f.actor(),path,value);return structuredClone(f.actor());};
 return {...f,rolls:()=>rolls,writes:()=>writes,mode:()=>mode,result:(value:number)=>{face=total=value;},bad:()=>{bad=true;},change:()=>{change=true;}};
}
{
 const f=runtime(),c=new DeathSaveCommands(new CommandJournal());
 const result=await c.roll(f.req,'hero','revive',{});assert.equal(result.phase,'confirmed');assert.equal(result.message,'Revived with 1 HP.');
 assert.deepEqual((f.actor().system as any).attributes,{hp:{value:1,max:20,temp:3},death:{success:0,failure:0}});
 await c.roll(f.req,'hero','revive',{});assert.equal(f.rolls(),1);assert.equal(f.writes(),1);
 await assert.rejects(c.roll(f.req,'hero','new-roll',{}),/zero HP/);
}
{
 const f=runtime(),c=new DeathSaveCommands(new CommandJournal());f.result(1);
 const result=await c.roll(f.req,'hero','blind',{rollMode:'blindroll'});assert.equal(result.message,'Death save resolved.');assert.equal(f.mode(),'blindroll');
 assert.equal((f.actor().system as any).attributes.death.failure,3);
 f.owner(false);await assert.rejects(c.status(f.req,'hero','blind'),/ownership/);
}
{
 const f=runtime(),c=new DeathSaveCommands(new CommandJournal());f.bad();
 assert.equal((await c.roll(f.req,'hero','unknown',{})).phase,'uncertain');assert.equal(f.writes(),0);
 await c.roll(f.req,'hero','unknown',{});assert.equal(f.rolls(),1);
}
{
 const f=runtime(),c=new DeathSaveCommands(new CommandJournal());f.change();
 assert.equal((await c.roll(f.req,'hero','stale',{})).phase,'partial');assert.equal(f.writes(),0,'Do not overwrite healing by another client after the roll');
}
console.log('Death saves: kept dice, native outcomes, blind visibility, owner/source checks and no replay PASS');
