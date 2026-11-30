import assert from 'node:assert/strict';
import {prepareCharacterContext,evaluateCharacter} from '../rules/evaluate';
import {planDamage,type DamageInput} from '../rules/shared/damage';
import {DamageCommands} from '../server/commands/damage';
import {CommandJournal} from '../server/commands/journal';
import {temporaryHpRuntime} from './fixtures/temporary-hp-runtime';
import {setProjectedValue} from '../rules/effects/project';
const source:any={_id:'hero',type:'character',name:'Hero',system:{attributes:{hp:{value:15,max:20,temp:3},death:{success:1,failure:2}},traits:{dr:{value:['fire']},dv:{value:['cold']},di:{value:['poison']}}},items:[],effects:[]};
const row=(type:string,amount:number,properties:string[]=[]):DamageInput=>({type,amount,properties});
const plan=(actor:any,rows:DamageInput[],multiplier=1)=>{const p=prepareCharacterContext(actor,{rulesVersion:'modern'});return planDamage(p.context,p.sourceContext,rows,multiplier,p.actorIssues);};
const before=JSON.stringify(source);let result=plan(source,[row('fire',9),row('cold',2),row('poison',12)]);
assert.equal(result.amount,8);assert.equal(result.hp,10);assert.equal(result.temp,0);assert.equal(JSON.stringify(source),before);
assert.equal(plan(source,[row('fire',7)],.5).amount,1,'Half first, then truncate resistance');
assert.equal(plan(source,[row('healing',99)]).hp,20);assert.equal(plan(source,[row('healing',99)]).temp,3);
assert.equal(plan(source,[row('temphp',2)]).temp,3,'Temporary HP does not add');
assert.equal(plan(source,[row('untyped',2),row('temphp',8)]).temp,8);
let actor=structuredClone(source);actor.system.traits={dm:{amount:{fire:'-3'}}};
assert.equal(plan(actor,[row('fire',2),row('fire',7)]).amount,6,'Reduction budget is shared across same-type components');
actor.system.traits={dr:{value:['bludgeoning'],bypasses:['mgc']},dm:{amount:{ALL:'-2'},bypasses:['mgc']}};
assert.equal(plan(actor,[row('bludgeoning',8)]).amount,3);
assert.equal(plan(actor,[row('bludgeoning',8,['mgc'])]).amount,8);
actor.system.traits={di:{value:['ALL','healing']}};
assert.equal(plan(actor,[row('healing',4)]).hp,19,'ALL normalization removes explicit healing immunity');
actor.system.traits={dr:{value:['falling']}};assert.equal(plan(actor,[row('bludgeoning',9,['falling'])]).amount,4);
actor.system.attributes.hp.dt=10;assert.equal(plan(actor,[row('fire',5)]).amount,0);
assert.equal(plan(actor,[row('fire',5)]).rows[0].after,0,'Threshold receipt shows the applied amount');
actor=structuredClone(source);actor.effects=[{_id:'stone',type:'condition',name:'Petrified',system:{type:'petrified'},statuses:['petrified']}];
assert.equal(plan(actor,[row('slashing',8,['mgc']),row('poison',4)]).amount,4);
assert.equal(evaluateCharacter(actor,{rulesVersion:'modern'}).groups[0].sections.find(s=>s.ruleId==='character/traits')!.cells.find(c=>c.id==='dr')!.value,'All');
actor=structuredClone(source);actor.system.attributes.hp.value=0;
assert.deepEqual(plan(actor,[row('healing',3)]).changes.filter(c=>c.path.includes('.death.')).map(c=>c.after),[0,0]);
actor.system.traits.dr.custom='Damage from spells';assert.ok(plan(actor,[row('fire',2)]).issues.length,'Custom text is not guessed');
function runtime(){const f=temporaryHpRuntime();Object.assign(f.actor(),structuredClone(source));let writes=0,lost=false;
 f.req.runtime.documents.patch=async(_type,_id,patch)=>{writes++;for(const[path,value]of Object.entries(patch))setProjectedValue(f.actor(),path,value);if(lost)throw Error('Lost acknowledgement');return structuredClone(f.actor());};
 return {...f,writes:()=>writes,lose:()=>{lost=true;}};
}
{
 const f=runtime(),commands=new DamageCommands(new CommandJournal());
 assert.equal((await commands.apply(f.req,'hero','damage',[row('fire',10)],1)).phase,'confirmed');
 assert.equal((f.actor().system as any).attributes.hp.value,13);
 await commands.apply(f.req,'hero','damage',[row('fire',10)],1);assert.equal(f.writes(),1);
 f.owner(false);await assert.rejects(commands.status(f.req,'hero','damage'),/ownership/);
}
{
 const f=runtime(),commands=new DamageCommands(new CommandJournal());f.lose();
 assert.equal((await commands.apply(f.req,'hero','lost',[row('fire',10)],1)).phase,'uncertain');
 await commands.apply(f.req,'hero','lost',[row('fire',10)],1);assert.equal(f.writes(),1);
}
{
 const f=runtime(),commands=new DamageCommands(new CommandJournal());
 assert.equal((await commands.apply(f.req,'hero','immune',[row('poison',10)],1)).phase,'confirmed');
 assert.equal((await commands.status(f.req,'hero','immune')).phase,'confirmed');
 assert.equal(f.writes(),0,'Immunity confirms without a redundant document write');
}
console.log('Damage/healing: typed defenses, adjustment budgets, bypasses, petrification, caps/temp HP and no duplicate writes PASS');

