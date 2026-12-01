import castFieldsNative from '../../docs/audits/evidence/2026-12-01-cast-fields.json';
import assert from 'node:assert/strict';
import {createSpellCache, CAST_ENCHANTMENT_ID, spellCacheChoice, spellCastingRefresh} from '../rules/activities/spell-cache';
import {prepareCharacterContext, evaluateCharacter} from '../rules/evaluate';
import {findRoll, rollFormula} from '../rules/shared/rolls';
import {record} from '../rules/shared/source';
import {SpellCacheCommands} from '../server/commands/spell-cache';
import {CommandJournal} from '../server/commands/journal';
import {temporaryHpRuntime} from './fixtures/temporary-hp-runtime';
import {spellCacheRoutes} from '../server/routes/spell-cache';

const wand: any = {_id:'wand',name:'Wand',type:'equipment',system:{identifier:'wand',properties:['mgc'],quantity:1,uses:{max:'7',spent:2},activities:{cast:{_id:'cast',name:'Cast Bolt',type:'cast',
    spell:{uuid:'Item.bolt',level:3,ability:'wis',challenge:{override:true,attack:'8',save:'16'}},activation:{override:true,type:'bonus',value:1},
    duration:{override:true,value:'1',units:'minute',concentration:true},consumption:{targets:[{type:'itemUses',value:'1'}]}}}}};
const source: any = {_id:'bolt',uuid:'Item.bolt',name:'Bolt',type:'spell',img:'icons/magic/fire/beam.webp',system:{level:1,description:{value:'Original spell description'},properties:['vocal','somatic','material'],activities:{attack:{type:'attack',attack:{type:{value:'ranged',classification:'spell'}},damage:{parts:[{number:2,denomination:6,scaling:{mode:'whole',number:1}}]}}}},effects:[{_id:'original',name:'Original effect',transfer:false,system:{changes:[]}}]};
const before=JSON.stringify([wand,source]),payload:any=createSpellCache('hero',wand,'cast',source);
assert.equal(CAST_ENCHANTMENT_ID.length,16);assert.equal(payload._id,undefined);assert.equal(payload.uuid,undefined);
assert.equal(payload.img,source.img);assert.equal(payload.flags.dnd5e.cachedFor,'.Item.wand.Activity.cast');assert.equal(payload.system.sourceItem,'equipment:wand');
assert.equal(payload._stats.compendiumSource,'Item.bolt');assert.deepEqual(payload.effects[0],source.effects[0]);
assert.equal(payload.effects[1].system.origin.activity,'Actor.hero.Item.wand.Activity.cast');
const actor:any={_id:'hero',type:'character',system:{abilities:{wis:{value:18}},attributes:{spellcasting:'wis'}},items:[{_id:'c',type:'class',system:{identifier:'cleric',levels:5,spellcasting:{progression:'full',ability:'wis'}}},wand,{...payload,_id:'cache'}]};
const p=prepareCharacterContext(actor,{rulesVersion:'modern',proficiencyMode:'bonus'}),cache:any=p.context.owned[2];
assert.deepEqual(p.context.itemIssues,{});assert.equal(cache.system.ability,'wis');assert.equal(cache.system.activities.attack.attack.bonus,'8');
assert.deepEqual(cache.system.properties,['concentration']);assert.equal(cache.system.activation.type,'bonus');
assert.equal(spellCacheChoice(p.context,p.context.owned[1],'cast')?.cached,true);
assert.equal(JSON.stringify([wand,source]),before,'Original source and granting activity stay unchanged');
assert.throws(()=>createSpellCache('hero',wand,'cast',{...source,type:'loot'}),/readable spell/);
const model=evaluateCharacter({...actor,items:actor.items.slice(0,2)},{rulesVersion:'modern'});
assert.ok(model.groups.flatMap(g=>g.sections).some(s=>s.spellCache?.activityId==='cast'&&!s.spellCache.cached),'Missing cache produces a generic sheet action');

