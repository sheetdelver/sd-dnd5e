import {applicationPayments,applicationUse} from './fixtures/application-payments';
import {restExpiry} from '../rules/shared/rest-expiry';
import assert from 'node:assert/strict';
import evidence from '../../docs/audits/evidence/2026-12-01-forms.json';
import {formChoice,formPlan} from '../rules/activities/forms';
import {prepareCharacterContext,evaluateCharacter} from '../rules/evaluate';
import {FormCommands} from '../server/commands/forms';
import {formRoutes} from '../server/routes/forms';
import {CommandJournal} from '../server/commands/journal';
import {temporaryHpRuntime} from './fixtures/temporary-hp-runtime';
import {record} from '../rules/shared/source';

const grant:any={_id:'stances',name:'Battle stances',type:'feat',system:{activities:{form:{type:'transform',name:'Change stance',transform:{mode:'form',formless:true},duration:{units:'perm'},effects:[{_id:'strong',level:{min:1}},{_id:'swift',level:{min:1}},{_id:'late',level:{min:20}}]}}},effects:[
    {_id:'strong',name:'Strong stance',type:'base',transfer:false,disabled:false,system:{changes:[{key:'system.abilities.str.value',type:'add',value:'2',phase:'initial'}],rider:{statuses:[]}}},
    {_id:'swift',name:'Swift stance',type:'base',transfer:false,system:{changes:[{key:'system.attributes.movement.walk',type:'add',value:'@prof * 5',replacement:'origin',phase:'initial'}]}},
    {_id:'late',name:'Late stance',type:'base',transfer:false,system:{changes:[]}}
]};
function actor(){const a:any=temporaryHpRuntime().actor();a._id='hero';a.effects=[];a.system.abilities.str={value:10};a.system.abilities.dex={value:12};a.items.push(structuredClone(grant));return a;}
const context=(a=actor())=>prepareCharacterContext(a,{proficiencyMode:'bonus'}).context;
const choice=(a=actor())=>{const c=context(a);return formChoice(c,c.owned.find(i=>i._id==='stances')!,'form')!;};
const a=actor(),before=JSON.stringify(a),plan=formPlan(context(a),'stances','form','strong');
assert.deepEqual(choice(a).profiles.map(p=>p.id),['strong','swift']);assert.equal(choice(a).unavailable,undefined);
const nativeCreate=evidence.cases.find(row=>row.scenario==='create')!.operations[0] as any;
assert.deepEqual(choice(a).profiles.map(p=>p.id),evidence.cases[0].available);
assert.deepEqual(record(plan.create?.system).origin,nativeCreate.data[0].system.origin);
assert.equal(plan.create?.transfer,nativeCreate.data[0].transfer);
assert.equal(plan.create?.disabled,nativeCreate.data[0].disabled);
assert.equal((plan.create?._stats as any).duplicateSource,nativeCreate.data[0]._stats.duplicateSource);
assert.equal(plan.create?.disabled,false);assert.equal(plan.create?.transfer,false);
assert.deepEqual(record(plan.create?.system).origin,{activity:'.Item.stances.Activity.form',profile:'strong'});
assert.deepEqual(plan.create?._stats,{compendiumSource:null,duplicateSource:'Actor.hero.Item.stances.ActiveEffect.strong'});
assert.equal(record(plan.create?.system).changes instanceof Array,true);
assert.equal(evaluateCharacter(a,{proficiencyMode:'bonus'}).groups.flatMap(g=>g.sections).find(s=>s.form)?.form?.itemId,'stances');
const active=structuredClone(a);active.effects=[{...plan.create,_id:'applied'}];
assert.equal(context(active).bindings['abilities.str.value'],context(a).bindings['abilities.str.value']+2,'The applied form feeds existing shared preparation');
assert.equal(formPlan(context(active),'stances','form','strong').enableId,'applied','Same form re-enables without duplicating or substituting again');
assert.deepEqual(formPlan(context(active),'stances','form','swift').removeIds,['applied']);
assert.deepEqual(formPlan(context(active),'stances','form','').removeIds,['applied']);
assert.equal(JSON.stringify(a),before,'Rule projection never mutates source');
for(const mutate of [
    (a:any)=>a.items.at(-1).system.activities.form.transform.formless=false,
]){const changed=structuredClone(a);mutate(changed);assert.throws(()=>formPlan(context(changed),'stances','form',''),/No form/);}
for(const mutate of [
    (a:any)=>a.items.at(-1).effects[0].duration={rounds:10},
    (a:any)=>a.items.at(-1).effects[0].system.isConcealed=true,
    (a:any)=>a.items.at(-1).effects[0].system.rider={statuses:['concentrating']},
    (a:any)=>a.items.at(-1).effects[0].flags={dnd5e:{dependentOn:'Actor.other.ActiveEffect.parent'}},
    (a:any)=>a.items.at(-1).effects[0].flags={otherModule:{hook:true}},
    (a:any)=>a.items.at(-1).system.activities.form.duration={units:'minute'},
    (a:any)=>a.items.at(-1).system.activities.form.duration={concentration:true},
    (a:any)=>a.items.at(-1).system.activities.form.effects[0].level.min='unknown',
    (a:any)=>a.items.at(-1).system.activities.form.effects.push({_id:'strong'}),
    (a:any)=>a.items.at(-1).effects.push(structuredClone(a.items.at(-1).effects[0])),
]){const changed=structuredClone(a);mutate(changed);assert.throws(()=>formPlan(context(changed),'stances','form','strong'));}
for(const mutate of [
    (a:any)=>a.effects.push({...structuredClone(a.effects[0]),_id:'duplicate'}),
    (a:any)=>a.effects[0].flags={dnd5e:{dependents:[{uuid:'Actor.other.ActiveEffect.child'}]}},
    (a:any)=>a.effects.push({_id:'child',type:'base',flags:{dnd5e:{dependentOn:'Actor.hero.ActiveEffect.applied'}},system:{changes:[]}}),
]){const changed=structuredClone(active);mutate(changed);assert.throws(()=>formPlan(context(changed),'stances','form','swift'));}
{
    const changed=structuredClone(a),source=changed.items.at(-1).effects[0];
    source.system.changes=[{key:'system.abilities.str.value',type:'add',value:'@abilities.dex.mod',replacement:'target'}];
    assert.equal((record(formPlan(context(changed),'stances','form','strong').create?.system).changes as any[])[0].value,String(context(changed).bindings['abilities.dex.mod']));
    source.system.changes[0].value='@item.level';assert.throws(()=>formPlan(context(changed),'stances','form','strong'),/unmapped/,'Actor target never inherits source-item aliases');
}
function runtime(){
    const f=temporaryHpRuntime();Object.assign(f.actor(),actor());let writes=0,lose=false,changed=false;
    f.req.runtime.documents.effects={create:async(parent,data,options)=>{assert.deepEqual(parent,{type:'Actor',id:'hero'});writes++;const effect={...structuredClone(data),_id:options?.keepId?String(data._id):`created${writes}`};f.actor().effects!.push(effect);if(lose)throw Error('Lost acknowledgement');if(changed)f.actor().name='Concurrent edit';return effect;},
        update:async(parent,id,patch)=>{assert.deepEqual(parent,{type:'Actor',id:'hero'});writes++;const effect:any=f.actor().effects!.map(record).find(e=>e._id===id);Object.assign(effect,{disabled:patch.disabled,duration:{...record(effect.duration),expired:patch['duration.expired']}});return structuredClone(effect);},
        delete:async(parent,id)=>{assert.deepEqual(parent,{type:'Actor',id:'hero'});writes++;f.actor().effects=f.actor().effects!.filter(e=>record(e)._id!==id);if(lose)throw Error('Lost deletion acknowledgement');}};
    return {...f,writes:()=>writes,lose:()=>{lose=true;},changeDuringCreate:()=>{changed=true;}};
}
{
    const f=runtime(),commands=new FormCommands(new CommandJournal());
    assert.equal((await commands.apply(f.req,'hero','first','stances','form','strong')).phase,'confirmed');
    assert.equal((await commands.apply(f.req,'hero','first','stances','form','strong')).phase,'confirmed');assert.equal(f.writes(),1);
    assert.equal((await commands.apply(f.req,'hero','switch','stances','form','swift')).phase,'confirmed');assert.equal(f.writes(),3);assert.equal(f.actor().effects!.length,1);
    assert.equal(record(record(record(f.actor().effects![0]).system).origin).profile,'swift');
    assert.equal((await commands.apply(f.req,'hero','same','stances','form','swift')).phase,'confirmed');assert.equal(f.actor().effects!.length,1);
    assert.equal((await commands.apply(f.req,'hero','none','stances','form','')).phase,'confirmed');assert.equal(f.actor().effects!.length,0);
    const writes=f.writes();assert.equal((await commands.apply(f.req,'hero','none-again','stances','form','')).phase,'confirmed');assert.equal(f.writes(),writes);
    f.owner(false);await assert.rejects(commands.status(f.req,'hero','first'),/ownership/);
}
for(const fault of ['lost','concurrent']){
    const f=runtime(),commands=new FormCommands(new CommandJournal());
    await commands.apply(f.req,'hero','first','stances','form','strong');
    if(fault==='lost')f.lose();else f.changeDuringCreate();
    const result=await commands.apply(f.req,'hero','switch','stances','form','swift');
    assert.notEqual(result.phase,'confirmed');assert.equal(f.writes(),2,'No removal after an unconfirmed create');
    await commands.apply(f.req,'hero','switch','stances','form','swift');assert.equal(f.writes(),2,'No replay after ambiguous dispatch');
}
{
    const f=runtime(),commands=new FormCommands(new CommandJournal());
    assert.equal((await commands.apply(f.req,'hero','invalid','stances','form','late')).phase,'rejected-zero-write');assert.equal(f.writes(),0);
    Object.assign(f.req,{method:'POST',json:async()=>({action:'apply',actorId:'hero',operationId:'injected',itemId:'stances',activityId:'form',profileId:'strong',payload:{}})});
    const response=await formRoutes.forms(f.req,{params:Promise.resolve({systemId:'dnd5e',route:['forms']})}) as {status:number};assert.equal(response.status,400);assert.equal(f.writes(),0);
}
console.log('Configured permanent forms: shared values, native origins, level gates, replacement, removal, ownership and interrupted journal PASS');