const maxSource=structuredClone(source);maxSource.system.traits={};maxSource.system.attributes.hp.tempmax=-2;
let maxPlan=plan(maxSource,[row('maximum',5)]);
assert.equal(maxPlan.maximumAdjustment,-7);assert.equal(maxPlan.hp,13,'Reduction lowers current HP only to the new maximum');
assert.equal(maxPlan.temp,3,'Maximum-HP loss bypasses temporary HP');
maxPlan=plan(maxSource,[{...row('maximum',4),restoreMaximum:true}]);
assert.equal(maxPlan.maximumAdjustment,2);assert.equal(maxPlan.hp,19,'Restoring maximum also restores the native corresponding HP amount');
maxPlan=plan(maxSource,[row('untyped',8),row('maximum',5)]);
assert.equal(maxPlan.hp,10);assert.equal(maxPlan.temp,0);
maxSource.system.traits={di:{value:['maximum']}};
assert.equal(plan(maxSource,[row('maximum',5)]).maximumAdjustment,-2,'Maximum immunity uses the same defense mapping');
assert.ok(plan(maxSource,[{...row('healing',4),restoreMaximum:true}]).issues.length);
console.log('Maximum HP: source adjustment, current-HP bounds, restoration, combined damage and immunity PASS');

maxSource.system.traits={di:{value:['ALL']},dm:{amount:{ALL:'-99'}}};
assert.equal(plan(maxSource,[row('maximum',5)]).maximumAdjustment,-7,'Maximum HP is a healing type for ALL defenses, even when reducing the maximum');

// Native6.1.2 Actor5e.getConcentrationDC and AttributesFields.onUpdateHP:
// net applied loss, including temporary HP, modern cap30, no legacy cap.
{
 const concentrating=structuredClone(source);concentrating.system.traits={};
 concentrating.effects=[{_id:'focus',type:'base',statuses:['concentrating']}];
 const calculate=(actor:any,rows:DamageInput[],options:any={rulesVersion:'modern',disableConcentration:false})=>{
  const p=prepareCharacterContext(actor,options);return planDamage(p.context,p.sourceContext,rows,1,p.actorIssues,p.effects);
 };
 assert.deepEqual(calculate(concentrating,[row('untyped',2)]).concentration,{dc:10,loss:2,required:true});
 assert.deepEqual(calculate(concentrating,[row('untyped',100)]).concentration,{dc:10,loss:18,required:true},'Overkill uses actual lost HP');
 concentrating.system.attributes.hp={value:200,max:200,temp:0};
 assert.deepEqual(calculate(concentrating,[row('untyped',81)]).concentration,{dc:30,loss:81,required:true});
 assert.equal(calculate(concentrating,[row('untyped',81)],{rulesVersion:'legacy',disableConcentration:false}).concentration?.dc,40);
 assert.equal(calculate(concentrating,[row('untyped',21)]).concentration?.dc,10,'Floor before minimum');
 assert.equal(calculate(concentrating,[row('untyped',10)],{rulesVersion:'modern',disableConcentration:true}).concentration,undefined);
 assert.equal(calculate(concentrating,[row('healing',10)]).concentration,undefined);
 assert.equal(calculate(concentrating,[row('untyped',5),row('temphp',5)]).concentration,undefined,'No challenge for zero net loss');
 assert.equal(calculate(concentrating,[row('maximum',5)]).concentration,undefined,'At the new effective maximum');
 concentrating.system.attributes.concentration={limit:0};
 assert.equal(calculate(concentrating,[row('untyped',10)]).concentration,undefined);
 concentrating.system.attributes.concentration={limit:1};concentrating.effects[0].disabled=true;
 assert.equal(calculate(concentrating,[row('untyped',10)]).concentration,undefined,'Disabled focus does not require a save');
 concentrating.effects=[];
 assert.equal(calculate(concentrating,[row('untyped',10)]).concentration,undefined,'No concentration effect');
}
{
 const f=runtime(),commands=new DamageCommands(new CommandJournal());
 f.actor().effects=[{_id:'focus',type:'base',statuses:['concentrating']} as any];
 const receipt=await commands.apply(f.req,'hero','concentration',[row('untyped',2)],1);
 assert.equal(receipt.concentration?.dc,10);assert.match(receipt.message,/Concentration save DC 10/);
 assert.deepEqual((await commands.status(f.req,'hero','concentration')).concentration,receipt.concentration);
 assert.equal(f.writes(),1,'Reminder does not write or remove effects');
}
console.log('Concentration reminders: actual loss, editions, settings, active source and journal receipts PASS');
