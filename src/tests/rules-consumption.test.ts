import {additionalDamageUse} from '../rules/shared/quick-cast';
import repeatSources from './fixtures/repeat-damage-2024.json';
import smiteSource from './fixtures/divine-smite-2024.json';
import activityLimitNative from '../../docs/audits/evidence/2026-12-01-activity-scaling-limits.json';
import activityCostNative from '../../docs/audits/evidence/2026-12-01-activity-cost-context.json';
import assert from 'node:assert/strict';
import { simpleSlotCast, simpleLimitedUse, simpleSpellConsumption } from '../rules/shared/quick-cast';
import scrollNative from '../../docs/audits/evidence/2026-12-01-fixed-scroll.json';
import presetNative from '../../docs/audits/evidence/2026-12-01-preset-scaling.json';
import restorationNative from '../../docs/audits/evidence/2026-12-01-resource-restoration.json';
import { evaluateCharacter, prepareCharacterContext } from '../rules/evaluate';
import { planConsumption, consumptionDescriptor, scaledConsumptionValue } from '../rules/activities/consumption';
import { ConsumptionCommands } from '../server/commands/consumption';
import { consumptionRoutes } from '../server/routes/consumption';
import { CommandJournal } from '../server/commands/journal';
import { temporaryHpRuntime } from './fixtures/temporary-hp-runtime';
import { record } from '../rules/shared/source';

// Inspection and spending must agree that bounded rolled costs are supported;
// an unrolled formula is not an unavailable rule or a fabricated zero cost.
{
 const actor:any={_id:'hero',type:'character',system:{abilities:{str:{value:16}}},items:[
  {_id:'bag',name:'Bag',type:'equipment',system:{uses:{max:'20',spent:15},activities:{refill:{type:'utility',
   consumption:{spellSlot:false,targets:[{type:'itemUses',value:'-3d4'}]}}}}},
 ]};
 const before=structuredClone(actor),prepared=prepareCharacterContext(actor);
 const model=evaluateCharacter(actor),row=model.groups.find(g=>g.id==='activities')!.sections.find(s=>s.itemId==='bag')!;
 const cost=row.cells.find(c=>c.id==='cost-0')!;
 assert.equal(cost.state,'source');assert.equal(cost.label,'Resource change');
 assert.equal(cost.value,'-3d4 use(s): Bag');assert.match(cost.note!,/roll.*review/i);
 const plan=planConsumption(prepared.context,prepared.sourceContext,'bag','refill','');
 assert.deepEqual(plan.issues,[]);assert.equal(plan.rolls[0].formula,'-3d4');
 assert.deepEqual(actor,before);
 actor.items[0].system.activities.refill.consumption.targets[0].value='@unknown';
 const unresolved=evaluateCharacter(actor).groups.find(g=>g.id==='activities')!.sections[0].cells.find(c=>c.id==='cost-0')!;
 assert.equal(unresolved.state,'pending');assert.equal(unresolved.value,null);
}
import { setProjectedValue } from '../rules/effects/project';

