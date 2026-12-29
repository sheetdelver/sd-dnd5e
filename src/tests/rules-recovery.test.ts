import assert from 'node:assert/strict';
import {recoverySummary} from '../rules/shared/resources';
import { planRecovery } from '../rules/shared/recovery';
import { RecoveryCommands } from '../server/commands/recovery';
import { CommandJournal } from '../server/commands/journal';
import { temporaryHpRuntime } from './fixtures/temporary-hp-runtime';
import { record } from '../rules/shared/source';
import { setProjectedValue } from '../rules/effects/project';
const source = { _id: 'hero', type: 'character', system: { abilities: { con: { value: 14 } }, attributes: { hp: { value: 4, max: 30, temp: 2, tempmax: 5 }, exhaustion: 2 }, spells: { spell1: { value: 0 }, pact: { value: 0 } } }, items: [
    { _id: 'fighter', name: 'Fighter', type: 'class', system: { identifier: 'fighter', levels: 3, hd: { denomination: 'd10', spent: 3 } } },
    { _id: 'warlock', name: 'Warlock', type: 'class', system: { identifier: 'warlock', levels: 2, hd: { denomination: 'd8', spent: 2 }, spellcasting: { progression: 'pact', ability: 'cha' } } },
    { _id: 'wind', name: 'Second Wind', type: 'feat', system: { uses: { max: '3', spent: 2, recovery: [{ period: 'sr', type: 'formula', formula: '1' }, { period: 'lr', type: 'recoverAll' }] } } },
    { _id: 'wand', name: 'Wand', type: 'equipment', system: { uses: { max: '7', spent: 4, recovery: [{ period: 'dawn', type: 'formula', formula: '1d6+1' }] } } },
] };
const before = JSON.stringify(source), options = { rulesVersion: 'modern' as const, manualDailyRecovery: true, restVariant: 'normal' as const };
const short = planRecovery(source, options, 'short', false);
assert.ok(short.changes.some(c => c.path === 'system.spells.pact.value' && c.after === 2));
assert.ok(short.changes.some(c => c.itemId === 'wind' && c.after === 1));
assert.ok(!short.changes.some(c => c.path.includes('.hp.') || c.path.includes('.hd.')));
const long = planRecovery(source, options, 'long', true);
assert.ok(long.changes.some(c => c.path === 'system.attributes.hp.value' && c.after === 30));
assert.ok(!long.changes.some(c => c.path === 'system.attributes.exhaustion'), 'A stale actor proxy is not exhaustion authority');
assert.ok(long.changes.filter(c => c.path === 'system.hd.spent').every(c => c.after === 0));
assert.equal(long.changes.find(c => c.itemId === 'wind')?.after, 0, 'Long-rest profile precedes short-rest formula');
assert.equal(long.rolls?.[0].formula, '1d6+1');
assert.equal(long.rolls?.[0].maximum, 7);
assert.equal(planRecovery(source, {...options, restVariant:'gritty'}, 'long', true).rolls?.[0].formula,'4d6+4','Seven-day recovery caps repeated dice by maximum/minimum recovery');
const legacy = planRecovery(source, { ...options, rulesVersion: 'legacy' }, 'long', false);
assert.equal(legacy.changes.find(c => c.itemId === 'fighter')?.after, 1, 'Half total HD, largest die first');
assert.ok(!legacy.changes.some(c => c.itemId === 'warlock'));
assert.equal(JSON.stringify(source), before);
const downed = structuredClone(source);
downed.system.attributes.hp.value = 0;
Object.assign(downed.system.attributes, { death: { success: 2, failure: 1 } });
assert.deepEqual(planRecovery(downed, options, 'long', false).changes.filter(c => c.path.includes('.death.')).map(c => c.after), [0, 0], 'Rest healing from zero clears death counters');
assert.ok(!planRecovery(downed, options, 'short', false).changes.some(c => c.path.includes('.death.')));
const enchanted = structuredClone(source);
(enchanted.items[3] as any).effects = [{_id:'timed',type:'enchantment',duration:{seconds:60},system:{changes:[{key:'system.magicalBonus',type:'add',phase:'initial',value:'1'}]}}];
assert.ok(planRecovery(enchanted,options,'long',false).changes.some(c=>c.path==='system.attributes.hp.value'), 'An unrelated timed item enchantment must not prevent HP recovery');