// Enchanting a granting item's Cast configuration must use the prepared settings
// and require refreshing the old copy before any spell roll is offered.
{
    const grant=structuredClone(wand);delete grant.system.activities.cast.activation;delete grant.system.activities.cast.duration;
    const oldCache={...createSpellCache('hero',grant,'cast',source),_id:'cache'};
    grant.effects=[{_id:'enhance-cast',type:'enchantment',system:{changes:[
        {key:'activities[cast].spell.level',type:'add',value:'2'},
        {key:'activities[cast].spell.ability',type:'override',value:'int'},
        {key:'activities[cast].spell.properties',type:'subtract',value:'somatic'},
        {key:'activities[cast].spell.challenge.attack',type:'add',value:'2'},
        {key:'activities[cast].spell.challenge.save',type:'add',value:'1'},
        {key:'activities[cast].spell.challenge.override',type:'override',value:true},
    ]}}];
    const a:any={...structuredClone(actor),items:[structuredClone(actor.items[0]),grant,oldCache]},original=structuredClone(a);
    const projected=prepareCharacterContext(a,{proficiencyMode:'bonus'}),item=projected.context.owned[1];
    assert.deepEqual(projected.context.itemIssues?.wand??[],[],'Native Cast schema inputs accept enchantments');
    const activity=record(record(record(item.system).activities).cast);
    assert.equal(record(activity.spell).level,5);
    assert.equal(spellCacheChoice(projected.context,item,'cast')?.needsRefresh,true);
    assert.equal(findRoll(evaluateCharacter(a,{proficiencyMode:'bonus'}),'attack:cache:attack'),undefined,'Stale casting copy cannot roll');
    const refreshed=spellCastingRefresh(activity,oldCache);
    assert.deepEqual(refreshed.changes,castFieldsNative.changes,'Shared conversion matches installed getSpellChanges');
    a.items[2].effects.find((e:any)=>e._id===CAST_ENCHANTMENT_ID).system.changes=refreshed.changes;
    const ready=prepareCharacterContext(a,{proficiencyMode:'bonus'});
    assert.equal(spellCacheChoice(ready.context,ready.context.owned[1],'cast')?.needsRefresh,false);
    assert.equal(rollFormula(findRoll(evaluateCharacter(a,{proficiencyMode:'bonus'}),'attack:cache:attack')!),'1d20+10');
    assert.deepEqual(grant,original.items[1],'Projection and conversion never modify the granting item');
    const invalid=structuredClone(a);invalid.items[1].effects[0].system.changes=[{key:'activities[cast].spell.level',type:'override',value:'3.5'}];
    const invalidContext=prepareCharacterContext(invalid,{});
    assert.equal(record(record(record(record(invalidContext.context.owned[1].system).activities).cast).spell).level,3.5,'Native Cast NumberField does not round');
    assert.equal(findRoll(evaluateCharacter(invalid,{proficiencyMode:'bonus'}),'attack:cache:attack'),undefined,'Native unbounded NumberField does not bypass valid casting-level checks');
}