const source: any = { _id: 'hero', type: 'character', system: {
    abilities: { int: { value: 16 }, cha: { value: 14 } }, attributes: { hp: { value: 20, max: 20 } },
    currency: { gp: 5 }, spells: { spell1: { value: 4 }, spell2: { value: 2 }, pact: { value: 2 } },
}, items: [
    { _id: 'wizard', name: 'Wizard', type: 'class', system: { identifier: 'wizard', levels: 3, hd: { denomination: 'd6', spent: 1 }, spellcasting: { progression: 'full', ability: 'int' } } },
    { _id: 'warlock', name: 'Warlock', type: 'class', system: { identifier: 'warlock', levels: 3, hd: { denomination: 'd8', spent: 0 }, spellcasting: { progression: 'pact', ability: 'cha' } } },
    { _id: 'power', name: 'Power', type: 'feat', system: { identifier: 'power', uses: { max: '4', spent: 1, recovery: [{period:'sr'}] } } },
    { _id: 'gem', name: 'Gem', type: 'loot', system: { identifier: 'gem', quantity: 1, uses: { autoDestroy: true } } },
    { _id: 'spell', name: 'Test spell', type: 'spell', system: { level: 1, method: 'spell', sourceItem: 'class:wizard', activities: {
        cast: { type: 'save', consumption: { spellSlot: true, targets: [{type:'itemUses',target:'feat:power',value:'1'}, {type:'itemUses',target:'power',value:'1'}] } },
    } } },
] };
function plan(actor = source, slot = 'pact', id = 'spell') {
    const p = prepareCharacterContext(actor, {rulesVersion:'modern'});
    return planConsumption(p.context, p.sourceContext, id, 'cast', slot, p.actorIssues);
}
// Direct Cast may skip a second confirmation only for one exact slot decrement.
{
    const actor=structuredClone(source);actor.items[4].system.activities.cast.consumption.targets=[];
    for (const slot of ['spell1','spell2','pact']) assert.equal(simpleSlotCast(plan(actor,slot)),true);
    assert.equal(simpleSlotCast(plan()),false,'Additional uses require review');
    const simple=plan(actor,'spell1');
    assert.equal(simpleSlotCast({...simple,rolls:[{key:'cost',formula:'1d4',label:'Cost'}]}),false);
    assert.equal(simpleSlotCast({...simple,deletions:[{itemId:'gem',label:'Gem'}]}),false);
    assert.equal(simpleSlotCast({...simple,issues:['Unavailable']}),false);
    assert.equal(simpleSlotCast({...simple,changes:[{...simple.changes[0],after:0}]}),false);
    actor.system.spells.spell1.value=0;
    assert.equal(simpleSlotCast(plan(actor,'spell1')),false,'Exhausted slots cannot be spent');
}
// Row shortcuts follow evaluated costs, not the spell name or granting class.
{
    const actor=structuredClone(source), spell=actor.items[4];
    const quick=()=>evaluateCharacter(actor,{rulesVersion:'modern'}).groups.find(group=>group.id==='spells')!.sections.find(section=>section.itemId==='spell')!.related!.find(action=>action.consumption)!.consumption!.quick!;
    spell.system.activities.cast.consumption.targets=[];
    assert.deepEqual(quick(),{label:'Cast',slot:'spell1',available:true});
    actor.system.spells.spell1.value=0;
    assert.equal(quick().available,false,'Higher slots and pact slots do not replace the exhausted base pool');
    assert.equal(quick().slot,'spell1');
    spell.system.method='pact';
    assert.deepEqual(quick(),{label:'Cast',slot:'pact',available:true});
    actor.system.spells.pact.value=0;assert.equal(quick().available,false);
    spell.system.method='spell';spell.system.sourceItem='feat:power';
    spell.name='Cure Wounds';
    spell.system.activities.cast.consumption={spellSlot:false,targets:[{type:'itemUses',target:'power',value:'1'}]};
    actor.items[2].system.uses={max:'1',spent:0,recovery:[{period:'lr'}]};
    assert.deepEqual(quick(),{label:'Use',slot:'',available:true});
    const free=plan(actor,'');
    assert.deepEqual(free.changes.map(c=>[c.itemId,c.path,c.after]),[['power','system.uses.spent',1]]);
    assert.equal(simpleLimitedUse(free),true);assert.equal(simpleSpellConsumption(free),true);
    assert.equal(simpleLimitedUse({...free,rolls:[{key:'cost',label:'Cost',formula:'1d4'}]}),false);
    assert.equal(simpleLimitedUse({...free,deletions:[{itemId:'power',label:'Remove'}]}),false);
    assert.equal(simpleLimitedUse({...free,changes:[{...free.changes[0],after:2}]}),false);
    actor.items[2].system.uses.spent=1;
    assert.equal(quick().available,false);assert.equal(quick().label,'Use');
    assert.deepEqual(plan(actor,'').changes,[],'Depleted grant cannot fall back to any slot');
    actor.items[2].system.uses.spent=0;
    spell.system.activities.cast.consumption={spellSlot:true,targets:[]};
    assert.equal(quick().label,'Cast');assert.equal(quick().available,false,'Feat origin does not override explicit slot consumption');
    actor.system.spells.spell1.value=1;
    assert.equal(quick().available,true);
    assert.deepEqual(plan(actor,'spell1').changes.map(c=>[c.itemId,c.path,c.after]),[[null,'system.spells.spell1.value',0]]);
    spell.system.activities.cast.consumption={spellSlot:false,targets:[{type:'activityUses',value:'1'}]};
    spell.system.activities.cast.uses={max:'1',spent:0,recovery:[{period:'lr'}]};
    assert.equal(simpleLimitedUse(plan(actor,'')),true);
    spell.system.activities.cast.uses.spent=1;assert.equal(quick().available,false);
}
const before = JSON.stringify(source), combined = plan();
assert.deepEqual(combined.issues, []);
assert.equal(combined.changes.find(c=>c.itemId==='power')?.after, 3, 'Two costs aggregate against one pool');
assert.equal(combined.changes.find(c=>c.path==='system.spells.pact.value')?.after, 1);
assert.equal(JSON.stringify(source), before, 'Preparation and review preserve source');
{
    const s=structuredClone(source);s.items[2].system.uses.spent=3;
    assert.deepEqual(plan(s).changes, [], 'Insufficient linked uses must also prevent slot spending');
    const p=prepareCharacterContext(source,{}), spell=p.context.owned[4];
    assert.equal(consumptionDescriptor(p.context,spell,record(record(record(spell.system).activities).cast),'cast')?.slots.length,3);
}
{
    const s=structuredClone(source);s.items[4].system.activities.cast.consumption.targets=[
        {type:'material',target:'gem',value:'1'}, {type:'hitDice',target:'smallest',value:'3'}, {type:'attribute',target:'currency.gp',value:'2'},
    ];
    const p=plan(s,'spell1');assert.deepEqual(p.issues,[]);
    assert.equal(p.changes.find(c=>c.itemId==='wizard')?.after,3);
    assert.equal(p.changes.find(c=>c.itemId==='warlock')?.after,1);
    assert.equal(p.changes.find(c=>c.path==='system.currency.gp')?.after,3);
    assert.deepEqual(p.deletions?.map(d=>d.itemId),['gem']);
}
{
    const s=structuredClone(source);s.items[2].system.quantity=2;s.items[2].system.uses={max:'1',spent:0,autoDestroy:true};
    s.items[4].system.activities.cast.consumption.targets=[{type:'itemUses',target:'power',value:'1'}];
    assert.equal(plan(s).changes.find(c=>c.path==='system.quantity')?.after,1);
    s.items[2].system.quantity=1;
    assert.deepEqual(plan(s).deletions?.map(d=>d.itemId),['power']);
    s.items[4].system.activities.cast.consumption.targets.push({type:'itemUses',target:'power',value:'1'});
    assert.deepEqual(plan(s).deletions,[], 'Cannot spend two copies of a single depleted item');
}
{
    const s=structuredClone(source);s.items[2].system.levels=4;s.items[2].system.uses.max='@item.levels';
    assert.deepEqual(plan(s).issues,[], 'Linked pool maximum uses the linked item context');
    for(const period of ['turn','turnStart','turnEnd','@scale.missing.period']) {
        s.items[2].system.uses.recovery=[{period}];assert.equal(plan(s).changes.length,0);
    }
    s.items[2].system.uses.recovery=[{period:'initiative'}];assert.deepEqual(plan(s).issues,[], 'Initiative recovery is not combat-only');
}
{
    const s=structuredClone(source);s.items[4].system.activities.cast.consumption.targets[0].scaling={mode:'amount'};
    assert.deepEqual(plan(s).issues,[]);
    assert.equal(plan(s).changes.find(c=>c.itemId==='power')?.after,4,'Upcast increases the first cost to two, then adds the second cost');
    assert.deepEqual(plan(s,'spell1').issues,[]);
    s.items[4].system.activities.cast.consumption.targets[0].value='1d4';assert.equal(plan(s,'spell1').rolls[0].formula,'1d4');
    s.items[4].system.activities.cast.consumption.targets=[];s.items[4].system.method='';
    assert.equal(plan(s,'').changes.length,0,'Empty native casting method does not invent slot spending');
    s.items[4].system.method='custom';assert.ok(plan(s,'').issues.some(i=>i.includes('method')));
}
// Native alters each numeric term, not an arbitrary expression's final value.
assert.equal(scaledConsumptionValue('2+3','',2,{}),9);
assert.equal(scaledConsumptionValue('2-1','',2,{}),1);
assert.equal(scaledConsumptionValue('0','',2,{}),0);
assert.equal(scaledConsumptionValue('2','@prof+1',2,{prof:3}),10);
assert.equal(scaledConsumptionValue('2','2*3',2,{}),26);
assert.equal(scaledConsumptionValue('2*3','',2,{}),20);
assert.equal(scaledConsumptionValue('1d4','',2,{}),null);
{
    const s=structuredClone(source);
    s.items[4].system.activities.cast.consumption={spellSlot:true,targets:[{type:'spellSlots',target:'1',value:'1',scaling:{mode:'level'}}]};
    const p=plan(s);assert.deepEqual(p.issues,[]);
    assert.equal(p.changes.find(c=>c.path==='system.spells.spell2.value')?.after,1,'Configured slot target scales independently of amount');
    assert.equal(p.changes.find(c=>c.path==='system.spells.pact.value')?.after,1);
    s.items[4].system.activities.cast.consumption.targets[0]={type:'itemUses',target:'power',value:'1',scaling:{mode:'amount',formula:'@prof'}};
    assert.deepEqual(plan(s).changes,[],'Scaled affordability is checked before either pool is spent');
}
function runtime() {
    const f=temporaryHpRuntime();Object.assign(f.actor(),structuredClone(source));let calls=0,loseAt=0;
    const write=async(target:Record<string,unknown>,patch:Record<string,unknown>)=>{
        calls++;for(const[path,value]of Object.entries(patch))setProjectedValue(target,path,value);
        if(calls===loseAt)throw Error('Lost acknowledgement');return structuredClone(target);
    };
    f.req.runtime.documents.patch=async(_type,_id,patch)=>write(f.actor(),patch);
    f.req.runtime.documents.items={update:async(_parent,id,patch)=>write(record(f.actor().items!.find(i=>i._id===id)),patch),
        create:async()=>{throw Error('Unexpected create');},delete:async(_parent,id)=>{calls++;f.actor().items=f.actor().items!.filter(i=>i._id!==id);if(calls===loseAt)throw Error('Lost delete acknowledgement');}};
    return {...f,calls:()=>calls,lose:(at:number)=>{loseAt=at;}};
}
// Native Bardic Inspiration and Magical Cunning recover counters through signed costs.
{
 const s=structuredClone(source);s.items[2].system.uses.spent=3;
 s.items[2].system.activities={cast:{type:'utility',consumption:{targets:[{type:'itemUses',value:'min(0, @item.uses.value - 2)'}]}}};
 const before=JSON.stringify(s),p=plan(s,'','power');
 assert.deepEqual(p.issues,[]);
 assert.equal(p.changes[0].after,2,'One remaining use recovers to two (spent3 becomes2 of max4)');
 assert.equal(JSON.stringify(s),before);
 s.items[2].system.activities.cast.consumption.targets[0].value='-20';
 assert.equal(plan(s,'','power').changes[0].after,0,'Native uses.spent floors recovery at zero');
 s.items[2].system.activities.cast.consumption.targets=[{type:'material',target:'gem',value:'-1'}];
 assert.deepEqual(plan(s,'','power').issues,[]);
 assert.equal(plan(s,'','power').changes[0]?.after,2,'Negative material cost adds to the exact existing stack');
}
{
 const f=runtime(),s=f.actor() as any,c=new ConsumptionCommands(new CommandJournal());
 s.system.spells.pact.value=0;s.system.spells.pact.max=999;
 s.items[2].system.activities={cast:{type:'utility',consumption:{targets:[
  {type:'itemUses',value:'1'},{type:'attribute',target:'spells.pact.value',value:'-ceil(@spells.pact.max / 2)'},
 ]}}};
 const review=await c.review(f.req,'hero','power','cast','');
 assert.equal(review.phase,'reviewed');
 assert.equal(review.preview.changes.find(row=>row.path==='system.spells.pact.value')?.after,1,'Uses class-derived pact maximum2, never persisted999');
 assert.equal((await c.execute(f.req,'hero',review.operationId!)).phase,'confirmed');
 assert.equal(s.system.spells.pact.value,1);assert.equal(s.items[2].system.uses.spent,2);
 const calls=f.calls();await c.execute(f.req,'hero',review.operationId!);assert.equal(f.calls(),calls,'Recovery cannot replay');
 s.items[2].system.uses.spent=4;
 const rejected=await c.review(f.req,'hero','power','cast','');
 assert.equal(rejected.phase,'unavailable');assert.deepEqual(rejected.preview.changes,[],'Unpayable feature cost also prevents its recovery');
}
{
    const f=runtime(),c=new ConsumptionCommands(new CommandJournal()),r=await c.review(f.req,'hero','spell','cast','pact');
    assert.equal(r.phase,'reviewed');assert.equal(f.calls(),0);
    assert.equal((await c.execute(f.req,'hero',r.operationId!)).phase,'confirmed');assert.equal(f.calls(),2);
    await c.execute(f.req,'hero',r.operationId!);assert.equal(f.calls(),2,'Confirmed operation never replays');
}
{
    const f=runtime(),c=new ConsumptionCommands(new CommandJournal()),r=await c.review(f.req,'hero','spell','cast','pact');
    f.actor().name='External edit';assert.equal((await c.execute(f.req,'hero',r.operationId!)).phase,'rejected-zero-write');assert.equal(f.calls(),0);
    f.owner(false);await assert.rejects(c.review(f.req,'hero','spell','cast','pact'),/ownership/);
}
{
    const f=runtime(),c=new ConsumptionCommands(new CommandJournal());
    (f.actor().items![4].system as any).activities.cast.consumption.targets=[{type:'material',target:'gem',value:'1'}];
    const r=await c.review(f.req,'hero','spell','cast','spell1');f.lose(2);
    const done=await c.execute(f.req,'hero',r.operationId!);assert.equal(done.phase,'partial');assert.equal(f.calls(),2);
    assert.ok(!f.actor().items!.some(i=>i._id==='gem'),'Deletion happened, acknowledgement was lost');
    await c.execute(f.req,'hero',r.operationId!);assert.equal(f.calls(),2,'Uncertain deletion never replays');
}
{
    const f=runtime(),c=new ConsumptionCommands(new CommandJournal());
    (f.actor().items![4].system as any).activities.cast.consumption.targets=[{type:'material',target:'gem',value:'1'}];
    const r=await c.review(f.req,'hero','spell','cast','spell1');
    assert.equal((await c.execute(f.req,'hero',r.operationId!)).phase,'confirmed','Void SDK deletion requires matching readback');
}
{
    const f=runtime();Object.assign(f.req,{method:'POST',json:async()=>({action:'review',actorId:'hero',itemId:'spell',activityId:'cast',slot:'pact',patch:{}})});
    const response = await consumptionRoutes.consumption(f.req,{params:Promise.resolve({systemId:'dnd5e',route:['consumption']})}) as {status:number};
    assert.equal(response.status,400);assert.equal(f.calls(),0);
}
{
    const f=runtime(),journal=new CommandJournal(),c=new ConsumptionCommands(journal);
    let reviews=0;const review=journal.review.bind(journal);journal.review=async(...args)=>{reviews++;return review(...args);};
    const preview=await c.preview(f.req,'hero','spell','cast','pact');
    assert.equal(preview.operationId,null);assert.equal(preview.phase,'preview');assert.equal(reviews,0);assert.equal(f.calls(),0);
    const prepared=await c.review(f.req,'hero','spell','cast','pact');
    assert.deepEqual(preview.preview.changes,prepared.preview.changes);assert.equal(reviews,1);
    f.owner(false);await assert.rejects(c.preview(f.req,'hero','spell','cast','pact'),/ownership/);
}
console.log('Shared consumption: combined costs, slots, linked resources, depletion, ownership, stale reviews and replay protection PASS');