{
    const a=actor();a.items.at(-1).effects[0].statuses=['prone'];
    const preview=choice(a);assert.ok(preview.profiles[0].changes.includes('Conditions: Prone'));
    const created=formPlan(context(a),'stances','form','strong').create!;assert.deepEqual(created.statuses,['prone']);
    a.effects=[{...created,_id:'active',disabled:true,statuses:['poisoned']}];
    assert.ok(choice(a).profiles[0].changes.includes('Conditions: Poisoned'),'Native re-enable retains the applied status set');
    assert.equal(formPlan(context(a),'stances','form','strong').enableId,'active');
    a.items.at(-1).effects[0].statuses=['paralyzed','incapacitated'];
    assert.equal(choice(a).profiles[0].unavailable,undefined,'No concentration lifecycle is present');
    a.effects.push({_id:'focus',type:'base',statuses:['concentrating'],system:{changes:[]}});
    assert.match(choice(a).profiles[0].unavailable!,/concentration/i,'Secondary statuses remain gated while concentrating');
}
console.log('Configured forms preserve static status sets and preview existing-copy conditions PASS');

for(const explicit of [false,true]){
 const f=runtime(),commands=new FormCommands(new CommandJournal()),source:any=f.actor().items!.at(-1);
 source.effects[0].statuses=['unconscious','incapacitated'];source.effects[0].system.changes=[];source.effects[0].system.conditions='{}';
 if(explicit){source.effects[0].statuses=[];source.effects[0].system.rider={statuses:['prone']};}
 assert.equal((await commands.apply(f.req,'hero','unconscious-form','stances','form','strong')).phase,'confirmed');
 assert.equal(f.writes(),2);
 const prone=structuredClone(f.actor().effects!.find(e=>record(e)._id==='dnd5eprone000000'));assert.ok(prone);
 f.actor().effects=f.actor().effects!.filter(e=>record(e)._id!=='dnd5eprone000000');
 (f.actor().effects![0] as any).disabled=true;
 assert.ok(!choice(f.actor()).profiles[0].changes.some(text=>text.startsWith('Also applies')));
 assert.equal((await commands.apply(f.req,'hero','reenable-form','stances','form','strong')).phase,'confirmed');
 assert.equal(f.writes(),3,'Re-enabling a form does not rerun native creation hooks');
 assert.equal(f.actor().effects!.length,1);
 f.actor().effects!.push(prone!);
 assert.equal((await commands.apply(f.req,'hero','remove-form','stances','form','')).phase,'confirmed');
 assert.deepEqual(f.actor().effects,[prone],'Ending the form leaves independent Prone in place');
}

