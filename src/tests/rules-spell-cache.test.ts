import assert from 'node:assert/strict';
import {createSpellCache, CAST_ENCHANTMENT_ID, spellCacheChoice} from '../rules/activities/spell-cache';
import {prepareCharacterContext, evaluateCharacter} from '../rules/evaluate';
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

function fixture(){
    const f=temporaryHpRuntime();Object.assign(f.actor(),structuredClone({...actor,items:actor.items.slice(0,2)}));
    let writes=0,reads=0,loss=false,deny=false,changeSource=false;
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
    return {...f,writes:()=>writes,reads:()=>reads,lose:()=>{loss=true;},deny:()=>{deny=true;},change:()=>{changeSource=true;}};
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