// Random costs are rolled once, then the combined bill is checked before any write.
for(const total of [2,4]){
    const f=runtime(),c=new ConsumptionCommands(new CommandJournal());let rolls=0;
    (f.actor().items![4].system as any).activities.cast.consumption.targets[0].value='1d4';
    f.req.runtime.rolls={roll:async(formula:string)=>{rolls++;return {formula,total};}} as any;
    const review=await c.review(f.req,'hero','spell','cast','pact');
    assert.equal(review.phase,'reviewed');assert.equal(review.preview.rolls.length,1);assert.equal(rolls,0);
    const done=await c.execute(f.req,'hero',review.operationId!);
    assert.equal(done.phase,total===2?'confirmed':'unaffordable');
    assert.equal(f.calls(),total===2?2:0,'Unaffordable combined bill spends neither a slot nor known costs');
    assert.equal(done.preview.rolls[0].total,total);
    if(total===2)assert.equal(done.preview.changes.find(row=>row.itemId==='power')?.after,4);
    await c.execute(f.req,'hero',review.operationId!);assert.equal(rolls,1);
}
{
    const f=runtime(),c=new ConsumptionCommands(new CommandJournal());let rolls=0;
    (f.actor().items![4].system as any).activities.cast.consumption.targets[0].value='1d4';
    f.req.runtime.rolls={roll:async()=>{rolls++;throw Error('Lost roll acknowledgement');}} as any;
    const review=await c.review(f.req,'hero','spell','cast','pact');
    assert.equal((await c.execute(f.req,'hero',review.operationId!)).phase,'uncertain');
    await c.execute(f.req,'hero',review.operationId!);assert.equal(rolls,1);assert.equal(f.calls(),0);
}
{
    const f=runtime(),c=new ConsumptionCommands(new CommandJournal());
    (f.actor().items![4].system as any).activities.cast.consumption.targets[0].value='1d4';
    f.req.runtime.rolls={roll:async(formula:string)=>{f.actor().name='Changed during dice roll';return {formula,total:1};}} as any;
    const review=await c.review(f.req,'hero','spell','cast','pact');
    assert.equal((await c.execute(f.req,'hero',review.operationId!)).phase,'partial');assert.equal(f.calls(),0);
}
console.log('Random costs: one roll, aggregate affordability, no partial bill, stale-source and unknown-roll fences PASS');

// Native6.1.2 Scaling / ActivityUsageDialog, using the local Lay on Hands shape:
// class5 =>25 points; spent3 =>22 selectable points, not22 extra points.
{
    const {evaluateCharacter} = await import('../rules/evaluate');
    const {findFormulaRoll, formulaRoll} = await import('../rules/activities/formulas');
    const actor: any = {_id:'hero',type:'character',system:{},items:[
        {_id:'paladin',type:'class',system:{identifier:'paladin',levels:5}},
        {_id:'pool',name:'Healing pool',type:'feat',system:{uses:{max:'5 * @classes.paladin.levels',spent:3},activities:{
            heal:{type:'heal',consumption:{scaling:{allowed:true,max:'5 * @classes.paladin.levels - @item.uses.spent'},targets:[{type:'itemUses',value:'1',scaling:{mode:'amount'}}]},
                healing:{custom:{enabled:true,formula:'@scaling'},types:['healing']}},
        }}},
    ]};
    const options = {criticalMultiplyNumeric:false, powerfulCritical:false};
    const prep = () => prepareCharacterContext(actor,options);
    const spend = (amount:string) => {const p=prep();return planConsumption(p.context,p.sourceContext,'pool','heal','',p.actorIssues,'',{},'',amount);};
    const original = JSON.stringify(actor), p = prep();
    const activity=record(record(record(p.context.owned[1].system).activities).heal);
    assert.equal(consumptionDescriptor(p.context,p.context.owned[1],activity,'heal')?.scaling?.values.at(-1),22);
    const healing=findFormulaRoll(evaluateCharacter(actor,options),'activity:pool:heal:damage-0')!;
    assert.equal(formulaRoll(healing), '1'); assert.equal(formulaRoll(healing,{scaling:'7'}),'7');
    assert.equal(formulaRoll(healing,{scaling:'23'}),null);
    assert.equal(spend('7').changes[0].after,10); assert.equal(spend('22').changes[0].after,25);
    for(const amount of ['0','23','1.5','-1','01']){assert.ok(spend(amount).issues.length);assert.deepEqual(spend(amount).changes,[]);}
    assert.equal(JSON.stringify(actor),original);
    actor.items[1].system.activities.heal.consumption.scaling.max='@item.uses.value';
    assert.equal(consumptionDescriptor(prep().context,prep().context.owned[1],actor.items[1].system.activities.heal,'heal')?.scaling?.values.at(-1),22,'Legacy Lay on Hands uses remaining pool');
    actor.items[1].system.activities.heal.consumption.scaling.max='floor(@item.uses.value / 5)';
    assert.equal(consumptionDescriptor(prep().context,prep().context.owned[1],actor.items[1].system.activities.heal,'heal')?.scaling?.values.at(-1),4,'Legacy curing costs five pool points');
    actor.items[1].system.activities.heal.consumption.scaling.max='@item.uses.value';
    actor.items[1].system.uses.spent=25;
    assert.ok(spend('1').issues.length);assert.deepEqual(spend('1').changes,[]);
    actor.items[1].system.uses.spent=3;
    actor.items[1].system.activities.heal.consumption.scaling.max='@missing';
    assert.ok(spend('').issues.length);assert.equal(findFormulaRoll(evaluateCharacter(actor,options),'activity:pool:heal:damage-0'),undefined);
    actor.items[1].system.activities.heal.consumption.scaling.max='22';
    actor.items[1].system.activities.heal.type='attack';
    actor.items[1].system.activities.heal.attack={type:{classification:'weapon',value:'melee'},ability:'str'};
    actor.system.abilities={str:{value:10}};
    actor.items[1].system.activities.heal.damage={parts:[{number:1,denomination:6,scaling:{mode:'whole',number:1}}]};
    const attack=findFormulaRoll(evaluateCharacter(actor,options),'activity:pool:heal:damage-0')!;
    assert.equal(formulaRoll(attack,{scaling:'3'}),'3d6');
    assert.equal(formulaRoll(attack,{scaling:'3',damageMode:'critical'}),'6d6');
    actor.items[1].system.activities.heal.type='utility';actor.items[1].system.activities.heal.roll={formula:'@scaling + @scaling.increase'};
    const utility=findFormulaRoll(evaluateCharacter(actor,options),'activity:pool:heal:roll')!;
    assert.equal(formulaRoll(utility,{scaling:'3'}),'5');
    const f=temporaryHpRuntime();Object.assign(f.actor(),structuredClone(actor));let writes=0;
    f.req.runtime.documents.items={create:async()=>{throw Error('Unexpected create');},delete:async()=>{throw Error('Unexpected delete');},update:async(_parent,id,patch)=>{
        writes++;const item=record(f.actor().items!.find(item=>item._id===id));for(const [path,value]of Object.entries(patch))setProjectedValue(item,path,value);return structuredClone(item);
    }};
    const c=new ConsumptionCommands(new CommandJournal()), review=await c.review(f.req,'hero','pool','heal','','','', '7');
    assert.equal(review.phase,'reviewed');assert.equal(review.preview.scaling,'7');
    assert.equal((await c.execute(f.req,'hero',review.operationId!)).phase,'confirmed');
    assert.equal(record(record(f.actor().items![1].system).uses).spent,10);
    await c.execute(f.req,'hero',review.operationId!);assert.equal(writes,1);
}
console.log('Variable activity strength: native scaling value, remaining pool limits, healing/damage/critical/utility choices and resource journal PASS');

// Native6.1.2 SpellData.scalingIncrease supplies character-level formula data;
// ConsumptionTargetData.resolveCost scales numeric terms only by use config.
// A level11 cantrip therefore has @scaling=3, but a fixed charge still costs1.
{
    const {evaluateCharacter} = await import('../rules/evaluate');
    const {findFormulaRoll, formulaRoll} = await import('../rules/activities/formulas');
    const actor = structuredClone(source);
    actor.items[0].system.levels = 8; // Wizard8 + Warlock3, not just the granting class.
    actor.items[2].system.uses = {max:'20',spent:0};
    const spell = actor.items[4]; spell.system.level = 0;
    spell.system.activities.cast = {type:'utility', roll:{formula:'@scaling + @scaling.increase + @item.level'},
        consumption:{spellSlot:true,targets:[
            {type:'itemUses',target:'power',value:'@scaling'},
            {type:'itemUses',target:'power',value:'1',scaling:{mode:'amount'}},
        ]}};
    const original = JSON.stringify(actor);
    const result = plan(actor,'');
    assert.deepEqual(result.issues,[]);
    assert.equal(result.changes.find(change=>change.itemId==='power')?.after,4);
    assert.equal(result.changes.some(change=>change.path.startsWith('system.spells.')),false);
    const utility=findFormulaRoll(evaluateCharacter(actor),'activity:spell:cast:roll')!;
    assert.equal(formulaRoll(utility),'5');
    assert.equal(JSON.stringify(actor),original);
    spell.system.activities.cast.consumption.scaling={allowed:true,max:'4'};
    const p=prepareCharacterContext(actor,{});
    const descriptor=consumptionDescriptor(p.context,p.context.owned[4],record(record(record(p.context.owned[4].system).activities).cast),'cast')!;
    assert.deepEqual(descriptor.scaling?.values,[1,2,3,4]);
    const chosen=planConsumption(p.context,p.sourceContext,'spell','cast','',p.actorIssues,'',{},'','3');
    assert.deepEqual(chosen.issues,[]);
    assert.equal(chosen.changes[0].after,6,'Automatic @scaling cost3 plus selected amount3, without a casting slot');
    assert.equal(chosen.changes.some(change=>change.path.startsWith('system.spells.')),false);
    assert.equal(formulaRoll(findFormulaRoll(evaluateCharacter(actor),'activity:spell:cast:roll')!),'5','Resource choice does not change the default cantrip roll');
    assert.deepEqual(planConsumption(p.context,p.sourceContext,'spell','cast','',p.actorIssues,'',{},'','5').changes,[]);
    delete spell.system.activities.cast.consumption.scaling;
    actor.items[0].system.levels = 'unknown';
    assert.ok(plan(actor,'').issues.length, 'Unknown character level cannot invent cantrip formula scaling');
    assert.deepEqual(plan(actor,'').changes,[]);
    assert.equal(findFormulaRoll(evaluateCharacter(actor),'activity:spell:cast:roll'),undefined);
    spell.system.activities.cast.consumption.targets = [{type:'itemUses',target:'power',value:'1'}];
    assert.equal(plan(actor,'').changes[0]?.after,1, 'A fixed cost does not need the unknown scaling value');
}