function runtime() {
    const f = temporaryHpRuntime(); Object.assign(f.actor(), structuredClone(source));
    let calls = 0, lose = false, rolls = 0, loseRoll = false, total = 4;
    f.req.runtime.rolls = {roll:async formula => {rolls++; if (loseRoll) throw Error('Lost roll acknowledgement'); return {formula,total};}};
    const write = async (target: Record<string, unknown>, patch: Record<string, unknown>) => {
        calls++; for (const [path, value] of Object.entries(patch)) {
            if(path.startsWith('system.activities.-='))delete record(record(target.system).activities)[path.slice('system.activities.-='.length)];
            else setProjectedValue(target, path, value);
        }
        if (lose) throw Error('Lost acknowledgement'); return structuredClone(target);
    };
    f.req.runtime.documents.patch = async (_type, _id, patch) => write(f.actor(), patch);
    f.req.runtime.documents.items = { update: async (_parent, id, patch) => write(record(f.actor().items!.find(item => item._id === id)), patch), create: async () => { throw Error('unexpected create'); }, delete: async (_parent,id) => {calls++;f.actor().items=f.actor().items!.filter(item=>item._id!==id);if(lose)throw Error('Lost deletion acknowledgement');} };
    f.req.runtime.documents.effects={create:async()=>{throw Error('unexpected create');},update:async(parent,id,patch)=>{const target=parent.type==='Actor'?record(f.actor()):record(f.actor().items!.find(item=>item._id===parent.id));return write(record((target.effects as any[]).find(effect=>effect._id===id)),patch);},delete:async (parent,id)=>{
        calls++;
        const target=parent.type==='Actor'?record(f.actor()):record(f.actor().items!.find(item=>item._id===parent.id));
        target.effects=(target.effects as any[]).filter(e=>e._id!==id);
        if(lose)throw Error('Lost expiry acknowledgement');
    }};
    return { ...f, calls: () => calls, rolls:() => rolls, total:(value:number) => {total = value;}, loseRoll:() => {loseRoll = true;}, lose: () => { lose = true; } };
}
{
    const f = runtime(), c = new RecoveryCommands(new CommandJournal());
    const preview = await c.preview(f.req, 'hero', 'long', true);
    assert.equal(preview.operationId, null); assert.equal(preview.phase, 'preview');
    assert.equal(f.calls(), 0); assert.equal(f.rolls(), 0, 'Opening rest neither writes nor rolls');
    const review = await c.review(f.req, 'hero', 'long', true);
    assert.deepEqual({...preview.preview,kind:'rest'}, review.preview);
    assert.equal(review.phase, 'reviewed'); assert.equal(f.calls(), 0);
    const done = await c.execute(f.req, 'hero', review.operationId!);
    assert.equal(done.phase, 'confirmed'); assert.equal(f.calls(), 5, 'Actor, three fixed recoveries and rolled wand recovery');
    assert.equal(done.preview.rolls?.[0].total, 4);
    assert.equal(record(record(f.actor().items!.find(item => item._id === 'wand')?.system).uses).spent, 0);
    await c.execute(f.req, 'hero', review.operationId!); assert.equal(f.calls(), 5, 'Duplicate does not replay');
    assert.equal(f.rolls(), 1, 'Duplicate does not reroll');
}
{
    const f = runtime(), c = new RecoveryCommands(new CommandJournal()), review = await c.review(f.req, 'hero', 'long', false);
    f.actor().name = 'External edit';
    assert.equal((await c.execute(f.req, 'hero', review.operationId!)).phase, 'rejected-zero-write'); assert.equal(f.calls(), 0);
}
{
    const f = runtime(), c = new RecoveryCommands(new CommandJournal()), review = await c.review(f.req, 'hero', 'long', false);
    f.lose(); assert.equal((await c.execute(f.req, 'hero', review.operationId!)).phase, 'uncertain');
    await c.execute(f.req, 'hero', review.operationId!); assert.equal(f.calls(), 1);
}
{
    const f = runtime(), c = new RecoveryCommands(new CommandJournal()); f.owner(false);
    await assert.rejects(c.preview(f.req, 'hero', 'long', false), /ownership/);
    await assert.rejects(c.review(f.req, 'hero', 'long', false), /ownership/); assert.equal(f.calls(), 0);
}
{
    const f = runtime(), c = new RecoveryCommands(new CommandJournal()), review = await c.review(f.req, 'hero', 'long', true);
    f.loseRoll();
    assert.equal((await c.execute(f.req, 'hero', review.operationId!)).phase, 'uncertain');
    await c.execute(f.req, 'hero', review.operationId!);
    assert.equal(f.rolls(), 1); assert.equal(f.calls(), 0, 'Lost roll is not retried and no recovery is guessed');
}
{
    const f = runtime(), c = new RecoveryCommands(new CommandJournal()), review = await c.review(f.req, 'hero', 'long', true);
    f.total(0);
    assert.equal((await c.execute(f.req, 'hero', review.operationId!)).phase, 'confirmed');
    assert.equal(f.calls(), 4, 'Zero recovery confirms without an empty item update');
}
console.log('Shared recovery: edition, pool order, calendar, rolled uses, ownership and replay protection PASS');