{
 const f=runtime(),a:any=f.actor();a.items.at(-1).effects[0].system.rider={statuses:['poisoned','grappled','exhaustion']};
 const commands=new FormCommands(new CommandJournal()),preview=choice(a);
 assert.ok(preview.profiles[0].changes.includes('Also applies Grappled as a separate condition.'));
 assert.equal((await commands.apply(f.req,'hero','binary-form','stances','form','strong')).phase,'confirmed');
 assert.equal(context(f.actor()).conditions?.checkDisadvantage,true);
 assert.equal(context(f.actor()).conditions?.noMovement,true);
 assert.equal(context(f.actor()).conditions?.levels.exhaustion,1);
}

{
 const f=runtime(),a:any=f.actor(),commands=new FormCommands(new CommandJournal());
 a.items.at(-1).effects[0].system.rider={statuses:['stunned']};
 assert.equal((await commands.apply(f.req,'hero','stunned-form','stances','form','strong')).phase,'confirmed');
 assert.deepEqual(a.effects.find((e:any)=>e._id==='dnd5estunned0000').statuses,['stunned','incapacitated']);
}

{
 const f=runtime(),a:any=f.actor(),commands=new FormCommands(new CommandJournal());
 a.items.at(-1).effects[0].system.rider={statuses:['unconscious']};
 assert.equal((await commands.apply(f.req,'hero','cascade-form','stances','form','strong')).phase,'confirmed');
 assert.equal(f.writes(),3);
 const conditions=structuredClone(a.effects.slice(1));
 assert.deepEqual(conditions.map((e:any)=>e.system.type),['unconscious','prone']);
 assert.equal((await commands.apply(f.req,'hero','end-cascade-form','stances','form','')).phase,'confirmed');
 assert.deepEqual(a.effects,conditions,'Removing the granting form retains both independent conditions');
}