function fixture(){
    const f=temporaryHpRuntime();Object.assign(f.actor(),structuredClone({...actor,items:actor.items.slice(0,2)}));
    let writes=0,updates=0,reads=0,loss=false,deny=false,changeSource=false;
    const get=f.req.runtime.documents.get;
    f.req.runtime.access={canReadPack:()=>false,packs:()=>[]};
    f.req.runtime.documents.get=async(type,id,options)=>{
        if(type==='Item'){reads++;assert.equal(id,'bolt');assert.equal(options?.minOwnership,'observer');return deny?null:{...structuredClone(source),...(changeSource&&reads>1?{name:'Changed source'}:{})};}
        return get(type,id,options);
    };
    f.req.runtime.documents.items={create:async(parent,payload)=>{
        assert.equal(parent.id,'hero');writes++;const item={...structuredClone(payload),_id:`new${writes}`};f.actor().items!.push(item as any);
        if(loss)throw Error('Acknowledgement lost');return item as any;
    },update:async()=>{throw Error('Unexpected update');},delete:async()=>{throw Error('Unexpected deletion');}};
    f.req.runtime.documents.effects={create:async()=>{throw Error('Unexpected effect creation');},delete:async()=>{throw Error('Unexpected effect deletion');},
        update:async(parent,id,patch)=>{
            assert.equal(parent.type,'Actor.hero.Item');assert.equal(id,CAST_ENCHANTMENT_ID);assert.deepEqual(Object.keys(patch),['system.changes']);
            updates++;const item=f.actor().items!.find(item=>item._id===parent.id)!;
            const effect=(item.effects as any[]).find(effect=>effect._id===id);effect.system.changes=structuredClone(patch['system.changes']);
            if(loss)throw Error('Refresh acknowledgement lost');return structuredClone(effect);
        }};
    return {...f,writes:()=>writes,updates:()=>updates,reads:()=>reads,lose:()=>{loss=true;},deny:()=>{deny=true;},change:()=>{changeSource=true;}};
}
{
    const f=fixture(),c=new SpellCacheCommands(new CommandJournal());
    assert.equal((await c.load(f.req,'hero','first','wand','cast')).phase,'confirmed');
    assert.equal(f.writes(),1);assert.equal(record(record(f.actor().items![1].system).uses).spent,2,'Loading does not spend charges');
    await c.load(f.req,'hero','first','wand','cast');assert.equal(f.writes(),1);
    f.deny();assert.equal((await c.load(f.req,'hero','existing','wand','cast')).phase,'confirmed','Existing cache requires no external source read');assert.equal(f.writes(),1);
    f.owner(false);await assert.rejects(c.status(f.req,'hero','first'),/ownership/);
}
{
    const f=fixture(),c=new SpellCacheCommands(new CommandJournal());f.lose();
    assert.equal((await c.load(f.req,'hero','lost','wand','cast')).phase,'uncertain');
    await c.load(f.req,'hero','lost','wand','cast');assert.equal(f.writes(),1,'Uncertain creation cannot replay');
}
{
    const f=fixture(),c=new SpellCacheCommands(new CommandJournal());f.deny();
    await assert.rejects(c.load(f.req,'hero','denied','wand','cast'));assert.equal(f.writes(),0);
}
{
    const f=fixture(),c=new SpellCacheCommands(new CommandJournal());f.change();
    assert.equal((await c.load(f.req,'hero','changed','wand','cast')).phase,'rejected-zero-write');assert.equal(f.writes(),0);
}
{
    const f=fixture();Object.assign(f.req,{method:'POST',json:async()=>({action:'load',actorId:'hero',operationId:'route',itemId:'wand',activityId:'cast',source:{type:'spell'}})});
    const response=await spellCacheRoutes['spell-cache'](f.req,{params:Promise.resolve({systemId:'dnd5e',route:['spell-cache']})}) as {status:number};
    assert.equal(response.status,400);assert.equal(f.writes(),0,'Browser cannot provide or override source payload');
}
console.log('Linked spell loading: native cache format, effects, source authorization, exact ownership, stale source and no replay PASS');