{
    const f=runtime(),c=new RecoveryCommands(new CommandJournal());
    const wand=record(f.actor().items!.find(item=>item._id==='wand'));
    record(wand.system).uses={max:'7',spent:4,autoDestroy:true,recovery:[{period:'lr',type:'loseAll'}]};
    const review=await c.review(f.req,'hero','long',false);
    assert.deepEqual(review.preview.deletions?.map(row=>row.itemId),['wand']);
    assert.ok(!review.preview.changes.some(row=>row.itemId==='wand'));
    assert.equal((await c.execute(f.req,'hero',review.operationId!)).phase,'confirmed');
    assert.ok(!f.actor().items!.some(item=>item._id==='wand'));
    const writes=f.calls();await c.execute(f.req,'hero',review.operationId!);assert.equal(f.calls(),writes);
}
{
    const f=runtime(),c=new RecoveryCommands(new CommandJournal());
    const wand=record(f.actor().items!.find(item=>item._id==='wand'));
    record(wand.system).uses={max:'7',spent:4,autoDestroy:true,recovery:[{period:'dawn',type:'formula',formula:'-1d6'},{period:'lr',type:'loseAll'}]};
    f.total(-4);
    const review=await c.review(f.req,'hero','long',true);
    assert.equal(review.preview.rolls?.[0].destroyOnDepletion,true);
    const done=await c.execute(f.req,'hero',review.operationId!);
    assert.equal(done.phase,'confirmed');assert.equal(done.preview.deletions?.[0].itemId,'wand');
    assert.ok(!f.actor().items!.some(item=>item._id==='wand'));
    assert.equal(f.rolls(),1);
}