{
 const f=runtime(),commands=new FormCommands(new CommandJournal());
 assert.equal((await commands.apply(f.req,'hero','delta-create','stances','form','strong')).phase,'confirmed');
 const update=f.req.runtime.documents.effects.update;
 f.req.runtime.documents.effects.update=async(parent,id,patch)=>{await update(parent,id,patch);return {_id:id,disabled:false,duration:{expired:false}};};
 assert.equal((await commands.apply(f.req,'hero','delta-enable','stances','form','strong')).phase,'confirmed');
 assert.equal(f.actor().effects!.length,1);
}

{
 const f=runtime(),commands=new FormCommands(new CommandJournal());
 assert.equal((await commands.apply(f.req,'hero','noop-create','stances','form','strong')).phase,'confirmed');
 const effect:any=f.actor().effects![0];effect.disabled=false;effect.duration={expired:false};
 f.req.runtime.documents.effects.update=async(_parent,id)=>({_id:id});
 assert.equal((await commands.apply(f.req,'hero','noop-enable','stances','form','strong')).phase,'confirmed','Native no-op delta retains an already enabled form');
 assert.equal(f.actor().effects!.length,1);
}

// Configured forms use the same rest-event lifecycle as applied base effects.
{
    const f=runtime(),source:any=(f.actor().items!.find(item=>item._id==='stances')!.effects as any[])[0];
    source.duration={value:null,expiry:'shortRest',expired:false};source.flags={dnd5e:{isTemporary:true}};
    assert.ok(choice(f.actor()).profiles[0].changes.includes('Expires on the next short or long rest.'));
    const commands=new FormCommands(new CommandJournal());
    assert.equal((await commands.apply(f.req,'hero','rest-form','stances','form','strong')).phase,'confirmed');
    assert.equal(restExpiry(f.actor() as any,'short').deletions.length,1);
    const effect:any=f.actor().effects![0];effect.duration.expired=true;effect.disabled=true;
    assert.equal((await commands.apply(f.req,'hero','renew-form','stances','form','strong')).phase,'confirmed');
    assert.equal((f.actor().effects![0] as any).duration.expired,false);
    assert.equal((f.actor().effects![0] as any).duration.expiry,'shortRest');
    assert.equal(f.actor().effects!.length,1,'Re-enable the same rest-limited form');
}