{
 // A mapped string-scale limit must agree across display, edit, spending and rest.
 const s=structuredClone(source);
 s.items[0].system.advancement=[{type:'ScaleValue',configuration:{identifier:'resources',type:'string',scale:{1:{value:'2 + 2'}}}}];
 s.items[2].system.uses.max='@scale.wizard.resources';
 s.items[2].system.activities={recharge:{type:'utility',uses:{max:'@item.uses.max + 1',spent:2,recovery:[{period:'sr'}]},consumption:{targets:[{type:'activityUses',value:'1'}]}}};
 const original=JSON.stringify(s),m=evaluateCharacter(s,{rulesVersion:'modern'});
 const item=m.groups.find(g=>g.id==='features')!.sections.find(section=>section.itemId==='power')!;
 const uses=item.cells.find(cell=>cell.id==='uses')!;
 assert.equal(uses.value,'3 / 4');assert.equal(uses.edit?.max,4);
 const activity=m.groups.flatMap(g=>g.sections).find(section=>section.activityId==='recharge')!;
 assert.equal(activity.cells.find(cell=>cell.id==='uses')?.value,'3 / 5');
 assert.equal(activity.cells.find(cell=>cell.id==='uses')?.edit?.max,5);
 assert.deepEqual(plan(s).issues,[]);
 const p=prepareCharacterContext(s,{rulesVersion:'modern'});
 assert.deepEqual(planConsumption(p.context,p.sourceContext,'power','recharge','',p.actorIssues).issues,[]);
 const {planRecovery}=await import('../rules/shared/recovery');
 const recovery=planRecovery(s,{rulesVersion:'modern',restVariant:'normal'},'short',false);
 assert.deepEqual(recovery.changes.filter(c=>c.itemId==='power').map(c=>[c.path,c.after]),[['system.uses.spent',0],['system.activities.recharge.uses.spent',0]]);
 assert.equal(JSON.stringify(s),original);
 s.effects=[{name:'Late scale',system:{changes:[{key:'system.scale.wizard.resources.value',type:'override',phase:'final',value:'9'}]}}];
 const late=prepareCharacterContext(s,{rulesVersion:'modern'});
 const {activityScalingMaximum}=await import('../rules/activities/scaling');
 assert.equal(activityScalingMaximum(late.context,late.context.owned[2],'@item.uses.max'),4,'Late scales do not rebuild the prepared resource capacity');
 assert.equal(activityScalingMaximum(late.context,late.context.owned[2],'@scale.wizard.resources'),9,'The limit formula itself sees the late scale');
 delete s.effects;
 s.items[0].system.advancement[0].configuration.scale[1].value='1d6';
 assert.equal(evaluateCharacter(s,{rulesVersion:'modern'}).groups.find(g=>g.id==='features')!.sections.find(section=>section.itemId==='power')!.cells.find(cell=>cell.id==='uses')?.value,null,'A random maximum is not invented during preparation');
 assert.ok(plan(s).issues.some(issue=>issue.includes('unresolved uses')));
}

// Native final item/activity preparation sees completed actor fields, but not
// subsequent final actor effects. All resource consumers must share that snapshot.
{
 const {planRecovery}=await import('../rules/shared/recovery');
 const {findFormulaRoll,formulaRoll}=await import('../rules/activities/formulas');
 const s:any={_id:'hero',type:'character',system:{abilities:{int:{value:18}},attributes:{hp:{max:20,value:20},ac:{override:15}}},items:[
  {_id:'wizard',type:'class',system:{identifier:'wizard',levels:5}},
  {_id:'pool',name:'Prepared pool',type:'feat',system:{uses:{max:'@attributes.hp.max + @abilities.int.mod',spent:2,recovery:[{period:'lr',type:'recoverAll'}]},activities:{use:{type:'utility',uses:{max:'@item.uses.max + @attributes.ac.value',spent:1,recovery:[{period:'lr',type:'recoverAll'}]},consumption:{targets:[{type:'itemUses',value:'1'},{type:'activityUses',value:'1'}]},roll:{formula:'@item.uses.max + @activity.uses.max + @attributes.hp.max'}}}}}
 ],effects:[{system:{changes:[{key:'system.attributes.hp.max',type:'add',phase:'final',value:'10'},{key:'system.abilities.int.mod',type:'add',phase:'final',value:'2'}]}}]};
 const options={rulesVersion:'modern' as const},original=JSON.stringify(s),p=prepareCharacterContext(s,options);
 const model=evaluateCharacter(s,options),row=model.groups.flatMap(group=>group.sections).find(row=>row.itemId==='pool')!;
 assert.equal(row.cells.find(cell=>cell.id==='uses')?.value,'22 / 24');
 const roll=findFormulaRoll(model,'activity:pool:use:roll');assert.equal(roll?formulaRoll(roll):null,'93','24 item maximum +39 activity maximum +30 current actor max');
 const spend=planConsumption(p.context,p.sourceContext,'pool','use','',p.actorIssues);
 assert.deepEqual(spend.issues,[]);
 assert.deepEqual(spend.changes.filter(row=>row.itemId==='pool').map(row=>[row.path,row.after]),[['system.uses.spent',3],['system.activities.use.uses.spent',2]]);
 const rest=planRecovery(s,options,'long',false);
 assert.deepEqual(rest.changes.filter(row=>row.itemId==='pool').map(row=>[row.path,row.after]),[['system.uses.spent',0],['system.activities.use.uses.spent',0]]);
 assert.equal(JSON.stringify(s),original);
}

// Installed native methods independently determine HD order, caps and stack increments.
for(const raw of restorationNative.rows){
    const row=raw as any,s=structuredClone(source);s.items=s.items.filter((i:any)=>i.type!=='class');
    for(const cls of row.classes??[])s.items.push({_id:cls.id,name:cls.id,type:'class',system:{identifier:cls.id,levels:cls.max,hd:{denomination:cls.d,spent:cls.spent}}});
    const power=s.items.find((i:any)=>i._id==='power'),gem=s.items.find((i:any)=>i._id==='gem');
    power.system.activities={cast:{type:'utility',consumption:{targets:[{type:row.kind,target:row.target,value:String(row.cost)}]}}};
    if(row.kind==='material'){gem.system.quantity=row.quantity;gem.system.uses.autoDestroy=row.autoDestroy??false;}
    const saved=structuredClone(s),p=plan(s,'','power');
    if(row.result.error){assert.ok(p.issues.length,row.id);assert.deepEqual(p.changes,[]);}
    else{
        assert.deepEqual(p.issues,[],row.id);
        const actual=p.changes.map(c=>({_id:c.itemId,[c.path]:c.after}));
        assert.deepEqual(actual,row.result.updates.item,row.id);assert.deepEqual(p.deletions,row.result.updates.delete,row.id);
    }
    assert.deepEqual(s,saved,'Review does not mutate source');
}
{
    const f=runtime(),s=f.actor() as any,c=new ConsumptionCommands(new CommandJournal());
    s.items[2].system.activities={cast:{type:'utility',consumption:{targets:[
        {type:'itemUses',value:'1'},{type:'hitDice',target:'smallest',value:'-2'},{type:'material',target:'gem',value:'-3'}
    ]}}};
    const r=await c.review(f.req,'hero','power','cast','');assert.equal(r.phase,'reviewed');assert.equal(f.calls(),0);
    assert.equal((await c.execute(f.req,'hero',r.operationId!)).phase,'confirmed');
    assert.equal(s.items[0].system.hd.spent,0);assert.equal(s.items[2].system.uses.spent,2);assert.equal(s.items[3].system.quantity,4);
    const calls=f.calls();await c.execute(f.req,'hero',r.operationId!);assert.equal(f.calls(),calls,'Restoration never replays');
    s.items[2].system.uses.spent=4;const failed=await c.review(f.req,'hero','power','cast','');
    assert.equal(failed.phase,'unavailable');assert.deepEqual(failed.preview.changes,[],'An unpaid feature cost prevents every restoration');assert.equal(f.calls(),calls);
}
console.log('Signed resource restoration: native HD order/caps, exact material stacks, combined affordability and no replay PASS');