// Refresh native casting adjustments in place, without recopying the source spell.
{
    const f=fixture(),c=new SpellCacheCommands(new CommandJournal());
    await c.load(f.req,'hero','add-refresh','wand','cast');
    const cache=f.actor().items!.at(-1) as any, wand=f.actor().items![1] as any;
    cache.name='My annotated spell';cache.system.description.value='Player notes';cache.system.uses={max:'3',spent:2};
    cache.effects[0].disabled=true;
    const untouched=structuredClone(cache),charges=structuredClone(wand.system.uses);
    wand.system.activities.cast.spell.challenge.attack='11';
    wand.system.activities.cast.spell.ability='int';
    delete wand.system.activities.cast.duration.override;
    const stale=evaluateCharacter(f.actor(),{rulesVersion:'modern',proficiencyMode:'bonus'});
    const choice=stale.groups.flatMap(g=>g.sections).find(s=>s.spellCache)?.spellCache!;
    assert.equal(choice.needsRefresh,true);assert.equal(choice.cached,true);
    assert.equal(findRoll(stale,`attack:${cache._id}:attack`),undefined,'Stale adjustments cannot supply an old attack roll');
    await assert.rejects(c.load(f.req,'hero','wrong-action','wand','cast'),/Refresh spell/);
    const reads=f.reads();f.deny();
    assert.equal((await c.load(f.req,'hero','refresh','wand','cast','refresh')).phase,'confirmed');
    assert.equal(f.reads(),reads,'Same-source refresh uses authorized owned data, not another compendium fetch');
    assert.equal(f.updates(),1);assert.equal(f.writes(),1);assert.deepEqual(wand.system.uses,charges);
    const refreshed=structuredClone(cache);
    refreshed.effects.find((effect:any)=>effect._id===CAST_ENCHANTMENT_ID).system.changes=untouched.effects.find((effect:any)=>effect._id===CAST_ENCHANTMENT_ID).system.changes;
    assert.deepEqual(refreshed,untouched,'All spell fields and other effects are retained');
    const model=evaluateCharacter(f.actor(),{rulesVersion:'modern',proficiencyMode:'bonus'});
    assert.equal(rollFormula(findRoll(model,`attack:${cache._id}:attack` )!),'1d20+11');
    assert.equal(model.groups.flatMap(g=>g.sections).find(s=>s.spellCache)?.spellCache?.needsRefresh,false);
    await c.load(f.req,'hero','refresh','wand','cast','refresh');
    await c.load(f.req,'hero','already-current','wand','cast','refresh');
    assert.equal(f.updates(),1,'Repeat and already-current refresh do not write again');
}
{
    const f=fixture(),c=new SpellCacheCommands(new CommandJournal());
    await c.load(f.req,'hero','add-loss','wand','cast');
    (f.actor().items![1] as any).system.activities.cast.spell.challenge.attack='12';f.lose();
    assert.equal((await c.load(f.req,'hero','refresh-loss','wand','cast','refresh')).phase,'uncertain');
    await c.load(f.req,'hero','refresh-loss','wand','cast','refresh');assert.equal(f.updates(),1,'Uncertain refresh is not replayed');
}
for(const invalid of ['source','duplicate','missing-effect','not-owner']){
    const f=fixture(),c=new SpellCacheCommands(new CommandJournal());await c.load(f.req,'hero','add-'+invalid,'wand','cast');
    if(invalid==='source')(f.actor().items![1] as any).system.activities.cast.spell.uuid='Item.other';
    if(invalid==='duplicate')f.actor().items!.push({...structuredClone(f.actor().items!.at(-1)!),_id:'duplicate'});
    if(invalid==='missing-effect')(f.actor().items!.at(-1) as any).effects=[];
    if(invalid==='not-owner')f.owner(false);
    await assert.rejects(c.load(f.req,'hero','refresh-'+invalid,'wand','cast','refresh'));assert.equal(f.updates(),0);
}
console.log('Linked spell refresh: stale gating, retained content/resources, same identity and no replay PASS');

{
    const f=fixture(),c=new SpellCacheCommands(new CommandJournal());await c.load(f.req,'hero','add-race','wand','cast');
    (f.actor().items![1] as any).system.activities.cast.spell.challenge.attack='12';
    const save=f.req.runtime.dataStore.set;
    f.req.runtime.dataStore.set=async(key,value)=>{await save(key,value);if(record(value).phase==='reviewed')(f.actor().items![1] as any).system.activities.cast.spell.challenge.attack='13';};
    assert.equal((await c.load(f.req,'hero','refresh-race','wand','cast','refresh')).phase,'rejected-zero-write');
    assert.equal(f.updates(),0,'A changed granting item invalidates the plan before dispatch');
}

