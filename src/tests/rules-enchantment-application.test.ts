import assert from 'node:assert/strict';
import {enchantmentChoice, enchantmentPlan} from '../rules/activities/enchantment';
import {prepareCharacterContext, evaluateCharacter} from '../rules/evaluate';
import {EnchantmentCommands} from '../server/commands/enchantment';
import {CommandJournal} from '../server/commands/journal';
import {temporaryHpRuntime} from './fixtures/temporary-hp-runtime';
import {record} from '../rules/shared/source';
import {enchantmentRoutes} from '../server/routes/enchantment';

const source: any = {_id:'infusion',type:'feat',name:'Infusion',system:{activities:{enchant:{type:'enchant',name:'Enhanced Defense',effects:[{_id:'profile',level:{min:2,max:20}}],
    restrictions:{type:'equipment',categories:['light','medium','heavy'],properties:[],allowMagical:false},duration:{units:'perm'},enchant:{self:false}}}},
    effects:[{_id:'profile',name:'Enhanced Defense',type:'enchantment',transfer:false,system:{changes:[{key:'system.armor.magicalBonus',type:'add',value:'1'},{key:'system.properties',type:'add',value:'mgc'}]}}]};
const armor: any = {_id:'armor',name:'Chain Mail',type:'equipment',system:{type:{value:'heavy'},properties:[],equipped:true,armor:{value:16,dex:0,magicalBonus:''}},effects:[]};
const actor: any = {_id:'hero',type:'character',system:{abilities:{dex:{value:10}}},items:[{_id:'class',type:'class',system:{identifier:'artificer',levels:3}},source,armor]};
const context = (value=actor) => prepareCharacterContext(value,{rulesVersion:'modern',proficiencyMode:'bonus'}).context;
const before=JSON.stringify(actor),ctx=context(),choice=enchantmentChoice(ctx,ctx.owned[1],'enchant')!;
assert.equal(choice.profiles[0].unavailable,undefined);assert.equal(choice.targets.find(target=>target.id==='armor')!.unavailable,undefined);
assert.ok(choice.targets.some(target=>target.id==='armor'));assert.equal(choice.profiles[0].changes.length,2);
const plan=enchantmentPlan(ctx,'infusion','enchant','armor','profile','apply');
assert.equal(plan.label,'Apply Enhanced Defense to Chain Mail');assert.equal(plan.payload!.transfer,true);assert.equal(plan.payload!._id,undefined);
assert.equal(record(record(plan.payload!.system).origin).activity,'Actor.hero.Item.infusion.Activity.enchant');
const enchanted=structuredClone(actor);enchanted.items[2].effects.push({...plan.payload,_id:'applied'});
const projected=context(enchanted);assert.equal(record(projected.owned[2].system).properties instanceof Array,true);
assert.equal(record(record(projected.owned[2].system).armor).magicalBonus,'1');
assert.throws(()=>enchantmentPlan(projected,'infusion','enchant','armor','profile','apply'),/nonmagical|existing/);
assert.equal(enchantmentPlan(projected,'infusion','enchant','armor','profile','remove').effectId,'applied','Removal remains possible after enchantment makes the item magical');
// Native dependencies can point inward without a serialized parent dependents list.
// Until bundle removal owns the full graph, never leave a copied activity/effect behind.
for (const kind of ['effect','activity','item']) {
    const a=structuredClone(enchanted);
    const dependent={_id:'child',type:kind==='activity'?'utility':'base',name:'Copied child',flags:{dnd5e:{dependentOn:kind==='item'?'Actor.hero.Item.armor.ActiveEffect.applied':'applied'}},system:{}};
    if(kind==='effect')a.items[2].effects.push(dependent);
    else if(kind==='activity')a.items[2].system.activities={child:dependent};
    else a.items.push({...dependent,type:'loot'});
    assert.throws(()=>enchantmentPlan(context(a),'infusion','enchant','armor','profile','remove'),/dependent/,kind);
}
const low=structuredClone(actor);low.items[0].system.levels=1;assert.equal(enchantmentChoice(context(low),context(low).owned[1],'enchant')!.profiles.length,0);
const restricted=structuredClone(actor);restricted.items[1].system.activities.enchant.restrictions.properties=['lgt'];assert.throws(()=>enchantmentPlan(context(restricted),'infusion','enchant','armor','profile','apply'),/property/);
for (const modify of [
    (a:any)=>{a.items[1].system.activities.enchant.duration={units:'hour',value:'1'};},
    (a:any)=>{a.items[1].effects[0].system.rider={items:['Item.extra']};},
    (a:any)=>{a.items[1].effects[0].system.changes[0].replacement='origin';a.items[1].effects[0].system.changes[0].value='@activity.unmapped';},
    (a:any)=>{a.items[1].effects[0].system.isConcealed=true;},
]) {const a=structuredClone(actor);modify(a);assert.throws(()=>enchantmentPlan(context(a),'infusion','enchant','armor','profile','apply'));}
assert.ok(evaluateCharacter(actor,{}).groups.flatMap(g=>g.sections).some(section=>section.enchantment?.itemId==='infusion'));
assert.equal(JSON.stringify(actor),before);