// Signed SDK totals use the same native resource rules as deterministic costs.
for(const kind of ['itemUses','hitDice','material'] as const){
    const f=runtime(),s=f.actor() as any,c=new ConsumptionCommands(new CommandJournal());let rolls=0;
    s.items[2].system.uses.spent=3;
    s.items[2].system.activities={cast:{type:'utility',consumption:{targets:[
        {type:kind,target:kind==='hitDice'?'smallest':kind==='material'?'gem':'',value:'-1d4'}
    ]}}};
    f.req.runtime.rolls={roll:async(formula:string)=>{rolls++;assert.equal(formula,'-1d4');return {formula,total:-2};}} as any;
    const review=await c.review(f.req,'hero','power','cast','');assert.equal(review.phase,'reviewed');assert.equal(rolls,0);assert.equal(f.calls(),0);
    const result=await c.execute(f.req,'hero',review.operationId!);assert.equal(result.phase,'confirmed',kind);assert.equal(rolls,1);
    if(kind==='itemUses')assert.equal(s.items[2].system.uses.spent,1);
    if(kind==='hitDice')assert.equal(s.items[0].system.hd.spent,0);
    if(kind==='material')assert.equal(s.items[3].system.quantity,3);
    const writes=f.calls();await c.execute(f.req,'hero',review.operationId!);assert.equal(f.calls(),writes);assert.equal(rolls,1,'Restoration does not roll twice');
}
{
    const f=runtime(),s=f.actor() as any,c=new ConsumptionCommands(new CommandJournal());
    s.items[2].system.activities={cast:{type:'utility',consumption:{targets:[{type:'material',target:'gem',value:'-1d4'},{type:'itemUses',value:'1d8'}]}}};
    f.req.runtime.rolls={roll:async(formula:string)=>({formula,total:formula==='-1d4'?-2:8})} as any;
    const r=await c.review(f.req,'hero','power','cast',''),done=await c.execute(f.req,'hero',r.operationId!);
    assert.equal(done.phase,'unaffordable');assert.equal(f.calls(),0,'An unaffordable rolled bill also prevents the rolled restoration');
}
console.log('Rolled resource restoration: SDK signed totals, fixed target scope, native counters, combined affordability and no duplicate rolls/writes PASS');

// Persisted formula scaling and selected consumption steps are separate native inputs.
for (const row of presetNative.rows) {
 const actor=structuredClone(source),item=actor.items[4],native=row.result;
 actor.items[2].system.uses={max:'100',spent:0};
 item.type=row.type;item.flags={dnd5e:{scaling:row.flag}};
 if(row.base===null)delete item.system.level;else item.system.level=row.base;
 item.system.activities.cast={type:'utility',consumption:{scaling:{allowed:true,max:'5'},targets:[
  {type:'itemUses',target:'power',value:'@scaling'},
  ...(row.base===null?[]:[{type:'itemUses',target:'power',value:'@item.level'}]),
  {type:'itemUses',target:'power',value:'1',scaling:{mode:'amount'}},
 ]}};
 const before=structuredClone(actor),p=prepareCharacterContext(actor,{});
 const slot=row.type==='spell'&&(row.base??0)>0?`spell${'slot' in row?row.slot:1}`:'';
 const result=planConsumption(p.context,p.sourceContext,'spell','cast',slot,p.actorIssues,'',{},'',row.type==='feat'?String(row.selected+1):'');
 assert.deepEqual(result.issues,[],row.id);
 assert.equal(result.changes.find(c=>c.itemId==='power')?.after,native.formulaScaling+(native.itemLevel??0)+1+native.costSteps,row.id);
 assert.deepEqual(actor,before);
}
{
 const actor=structuredClone(source),item=actor.items[4];item.type='feat';
 item.system.activities.cast={type:'utility',consumption:{targets:[{type:'itemUses',target:'power',value:'1'}]}};
 for(const scaling of [-1,1.5,1001,'invalid']){
  item.flags={dnd5e:{scaling}};
  assert.equal(plan(actor,'').changes.length,0,'Invalid preset cannot spend resources');
  assert.ok(plan(actor,'').issues.length);
 }
}
console.log('Preset scaling: native stored formula context, selected cost steps, spell slots, cantrips and source preservation PASS');
// Native converted scrolls retain activities on a consumable with a fixed level.
{
 const {findFormulaRoll,formulaRoll}=await import('../rules/activities/formulas');
 const {findRoll,rollFormula}=await import('../rules/shared/rolls');
 const actor=structuredClone(source),scroll=actor.items[4];
 scroll.type='consumable';scroll.flags={dnd5e:{spellLevel:{value:3,base:1},scaling:2}};
 delete scroll.system.level;scroll.system.type={value:'scroll'};
 scroll.system.quantity=1;scroll.system.uses={max:'1',spent:0,autoDestroy:true};
 scroll.system.activities={cast:{type:'utility',roll:{formula:'@item.level + @scaling'},consumption:{scaling:{allowed:true,max:'8'},targets:[{type:'itemUses',target:'',value:'1'}]}},
  damage:{type:'damage',damage:{parts:[{number:1,denomination:6,bonus:'@item.level',scaling:{mode:'whole',number:1}}]}},
  attack:{type:'attack',attack:{flat:true,bonus:'@item.level + @scaling',type:{classification:'spell',value:'ranged'}}},
 };
 const before=structuredClone(actor),model=evaluateCharacter(actor,{proficiencyMode:'bonus'}),p=prepareCharacterContext(actor,{});
 const utility=findFormulaRoll(model,'activity:spell:cast:roll')!,damage=findFormulaRoll(model,'activity:spell:damage:damage-0')!;
 assert.ok(utility);assert.equal(formulaRoll(utility),'6');
 assert.equal(formulaRoll(damage),'3d6 + (3)');assert.equal(damage.choices,undefined,'Fixed scroll has no amount/upcast selector');
 assert.equal(rollFormula(findRoll(model,'attack:spell:attack')!),'1d20+6');
 const descriptor=consumptionDescriptor(p.context,p.context.owned[4],record(record(record(p.context.owned[4].system).activities).cast),'cast')!;
 assert.equal(descriptor.requiresSlot,false);assert.equal(descriptor.scaling,undefined);
 const used=plan(actor,'');assert.deepEqual(used.issues,[]);assert.deepEqual(used.deletions?.map(d=>d.itemId),['spell']);
 assert.equal(used.changes.some(c=>c.path.startsWith('system.spells.')),false);
 assert.deepEqual(planConsumption(p.context,p.sourceContext,'spell','cast','',p.actorIssues,'',{},'','2').changes,[]);
 assert.deepEqual(actor,before);
 for(const spellLevel of [{value:10,base:1},{value:2,base:3},{value:2.5,base:1},{value:3},'3']){
  scroll.flags.dnd5e.spellLevel=spellLevel;
  assert.equal(findFormulaRoll(evaluateCharacter(actor,{}),'activity:spell:cast:roll'),undefined);
  assert.equal(plan(actor,'').changes.length,0);
 }
}
console.log('Fixed scrolls: shared spell level, scaled damage/attack/costs, no upcasting/slots, depletion and source preservation PASS');

for(const row of scrollNative.rows){
 const actor=structuredClone(source),scroll=actor.items[4];
 actor.items[2].system.uses={max:'100',spent:0};
 scroll.type='consumable';delete scroll.system.level;
 scroll.flags={dnd5e:{spellLevel:{value:row.level,base:row.base},...('flag' in row?{scaling:row.flag}:{})}};
 scroll.system.activities.cast={type:'utility',uses:{max:'@item.level + 1',spent:0},consumption:{targets:[
  {type:'itemUses',target:'power',value:'@item.level + @scaling'},
  {type:'itemUses',target:'power',value:'1',scaling:{mode:'amount'}},
 ]}};
 const result=plan(actor,'');assert.deepEqual(result.issues,[],row.id);
 assert.equal(result.changes.find(c=>c.itemId==='power')?.after,row.result.level+row.result.formulaIncrease+1+1+row.result.usageIncrease,row.id);
 const model=evaluateCharacter(actor,{}),activity=model.groups.flatMap(g=>g.sections).find(s=>s.itemId==='spell'&&s.activityId==='cast')!;
 assert.equal(activity.cells.find(c=>c.id==='uses')?.value,`${row.level+1} / ${row.level+1}`,'Capacity sees fixed consumable level');
}

// Native costs use activity roll data: fresh modifier and prepared use aliases.
for(const row of activityCostNative.rows){
    const input=row.input as any,s:any={_id:'hero',type:'character',system:{abilities:{str:{value:18},int:{value:16},dex:{value:8}}},items:[
        {_id:'fighter',type:'class',system:{identifier:'fighter',levels:5}},
        {_id:'cost',type:'feat',name:'Activity resource',system:{uses:{max:'20',spent:1},activities:{use:{type:input.type,
            check:{ability:input.ability,dc:{calculation:input.dc}},save:{ability:[input.ability],dc:{calculation:input.dc}},attack:{ability:input.ability},match:{ability:input.ability},
            uses:{max:'6',spent:1},consumption:{targets:[{type:'itemUses',value:'@mod + @activity.uses.max'}]}}}}}
    ],effects:[{system:{changes:[{key:'system.abilities.str.mod',type:'add',value:1,phase:'final'}]}}]};
    const saved=JSON.stringify(s),p=prepareCharacterContext(s,{rulesVersion:'modern'});
    const result=planConsumption(p.context,p.sourceContext,'cost','use','',p.actorIssues);
    assert.deepEqual(result.issues,[],`Native ${input.type} cost context`);
    assert.equal(result.changes.find(c=>c.itemId==='cost'&&c.path==='system.uses.spent')?.after,1+row.cost);
    assert.equal(JSON.stringify(s),saved);
    if(input.type==='check'){
        const bad=structuredClone(s);bad.items[1].system.activities.use.check.ability='unmapped';
        const b=prepareCharacterContext(bad,{rulesVersion:'modern'}),rejected=planConsumption(b.context,b.sourceContext,'cost','use','',b.actorIssues);
        assert.ok(rejected.issues.length);assert.deepEqual(rejected.changes,[],'Unknown modifier rejects the complete bill');
    }
    s.items[1].system.activities.use.consumption.targets[0].value='@activity.uses.value';
    const q=prepareCharacterContext(s,{rulesVersion:'modern'}),remaining=planConsumption(q.context,q.sourceContext,'cost','use','',q.actorIssues);
    assert.deepEqual(remaining.issues,[]);assert.equal(remaining.changes.find(c=>c.itemId==='cost')?.after,6,'Remaining activity uses are separate from the item pool');
}
console.log('Activity cost context: native modifier, prepared capacity/current counter aliases and source preservation PASS');