// Source changes require an explicit replacement, not an ordinary refresh.
// New authorized content is confirmed before the old cache can be deleted.
async function replacementFixture(){
    const f=fixture(),c=new SpellCacheCommands(new CommandJournal());
    await c.load(f.req,'hero','initial','wand','cast');
    (f.actor().items![1] as any).system.activities.cast.spell.uuid='Item.other';
    const get=f.req.runtime.documents.get;let denied=false,removed=0;
    f.req.runtime.documents.get=async(type,id,options)=>type==='Item'&&id==='other'
        ?denied?null:{...structuredClone(source),_id:'other',uuid:'Item.other',name:'Different spell'}:get(type,id,options);
    f.req.runtime.documents.items.delete=async(parent,id)=>{assert.equal(parent.id,'hero');assert.equal(id,'new1');removed++;f.actor().items=f.actor().items!.filter(item=>item._id!==id);};
    return {...f,c,denied:()=>{denied=true;},removed:()=>removed};
}
{
    const f=await replacementFixture(),p=prepareCharacterContext(f.actor(),{}),choice=spellCacheChoice(p.context,p.context.owned[1],'cast');
    assert.deepEqual(choice?.replacement,{id:'new1',label:'Bolt'});assert.equal(choice?.unavailable,undefined);
    await assert.rejects(f.c.load(f.req,'hero','implicit','wand','cast'),/Replace spell/);
    await assert.rejects(f.c.load(f.req,'hero','wrong-refresh','wand','cast','refresh'),/Replace spell/);
    const result=await f.c.load(f.req,'hero','replace','wand','cast','replace');
    assert.equal(result.phase,'confirmed');assert.equal(f.removed(),1);assert.equal(f.writes(),2);
    const items=f.actor().items as any[];assert.equal(items.length,3);assert.equal(items[2]._stats.compendiumSource,'Item.other');assert.equal(items[2].name,'Different spell');
    assert.equal(items[1].system.uses.spent,2);
    await f.c.load(f.req,'hero','replace','wand','cast','replace');assert.equal(f.removed(),1);assert.equal(f.writes(),2);
}
{
    const f=await replacementFixture();f.denied();
    await assert.rejects(f.c.load(f.req,'hero','unreadable','wand','cast','replace'));
    assert.equal(f.removed(),0);assert.equal(f.writes(),1);assert.ok(f.actor().items!.some(item=>item._id==='new1'));
}
{
    const f=await replacementFixture();f.lose();
    assert.equal((await f.c.load(f.req,'hero','lost-replacement','wand','cast','replace')).phase,'uncertain');
    assert.equal(f.removed(),0,'A lost new-copy acknowledgement never deletes the old spell');
    await f.c.load(f.req,'hero','lost-replacement','wand','cast','replace');assert.equal(f.writes(),2);
}
{
    const f=await replacementFixture();const set=f.req.runtime.dataStore.set;
    f.req.runtime.dataStore.set=async(key,value)=>{await set(key,value);const row=record(value);if(row.phase==='executing'&&Array.isArray(row.steps)&&record(row.steps[0]).state==='confirmed')f.actor().name='Concurrent edit';};
    assert.equal((await f.c.load(f.req,'hero','race-replacement','wand','cast','replace')).phase,'partial');
    assert.equal(f.removed(),0,'Changes after creation prevent removal; both copies remain for inspection');
}
for(const dependency of ['incoming','outgoing']){
    const f=await replacementFixture(),items=f.actor().items as any[];
    if(dependency==='outgoing')items[2].flags.dnd5e.dependents=[{uuid:'Actor.other.ActiveEffect.external'}];
    else f.actor().effects=[{_id:'active',origin:'Actor.hero.Item.new1.Activity.attack'}] as any;
    await assert.rejects(f.c.load(f.req,'hero','dependent-'+dependency,'wand','cast','replace'),/dependencies/);assert.equal(f.removed(),0);assert.equal(f.writes(),1);
}
console.log('Linked spell replacement: explicit choice, authorized source, create-before-delete, dependencies, concurrent changes and no replay PASS');
{
    const f=await replacementFixture(),create=f.req.runtime.documents.items.create;
    f.req.runtime.documents.items.create=async(parent,payload)=>{const result=await create(parent,payload);(result.system as any).level=9;(f.actor().items!.at(-1)!.system as any).level=9;return result;};
    assert.equal((await f.c.load(f.req,'hero','changed-payload','wand','cast','replace')).phase,'uncertain');
    assert.equal(f.removed(),0,'An incorrect new spell payload must not destroy the old copy');
}