function fixture(){
    const f=temporaryHpRuntime();Object.assign(f.actor(),structuredClone(actor));let writes=0,loss=false;
    const target=()=>f.actor().items!.find(item=>item._id==='armor')!;
    f.req.runtime.documents.effects={create:async(parent,payload)=>{
        assert.deepEqual(parent,{type:'Actor.hero.Item',id:'armor'});writes++;
        const created={...structuredClone(payload),_id:`effect${writes}`};(target().effects as any[]).push(created);
        if(loss)throw Error('Lost acknowledgement');return created;
    },delete:async(parent,id)=>{assert.deepEqual(parent,{type:'Actor.hero.Item',id:'armor'});writes++;target().effects=(target().effects as any[]).filter(effect=>effect._id!==id);},update:async()=>{throw Error('Unexpected update');}};
    return {...f,writes:()=>writes,lose:()=>{loss=true;}};
}
{
    const f=fixture(),commands=new EnchantmentCommands(new CommandJournal());
    assert.equal((await commands.apply(f.req,'hero','apply','infusion','enchant','armor','profile','apply')).phase,'confirmed');
    await commands.apply(f.req,'hero','apply','infusion','enchant','armor','profile','apply');assert.equal(f.writes(),1,'Duplicate request does not reapply');
    assert.equal((await commands.apply(f.req,'hero','remove','infusion','enchant','armor','profile','remove')).phase,'confirmed');assert.equal(f.writes(),2);
    f.owner(false);await assert.rejects(commands.status(f.req,'hero','apply'),/ownership/);
}
{
    const f=fixture(),commands=new EnchantmentCommands(new CommandJournal());f.lose();
    assert.equal((await commands.apply(f.req,'hero','lost','infusion','enchant','armor','profile','apply')).phase,'uncertain');
    await commands.apply(f.req,'hero','lost','infusion','enchant','armor','profile','apply');assert.equal(f.writes(),1);
}
{
    const f=fixture(),commands=new EnchantmentCommands(new CommandJournal());
    await commands.apply(f.req,'hero','with-child','infusion','enchant','armor','profile','apply');
    const target=f.actor().items!.find(item=>item._id==='armor')!;
    (target.effects as any[]).push({_id:'child',type:'base',flags:{dnd5e:{dependentOn:'effect1'}},system:{changes:[]}});
    await assert.rejects(commands.apply(f.req,'hero','remove-child','infusion','enchant','armor','profile','remove'),/dependent/);
    assert.equal(f.writes(),1,'Server rechecks reverse dependencies before any deletion');
}
{
    const f=fixture();Object.assign(f.req,{method:'POST',json:async()=>({action:'apply',actorId:'hero',operationId:'injected',itemId:'infusion',activityId:'enchant',targetId:'armor',profileId:'profile',payload:{}})});
    const response=await enchantmentRoutes.enchantment(f.req,{params:Promise.resolve({systemId:'dnd5e',route:['enchantment']})}) as {status:number};
    assert.equal(response.status,400);assert.equal(f.writes(),0);
}
console.log('Permanent enchantment application: profile levels, item restrictions, native payload, removal, owner-scoped SDK and no replay PASS');