{
    const a:any={_id:'hero',type:'character',system:{abilities:{str:{value:18}}},items:[{_id:'fighter',type:'class',system:{identifier:'fighter',levels:5}},
        {_id:'limited',type:'feat',system:{uses:{max:'20',spent:0},activities:{check:{type:'check',check:{ability:'str'},uses:{max:'6',spent:1},consumption:{scaling:{allowed:true,max:'@mod + @activity.uses.max'},targets:[{type:'itemUses',value:'1'}]}}}}}],
        effects:[{system:{changes:[{key:'system.abilities.str.mod',type:'add',value:1,phase:'final'}]}}]};
    const p=prepareCharacterContext(a,{rulesVersion:'modern'}),item=p.context.owned[1],activity=record(record(item.system).activities).check as any;
    const descriptor=consumptionDescriptor(p.context,item,activity,'check')!;
    assert.equal(descriptor.scaling?.values.at(-1),activityLimitNative.rows[0].result.scaling!.max,'Native ordinary limit sees fresh modifier and prepared activity capacity');
    const accepted=planConsumption(p.context,p.sourceContext,'limited','check','',p.actorIssues,'',{},'', '11');
    assert.deepEqual(accepted.issues,[]);
    assert.ok(planConsumption(p.context,p.sourceContext,'limited','check','',p.actorIssues,'',{},'', '12').issues.length,'Server spending enforces the same limit');
}

// Complete simple resource use -> damage continuation, not a second cast.
{
 const {UseFollowThroughCommands}=await import('../server/commands/use-follow-through');
 const f=runtime(),s=f.actor() as any,j=new CommandJournal(),costs=new ConsumptionCommands(j),uses=new UseFollowThroughCommands(j);
 const spell=s.items.find((i:any)=>i._id==='spell');
 s.system.spells.pact.value=1;
 spell.system.activities.cast={type:'damage',activation:{type:'bonus',condition:'After a hit'},consumption:{spellSlot:true,targets:[]},damage:{parts:[{number:2,denomination:8,types:['radiant'],scaling:{mode:'whole',number:1}}]}};
 let rolls=0,lastFormula='';
 f.req.runtime.rolls={roll:async(formula:string)=>{rolls++;lastFormula=formula;return {formula,total:12};}} as any;
 const preview=await costs.review(f.req,'hero','spell','cast','pact');
 assert.equal(preview.phase,'reviewed');
 assert.ok(preview.preview.followThrough,'A simple spend offers its own activity follow-through');
 const next=preview.preview.followThrough!.rolls[0];assert.equal(next.options.castLevel,'2');
 const spent=await costs.execute(f.req,'hero',preview.operationId!);assert.equal(spent.phase,'confirmed',JSON.stringify(spent));const writes=f.calls();
 assert.equal(s.system.spells.pact.value,0,'The last slot is spent');
 s.items.find((i:any)=>i._id==='warlock').system.levels=5;
 await assert.rejects(uses.roll(f.req,'hero',preview.operationId!,next.key,{castLevel:'9'}),/choices from this use/);
 await assert.rejects(uses.roll(f.req,'hero',preview.operationId!,'activity:other:cast:damage-0',{}),/not part/);
 assert.equal(rolls,0);
 assert.equal((await uses.roll(f.req,'hero',preview.operationId!,next.key,{rollMode:'blindroll'})).phase,'confirmed');
 assert.match(lastFormula,/3d8/,'The paid second-level pool carries into damage');
 assert.equal(rolls,1);assert.equal(f.calls(),writes,'Follow-through never spends again');
 const repeat=await uses.roll(f.req,'hero',preview.operationId!,next.key,{});
 assert.equal(repeat.phase,'confirmed');assert.equal(rolls,1);assert.ok(!JSON.stringify(repeat).includes('total'));
 f.owner(false);await assert.rejects(uses.roll(f.req,'hero',preview.operationId!,next.key,{}),/ownership/);
}
{
 const {UseFollowThroughCommands}=await import('../server/commands/use-follow-through');
 const f=runtime(),s=f.actor() as any,j=new CommandJournal(),costs=new ConsumptionCommands(j),uses=new UseFollowThroughCommands(j);
 s.items.find((i:any)=>i._id==='spell').system.activities.cast={type:'damage',consumption:{spellSlot:true,targets:[]},damage:{parts:[{number:2,denomination:8,types:['radiant']}]}};
 const reviewed=await costs.review(f.req,'hero','spell','cast','spell1');await costs.execute(f.req,'hero',reviewed.operationId!);
 const next=reviewed.preview.followThrough!.rolls[0];let rolls=0;
 f.req.runtime.rolls={roll:async()=>{rolls++;throw Error('Lost acknowledgement');}} as any;
 assert.equal((await uses.roll(f.req,'hero',reviewed.operationId!,next.key,{})).phase,'uncertain');
 assert.equal((await uses.roll(f.req,'hero',reviewed.operationId!,next.key,{})).phase,'uncertain');assert.equal(rolls,1);
}
console.log('Use follow-through: paid level, exact activity, owner scope, one roll receipt, no duplicate cost or ambiguous replay PASS');

// A completed use cannot authorize a roll after a world runtime transition.
{
 const {UseFollowThroughCommands}=await import('../server/commands/use-follow-through');
 const f=runtime(),s=f.actor() as any,j=new CommandJournal(),costs=new ConsumptionCommands(j),uses=new UseFollowThroughCommands(j);
 s.items.find((i:any)=>i._id==='spell').system.activities.cast={type:'damage',consumption:{spellSlot:true,targets:[]},damage:{parts:[{number:1,denomination:8,types:['radiant']}]}};
 const reviewed=await costs.review(f.req,'hero','spell','cast','spell1');await costs.execute(f.req,'hero',reviewed.operationId!);
 (f.world().identity as {runtimeEpoch:number}).runtimeEpoch++;
 let rolls=0;f.req.runtime.rolls={roll:async()=>{rolls++;throw Error('Unexpected roll');}} as any;
 await assert.rejects(uses.roll(f.req,'hero',reviewed.operationId!,reviewed.preview.followThrough!.rolls[0].key,{}),/different world context/);
 assert.equal(rolls,0);
}

// A granted use retains its free-use payment and never turns into slot spending.
{
 const {UseFollowThroughCommands}=await import('../server/commands/use-follow-through');
 const f=runtime(),s=f.actor() as any,j=new CommandJournal(),costs=new ConsumptionCommands(j),uses=new UseFollowThroughCommands(j);
 const spell=s.items.find((i:any)=>i._id==='spell'),power=s.items.find((i:any)=>i._id==='power');
 spell.system.sourceItem='feat:power';power.system.uses={max:'1',spent:0};
 spell.system.activities.cast={type:'heal',consumption:{spellSlot:false,targets:[{type:'itemUses',target:'power',value:'1'}]},healing:{number:2,denomination:8,bonus:'@mod',types:['healing']}};
 const slots=JSON.stringify(s.system.spells),reviewed=await costs.review(f.req,'hero','spell','cast','');
 assert.equal(reviewed.phase,'reviewed');assert.ok(reviewed.preview.followThrough);
 assert.equal((await costs.execute(f.req,'hero',reviewed.operationId!)).phase,'confirmed');
 let rolls=0;f.req.runtime.rolls={roll:async(formula:string)=>{rolls++;return {formula,total:11};}} as any;
 const next=reviewed.preview.followThrough!.rolls[0];
 assert.equal((await uses.roll(f.req,'hero',reviewed.operationId!,next.key,{})).phase,'confirmed');
 assert.equal(rolls,1);assert.equal(power.system.uses.spent,1);assert.equal(JSON.stringify(s.system.spells),slots);
}


// One paid Divine Smite has mutually exclusive damage alternatives, never a
// second attack or second spend. Real native activities; display names renamed.
{
 const {UseFollowThroughCommands}=await import('../server/commands/use-follow-through');
 for(const outcome of ['normal','critical','uncertain','race']){
  const f=runtime(),s=f.actor() as any,j=new CommandJournal(),costs=new ConsumptionCommands(j),uses=new UseFollowThroughCommands(j);
  s.items.push({...structuredClone(smiteSource),system:{...structuredClone(smiteSource.system),method:'spell',sourceItem:'class:wizard'}});
  const review=await costs.review(f.req,'hero','smite','dnd5eactivity200','spell2');
  assert.equal(review.phase,'reviewed');const choices=review.preview.followThrough!.rolls;
  assert.equal(additionalDamageUse(review.preview)?.length,2,'Native Smite supports optional inline damage controls');
  assert.equal(choices.length,2);assert.ok(choices.every(row=>row.formula&&!row.roll));
  assert.deepEqual(choices.map(row=>row.label),['Additional damage','Fiend or Undead damage']);
  assert.ok(choices.every(row=>row.options.castLevel==='2'&&row.choiceGroup==='additional-damage'));
  await costs.execute(f.req,'hero',review.operationId!);const writes=f.calls();
  let rolls=0,formula='';f.req.runtime.rolls={roll:async(value:string)=>{rolls++;formula=value;if(outcome==='uncertain')throw Error('Lost roll');return {formula:value,total:15};}} as any;
  if(outcome==='race'){
   const results=await Promise.allSettled(choices.map(row=>uses.roll(f.req,'hero',review.operationId!,row.key,{})));
   assert.equal(rolls,1,'Concurrent alternate damage requests must share one receipt');assert.equal(results.filter(row=>row.status==='fulfilled').length,1);
  }else{
   const selected=outcome==='normal'?choices[0]:choices[1];
   const result=await uses.roll(f.req,'hero',review.operationId!,selected.key,{damageMode:outcome==='critical'?'critical':'normal'});
   assert.equal(result.phase,outcome==='uncertain'?'uncertain':'confirmed');
   assert.match(formula,outcome==='normal'?/3d8/:outcome==='critical'?/8d8/:/4d8/);
   assert.equal((await uses.roll(f.req,'hero',review.operationId!,selected.key,{})).phase,result.phase);
   await assert.rejects(uses.roll(f.req,'hero',review.operationId!,choices.find(row=>row.key!==selected.key)!.key,{}),/identity changed/);
  }
  assert.equal(rolls,1);assert.equal(f.calls(),writes,'Neither damage variant spends again');
 }
}
console.log('Divine Smite: paid level, alternative/critical damage, single shared receipt, race and lost reply PASS');