{
 const f=runtime(), c=new RecoveryCommands(new CommandJournal());
 f.actor().effects=[{_id:'root',name:'Rest blessing',duration:{expiry:'shortRest'},flags:{dnd5e:{dependents:[{uuid:'Actor.hero.Item.wand.ActiveEffect.child'}]}},system:{changes:[]}}] as any;
 const wand=record(f.actor().items!.find(i=>i._id==='wand'));
 wand.effects=[{_id:'child',name:'Granted effect',flags:{dnd5e:{dependentOn:'Actor.hero.ActiveEffect.root'}}},
 {_id:'enchant',name:'Temporary enchantment',type:'enchantment',transfer:true,duration:{expiry:'shortRest'},system:{changes:[]}},
 {_id:'template',name:'Keep template',transfer:false,duration:{expiry:'shortRest'}}];
 const review=await c.review(f.req,'hero','short',false);
 assert.deepEqual(review.preview.effectDeletions?.map(r=>r.effectId),['child','root','enchant']);
 assert.equal((await c.execute(f.req,'hero',review.operationId!)).phase,'confirmed');
 assert.deepEqual((wand.effects as any[]).map(e=>e._id),['template']);
 assert.deepEqual(f.actor().effects,[]);
 const count=f.calls();await c.execute(f.req,'hero',review.operationId!);assert.equal(f.calls(),count);
}
{
 const f=runtime(),c=new RecoveryCommands(new CommandJournal());
 f.actor().effects=[{_id:'root',name:'Rest blessing',duration:{expiry:'longRest'},system:{changes:[]}}] as any;
 const review=await c.review(f.req,'hero','long',false);
 assert.ok(review.preview.effectDeletions?.length);
 // External dependents are kept with a precise exclusion, not partially expired.
 (f.actor().effects![0] as any).flags={dnd5e:{dependents:[{uuid:'Actor.other.ActiveEffect.child'}]}};
 const excluded=planRecovery(f.actor(),options,'long',false);
 assert.equal(excluded.effectDeletions?.length,0);
 assert.ok(excluded.exclusions.some(e=>e.includes('outside this character')));
 assert.equal((await c.execute(f.req,'hero',review.operationId!)).phase,'rejected-zero-write');
}
console.log('Rest expiry: reviewed native events, actor/item graphs, template preservation, conflicts and replay PASS');

{
 const f=runtime(),c=new RecoveryCommands(new CommandJournal());
 f.actor().effects=[{_id:'root',name:'Rest spell',duration:{expiry:'longRest'},system:{changes:[]}}] as any;
 const wand=record(f.actor().items!.find(i=>i._id==='wand'));
 record(wand.system).activities={keep:{name:'Keep'},granted:{name:'Granted action',flags:{dnd5e:{dependentOn:'Actor.hero.ActiveEffect.root'}}}};
 f.actor().items!.push({_id:'summoned',name:'Summoned weapon',type:'weapon',flags:{dnd5e:{dependentOn:'Actor.hero.ActiveEffect.root'}},system:{}} as any);
 f.actor().effects!.push({_id:'itemChild',name:'Item rider',flags:{dnd5e:{dependentOn:'Actor.hero.Item.summoned'}},system:{changes:[]}} as any);
 const review=await c.review(f.req,'hero','long',false);
 assert.deepEqual(review.preview.deletions?.map(row=>row.itemId),['summoned']);
 const ordered=review.preview.expiryOrder!.map(step=>step.summary);
 assert.ok(ordered.indexOf('Actor.hero.ActiveEffect.itemChild')<ordered.indexOf('summoned'),'Delete dependent effect before its parent item');
 assert.ok(ordered.indexOf('summoned')<ordered.indexOf('Actor.hero.ActiveEffect.root'),'Delete item before its root effect');
 assert.deepEqual(review.preview.activityDeletions?.map(row=>row.activityId),['granted']);
 assert.equal((await c.execute(f.req,'hero',review.operationId!)).phase,'confirmed');
 assert.deepEqual(Object.keys(record(record(wand.system).activities)),['keep']);
 assert.ok(!f.actor().items!.some(i=>i._id==='summoned'));
}

{
 const f=runtime(),c=new RecoveryCommands(new CommandJournal());
 f.actor().items=[];f.actor().system={} as any;
 f.actor().effects=[{_id:'root',name:'Rest spell',duration:{expiry:'shortRest'},system:{changes:[]}}] as any;
 const review=await c.review(f.req,'hero','short',false);
 f.lose();assert.equal((await c.execute(f.req,'hero',review.operationId!)).phase,'uncertain');
 await c.execute(f.req,'hero',review.operationId!);assert.equal(f.calls(),1,'Lost effect deletion acknowledgement is never replayed');
}