for(const score of [10,12]){
 const f=runtime(),a:any=f.actor(),commands=new FormCommands(new CommandJournal());
 a.effects=[{_id:'strength-bonus',type:'base',system:{changes:[{key:'system.abilities.str.value',type:'add',value:2}]}}];
 const source=a.items.at(-1).effects[0];source.system.rider={statuses:['prone']};
 source.system.conditions=JSON.stringify({k:'abilities.str.value',v:score});
 const saved=JSON.stringify(a),preview=choice(a);
 assert.equal(preview.profiles[0].unavailable,undefined);
 assert.equal(preview.profiles[0].changes.some(text=>text.startsWith('Also applies')),score===10);
 assert.equal(JSON.stringify(a),saved);
 assert.equal((await commands.apply(f.req,'hero',`conditional-form-${score}`,'stances','form','strong')).phase,'confirmed');
 assert.equal(f.writes(),score===10?2:1);
 assert.equal(context(a).bindings['abilities.str.value'],score===10?14:12,'Form applicability reads the base phase, and neither existing nor form bonuses are doubled');
}

for(const cost of ['1','1d2'])for(const fault of ['none','lost-cost','lost-form','unaffordable','stale','unsupported']){
 const f=runtime(),pay=applicationPayments(f,'stances','form',cost),commands=new FormCommands(new CommandJournal());
 if(fault==='unaffordable')(pay.item.system as any).uses.spent=2;
 if(fault==='unsupported')(pay.item.effects as any[])[0].duration={seconds:60};
 const preview=await commands.preview(f.req,'hero','stances','form',applicationUse);
 if(fault==='stale')f.actor().name='Changed';
 if(fault==='lost-cost')pay.loseCost();if(fault==='lost-form')f.lose();
 const result=await commands.apply(f.req,'hero','composed','stances','form','strong',applicationUse,preview.token);
 assert.equal(result.phase,fault==='none'?'confirmed':fault==='lost-cost'?(cost==='1d2'?'partial':'uncertain'):fault==='lost-form'?'partial':fault==='unaffordable'&&cost==='1d2'?'unaffordable':'rejected-zero-write',JSON.stringify(result));
 assert.equal(pay.payments(),['none','lost-cost','lost-form'].includes(fault)?1:0);
 assert.equal(f.writes(),['none','lost-form'].includes(fault)?1:0);
 await commands.apply(f.req,'hero','composed','stances','form','strong',applicationUse,preview.token);
 assert.equal(pay.payments(),['none','lost-cost','lost-form'].includes(fault)?1:0);
}
{
 const f=runtime(),pay=applicationPayments(f,'stances','form','2'),commands=new FormCommands(new CommandJournal());
 (pay.item.system as any).uses.autoDestroy=true;
 const preview=await commands.preview(f.req,'hero','stances','form',applicationUse);
 assert.equal((await commands.apply(f.req,'hero','consumed-form','stances','form','strong',applicationUse,preview.token)).phase,'confirmed');
 assert.equal(f.actor().items!.some(row=>row._id==='stances'),false);assert.equal(f.writes(),1);
}
console.log('Composed forms: preflight, deterministic/random/deleted costs, stale source, partial replies and no replay PASS');
{
 const f=runtime(),commands=new FormCommands(new CommandJournal()),a=f.actor() as any;
 a.items=[{_id:'wizard',type:'class',system:{identifier:'wizard',levels:5,spellcasting:{progression:'full',ability:'int'}}},a.items.find((row:any)=>row._id==='stances')];
 a.system.abilities.int={value:16};a.system.spells={spell1:{value:4},spell2:{value:3},spell3:{value:2}};
 const spell=a.items[1];spell.type='spell';Object.assign(spell.system,{level:1,method:'spell',prepared:1,sourceClass:'wizard'});
 spell.system.activities.form.consumption={spellSlot:true,targets:[]};
 f.req.runtime.documents.patch=async(_type,_id,patch)=>{for(const [path,value]of Object.entries(patch)){const key=path.split('.')[2];a.system.spells[key].value=value;}return structuredClone(a);};
 const use={...applicationUse,slot:'spell2'},preview=await commands.preview(f.req,'hero','stances','form',use);
 assert.equal(preview.payment.issues.length,0,JSON.stringify(preview.payment.issues));
 assert.equal((await commands.apply(f.req,'hero','upcast-form','stances','form','strong',use,preview.token)).phase,'confirmed');
 assert.equal(a.system.spells.spell2.value,2);assert.equal(a.system.spells.spell1.value,4);
 assert.equal(a.effects[0].flags.dnd5e.scaling,1,'Form application retains the paid upcast');
 assert.equal(spell.flags,undefined,'Use scaling does not alter the source spell');
}
for(const extra of [{use:{...applicationUse,forged:'x'}},{use:{...applicationUse,cause:4}},{use:applicationUse,token:'unexpected'}]){
 const f=runtime();Object.assign(f.req,{method:'POST',json:async()=>({action:'preview',actorId:'hero',itemId:'stances',activityId:'form',...extra})});
 const response=await formRoutes.forms(f.req,{params:Promise.resolve({systemId:'dnd5e',route:['forms']})}) as {status:number};assert.equal(response.status,400);assert.equal(f.writes(),0);
}
console.log('Form composition retains paid level and rejects injected resource choices PASS');
for(const interruption of ['world','owner']){
 const f=runtime(),pay=applicationPayments(f,'stances','form'),commands=new FormCommands(new CommandJournal());
 const preview=await commands.preview(f.req,'hero','stances','form',applicationUse),update=f.req.runtime.documents.items.update;
 f.req.runtime.documents.items.update=async(...args)=>{const result=await update(...args);if(interruption==='owner')f.owner(false);else Object.assign(f.world().identity,{contextRevision:f.world().identity.contextRevision+1});return result;};
 const result=await commands.apply(f.req,'hero','interrupted-use','stances','form','strong',applicationUse,preview.token);
 assert.ok(['partial','uncertain'].includes(result.phase),'Scope loss can prevent cost readback or the next step; neither is successful');assert.equal(pay.payments(),1);assert.equal(f.writes(),0,'No form write after scope loss');
}