// Native forApplication substitutes each origin/target reference once; it does
// not evaluate dice, replace later edits, or read arbitrary runtime properties.
{
    const a=structuredClone(actor), original=JSON.stringify(a);
    a.items[1].system.quantity=7;
    a.items[2].system.quantity=2;
    a.items[1].effects[0].system.changes=[
        {key:'system.armor.magicalBonus',type:'add',value:'@prof',replacement:'origin'},
        {key:'name',type:'override',value:'Armor @item.quantity / @prof',replacement:'target'},
        {key:'system.price.value',type:'add',value:'@item.quantity + 1d4',replacement:'origin'},
    ];
    const before=JSON.stringify(a), c=context(a), choices=enchantmentChoice(c,c.owned[1],'enchant')!;
    const preview=choices.targets.find(t=>t.id==='armor')!.profiles[0];
    assert.equal(preview.unavailable,undefined);
    assert.ok(preview.changes.some(value=>value.includes('Armor 2 / 2')));
    const p=enchantmentPlan(c,'infusion','enchant','armor','profile','apply');
    const changes=record(p.payload!.system).changes as any[];
    assert.equal(changes[0].value,'2');assert.equal(changes[0].replacement,'origin');
    assert.equal(changes[1].value,'Armor 2 / 2');
    assert.equal(changes[2].value,'7 + 1d4','No dice rolled during application');
    assert.equal(JSON.stringify(a),before);
    const applied=structuredClone(a);applied.items[2].effects=[{...p.payload,_id:'applied'}];
    applied.items[0].system.levels=9;
    assert.equal(record(record(context(applied).owned[2].system).armor).magicalBonus,'2','Stored origin bonus does not change after levelling');
    assert.notEqual(before,original,'Fixture includes explicit source/target inputs');
    a.effects=[{system:{changes:[{key:'system.attributes.prof',type:'add',value:1,phase:'final'}]}}];
    assert.equal((record(enchantmentPlan(context(a),'infusion','enchant','armor','profile','apply').payload!.system).changes as any[])[0].value,'3','Application sees current actor proficiency');
    const dice=prepareCharacterContext(a,{rulesVersion:'modern',proficiencyMode:'dice'}).context;
    assert.equal((record(enchantmentPlan(dice,'infusion','enchant','armor','profile','apply').payload!.system).changes as any[])[0].value,'1d6','Native proficiency object is substituted symbolically');
    for(const reference of ['@activity.value','@consumed.spellSlots','@item.uses.max','@item.level','@mod','@__proto__','@scale.missing.value']) {
        a.items[1].effects[0].system.changes[0].value=reference;
        assert.throws(()=>enchantmentPlan(context(a),'infusion','enchant','armor','profile','apply'),/unmapped/,reference);
    }
}
{
    const f=fixture(), commands=new EnchantmentCommands(new CommandJournal());
    (f.actor().items![1].effects as any[])[0].system.changes[0]={key:'system.armor.magicalBonus',type:'add',value:'@prof',replacement:'origin'};
    assert.equal((await commands.apply(f.req,'hero','origin-formula','infusion','enchant','armor','profile','apply')).phase,'confirmed');
    const applied=(f.actor().items![2].effects as any[])[0];assert.equal(applied.system.changes[0].value,'2');
    await commands.apply(f.req,'hero','origin-formula','infusion','enchant','armor','profile','apply');
    assert.equal(f.writes(),1,'Formula application retains command no-replay behavior');
}
console.log('Enchantment substitutions: source/target isolation, current inputs, persisted values, literal dice, unknown boundaries and server receipt PASS');