// Native6.1.2 prepares actor exhaustion from the canonical Condition effect;
// an SDK actor patch does not run native _preUpdate to supply originalExhaustion.
{
 const actor:any=structuredClone(source);
 actor.effects=[{_id:'dnd5eexhaustion0',name:'Exhaustion',type:'condition',statuses:['exhaustion'],system:{type:'exhaustion',level:2}}];
 actor.system.attributes.exhaustion=5;
 const original=JSON.stringify(actor);
 const plan=planRecovery(actor,{...options,disableExhaustion:false},'long',false);
 assert.ok(!plan.changes.some(row=>row.path==='system.attributes.exhaustion'));
 assert.deepEqual((plan as any).effectChanges?.map((row:any)=>[row.effectId,row.path,row.before,row.after]),[['dnd5eexhaustion0','system.level',2,1]]);
 assert.equal(JSON.stringify(actor),original);
}

{
 const f=runtime(),c=new RecoveryCommands(new CommandJournal());
 f.actor().effects=[{_id:'dnd5eexhaustion0',name:'Exhaustion',type:'condition',statuses:['exhaustion'],system:{type:'exhaustion',level:2}}] as any;
 // Use the real request context's known exhaustion automation setting.
 const review=await c.review(f.req,'hero','long',false);
 assert.equal(review.preview.effectChanges?.[0]?.after,1);
 const done=await c.execute(f.req,'hero',review.operationId!);
 assert.equal(done.phase,'confirmed');
 assert.equal(record(record(f.actor().effects![0]).system).level,1);
 assert.equal(record(record(f.actor().system).attributes).exhaustion,2,'Never patch the actor proxy');
 const calls=f.calls();await c.execute(f.req,'hero',review.operationId!);assert.equal(f.calls(),calls);
 const final=await c.review(f.req,'hero','long',false);
 assert.ok(final.preview.effectDeletions?.some(row=>row.effectId==='dnd5eexhaustion0'));
 assert.equal((await c.execute(f.req,'hero',final.operationId!)).phase,'confirmed');
 assert.equal(f.actor().effects!.length,0);
}
{
 const actor:any=structuredClone(source);
 actor.effects=[{_id:'dnd5eexhaustion0',name:'Exhaustion',type:'condition',statuses:['exhaustion'],system:{type:'exhaustion',level:1},flags:{dnd5e:{dependents:[{uuid:'Actor.other.ActiveEffect.external'}]}}}];
 const plan=planRecovery(actor,{...options,disableExhaustion:false},'long',false);
 assert.equal(plan.effectDeletions?.length,0);assert.match(plan.exclusions.join(' '),/outside this character/);
 actor.effects[0].system.level=2;
 actor.effects.push({_id:'blocked',statuses:['dehydration'],system:{changes:[]}});
 for(const status of ['dehydration','malnutrition']){
  actor.effects[1].statuses=[status];
  assert.equal(planRecovery(actor,{...options,disableExhaustion:false},'long',false).effectChanges?.length,0,status);
 }
 actor.effects[1].disabled=true;
 assert.equal(planRecovery(actor,{...options,disableExhaustion:false},'long',false).effectChanges?.length,1,'Disabled deprivation no longer blocks recovery');
 assert.equal(planRecovery(actor,{...options,disableExhaustion:false},'short',false).effectChanges?.length,0);
}
{
 const f=runtime(),c=new RecoveryCommands(new CommandJournal());
 f.actor().effects=[{_id:'dnd5eexhaustion0',name:'Exhaustion',type:'condition',statuses:['exhaustion'],system:{type:'exhaustion',level:2}}] as any;
 // Make only the condition need recovery to exercise its uncertain receipt.
 const first=await c.review(f.req,'hero','long',false);await c.execute(f.req,'hero',first.operationId!);
 record(record(f.actor().effects![0]).system).level=2;
 const review=await c.review(f.req,'hero','long',false),calls=f.calls();f.lose();
 assert.equal((await c.execute(f.req,'hero',review.operationId!)).phase,'uncertain');
 await c.execute(f.req,'hero',review.operationId!);assert.equal(f.calls(),calls+1);
}
console.log('Native condition exhaustion recovery: exact effect updates, removal, blocked dependencies and no replay PASS');