// Leaving a form is not another activation, even when its use pool is exhausted.
{
 const f=runtime(),pay=applicationPayments(f,'stances','form','2'),commands=new FormCommands(new CommandJournal());
 const entering=await commands.preview(f.req,'hero','stances','form',applicationUse);
 assert.equal((await commands.apply(f.req,'hero','enter-paid','stances','form','strong',applicationUse,entering.token)).phase,'confirmed');
 const leaving=await commands.preview(f.req,'hero','stances','form',applicationUse);
 assert.ok(leaving.payment.issues.length,'Activation is now unaffordable');
 assert.equal((await commands.apply(f.req,'hero','stale-exit','stances','form','',applicationUse,'stale')).phase,'rejected-zero-write');
 assert.equal(f.actor().effects!.length,1,'Stale removal cannot bypass source validation');
 const removed=await commands.apply(f.req,'hero','exit-paid','stances','form','',applicationUse,leaving.token);
 assert.equal(removed.phase,'confirmed');assert.equal(f.actor().effects!.length,0);
 assert.equal(pay.payments(),1,'Removing a form never pays again');assert.equal(f.writes(),2);
 await commands.apply(f.req,'hero','exit-paid','stances','form','',applicationUse,leaving.token);
 assert.equal(pay.payments(),1);assert.equal(f.writes(),2,'Removal replay is idempotent');
 const empty=await commands.preview(f.req,'hero','stances','form',applicationUse);
 assert.equal((await commands.apply(f.req,'hero','already-empty','stances','form','',applicationUse,empty.token)).phase,'confirmed');
 assert.equal(pay.payments(),1);assert.equal(f.writes(),2);
}
console.log('Paid forms: exhausted-pool removal is free, source-validated and idempotent PASS');