{
 const {UseFollowThroughCommands}=await import('../server/commands/use-follow-through');
 const f=runtime(),s=f.actor() as any,j=new CommandJournal(),costs=new ConsumptionCommands(j),uses=new UseFollowThroughCommands(j);
 const spell:any={...structuredClone(smiteSource),system:{...structuredClone(smiteSource.system),method:'spell',sourceItem:'feat:power'}};
 for(const activity of Object.values(spell.system.activities) as any[])activity.consumption={spellSlot:false,targets:[{type:'itemUses',target:'power',value:'1'}]};
 s.items.push(spell);s.items.find((row:any)=>row._id==='power').system.uses={max:'1',spent:0};
 const slots=JSON.stringify(s.system.spells),review=await costs.review(f.req,'hero','smite','dnd5eactivity200','');
 assert.equal(review.preview.followThrough!.rolls.length,2);assert.equal(additionalDamageUse(review.preview)?.length,2,'Free Smite supports optional inline damage controls');await costs.execute(f.req,'hero',review.operationId!);
 let rolls=0;f.req.runtime.rolls={roll:async(formula:string)=>{rolls++;return {formula,total:12};}} as any;
 const next=review.preview.followThrough!.rolls[1];await uses.roll(f.req,'hero',review.operationId!,next.key,{});
 assert.equal(rolls,1);assert.equal(JSON.stringify(s.system.spells),slots);assert.equal(s.items.find((row:any)=>row._id==='power').system.uses.spent,1);
}
{
 const {UseFollowThroughCommands}=await import('../server/commands/use-follow-through');
 const f=runtime(),s=f.actor() as any,j=new CommandJournal(),costs=new ConsumptionCommands(j),uses=new UseFollowThroughCommands(j);
 const spell:any={...structuredClone(smiteSource),system:{...structuredClone(smiteSource.system),method:'spell',sourceItem:'class:wizard'}};s.items.push(spell);
 const review=await costs.review(f.req,'hero','smite','dnd5eactivity200','spell1');await costs.execute(f.req,'hero',review.operationId!);
 spell.system.activities.dnd5eactivity000.consumption.targets=[{type:'itemUses',value:'1',target:'power'}];
 let rolls=0;f.req.runtime.rolls={roll:async()=>{rolls++;throw Error('Unexpected');}} as any;
 await assert.rejects(uses.roll(f.req,'hero',review.operationId!,review.preview.followThrough!.rolls[1].key,{}),/changed|unavailable/);assert.equal(rolls,0);
 const preview=await costs.preview(f.req,'hero','smite','dnd5eactivity200','spell1');
 assert.equal(preview.preview.followThrough!.rolls.length,1,'Different payment methods are not interchangeable');
 spell.system.source.rules='2014';spell.system.activities.dnd5eactivity000.consumption.targets=[];
 const legacy=await costs.preview(f.req,'hero','smite','dnd5eactivity200','spell1');
 assert.ok(legacy.preview.followThrough!.rolls.every(row=>!row.choiceGroup),'2014 mechanics are not silently mapped to 2024');
}
console.log('Divine Smite free use, changed sibling costs and edition isolation PASS');

// Persisted Krusky carries ordinary and forwarded free-casting activities.
{
 const {UseFollowThroughCommands}=await import('../server/commands/use-follow-through');
 const f=runtime(),s=f.actor() as any,j=new CommandJournal(),costs=new ConsumptionCommands(j),uses=new UseFollowThroughCommands(j);
 const spell:any={...structuredClone(smiteSource),system:{...structuredClone(smiteSource.system),method:'spell',sourceItem:'class:wizard',uses:{max:'1',spent:0}}};
 for(const [id,target] of [['free','dnd5eactivity200'],['freeUnholy','dnd5eactivity000']])spell.system.activities[id]={_id:id,type:'forward',activity:{id:target},consumption:{spellSlot:true,targets:[{type:'itemUses',target:'',value:'1',scaling:{}}]},visibility:{level:{},requireAttunement:false,requireIdentification:false,requireMagic:false}};
 s.items.push(spell);
 const methods=evaluateCharacter(s).groups.find(row=>row.id==='spells')!.sections.find(row=>row.itemId==='smite')!.related!.map(row=>row.consumption?.quick).filter(Boolean);
 assert.equal(methods.filter(row=>row!.label==='Use').length,2);assert.equal(methods.filter(row=>row!.label==='Cast').length,2);
 assert.equal(new Set(methods.filter(row=>row!.label==='Use').map(row=>row!.group)).size,1);
 assert.equal(new Set(methods.map(row=>row!.group)).size,2,'Normal/fiend damage share payment; free/slot methods do not');
 const paid=await costs.preview(f.req,'hero','smite','dnd5eactivity200','spell1');
 assert.equal(paid.preview.followThrough!.rolls.length,2);assert.ok(paid.preview.followThrough!.rolls.every(row=>!row.key.includes('free')));
 const slots=JSON.stringify(s.system.spells),review=await costs.review(f.req,'hero','smite','free','');
 assert.equal(review.preview.followThrough!.rolls.length,2);assert.ok(review.preview.followThrough!.rolls.every(row=>row.key.includes('free')));
 await costs.execute(f.req,'hero',review.operationId!);
 let formula='';f.req.runtime.rolls={roll:async(value:string)=>{formula=value;return {formula:value,total:12};}} as any;
 await uses.roll(f.req,'hero',review.operationId!,review.preview.followThrough!.rolls[1].key,{});
 assert.match(formula,/3d8/);assert.equal(spell.system.uses.spent,1);assert.equal(JSON.stringify(s.system.spells),slots);
}
console.log('Persisted forwarding: ordinary slot and free-use alternatives stay in their own payment groups PASS');


// Repeat bonus damage uses new roll receipts, not another initial cast/payment.
{
 const {randomUUID}=await import('node:crypto');const {UseFollowThroughCommands}=await import('../server/commands/use-follow-through');
 for(const fixture of repeatSources){
  const f=runtime(),s=f.actor() as any,j=new CommandJournal(),costs=new ConsumptionCommands(j),uses=new UseFollowThroughCommands(j);
  const spell:any={...structuredClone(fixture),system:{...structuredClone(fixture.system),method:'spell',sourceItem:'class:wizard'}};s.items.push(spell);
  const initial=Object.entries(spell.system.activities).find(([,raw])=>{const a=raw as any;return a.type==='utility'&&a.consumption.spellSlot!==false;})![0];
  const moving=Object.entries(spell.system.activities).find(([,raw])=>{const a=raw as any;return a.type==='utility'&&a.consumption.spellSlot===false;})![0];
  const review=await costs.review(f.req,'hero',spell._id,initial,'spell1');assert.equal(review.phase,'reviewed');
  const next=review.preview.followThrough!.rolls[0];assert.equal(next.repeatable,true);assert.ok(next.formula&&!next.roll);
  await costs.execute(f.req,'hero',review.operationId!);const writes=f.calls();let rolled=0,formula='';
  f.req.runtime.rolls={roll:async(value:string)=>{rolled++;formula=value;return {formula:value,total:4};}} as any;
  await assert.rejects(uses.roll(f.req,'hero',review.operationId!,next.key,{}),/roll identity/);
  const first=randomUUID().replaceAll('-','');await uses.roll(f.req,'hero',review.operationId!,next.key,{},first);assert.match(formula,/1d6/);
  await uses.roll(f.req,'hero',review.operationId!,next.key,{},first);assert.equal(rolled,1);
  await uses.roll(f.req,'hero',review.operationId!,next.key,{damageMode:'critical'},randomUUID());assert.match(formula,/2d6/);assert.equal(rolled,2);assert.equal(f.calls(),writes);
  const move=await costs.preview(f.req,'hero',spell._id,moving,'');assert.equal(move.preview.changes.length,0);assert.equal(move.preview.followThrough,undefined,'Moving a mark is not another initial cast');
  spell.system.activities[next.key.split(':')[2]].consumption.spellSlot=true;
  await assert.rejects(uses.roll(f.req,'hero',review.operationId!,next.key,{},randomUUID()),/changed|unavailable/);assert.equal(rolled,2);
 }
}
console.log('Hex/Mark: initial spend, repeat and critical damage, receipt idempotency, changed costs and free retarget costs PASS');