// The installed Overchannel feature clears its accumulated counter on a long
// rest. Inspection must describe the same native loseAll mode we already execute.
{
 const actor=structuredClone(source),item=actor.items[2];
 item.system.uses={max:'20',spent:15,recovery:[{period:'lr',type:'loseAll'}]};
 const before=JSON.stringify(actor),summary=recoverySummary(item.system.uses,{},{});
 assert.equal(summary.state,'source');assert.equal(summary.value,'Long rest: lose all uses');
 assert.equal(planRecovery(actor,options,'long',false).changes.find(c=>c.itemId===item._id&&c.path==='system.uses.spent')?.after,20);
 assert.equal(JSON.stringify(actor),before);
 assert.equal(recoverySummary({recovery:[{period:'lr',type:'unmapped'}]},{},{}).state,'pending');
}

// Player rest selections use the same durable class pools and per-die rules.
const restOptions={hitDice:[] as {classId:string;count:number}[],applyHealing:true,resetMaximum:false,onlyHitDice:false};
const replenish=(f:ReturnType<typeof runtime>)=>{
    for(const item of f.actor().items!.filter(item=>item.type==='class'))record(record(item.system).hd).spent=0;
};
{
    const f=runtime(),c=new RecoveryCommands(new CommandJournal());replenish(f);
    const options={...restOptions,hitDice:[{classId:'fighter',count:2},{classId:'warlock',count:1}]};
    const preview=await c.preview(f.req,'hero','short',false,options);
    assert.equal(preview.preview.rest?.pools[0].formula,'1d10+2');
    assert.equal(preview.preview.rest?.rolls.length,3);
    assert.ok(preview.preview.rest?.rolls.every(row=>row.formula.includes('+(2)')),'Constitution applies to every die');
    assert.equal(f.rolls(),0);assert.equal(f.calls(),0);
    const review=await c.review(f.req,'hero','short',false,options),done=await c.execute(f.req,'hero',review.operationId!);
    assert.equal(done.phase,'confirmed');assert.equal(f.rolls(),3);
    assert.equal(record(record(f.actor().system).attributes).hp && record(record(record(f.actor().system).attributes).hp).value,16);
    assert.equal(record(record(f.actor().items![0].system).hd).spent,2);
    assert.equal(record(record(f.actor().items![1].system).hd).spent,1);
    await c.execute(f.req,'hero',review.operationId!);assert.equal(f.rolls(),3,'Duplicate submit never rerolls');
    const next=await c.preview(f.req,'hero','short',false,restOptions);
    assert.equal(next.preview.rest?.pools[0].available,1);
    assert.equal(next.preview.rest?.pools[1].available,1);
    const windBefore=record(record(f.actor().items![2].system).uses).spent;
    const extra=await c.review(f.req,'hero','short',false,{...restOptions,hitDice:[{classId:'fighter',count:1}],onlyHitDice:true});
    assert.equal((await c.execute(f.req,'hero',extra.operationId!)).phase,'confirmed');
    assert.equal(record(record(f.actor().items![2].system).uses).spent,windBefore,'Rolling another die does not recover class resources twice');
    assert.equal((await c.preview(f.req,'hero','short',false,restOptions)).preview.rest?.pools[0].available,0);
    await assert.rejects(c.review(f.req,'hero','short',false,{...restOptions,hitDice:[{classId:'fighter',count:1}]}),/no longer available/);
    const long=await c.review(f.req,'hero','long',false,{...restOptions,resetMaximum:true});
    assert.equal((await c.execute(f.req,'hero',long.operationId!)).phase,'confirmed');
    const restored=await c.preview(f.req,'hero','short',false,restOptions);
    assert.deepEqual(restored.preview.rest?.pools.map(row=>row.available),[3,2],'Modern long rest restores the short-rest pools');
}
{
    const f=runtime(),c=new RecoveryCommands(new CommandJournal());replenish(f);
    const review=await c.review(f.req,'hero','short',false,{...restOptions,applyHealing:false,hitDice:[{classId:'fighter',count:2}]});
    assert.equal((await c.execute(f.req,'hero',review.operationId!)).phase,'confirmed');
    assert.equal(record(record(record(f.actor().system).attributes).hp).value,4,'Manual application leaves HP unchanged');
    assert.equal(record(record(f.actor().items![0].system).hd).spent,2);assert.equal(f.rolls(),2);
}
{
    const f=runtime(),c=new RecoveryCommands(new CommandJournal());replenish(f);
    record(record(record(f.actor().system).attributes).hp).value=34;
    const preview=await c.preview(f.req,'hero','short',false,restOptions);
    assert.equal(preview.preview.rest?.maximumAdjustment,5);assert.equal(preview.preview.rest?.canResetMaximum,true);
    const review=await c.review(f.req,'hero','short',false,{...restOptions,resetMaximum:true,onlyHitDice:true,hitDice:[{classId:'fighter',count:1}]});
    assert.equal((await c.execute(f.req,'hero',review.operationId!)).phase,'confirmed');
    assert.equal(record(record(record(f.actor().system).attributes).hp).value,30);
    assert.equal(record(record(record(f.actor().system).attributes).hp).tempmax,0);
    assert.equal(record(record(f.actor().items![0].system).hd).spent,1);
}
{
    const f=runtime(),c=new RecoveryCommands(new CommandJournal());replenish(f);f.total(30);
    const review=await c.review(f.req,'hero','short',false,{...restOptions,hitDice:[{classId:'fighter',count:2}]});
    assert.equal((await c.execute(f.req,'hero',review.operationId!)).phase,'confirmed');
    assert.equal(record(record(record(f.actor().system).attributes).hp).value,35,'Batch healing caps cumulatively at the effective maximum');
}
{
    const f=runtime(),c=new RecoveryCommands(new CommandJournal());
    (f.world().settings as any)['dnd5e.rulesVersion']={status:'world',value:'legacy'};
    const review=await c.review(f.req,'hero','long',false,{...restOptions,resetMaximum:false});
    assert.equal((await c.execute(f.req,'hero',review.operationId!)).phase,'confirmed');
    assert.deepEqual((await c.preview(f.req,'hero','short',false,restOptions)).preview.rest?.pools.map(row=>row.available),[2,0],'Legacy long rest restores half the total dice');
    assert.equal(record(record(record(f.actor().system).attributes).hp).tempmax,5);
    assert.equal(record(record(record(f.actor().system).attributes).hp).value,35,'Keeping an adjustment preserves effective maximum on long rest');
}
{
    const f=runtime(),c=new RecoveryCommands(new CommandJournal());replenish(f);
    assert.equal((await c.preview(f.req,'hero','short',false,restOptions)).preview.rest?.canRecoverDaily,true);
    (f.world().settings as any)['dnd5e.calendarConfig']={status:'world',value:{enabled:true,dailyRecovery:'calendar'}};
    assert.equal((await c.preview(f.req,'hero','short',false,restOptions)).preview.rest?.canRecoverDaily,false);
    for(const options of [{...restOptions,hitDice:[{classId:'fighter',count:-1}]},{...restOptions,hitDice:[{classId:'fighter',count:1},{classId:'fighter',count:1}]},{...restOptions,formula:'100d20'},{...restOptions,hitDice:[{classId:'fighter',count:41}]}])
        await assert.rejects(c.review(f.req,'hero','short',false,options));
    await assert.rejects(c.review(f.req,'hero','long',false,{...restOptions,hitDice:[{classId:'fighter',count:1}]}));
    assert.equal(f.calls(),0);assert.equal(f.rolls(),0);
}
{
    const f=runtime(),c=new RecoveryCommands(new CommandJournal());replenish(f);
    const review=await c.review(f.req,'hero','short',false,{...restOptions,hitDice:[{classId:'fighter',count:2}]});
    f.loseRoll();assert.equal((await c.execute(f.req,'hero',review.operationId!)).phase,'uncertain');
    await c.execute(f.req,'hero',review.operationId!);assert.equal(f.rolls(),1);assert.equal(f.calls(),0,'A lost Hit Die roll is not replayed');
}
console.log('Rest selections: cumulative/multiclass dice, manual healing, HP caps/reset, daily context and edition-aware long recovery PASS');