{
 const {randomUUID}=await import('node:crypto');const {UseFollowThroughCommands}=await import('../server/commands/use-follow-through');
 const f=runtime(),s=f.actor() as any,j=new CommandJournal(),costs=new ConsumptionCommands(j),uses=new UseFollowThroughCommands(j);
 const spell:any={...structuredClone(repeatSources[0]),system:{...structuredClone(repeatSources[0].system),method:'spell',sourceItem:'class:wizard'}};s.items.push(spell);
 const initial=Object.entries(spell.system.activities).find(([,raw])=>{const a=raw as any;return a.type==='utility'&&a.consumption.spellSlot!==false;})![0];
 const review=await costs.review(f.req,'hero',spell._id,initial,'spell1');await costs.execute(f.req,'hero',review.operationId!);const next=review.preview.followThrough!.rolls[0];
 const id=randomUUID();let rolls=0;f.req.runtime.rolls={roll:async()=>{rolls++;throw Error('Lost repeat reply');}} as any;
 assert.equal((await uses.roll(f.req,'hero',review.operationId!,next.key,{},id)).phase,'uncertain');
 assert.equal((await uses.roll(f.req,'hero',review.operationId!,next.key,{},id)).phase,'uncertain');assert.equal(rolls,1);
 (f.world().identity as {runtimeEpoch:number}).runtimeEpoch++;
 await assert.rejects(uses.roll(f.req,'hero',review.operationId!,next.key,{},randomUUID()),/different world context/);assert.equal(rolls,1);
}
console.log('Repeat damage uncertain replies and world transition remain fenced PASS');

// Continuation eligibility is independent of the one-slot/one-use UI shortcut.
for (const slot of ['', 'spell2']) {
 const {UseFollowThroughCommands}=await import('../server/commands/use-follow-through');
 const f=runtime(),s=f.actor() as any,j=new CommandJournal(),costs=new ConsumptionCommands(j),uses=new UseFollowThroughCommands(j);
 const spell=s.items.find((i:any)=>i._id==='spell');
 spell.system.activities.cast={type:'damage',consumption:{spellSlot:!!slot,targets:[{type:'itemUses',target:'power',value:'2'}]},damage:{parts:[{number:2,denomination:8,types:['radiant'],scaling:{mode:'whole',number:1}}]}};
 const reviewed=await costs.review(f.req,'hero','spell','cast',slot);
 assert.equal(reviewed.phase,'reviewed');assert.equal(simpleSpellConsumption(reviewed.preview),false,'Complex costs retain their existing UI policy');
 assert.ok(reviewed.preview.followThrough,'Multiple charges/combined deterministic costs keep their roll continuation');
 let rolls=0,lastFormula='';f.req.runtime.rolls={roll:async(formula:string)=>{rolls++;lastFormula=formula;return {formula,total:9};}} as any;
 const next=reviewed.preview.followThrough!.rolls[0];
 const completed=await costs.execute(f.req,'hero',reviewed.operationId!);assert.equal(completed.phase,'confirmed',JSON.stringify(completed));
 assert.equal(s.items.find((i:any)=>i._id==='power').system.uses.spent,3);
 assert.equal(s.system.spells.spell2.value,slot?1:2);
 const writes=f.calls();
 assert.equal((await uses.roll(f.req,'hero',reviewed.operationId!,next.key,{})).phase,'confirmed');
 assert.match(lastFormula,slot?/3d8/:/2d8/);
 await uses.roll(f.req,'hero',reviewed.operationId!,next.key,{});
 assert.equal(rolls,1);assert.equal(f.calls(),writes,'No second payment when following through or retrying');
}
{
 const {useFollowThrough}=await import('../rules/activities/use-follow-through');
 const s=structuredClone(source);s.items[4].system.activities.cast={type:'damage',consumption:{spellSlot:true,targets:[]},damage:{parts:[{number:1,denomination:8,types:['radiant']}]}};
 const p=prepareCharacterContext(s,{rulesVersion:'modern'}),base=plan(s,'spell1');
 for(const blocked of [{...base,issues:['Unavailable']},{...base,rolls:[{key:'cost',formula:'1d4',label:'Random cost'}]},{...base,changes:[]}])assert.equal(useFollowThrough(p.context,blocked),undefined,'Unresolved or unpaid operations do not acquire a continuation');
}
{
 const {UseFollowThroughCommands}=await import('../server/commands/use-follow-through');
 const f=runtime(),s=f.actor() as any,j=new CommandJournal(),costs=new ConsumptionCommands(j),uses=new UseFollowThroughCommands(j);
 s.items[4].system.activities.cast={type:'damage',consumption:{spellSlot:true,targets:[{type:'itemUses',target:'power',value:'2'}]},damage:{parts:[{number:1,denomination:8,types:['radiant']}]}};
 const reviewed=await costs.review(f.req,'hero','spell','cast','spell1');f.lose(2);
 assert.equal((await costs.execute(f.req,'hero',reviewed.operationId!)).phase,'partial');
 let rolls=0;f.req.runtime.rolls={roll:async()=>{rolls++;throw Error('Unexpected roll');}} as any;
 await assert.rejects(uses.roll(f.req,'hero',reviewed.operationId!,reviewed.preview.followThrough!.rolls[0].key,{}),/confirmed use/);
 assert.equal(rolls,0,'Partially confirmed compound payments cannot continue');
}
console.log('Compound deterministic use: confirmed payment, retained scaling, idempotent roll and existing review/destruction boundaries PASS');

// Dice-based costs connect only after the resolved cost has actually been paid.
{
 const {UseFollowThroughCommands}=await import('../server/commands/use-follow-through');
 const f=runtime(),s=f.actor() as any,j=new CommandJournal(),costs=new ConsumptionCommands(j),uses=new UseFollowThroughCommands(j);
 s.items[4].system.activities.cast={type:'damage',consumption:{spellSlot:true,targets:[{type:'itemUses',target:'power',value:'1d2'}]},damage:{parts:[{number:2,denomination:8,types:['radiant'],scaling:{mode:'whole',number:1}}]}};
 const formulas:string[]=[];f.req.runtime.rolls={roll:async(formula:string)=>{formulas.push(formula);return {formula,total:formula==='1d2'?2:12};}} as any;
 const reviewed=await costs.review(f.req,'hero','spell','cast','spell2');
 assert.equal(reviewed.preview.followThrough,undefined,'Unresolved random costs do not authorize continuation');
 const completed=await costs.execute(f.req,'hero',reviewed.operationId!);
 assert.equal(completed.phase,'confirmed');assert.ok(completed.preview.followThrough,'Resolved and paid costs retain the activity rolls');
 assert.equal(s.items[2].system.uses.spent,3);assert.equal(s.system.spells.spell2.value,1);
 const writes=f.calls(),next=completed.preview.followThrough!.rolls[0];
 assert.equal((await uses.roll(f.req,'hero',reviewed.operationId!,next.key,{})).phase,'confirmed');
 await uses.roll(f.req,'hero',reviewed.operationId!,next.key,{});await costs.execute(f.req,'hero',reviewed.operationId!);
 assert.deepEqual(formulas,['1d2','3d8']);assert.equal(f.calls(),writes,'Neither resolved costs nor follow-up dice replay');
 assert.deepEqual((await costs.status(f.req,'hero',reviewed.operationId!)).preview.followThrough,completed.preview.followThrough);
}
console.log('Resolved random costs: no premature continuation, final paid level, durable receipt and no cost/damage replay PASS');
for(const failure of ['unaffordable','uncertain'] as const){
 const {UseFollowThroughCommands}=await import('../server/commands/use-follow-through');
 const f=runtime(),s=f.actor() as any,j=new CommandJournal(),costs=new ConsumptionCommands(j),uses=new UseFollowThroughCommands(j);
 s.items[4].system.activities.cast={type:'damage',consumption:{spellSlot:true,targets:[{type:'itemUses',target:'power',value:'1d6'}]},damage:{parts:[{number:1,denomination:8,types:['radiant']}]}};
 let rolls=0;f.req.runtime.rolls={roll:async(formula:string)=>{rolls++;if(failure==='uncertain')throw Error('Lost cost roll reply');return {formula,total:6};}} as any;
 const reviewed=await costs.review(f.req,'hero','spell','cast','spell1'),completed=await costs.execute(f.req,'hero',reviewed.operationId!);
 assert.equal(completed.phase,failure);assert.equal(completed.preview.followThrough,undefined);assert.equal(f.calls(),0);
 await assert.rejects(uses.roll(f.req,'hero',reviewed.operationId!,'activity:spell:cast:damage-0',{}),/confirmed use|not part/);
 await costs.execute(f.req,'hero',reviewed.operationId!);assert.equal(rolls,1,'Failed random cost cannot replay or authorize damage');
}
console.log('Unaffordable and uncertain cost dice cannot authorize damage or replay PASS');

// A consumed source remains a single-use roll authority, never a recreated item.
{
 const {UseFollowThroughCommands}=await import('../server/commands/use-follow-through');
 const f=runtime(),s=f.actor() as any,j=new CommandJournal(),costs=new ConsumptionCommands(j),uses=new UseFollowThroughCommands(j);
 s.items.push({_id:'potion',type:'consumable',name:'Healing potion',system:{quantity:1,uses:{max:'1',spent:0,autoDestroy:true},activities:{drink:{type:'heal',consumption:{spellSlot:false,targets:[{type:'itemUses',value:'1'}]},healing:{number:2,denomination:4,bonus:'2',types:['healing']}}}}});
 const reviewed=await costs.review(f.req,'hero','potion','drink','');
 assert.ok(reviewed.preview.followThrough,'The last potion retains its healing roll');
 assert.equal((await costs.execute(f.req,'hero',reviewed.operationId!)).phase,'confirmed');
 assert.equal(s.items.some((i:any)=>i._id==='potion'),false);
 let rolls=0,lastFormula='';f.req.runtime.rolls={roll:async(formula:string)=>{rolls++;lastFormula=formula;return {formula,total:7};}} as any;
 const next=reviewed.preview.followThrough!.rolls[0],writes=f.calls();
 assert.equal((await uses.roll(f.req,'hero',reviewed.operationId!,next.key,{})).phase,'confirmed');
 assert.equal(lastFormula,'2d4 + 2');await uses.roll(f.req,'hero',reviewed.operationId!,next.key,{});assert.equal(rolls,1);assert.equal(f.calls(),writes);assert.equal(s.items.some((i:any)=>i._id==='potion'),false);
}
