import {applicationPayments,applicationUse} from './fixtures/application-payments';
import {restExpiry} from '../rules/shared/rest-expiry';
import assert from 'node:assert/strict';
import {enchantmentChoice, enchantmentPlan,enchantmentTargetChoices} from '../rules/activities/enchantment';
import {prepareCharacterContext, evaluateCharacter} from '../rules/evaluate';
import {EnchantmentCommands} from '../server/commands/enchantment';
import {CommandJournal} from '../server/commands/journal';
import {temporaryHpRuntime} from './fixtures/temporary-hp-runtime';
import {record} from '../rules/shared/source';
import {enchantmentRoutes} from '../server/routes/enchantment';
import {itemRollLevel,linkedSpell} from '../rules/activities/linked-spell';
import {createSpellCache} from '../rules/activities/spell-cache';
import {armorClassCell} from '../rules/shared/defenses';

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
// Bundle removal includes exact stored reverse links and never leaves a copy behind.
for (const kind of ['effect','activity','item']) {
    const a=structuredClone(enchanted);
    const dependent={_id:'child',type:kind==='activity'?'utility':'base',name:'Copied child',flags:{dnd5e:{dependentOn:kind==='item'?'Actor.hero.Item.armor.ActiveEffect.applied':'applied'}},system:{}};
    if(kind==='effect')a.items[2].effects.push(dependent);
    else if(kind==='activity')a.items[2].system.activities={child:dependent};
    else a.items.push({...dependent,type:'loot'});
    const removal=enchantmentPlan(context(a),'infusion','enchant','armor','profile','remove');
    assert.equal(removal.removals!.order.length,2,kind);
    assert.equal(removal.removals!.order[0].kind,`delete-${kind}`);
    assert.ok(removal.removals!.order.at(-1)!.summary.endsWith('.ActiveEffect.applied'));
}
const low=structuredClone(actor);low.items[0].system.levels=1;assert.equal(enchantmentChoice(context(low),context(low).owned[1],'enchant')!.profiles.length,0);
const restricted=structuredClone(actor);restricted.items[1].system.activities.enchant.restrictions.properties=['lgt'];assert.throws(()=>enchantmentPlan(context(restricted),'infusion','enchant','armor','profile','apply'),/property/);
for (const modify of [
    (a:any)=>{a.items[1].system.activities.enchant.duration={units:'hour',value:'1'};},
    (a:any)=>{a.items[1].effects[0].system.changes[0].replacement='origin';a.items[1].effects[0].system.changes[0].value='@activity.unmapped';},
    (a:any)=>{a.items[1].effects[0].system.isConcealed=true;},
]) {const a=structuredClone(actor);modify(a);assert.throws(()=>enchantmentPlan(context(a),'infusion','enchant','armor','profile','apply'));}
assert.ok(evaluateCharacter(actor,{}).groups.flatMap(g=>g.sections).some(section=>section.enchantment?.itemId==='infusion'));
assert.equal(JSON.stringify(actor),before);

function fixture(){
    const f=temporaryHpRuntime();Object.assign(f.actor(),structuredClone(actor));let writes=0,loss=false,deleteLoss=false;
    const target=()=>f.actor().items!.find(item=>item._id==='armor')!;
    f.req.runtime.documents.effects={create:async(parent,payload)=>{
        assert.deepEqual(parent,{type:'Actor.hero.Item',id:'armor'});writes++;
        const created={...structuredClone(payload),_id:`effect${writes}`};(target().effects as any[]).push(created);
        if(loss)throw Error('Lost acknowledgement');return created;
    },delete:async(parent,id)=>{assert.deepEqual(parent,{type:'Actor.hero.Item',id:'armor'});writes++;target().effects=(target().effects as any[]).filter(effect=>effect._id!==id);if(deleteLoss)throw Error('Lost deletion acknowledgement');},update:async()=>{throw Error('Unexpected update');}};
    return {...f,writes:()=>writes,lose:()=>{loss=true;},loseDelete:()=>{deleteLoss=true;}};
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
    assert.equal((await commands.apply(f.req,'hero','remove-child','infusion','enchant','armor','profile','remove')).phase,'confirmed');
    assert.equal(f.writes(),3,'Child and parent each receive one acknowledged delete');
    assert.equal((target.effects as any[]).length,0);
    await commands.apply(f.req,'hero','remove-child','infusion','enchant','armor','profile','remove');assert.equal(f.writes(),3);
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
    for(const reference of ['@activity.value','@consumed.spellSlots','@item.level','@__proto__','@scale.missing.value']) {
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

{
 const f=fixture(),commands=new EnchantmentCommands(new CommandJournal());
 await commands.apply(f.req,'hero','apply-bundle','infusion','enchant','armor','profile','apply');
 const target=f.actor().items!.find(item=>item._id==='armor')!;
 (target.effects as any[]).push({_id:'child',type:'base',flags:{dnd5e:{dependentOn:'effect1'}},system:{changes:[]}});
 f.loseDelete();
 assert.equal((await commands.apply(f.req,'hero','lost-remove','infusion','enchant','armor','profile','remove')).phase,'uncertain');
 assert.ok((target.effects as any[]).some(e=>e._id==='effect1'),'Root remains when child removal is unconfirmed');
 await commands.apply(f.req,'hero','lost-remove','infusion','enchant','armor','profile','remove');assert.equal(f.writes(),2);
}
for(const modify of [
 (a:any)=>{a.items[2].effects[0].flags.dnd5e.dependents=[{uuid:'Actor.other.ActiveEffect.foreign'}];},
 (a:any)=>{a.items[2].effects.push({_id:'hidden',type:'base',system:{isConcealed:true},flags:{dnd5e:{dependentOn:'applied'}}});},
 (a:any)=>{a.items.push({_id:'pack',type:'container',flags:{dnd5e:{dependentOn:'Actor.hero.Item.armor.ActiveEffect.applied'}},system:{}});a.items.push({_id:'contents',type:'loot',system:{container:'pack'}});},
]){
 const a=structuredClone(enchanted);modify(a);
 assert.throws(()=>enchantmentPlan(context(a),'infusion','enchant','armor','profile','remove'));
}
{
 const f=fixture(),commands=new EnchantmentCommands(new CommandJournal());let itemWrites=0;
 await commands.apply(f.req,'hero','apply-mixed','infusion','enchant','armor','profile','apply');
 const target=f.actor().items!.find(item=>item._id==='armor')!;
 (target.system as any).activities={rider:{_id:'rider',type:'utility',flags:{dnd5e:{dependentOn:'effect1'}}},keep:{type:'utility'}};
 f.actor().items!.push({_id:'riderItem',name:'Gift',type:'loot',flags:{dnd5e:{dependentOn:'Actor.hero.Item.armor.ActiveEffect.effect1'}},system:{quantity:1}} as any);
 f.req.runtime.documents.items={create:async()=>{throw Error('Unexpected create');},update:async(parent,id,patch)=>{
  assert.deepEqual(parent,{type:'Actor',id:'hero'});assert.equal(id,'armor');assert.deepEqual(patch,{'system.activities.-=rider':null});
  itemWrites++;delete (target.system as any).activities.rider;return structuredClone(target);
 },delete:async(parent,id)=>{assert.deepEqual(parent,{type:'Actor',id:'hero'});assert.equal(id,'riderItem');itemWrites++;f.actor().items=f.actor().items!.filter(i=>i._id!==id);}};
 assert.equal((await commands.apply(f.req,'hero','remove-mixed','infusion','enchant','armor','profile','remove')).phase,'confirmed');
 assert.equal(itemWrites,2);assert.ok((target.system as any).activities.keep);assert.equal((target.effects as any[]).length,0);
 assert.equal(f.actor().items!.length,3);
}
console.log('Enchantment bundle removal: local effects/items/activities, external/hidden/container boundaries and uncertain deletion replay PASS');

// Native collectRiders creates activities with remapped IDs and same-item
// dependencies. SDK staging must leave the root disabled until every copy is
// acknowledged; a browser receiving the creation cannot collect it a second time.
function riderFixture(){
 const f=fixture(),source=f.actor().items![1] as any,target=f.actor().items![2] as any;
 source.system.activities.enchant.effects[0].riders={activity:['strike','forward'],effect:['bonus']};
 source.flags={dnd5e:{riders:{activity:['strike','forward'],effect:['bonus']}}};
 source.system.activities.strike={_id:'strike',type:'attack',name:'Granted strike',effects:[{_id:'template'}],attack:{bonus:'2'},damage:{parts:[]}};
 source.system.activities.forward={_id:'forward',type:'forward',name:'Use strike',activity:{id:'strike'}};
 source.effects.push({_id:'template',name:'Strike effect',type:'base',transfer:false,system:{changes:[]}},
  {_id:'bonus',name:'Granted defense',type:'base',transfer:true,flags:{dnd5e:{rider:true}},system:{changes:[{key:'system.attributes.ac.bonus',type:'add',value:'2'}]}});
 source.effects[0]._stats={createdTime:1,modifiedTime:2};
 const events:string[]=[],create=f.req.runtime.documents.effects.create;let fail=false,external=false;
 f.req.runtime.documents.effects.create=async(parent,data)=>{
  events.push(`create:${data.type}:${data.disabled===true?'disabled':'child'}`);
  if(data.type==='enchantment')assert.equal(data.disabled,true,'Root creation cannot trigger native collectRiders');
  else assert.equal(target.effects[0].disabled,true,'Root remains disabled while children are created');
  const result=await create(parent,data);
  result._stats={createdTime:100,modifiedTime:100};
  if(fail&&data.type==='base')throw Error('Lost child acknowledgement');
  if(external&&data.type==='base')target.name='Concurrent edit';
  return result;
 };
 f.req.runtime.documents.effects.update=async(parent,id,patch)=>{
  events.push('enable');assert.deepEqual(patch,{disabled:false});
  assert.equal(target.effects.length,3);assert.equal(Object.keys(target.system.activities).length,2);
  const effect=target.effects.find((e:any)=>e._id===id);Object.assign(effect,patch);return structuredClone(effect);
 };
 f.req.runtime.documents.items={create:async()=>{throw Error('Unexpected item create');},delete:async()=>{throw Error('Unexpected item delete');},update:async(parent,id,patch)=>{
  assert.deepEqual(parent,{type:'Actor',id:'hero'});assert.equal(id,'armor');events.push('activities');
  target.system.activities??={};
  for(const [key,value]of Object.entries(patch)){
   assert.ok(key.startsWith('system.activities.'));
   const activityId=key.slice('system.activities.'.length);
   if(activityId.startsWith('-='))delete target.system.activities[activityId.slice(2)];else target.system.activities[activityId]=structuredClone(value);
  }
  return structuredClone(target);
 }};
 return {...f,target,source,events,failChild:()=>{fail=true;},externalEdit:()=>{external=true;}};
}
{
 const f=riderFixture(),commands=new EnchantmentCommands(new CommandJournal());
 f.source.effects[1].statuses=['blinded']; // Activity template must not transfer.
 f.source.effects[2].statuses=['poisoned'];
 const before=JSON.stringify(f.source);
 const preview=enchantmentChoice(context(f.actor()),context(f.actor()).owned[1],'enchant')!.targets.find(t=>t.id==='armor')!;
 assert.ok(preview.profiles[0].changes.includes('Grants activity: Granted strike'));
 assert.ok(preview.profiles[0].changes.includes('Grants effect: Granted defense · Poisoned'));
 assert.ok(preview.profiles[0].changes.includes('Activity effect: Strike effect · Blinded'));
 const outcome=await commands.apply(f.req,'hero','grant-riders','infusion','enchant','armor','profile','apply');
 assert.equal(outcome.phase,'confirmed',String(outcome.message));
 assert.deepEqual(f.events,['create:enchantment:disabled','create:base:child','create:base:child','activities','enable']);
 const root=f.target.effects[0],children=f.target.effects.slice(1),activities=Object.values(f.target.system.activities) as any[];
 assert.equal(root.disabled,false);assert.ok(children.every((e:any)=>e.flags.dnd5e.dependentOn===root._id));
 const strike=activities.find(a=>a.type==='attack')!,forward=activities.find(a=>a.type==='forward')!;
 assert.notEqual(strike._id,'strike');assert.equal(forward.activity.id,strike._id);
 assert.equal(strike.effects[0]._id,children[0]._id);assert.equal(children[1].flags.dnd5e.rider,undefined);
 assert.equal(children[1].system.origin.activity,'Actor.hero.Item.infusion.Activity.enchant');
 assert.equal(JSON.stringify(f.source),before,'Grant templates stay unchanged');
 const evaluated=context(f.actor());assert.equal(evaluated.itemIssues?.armor?.length??0,0);
 assert.equal(armorClassCell(evaluated).value,19,'Both the item enchantment and its transferred rider affect shared AC');
 assert.equal(evaluated.conditions?.checkDisadvantage,true,'Granted static status feeds the shared character rules');
 assert.equal(evaluated.conditions?.statuses.has('blinded'),false,'Copied activity status template stays inactive');
 root.disabled=true;assert.equal(context(f.actor()).conditions?.statuses.has('poisoned'),false,'Disabling the exact parent suppresses its status grant');root.disabled=false;
 const removal=enchantmentPlan(evaluated,'infusion','enchant','armor','profile','remove');assert.equal(removal.removals!.order.length,5);
 await commands.apply(f.req,'hero','grant-riders','infusion','enchant','armor','profile','apply');assert.equal(f.events.length,5);
 assert.equal((await commands.apply(f.req,'hero','remove-riders','infusion','enchant','armor','profile','remove')).phase,'confirmed');
 assert.equal(f.target.effects.length,0);assert.equal(Object.keys(f.target.system.activities).length,0);
 assert.equal(context(f.actor()).conditions?.statuses.has('poisoned'),false);
}
for(const fault of ['lost','concurrent']){
 const f=riderFixture(),commands=new EnchantmentCommands(new CommandJournal());if(fault==='lost')f.failChild();else f.externalEdit();
 assert.equal((await commands.apply(f.req,'hero',fault,'infusion','enchant','armor','profile','apply')).phase,'partial');
 assert.equal(f.target.effects[0].disabled,true);assert.ok(!f.events.includes('enable'));
 const count=f.events.length;await commands.apply(f.req,'hero',fault,'infusion','enchant','armor','profile','apply');assert.equal(f.events.length,count);
}
for(const modify of [
 ...['unconscious','exhaustion','concentrating','custom-status'].map(status=>(f:ReturnType<typeof riderFixture>)=>{f.source.effects[2].statuses=[status];}),
 (f:ReturnType<typeof riderFixture>)=>{f.source.system.activities.strike.effects[0].uuid='Compendium.other.Item.template';},
 (f:ReturnType<typeof riderFixture>)=>{f.source.effects[2].system.rider={statuses:['blinded']};},
 (f:ReturnType<typeof riderFixture>)=>{f.source.effects[0].system.rider='malformed';},
 (f:ReturnType<typeof riderFixture>)=>{f.source.system.activities.forward.activity.id='ungranted';},
]){
 const f=riderFixture();modify(f);assert.throws(()=>enchantmentPlan(context(f.actor()),'infusion','enchant','armor','profile','apply'));
 assert.equal(f.writes(),0);
}
console.log('Enchantment rider copies: disabled staging, exact remapping, source preservation, full removal and interrupted-copy fencing PASS');

{
 const a=structuredClone(actor);a.items[1].system.uses={max:'@prof + 2',spent:1};
 a.items[2].system.uses={max:'6',spent:2};
 a.items[1].flags={dnd5e:{scaling:2}};
 a.items[1].system.activities.enchant.uses={max:'@item.uses.max + 1',spent:2};
 a.items[1].effects[0].system.changes=[
  {key:'name',type:'override',value:'Grant @item.uses.value / @activity.uses.max / @mod / @scaling / @scaling.increase',replacement:'origin'},
  {key:'system.description.value',type:'override',value:'Target @item.uses.value / @item.uses.max / @scaling',replacement:'target'},
 ];
 const c=context(a),p=enchantmentPlan(c,'infusion','enchant','armor','profile','apply');
 assert.deepEqual((record(p.payload!.system).changes as any[]).map(row=>row.value),['Grant 3 / 5 / 0 / 3 / 2','Target 4 / 6 / 1']);
 // Current proficiency changes the fresh actor reference, not prepared maxima.
 a.effects=[{type:'base',system:{changes:[{key:'system.attributes.prof',type:'override',value:5,phase:'final'}]}}];
 a.items[1].effects[0].system.changes[0].value='@prof / @item.uses.max / @activity.uses.max';
 const changed=enchantmentPlan(context(a),'infusion','enchant','armor','profile','apply');
 assert.equal((record(changed.payload!.system).changes as any[])[0].value,'5 / 4 / 5');
 a.items[1].effects[0].system.changes[1].value='@mod';
 assert.throws(()=>enchantmentPlan(context(a),'infusion','enchant','armor','profile','apply'),/unmapped/,'Item target does not inherit the originating activity modifier');
}
{
 const a=structuredClone(actor);a.system.abilities.cha={value:18};
 a.items[1].type='spell';Object.assign(a.items[1].system,{level:0,ability:'cha'});a.items[0].system.levels=11;
 a.items[1].system.activities.enchant.effects[0].level={min:0,max:20};
 a.items[1].effects[0].system.changes=[{key:'name',type:'override',value:'@mod / @item.level / @scaling',replacement:'origin'}];
 assert.equal((record(enchantmentPlan(context(a),'infusion','enchant','armor','profile','apply').payload!.system).changes as any[])[0].value,'4 / 0 / 3');
}
console.log('Enchantment formula context: activity modifier, item/activity prepared uses, default/cantrip scaling and origin/target isolation PASS');

// Native linked casting supplies the configured cast level to relevantLevel and
// forApplication. Reuse the exact cache resolver; never match a spell by name.
function linkedEnchantment(){
 const a=structuredClone(actor);a.system.abilities.int={value:16};
 const wand:any={_id:'wand',type:'equipment',name:'Wand',system:{identifier:'wand',properties:['mgc'],activities:{cast:{type:'cast',spell:{uuid:'Compendium.test.spells.Item.enchantment',level:3}}}}};
 const spell=structuredClone(source);spell.type='spell';Object.assign(spell.system,{level:1,ability:'int',uses:{max:'@item.level + @prof',spent:1}});
 spell.system.activities.enchant.effects[0].level={min:3,max:3};
 spell.system.activities.enchant.visibility={level:{min:3,max:3}};
 spell.effects[0].system.changes=[{key:'name',type:'override',replacement:'origin',value:'@mod / @item.level / @scaling / @item.uses.value'}];
 a.items[1]={...createSpellCache('hero',wand,'cast',spell),_id:'infusion'};a.items.push(wand);return a;
}
{
 const a=linkedEnchantment(),before=structuredClone(a),p=context(a);
 const selected=enchantmentChoice(p,p.owned[1],'enchant')!;
 assert.equal(selected.unavailable,undefined);
 assert.equal(selected.profiles.length,1,'Configured cast level3 selects its level3 profile');
 const plan=enchantmentPlan(p,'infusion','enchant','armor','profile','apply');
 assert.equal((record(plan.payload!.system).changes as any[])[0].value,'3 / 3 / 3 / 4');
 assert.deepEqual(a,before);
 a.items[3].system.activities.cast.spell.level=2;
 assert.throws(()=>enchantmentPlan(context(a),'infusion','enchant','armor','profile','apply'),/level|profile/);
 a.items[3].system.activities.cast.spell.level=3;
 a.items[3].system.activities.cast.spell.uuid='Compendium.test.spells.Item.changed';
 assert.throws(()=>enchantmentPlan(context(a),'infusion','enchant','armor','profile','apply'),/copy|source|matching|replac/i);
}
{
 const f=fixture(),commands=new EnchantmentCommands(new CommandJournal());Object.assign(f.actor(),linkedEnchantment());
 assert.equal((await commands.apply(f.req,'hero','linked-enchantment','infusion','enchant','armor','profile','apply')).phase,'confirmed');
 assert.equal(f.writes(),1);
 await commands.apply(f.req,'hero','linked-enchantment','infusion','enchant','armor','profile','apply');assert.equal(f.writes(),1);
}
console.log('Linked permanent enchantments: configured level, activity visibility, prepared uses, exact source and journal PASS');

{
 const a=linkedEnchantment();
 // Native SpellData.level adds the explicit flag, while scalingIncrease still
 // uses the configured linked level. Cantrip Scaling uses character level.
 a.items[1].flags.dnd5e.scaling=1;
 let p=context(a);assert.deepEqual(itemRollLevel(p,p.owned[1]),{level:2,increase:2});
 a.items[1].system.level=0;a.items[0].system.levels=11;
 p=context(a);assert.deepEqual(itemRollLevel(p,p.owned[1]),{level:1,increase:2});
 a.items[1].flags.dnd5e.scaling=-1;
 p=context(a);assert.match(itemRollLevel(p,p.owned[1]).reason!,/scaling flag/);
}
{
 const a=linkedEnchantment();
 // An ordinary grant can read a linked spell target's prepared resource and
 // level context, but cannot inherit the origin activity modifier.
 const grant=structuredClone(source);grant._id='other';grant.system.activities.enchant.restrictions={type:'spell',allowMagical:true};
 grant.effects[0].system.changes=[{key:'name',type:'override',replacement:'target',value:'@item.level / @scaling / @item.uses.value'}];a.items.push(grant);
 const result=enchantmentPlan(context(a),'other','enchant','infusion','profile','apply');
 assert.equal((record(result.payload!.system).changes as any[])[0].value,'3 / 3 / 4');
 a.items[3].system.attunement='required';a.items[3].system.attuned=false;
 assert.throws(()=>enchantmentPlan(context(a),'other','enchant','infusion','profile','apply'),/attunement|magic/);
}
console.log('Linked item formula context: source/target isolation, flag precedence, cantrip level and magic restrictions PASS');

// Native ActivitiesTemplate cleanup removes the exact cached spell when its
// Cast activity disappears. The module must include that copy in the reviewed
// dependency closure instead of relying on an initiating browser hook.
{
 const a=structuredClone(enchanted);a.items[2].system.identifier='armor';
 a.items[2].system.activities={cast:{_id:'cast',type:'cast',name:'Granted spell',spell:{uuid:'Compendium.test.spells.Item.light'},flags:{dnd5e:{dependentOn:'applied'}}}};
 const spell={type:'spell',name:'Light',system:{level:0,activities:{light:{type:'utility',roll:{formula:'1'}}}}};
 const cache={...createSpellCache('hero',a.items[2],'cast',spell),_id:'grantedSpell'};
 a.items.push(cache);const before=structuredClone(a);
 const removal=enchantmentPlan(context(a),'infusion','enchant','armor','profile','remove');
 assert.deepEqual(removal.removals!.order.map(row=>row.kind),['delete-item','delete-activity','delete-effect']);
 assert.equal(removal.removals!.itemDeletions[0].itemId,'grantedSpell');
 assert.deepEqual(a,before);
 const f=fixture();Object.assign(f.actor(),structuredClone(a));const deleted:string[]=[];
 f.req.runtime.documents.items={create:async()=>{throw Error('Unexpected cache create');},delete:async(parent,id)=>{
  assert.deepEqual(parent,{type:'Actor',id:'hero'});deleted.push(id);f.actor().items=f.actor().items!.filter(row=>row._id!==id);
 },update:async(parent,id,patch)=>{
  assert.deepEqual(parent,{type:'Actor',id:'hero'});assert.deepEqual(deleted,['grantedSpell']);assert.equal(id,'armor');
  assert.deepEqual(patch,{'system.activities.-=cast':null});const target=f.actor().items!.find(row=>row._id===id)!;
  delete (target.system as any).activities.cast;return structuredClone(target);
 }};
 const commands=new EnchantmentCommands(new CommandJournal());
 assert.equal((await commands.apply(f.req,'hero','remove-cached-grant','infusion','enchant','armor','profile','remove')).phase,'confirmed');
 assert.ok(f.actor().items!.some(row=>row._id==='infusion'),'Granting source remains');
 assert.ok(!f.actor().items!.some(row=>row._id==='grantedSpell'));
 await commands.apply(f.req,'hero','remove-cached-grant','infusion','enchant','armor','profile','remove');assert.deepEqual(deleted,['grantedSpell']);
 const duplicate=structuredClone(a);duplicate.items.push({...structuredClone(cache),_id:'duplicate'});
 assert.throws(()=>enchantmentPlan(context(duplicate),'infusion','enchant','armor','profile','remove'),/cached|ambiguous/);
 const concealed=structuredClone(a);concealed.items.at(-1).system.identified=false;
 assert.throws(()=>enchantmentPlan(context(concealed),'infusion','enchant','armor','profile','remove'),/visibility/);
 const stale=structuredClone(a);stale.items.at(-1)._stats.compendiumSource='Compendium.other.spells.Item.light';
 assert.throws(()=>enchantmentPlan(context(stale),'infusion','enchant','armor','profile','remove'),/cached|source/);
}

// Native level selection scales a private usage item before profile gates and
// origin substitution. The module preview and command must rebuild it identically.
{
 const f=fixture(),a=f.actor() as any,spell=a.items[1];
 a.system.abilities.int={value:16};a.items[0].system={identifier:'wizard',levels:5,spellcasting:{progression:'full',ability:'int'}};
 a.system.spells={spell1:{value:2},spell3:{value:1}};
 spell.type='spell';spell.system={...spell.system,level:1,method:'spell',sourceItem:'class:wizard'};
 spell.system.activities.enchant.effects[0].level={min:3,max:3};
 spell.effects[0].system.changes[0]={key:'system.armor.magicalBonus',type:'override',value:'@item.level + @scaling',replacement:'origin'};
 const before=structuredClone(a),commands=new EnchantmentCommands(new CommandJournal());
 const defaultChoice=enchantmentChoice(context(a),context(a).owned[1],'enchant')!;
 assert.deepEqual(defaultChoice.levels?.map(level=>level.value),['1','2','3']);assert.equal(defaultChoice.profiles.length,0);
 const preview=await commands.preview(f.req,'hero','infusion','enchant','3');assert.equal(preview.selectedLevel,'3');
 assert.ok(preview.targets.find(target=>target.id==='armor')!.profiles[0].changes.some(change=>change.includes('3 + 3')));
 assert.equal(f.writes(),0);assert.deepEqual(a,before,'Preview never changes source flags or slots');
 assert.throws(()=>enchantmentPlan(context(a),'infusion','enchant','armor','profile','apply','4'),/casting level/);
 assert.throws(()=>enchantmentPlan(context(a),'infusion','enchant','armor','profile','apply','03'),/casting level/);
 assert.equal((await commands.apply(f.req,'hero','scaled-enchantment','infusion','enchant','armor','profile','apply','3')).phase,'confirmed');
 assert.equal(a.items[2].effects[0].system.changes[0].value,'3 + 3');
 assert.deepEqual(a.items[1],before.items[1]);assert.deepEqual(a.system.spells,before.system.spells);
 await commands.apply(f.req,'hero','scaled-enchantment','infusion','enchant','armor','profile','apply','3');assert.equal(f.writes(),1);
 f.owner(false);await assert.rejects(commands.preview(f.req,'hero','infusion','enchant','3'),/ownership/);
 const linked=structuredClone(before),template=linked.items[1];template.system.activities.enchant.effects[0].level={min:5,max:5};
 const wand={_id:'wand',type:'equipment',system:{identifier:'wand',properties:['mgc'],activities:{cast:{type:'cast',spell:{uuid:'Compendium.test.spells.Item.enchantment',level:3},consumption:{scaling:{allowed:true,max:'3'}}}}}};
 linked.items[1]={...createSpellCache('hero',wand,'cast',template),_id:'infusion'};linked.items.push(wand);
 const c=context(linked),choice=enchantmentChoice(c,c.owned[1],'enchant','5')!;
 assert.deepEqual(choice.levels?.map(level=>level.value),['3','4','5']);
 assert.ok(choice.targets.find(t=>t.id==='armor')!.profiles[0].changes.some(change=>change.includes('5 + 3')),'Native explicit level and linked Scaling retain different precedence');
 assert.equal((record(enchantmentPlan(c,'infusion','enchant','armor','profile','apply','5').payload!.system).changes as any[])[0].value,'5 + 3');
 assert.throws(()=>enchantmentPlan(c,'infusion','enchant','armor','profile','apply','6'),/casting level/);
 const alternate=structuredClone(linked);
 alternate.items.at(-1).system.activities.alternate={type:'forward',name:'Alternate cast',activity:{id:'cast'},consumption:{scaling:{allowed:true,max:'6'}}};
 alternate.items[1].system.activities.enchant.effects[0].level={min:6,max:6};
 const forward=context(alternate),forwardChoice=enchantmentChoice(forward,forward.owned[1],'enchant','6')!;
 assert.deepEqual(forwardChoice.levels?.map(row=>row.value),['1','2','3','4','5','6']);
 assert.ok(forwardChoice.targets.find(t=>t.id==='armor')!.profiles[0].changes.some(change=>change.includes('6 + 3')));
 alternate.items.at(-1).system.activities.alternate.visibility={level:{min:20}};
 const hidden=context(alternate);
 assert.throws(()=>enchantmentChoice(hidden,hidden.owned[1],'enchant','6'),/casting level/,'Unavailable Forward method cannot widen choices');

}


// A Cast rider's cache must exist before the activity update: native6.1.2
// onUpdateActivities creates a second copy when cachedSpell cannot find one.
function castRiderFixture(){
 const f=riderFixture();
 f.target.system.identifier='chain-mail';
 f.source.system.activities.enchant.effects[0].riders.activity=['strike','cast'];
 f.source.system.activities.cast={_id:'cast',type:'cast',name:'Granted bolt',spell:{uuid:'Item.bolt',level:1,ability:'int',properties:[]},consumption:{targets:[]}};
 const spell:any={_id:'bolt',uuid:'Item.bolt',type:'spell',name:'Bolt',system:{level:1,properties:[],activities:{attack:{type:'attack',attack:{type:{value:'ranged',classification:'spell'}},damage:{parts:[{number:1,denomination:6}]}}}},effects:[]};
 let denied=false,changed=false,reads=0,lost=false;
 const get=f.req.runtime.documents.get,update=f.req.runtime.documents.items.update,updateEffect=f.req.runtime.documents.effects.update;
 f.req.runtime.documents.effects.update=async(parent,id,patch)=>{
  if(!Object.hasOwn(patch,'flags.dnd5e.dependents'))return updateEffect(parent,id,patch);
  f.events.push('link-spells');const root=f.target.effects.find((e:any)=>e._id===id);
  assert.equal(root.disabled,true);root.flags??={};root.flags.dnd5e??={};root.flags.dnd5e.dependents=structuredClone(patch['flags.dnd5e.dependents']);return structuredClone(root);
 };
 f.req.runtime.access={canReadPack:()=>false,packs:()=>[]};
 f.req.runtime.documents.get=async(type,id,options)=>{
  if(type!=='Item')return get(type,id,options);
  assert.equal(id,'bolt');assert.equal(options?.minOwnership,'observer');reads++;
  return denied?null:{...structuredClone(spell),...(changed&&reads>1?{name:'Changed spell'}:{})};
 };
 f.req.runtime.documents.items.create=async(parent,data)=>{
  assert.deepEqual(parent,{type:'Actor',id:'hero'});f.events.push('cache');
  assert.equal(f.target.effects[0].disabled,true);
  assert.equal(Object.keys(f.target.system.activities??{}).length,0);
  const copy={...structuredClone(data),_id:'newcache'};f.actor().items!.push(copy as any);
  if(lost)throw Error('Lost cache acknowledgement');return copy;
 };
 f.req.runtime.documents.items.update=async(parent,id,patch)=>{
  for(const activity of Object.values(patch).map(record).filter(a=>a.type==='cast')){
   const caches=f.actor().items!.filter(i=>record(record(i.flags).dnd5e).cachedFor===`.Item.armor.Activity.${activity._id}`);
   assert.equal(caches.length,1,'Native update hook must find one exact precreated cache');
   assert.equal(record(caches[0]._stats).compendiumSource,'Item.bolt');
  }
  return update(parent,id,patch);
 };
 f.req.runtime.documents.items.delete=async(parent,id)=>{
  assert.deepEqual(parent,{type:'Actor',id:'hero'});assert.equal(id,'newcache');f.events.push('delete-cache');
  f.actor().items=f.actor().items!.filter(i=>i._id!==id);
 };
 return {...f,spell,deny:()=>{denied=true;},changeSource:()=>{changed=true;},loseCache:()=>{lost=true;}};
}
{
 const f=castRiderFixture(),commands=new EnchantmentCommands(new CommandJournal()),before=JSON.stringify([f.source,f.spell]);
 assert.equal((await commands.apply(f.req,'hero','cast-grant','infusion','enchant','armor','profile','apply')).phase,'confirmed');
 assert.deepEqual(f.events,['create:enchantment:disabled','create:base:child','create:base:child','cache','link-spells','activities','enable']);
 const cast=Object.values(f.target.system.activities).map(record).find(a=>a.type==='cast')!;
 const cache=f.actor().items!.find(i=>i._id==='newcache')!;
 assert.equal(record(record(cache.flags).dnd5e).cachedFor,`.Item.armor.Activity.${cast._id}`);
 assert.equal(record(cache.system).sourceItem,'equipment:chain-mail');
 const prepared=context(f.actor());assert.equal(linkedSpell(prepared,prepared.owned.find(i=>i._id==='newcache')!).reason,undefined);
 f.target.effects[0].disabled=true;const disabled=context(f.actor());
 assert.match(linkedSpell(disabled,disabled.owned.find(i=>i._id==='newcache')!).reason!,/inactive/);f.target.effects[0].disabled=false;
 assert.equal(JSON.stringify([f.source,f.spell]),before);
 assert.equal((await commands.apply(f.req,'hero','cast-grant','infusion','enchant','armor','profile','apply')).phase,'confirmed');assert.equal(f.events.length,7);
 assert.equal((await commands.apply(f.req,'hero','cast-remove','infusion','enchant','armor','profile','remove')).phase,'confirmed');
 assert.ok(!f.actor().items!.some(i=>i._id==='newcache'));assert.equal(Object.keys(f.target.system.activities).length,0);
}
for(const fault of ['denied','changed','lost']){
 const f=castRiderFixture(),commands=new EnchantmentCommands(new CommandJournal());
 if(fault==='denied')f.deny();else if(fault==='changed')f.changeSource();else f.loseCache();
 if(fault==='denied')await assert.rejects(commands.apply(f.req,'hero',fault,'infusion','enchant','armor','profile','apply'));
 else assert.equal((await commands.apply(f.req,'hero',fault,'infusion','enchant','armor','profile','apply')).phase,fault==='changed'?'rejected-zero-write':'partial');
 if(fault!=='lost')assert.equal(f.events.length,0);
 else {assert.equal(f.target.effects[0].disabled,true);assert.ok(!f.events.includes('activities'));const count=f.events.length;
  await commands.apply(f.req,'hero',fault,'infusion','enchant','armor','profile','apply');assert.equal(f.events.length,count);}
}
console.log('Cast enchantment riders: exact authorized cache before activity, source freshness, disabled staging, cleanup and no replay PASS');

{
 const f=castRiderFixture(),commands=new EnchantmentCommands(new CommandJournal());
 f.req.runtime.documents.items.update=async()=>{throw Error('Activity update unavailable');};
 assert.equal((await commands.apply(f.req,'hero','failed-attach','infusion','enchant','armor','profile','apply')).phase,'partial');
 assert.equal(Object.keys(f.target.system.activities??{}).length,0);
 assert.equal((await commands.apply(f.req,'hero','cleanup-partial','infusion','enchant','armor','profile','remove')).phase,'confirmed');
 assert.ok(!f.actor().items!.some(i=>i._id==='newcache'),'Explicit parent references clean up the cache before its activity exists');
}
for(const unsafe of ['transferred','nested']){
 const f=castRiderFixture(),commands=new EnchantmentCommands(new CommandJournal());
 if(unsafe==='transferred')f.spell.effects=[{type:'base',transfer:true,system:{changes:[]}}];
 else f.spell.system.activities.nested={type:'cast',spell:{uuid:'Item.other'}};
 await assert.rejects(commands.apply(f.req,'hero',unsafe,'infusion','enchant','armor','profile','apply'),/automatic grants|nested/);assert.equal(f.events.length,0);
}

function itemRiderFixture(){
 const f=fixture();(f.actor().system as any).abilities.str={value:16};
 const grant=f.actor().items![1] as any,target=f.actor().items![2] as any;
 grant.system.activities.enchant.effects[0].riders={item:['Item.gift']};
 f.req.runtime.documents.items={create:async()=>{throw Error('Unexpected create');},update:async()=>{throw Error('Unexpected update');},delete:async()=>{throw Error('Unexpected delete');}};
 const gift:any={_id:'gift',uuid:'Item.gift',type:'weapon',name:'Granted blade',system:{identifier:'gift',type:{value:'simpleM'},quantity:2,container:null,equipped:true,properties:['mgc'],attunement:'',attuned:false,
  uses:{max:'3',spent:1,recovery:[{period:'lr',type:'recoverAll'}]},activities:{strike:{type:'attack',attack:{type:{classification:'weapon',value:'melee'}},damage:{parts:[]}}}},
  effects:[{_id:'bonus',type:'base',transfer:true,system:{changes:[{key:'system.abilities.str.value',type:'add',value:'2'}]}}]};
 let deny=false,lose=false;const events:string[]=[],get=f.req.runtime.documents.get;
 f.req.runtime.access={canReadPack:()=>false,packs:()=>[]};
 f.req.runtime.documents.get=async(type,id,options)=>type==='Item'?(assert.equal(id,'gift'),assert.equal(options?.minOwnership,'observer'),deny?null:structuredClone(gift)):get(type,id,options);
 f.req.runtime.documents.items.create=async(parent,data)=>{
  assert.deepEqual(parent,{type:'Actor',id:'hero'});assert.equal(target.effects[0].disabled,true);
  events.push('item');const copy:Record<string,unknown>={...structuredClone(data),_id:'giftcopy'};f.actor().items!.push(copy as any);
  assert.equal(record(record(copy.flags).dnd5e).dependentOn,'Actor.hero.Item.armor.ActiveEffect.effect1');
  assert.equal(context(f.actor()).bindings['abilities.str.value'],16,'Staged item transfers stay inactive');
  if(lose)throw Error('Lost item acknowledgement');return copy;
 };
 f.req.runtime.documents.items.delete=async(parent,id)=>{assert.equal(id,'giftcopy');events.push('remove-item');f.actor().items=f.actor().items!.filter(i=>i._id!==id);};
 f.req.runtime.documents.effects.update=async(parent,id,patch)=>{
  const root=target.effects.find((e:any)=>e._id===id);
  if(patch.disabled===false){events.push('enable');root.disabled=false;}
  else {events.push('link');root.flags??={};root.flags.dnd5e??={};root.flags.dnd5e.dependents=structuredClone(patch['flags.dnd5e.dependents']);}
  return structuredClone(root);
 };
 return {...f,target,grant,gift,events,deny:()=>{deny=true;},loseItem:()=>{lose=true;}};
}
{
 const f=itemRiderFixture(),commands=new EnchantmentCommands(new CommandJournal()),before=JSON.stringify([f.grant,f.gift]);
 assert.equal((await commands.apply(f.req,'hero','item-grant','infusion','enchant','armor','profile','apply')).phase,'confirmed');
 assert.equal(context(f.actor()).bindings['abilities.str.value'],18);
 assert.deepEqual(f.events,['item','enable']);
 const copy=f.actor().items!.find(i=>i._id==='giftcopy')!;
 assert.equal(record(copy.system).quantity,2);assert.equal(record(copy.system).container,null);
 assert.equal(record(record(record(copy.flags).dnd5e).enchantment).origin,'Actor.hero.Item.armor.ActiveEffect.effect1');
 assert.equal(JSON.stringify([f.grant,f.gift]),before);
 await commands.apply(f.req,'hero','item-grant','infusion','enchant','armor','profile','apply');assert.equal(f.events.length,2);
 assert.equal((await commands.apply(f.req,'hero','item-remove','infusion','enchant','armor','profile','remove')).phase,'confirmed');
 assert.ok(!f.actor().items!.some(i=>i._id==='giftcopy'));assert.equal(context(f.actor()).bindings['abilities.str.value'],16);
}
for(const fault of ['denied','lost','container','advancement','effect-origin']){
 const f=itemRiderFixture(),commands=new EnchantmentCommands(new CommandJournal());
 if(fault==='denied')f.deny();else if(fault==='lost')f.loseItem();else if(fault==='container')f.gift.type='container';else if(fault==='effect-origin')f.gift.effects[0].origin='Actor.other';else f.gift.system.advancement=[{type:'ItemGrant'}];
 if(fault!=='lost'){await assert.rejects(commands.apply(f.req,'hero',fault,'infusion','enchant','armor','profile','apply'));assert.equal(f.writes(),0);}
 else{assert.equal((await commands.apply(f.req,'hero',fault,'infusion','enchant','armor','profile','apply')).phase,'partial');assert.equal(f.target.effects[0].disabled,true);
  await commands.apply(f.req,'hero',fault,'infusion','enchant','armor','profile','apply');assert.equal(f.events.length,1);}
}
console.log('Enchantment item grants: caller-readable source, preserved item mechanics, disabled staging, exact dependencies/removal and no replay PASS');

// Copying a creature activity definition does not use it. Native item creation
// creates Cast caches only; permanent configured forms stay available on the gift.
{
 const f=itemRiderFixture(),commands=new EnchantmentCommands(new CommandJournal());
 f.gift.system.activities.summon={type:'summon',summon:{mode:''},profiles:[{_id:'creature',uuid:'Actor.creature',count:'1'}]};
 f.gift.system.activities.transform={type:'transform',transform:{mode:'form'},duration:{units:'perm'},effects:[{_id:'form'}]};
 f.gift.effects.push({_id:'form',name:'Stone form',type:'base',transfer:false,system:{changes:[{key:'system.abilities.str.value',type:'add',value:'1'}]}});
 const before=structuredClone(f.gift);
 assert.equal((await commands.apply(f.req,'hero','creature-item','infusion','enchant','armor','profile','apply')).phase,'confirmed');
 const copy=f.actor().items!.find(i=>i._id==='giftcopy')!;
 assert.deepEqual(record(copy.system).activities,f.gift.system.activities);
 assert.deepEqual(copy.effects,f.gift.effects);
 assert.deepEqual(f.gift,before);
 assert.deepEqual(f.events,['item','enable'],'Definition copying creates only the granted item');
 assert.equal((await commands.apply(f.req,'hero','creature-remove','infusion','enchant','armor','profile','remove')).phase,'confirmed');
 assert.ok(!f.actor().items!.some(i=>i._id==='giftcopy'));
}
// A stored enchantment activity/profile is inert item content, just like a
// configured form. Copying the item must not execute its future-use grants.
{
 const f=itemRiderFixture(),commands=new EnchantmentCommands(new CommandJournal());
 f.gift.system.activities.enchant={_id:'enchant',type:'enchant',effects:[{_id:'template',riders:{activity:['strike'],effect:[],item:['Item.future']}}],duration:{units:'hour',value:'1'}};
 f.gift.flags={dnd5e:{riders:{activity:['strike'],effect:[]}}};
 f.gift.effects.push({_id:'template',type:'enchantment',transfer:false,name:'Future enchantment',duration:{seconds:60},system:{changes:[{key:'system.properties',type:'add',value:'mgc'}],rider:{activities:['strike'],items:['Item.future']}}});
 const before=structuredClone(f.gift);
 assert.equal((await commands.apply(f.req,'hero','inert-enchantment','infusion','enchant','armor','profile','apply')).phase,'confirmed');
 const copy=f.actor().items!.find(row=>row._id==='giftcopy')!;
 assert.deepEqual(record(copy.system).activities,f.gift.system.activities);
 assert.deepEqual(copy.effects,f.gift.effects);
 assert.deepEqual(record(record(copy.flags).dnd5e).riders,f.gift.flags.dnd5e.riders);
 assert.deepEqual(f.events,['item','enable'],'Copying definitions does not execute their nested item grants');
 assert.deepEqual(f.gift,before);
 assert.equal((await commands.apply(f.req,'hero','inert-remove','infusion','enchant','armor','profile','remove')).phase,'confirmed');
}

// Granted items with Cast activities stage their caches before attaching the
// activities, exactly as direct Cast riders do. A lost write never repeats.
function castingItemFixture(){
 const f=itemRiderFixture(),get=f.req.runtime.documents.get;
 f.gift.system.activities.cast={_id:'cast',type:'cast',name:'Gift spell',spell:{uuid:'Item.bolt',level:1,properties:[]},consumption:{targets:[]}};
 const spell:any={_id:'bolt',uuid:'Item.bolt',type:'spell',name:'Bolt',system:{level:1,properties:[],activities:{}},effects:[]};
 let deny=false,lose=false,change=false,reads=0;
 f.req.runtime.documents.get=async(type,id,options)=>{
  if(type!=='Item'||id!=='bolt')return get(type,id,options);
  assert.equal(options?.minOwnership,'observer');reads++;
  return deny?null:{...structuredClone(spell),...(change&&reads>1?{name:'Changed spell'}:{})};
 };
 const create=f.req.runtime.documents.items.create;
 f.req.runtime.documents.items.create=async(parent,data)=>{
  if(data.type!=='spell'){
   assert.equal(Object.values(record(record(data.system).activities)).some(raw=>record(raw).type==='cast'),false,'No automatic cache creation during staging');
   return create(parent,data);
  }
  f.events.push('cache');assert.equal(f.target.effects[0].disabled,true);
  assert.equal(record(record(data.flags).dnd5e).cachedFor,'.Item.giftcopy.Activity.cast');
  const copy={...structuredClone(data),_id:'giftspell'};f.actor().items!.push(copy as any);
  if(lose)throw Error('Lost nested cache acknowledgement');return copy;
 };
 f.req.runtime.documents.items.update=async(parent,id,patch)=>{
  assert.equal(id,'giftcopy');f.events.push('activities');
  const gift=f.actor().items!.find(row=>row._id===id)!;
  for(const [key,value] of Object.entries(patch)){
   assert.ok(key.startsWith('system.activities.'));
   const activity=record(value),activityId=key.slice('system.activities.'.length);
   if(activity.type==='cast')assert.equal(f.actor().items!.filter(row=>record(record(row.flags).dnd5e).cachedFor===`.Item.${id}.Activity.${activityId}`).length,1,'Native update hook sees one exact cache');
   record(record(gift.system).activities)[activityId]=structuredClone(value);
  }
  return structuredClone(gift);
 };
 const del=f.req.runtime.documents.items.delete;
 f.req.runtime.documents.items.delete=async(parent,id)=>{
  if(id!=='giftspell')return del(parent,id);
  f.events.push('remove-cache');f.actor().items=f.actor().items!.filter(row=>row._id!==id);
 };
 return {...f,spell,denySpell:()=>{deny=true;},loseSpell:()=>{lose=true;},changeSpell:()=>{change=true;}};
}
{
 const f=castingItemFixture(),commands=new EnchantmentCommands(new CommandJournal()),before=JSON.stringify([f.gift,f.spell]);
 assert.equal((await commands.apply(f.req,'hero','casting-item','infusion','enchant','armor','profile','apply')).phase,'confirmed');
 const prepared=context(f.actor()),spell=prepared.owned.find(row=>row._id==='giftspell')!;
 assert.equal(linkedSpell(prepared,spell).reason,undefined);
 assert.deepEqual(f.events,['item','cache','link','activities','enable']);
 assert.equal(JSON.stringify([f.gift,f.spell]),before);
 await commands.apply(f.req,'hero','casting-item','infusion','enchant','armor','profile','apply');assert.equal(f.events.length,5);
 assert.equal((await commands.apply(f.req,'hero','casting-item-remove','infusion','enchant','armor','profile','remove')).phase,'confirmed');
 assert.ok(!f.actor().items!.some(row=>['giftcopy','giftspell'].includes(String(row._id))));
 assert.ok(f.events.indexOf('remove-cache')<f.events.indexOf('remove-item'));
}
for(const fault of ['denied','changed','lost','nested','applied-enchantment']){
 const f=castingItemFixture(),commands=new EnchantmentCommands(new CommandJournal());
 if(fault==='denied')f.denySpell();else if(fault==='changed')f.changeSpell();else if(fault==='lost')f.loseSpell();
 else if(fault==='nested')f.spell.system.activities.nested={type:'cast',spell:{uuid:'Item.other'}};
 else f.gift.effects.push({_id:'active',type:'enchantment',transfer:true,system:{changes:[]}});
 if(['denied','nested','applied-enchantment'].includes(fault)){
  await assert.rejects(commands.apply(f.req,'hero',fault,'infusion','enchant','armor','profile','apply'));assert.equal(f.writes(),0);
 }else{
  const result=await commands.apply(f.req,'hero',fault,'infusion','enchant','armor','profile','apply');
  assert.notEqual(result.phase,'confirmed');assert.ok(!f.events.includes('enable'));
  const count=f.events.length;await commands.apply(f.req,'hero',fault,'infusion','enchant','armor','profile','apply');assert.equal(f.events.length,count);
  if(fault==='lost'){
   assert.equal((await commands.apply(f.req,'hero','cleanup-lost-cache','infusion','enchant','armor','profile','remove')).phase,'confirmed');
   assert.ok(!f.actor().items!.some(row=>['giftcopy','giftspell'].includes(String(row._id))),'Interrupted staging still exposes the exact cleanup graph');
  }
 }
}


{
 const a=structuredClone(actor);a.items[2].system.proficient=0;
 a.items[1].system.prof={flat:999};a.items[2].system.prof={flat:999};
 a.effects=[{system:{changes:[{key:'system.attributes.prof',type:'override',value:7,phase:'final'}]}}];
 a.items[1].effects[0].system.changes=[
  {key:'name',type:'override',replacement:'origin',value:'@item.prof.flat / @item.prof.multiplier / @item.prof / @prof'},
  {key:'system.description.value',type:'override',replacement:'target',value:'@item.prof.flat / @item.prof.hasProficiency'},
 ];
 const before=structuredClone(a),plan=enchantmentPlan(context(a),'infusion','enchant','armor','profile','apply');
 assert.deepEqual((record(plan.payload!.system).changes as any[]).map(row=>row.value),['2 / 1 / 2 / 7','0 / 0']);
 const dice=prepareCharacterContext(a,{rulesVersion:'modern',proficiencyMode:'dice'}).context;
 assert.equal((record(enchantmentPlan(dice,'infusion','enchant','armor','profile','apply').payload!.system).changes as any[])[0].value,'2 / 1 / 1d4 / 1d14');
 assert.deepEqual(a,before);
}
console.log('Enchantment item proficiency: exact origin/target snapshots, literal dice and source preservation PASS');

// Native6.1.2 EnchantActivity.applyEnchantment resolves profile.uuid rather than
// the same-ID owned effect. collectRiders still resolves local IDs on the grant.
function externalProfileFixture(){
 const f=fixture();
 const grant=f.actor().items![1] as any;
 grant.system.activities.enchant.effects[0].uuid='Item.template.ActiveEffect.remote';
 const template:any={_id:'template',uuid:'Item.template',name:'Template',type:'feat',system:{},effects:[
  {_id:'remote',type:'enchantment',name:'Linked defense',transfer:false,system:{changes:[{key:'system.armor.magicalBonus',type:'add',value:'@prof',replacement:'origin'}]}}
 ]};
 let denied=false,reads=0,changeAfter=Infinity;
 const get=f.req.runtime.documents.get;
 f.req.runtime.access={canReadPack:()=>false,packs:()=>[]};
 f.req.runtime.documents.get=async(type,id,options)=>{
  if(type!=='Item')return get(type,id,options);
  assert.equal(id,'template');assert.equal(options?.minOwnership,'observer');reads++;
  if(reads>changeAfter)template.effects[0].name='Changed source';
  return denied?null:structuredClone(template);
 };
 return {...f,grant,template,deny:()=>{denied=true;},changeDuringApply:()=>{changeAfter=reads+1;}};
}
{
 const f=externalProfileFixture(),commands=new EnchantmentCommands(new CommandJournal()),before=JSON.stringify(f.template);
 const preview=await commands.preview(f.req,'hero','infusion','enchant','');
 assert.ok(preview.sourceToken);assert.equal(preview.profiles[0].label,'Linked defense');
 assert.equal(preview.targets.find(target=>target.id==='armor')!.profiles[0].changes[0],'Armor Class bonus: add 2');
 const applied=await commands.apply(f.req,'hero','external-apply','infusion','enchant','armor','profile','apply','',preview.sourceToken);
 assert.equal(applied.phase,'confirmed');assert.equal(f.writes(),1);
 const effect=(f.actor().items![2].effects as any[])[0];
 assert.equal(effect.name,'Linked defense');assert.equal(effect.system.changes[0].value,'2');
 assert.equal(effect.system.origin.activity,'Actor.hero.Item.infusion.Activity.enchant');assert.equal(effect.system.origin.profile,'profile');
 assert.equal(effect.flags.dnd5e.enchantmentProfile,'profile','Activity ref ID is distinct from remote effect ID');
 assert.equal(JSON.stringify(f.template),before,'Remote source stays unchanged');
 f.deny();assert.equal((await commands.apply(f.req,'hero','external-apply','infusion','enchant','armor','profile','apply','',preview.sourceToken)).phase,'confirmed');
 assert.equal(f.writes(),1,'A retried receipt does not resolve/reapply sources');
 assert.equal((await commands.apply(f.req,'hero','external-remove','infusion','enchant','armor','profile','remove')).phase,'confirmed','Stored exact bundle can be removed without the remote source');
}
for(const fault of ['changed','denied','missing-token','actor','epoch','during-apply'] as const){
 const f=externalProfileFixture(),commands=new EnchantmentCommands(new CommandJournal());
 const preview=await commands.preview(f.req,'hero','infusion','enchant','');
 if(fault==='changed')f.template.effects[0].system.changes[0].value='99';
 if(fault==='denied')f.deny();
 if(fault==='actor')f.actor().name='Changed character';
 if(fault==='epoch')(f.world().identity as any).runtimeEpoch='new';
 if(fault==='during-apply')f.changeDuringApply();
 const apply=()=>commands.apply(f.req,'hero',`external-${fault}`,'infusion','enchant','armor','profile','apply','',fault==='missing-token'?'':preview.sourceToken);
 if(fault==='during-apply')assert.notEqual((await apply()).phase,'confirmed');
 else {const rejected=await apply();assert.equal(rejected.phase,'rejected-zero-write');assert.match(String(rejected.message),/preview changed/);}
 assert.equal(f.writes(),0,fault);
}
for(const fault of ['concealed','unidentified','duplicate','malformed','undeclared','timed'] as const){
 const f=externalProfileFixture(),commands=new EnchantmentCommands(new CommandJournal());
 if(fault==='concealed')f.template.effects[0].system.isConcealed=true;
 if(fault==='unidentified')f.template.system.identified=false;
 if(fault==='duplicate')f.template.effects.push(structuredClone(f.template.effects[0]));
 if(fault==='malformed')f.grant.system.activities.enchant.effects[0].uuid='ActiveEffect.remote';
 if(fault==='undeclared')f.grant.system.activities.enchant.effects[0].uuid='Compendium.private.pack.Item.template.ActiveEffect.remote';
 if(fault==='timed')f.template.effects[0].duration={rounds:1};
 const preview=await commands.preview(f.req,'hero','infusion','enchant','');
 assert.ok(preview.profiles[0].unavailable,fault);
 if(fault==='concealed'||fault==='unidentified')assert.ok(!JSON.stringify(preview).includes('Linked defense'));
 await assert.rejects(commands.apply(f.req,'hero',`external-${fault}`,'infusion','enchant','armor','profile','apply','',preview.sourceToken));
 assert.equal(f.writes(),0,fault);
}
console.log('External enchantment profiles: exact authorized sources, origin identity, safe preview, source/actor/epoch freshness, removal and no replay PASS');
{
 const f=externalProfileFixture(),commands=new EnchantmentCommands(new CommandJournal());
 f.grant.system.activities.strike={type:'utility',name:'Local rider'};
 f.template.effects[0].system.rider={activities:['strike']};
 f.template.system.activities={strike:{type:'utility',name:'Wrong remote rider'}};
 const preview=await commands.preview(f.req,'hero','infusion','enchant','');
 const changes=preview.targets.find(target=>target.id==='armor')!.profiles[0].changes;
 assert.ok(changes.includes('Grants activity: Local rider'));assert.ok(!changes.includes('Grants activity: Wrong remote rider'));
 const uuid='Compendium.dnd5e.items.Item.template';
 f.grant.system.activities.enchant.effects[0].uuid=uuid+'.ActiveEffect.remote';f.template.uuid=uuid;
 f.req.runtime.access={canReadPack:id=>id==='dnd5e.items',packs:()=>[{id:'dnd5e.items',type:'Item',label:'Items'}] as any};
 f.req.runtime.compendium={getById:async(type:string,id:string)=>{assert.equal(type,'Item');assert.equal(id,uuid);return structuredClone(f.template);}} as any;
 const catalog=await commands.preview(f.req,'hero','infusion','enchant','');assert.equal(catalog.profiles[0].unavailable,undefined);
 f.req.runtime.access.canReadPack=()=>false;
 const denied=await commands.apply(f.req,'hero','pack-revoked','infusion','enchant','armor','profile','apply','',catalog.sourceToken);
 assert.equal(denied.phase,'rejected-zero-write');assert.equal(f.writes(),0);
}

// Retaining an inactive use-time template is distinct from applying its rules.
{
 const f=riderFixture(),commands=new EnchantmentCommands(new CommandJournal()),template=f.source.effects[1];
 Object.assign(template,{duration:{seconds:60},statuses:['unconscious','incapacitated']});
 f.source.effects[2].statuses=['poisoned'];template.system.rider={statuses:['poisoned']};template.system.conditions='{"and":[]}';
 const before=JSON.stringify(f.source);
 const outcome=await commands.apply(f.req,'hero','inert-template','infusion','enchant','armor','profile','apply');
 assert.equal(outcome.phase,'confirmed',String(outcome.message));
 const copy=f.target.effects.find((e:any)=>e.name===template.name),strike=Object.values(f.target.system.activities).find((a:any)=>a.type==='attack') as any;
 assert.equal(copy.transfer,false);assert.deepEqual(copy.duration,template.duration);assert.deepEqual(copy.system.rider,template.system.rider);
 assert.equal(strike.effects[0]._id,copy._id);assert.equal(JSON.stringify(f.source),before);
 const prepared=context(f.actor());
 assert.equal(prepared.conditions?.statuses.has('unconscious'),false);
 assert.equal(prepared.conditions?.statuses.has('poisoned'),true,'Only the distinct permanent direct rider transfers');
 const {activityEffectChoice}=await import('../rules/activities/effect-application');
 assert.match(activityEffectChoice(prepared,prepared,'armor',strike._id).profiles[0].unavailable!,/world-time\/combat/,'Later use still requires its timed workflow');
 assert.equal((await commands.apply(f.req,'hero','remove-inert-template','infusion','enchant','armor','profile','remove')).phase,'confirmed');
 assert.equal(f.target.effects.length,0);assert.equal(Object.keys(f.target.system.activities).length,0);
}

for(const transfer of [true,undefined]){
 const f=riderFixture();f.source.effects[1].transfer=transfer;f.source.effects[1].duration={seconds:60};
 assert.throws(()=>enchantmentPlan(context(f.actor()),'infusion','enchant','armor','profile','apply'),/duration/,'Only explicitly non-transferred activity templates get inert copy admission');
}

// Native v14 update acknowledgements are deltas, not whole effects.
for(const fault of ['none','wrong-id','missing-change','unrelated-change']){
 const f=riderFixture(),commands=new EnchantmentCommands(new CommandJournal());
 const update=f.req.runtime.documents.effects.update;
 f.req.runtime.documents.effects.update=async(parent,id,patch)=>{
  await update(parent,id,patch);
  if(fault==='unrelated-change')f.target.name='Concurrent edit';
  return {_id:fault==='wrong-id'?'other':id,...(fault==='missing-change'?{}:patch),_stats:{modifiedTime:123}};
 };
 const result=await commands.apply(f.req,'hero','native-delta','infusion','enchant','armor','profile','apply');
 assert.equal(result.phase==='confirmed',fault==='none',`Native delta acknowledgement: ${fault}`);
 const writes=f.events.length;
 await commands.apply(f.req,'hero','native-delta','infusion','enchant','armor','profile','apply');
 assert.equal(f.events.length,writes,'Delta receipts never authorize replay');
}

// Foundry v14 serializes activity deletion as a ForcedDeletion marker.
for(const marker of [{__$OPERATOR$__:'ForcedDeletion'},{__$OPERATOR$__:'Other'}]){
 const f=riderFixture(),commands=new EnchantmentCommands(new CommandJournal());
 assert.equal((await commands.apply(f.req,'hero','marker-create','infusion','enchant','armor','profile','apply')).phase,'confirmed');
 const update=f.req.runtime.documents.items.update;
 f.req.runtime.documents.items.update=async(parent,id,patch)=>{
  const result=await update(parent,id,patch),key=Object.keys(patch).find(k=>k.startsWith('system.activities.-='));
  return key?{_id:id,system:{activities:{[key.slice('system.activities.-='.length)]:marker}}}:result;
 };
 const result=await commands.apply(f.req,'hero','marker-remove','infusion','enchant','armor','profile','remove');
 assert.equal(result.phase==='confirmed',marker.__$OPERATOR$__==='ForcedDeletion');
 if(result.phase==='confirmed'){assert.equal(f.target.effects.length,0);assert.equal(Object.keys(f.target.system.activities).length,0);}
}

// A rest-limited root keeps its dependency graph in the existing rest executor.
{
 const f=fixture(),source:any=(f.actor().items!.find(item=>item._id==='infusion')!.effects as any[])[0];
 source.duration={value:null,expiry:'longRest',expired:false};source.flags={dnd5e:{isTemporary:true}};
 const c=context(f.actor()),preview=enchantmentChoice(c,c.owned[1],'enchant')!;
 assert.ok(preview.targets.find(t=>t.id==='armor')!.profiles[0].changes.includes('Expires on the next long rest.'));
 const commands=new EnchantmentCommands(new CommandJournal());
 assert.equal((await commands.apply(f.req,'hero','rest-enchant','infusion','enchant','armor','profile','apply')).phase,'confirmed');
 assert.equal(restExpiry(f.actor() as any,'short').deletions.length,0);
 assert.equal(restExpiry(f.actor() as any,'long').deletions.length,1);
 const target:any=f.actor().items!.find(item=>item._id==='armor')!,root=target.effects[0];
 target.effects.push({_id:'dependent',type:'base',flags:{dnd5e:{dependentOn:root._id}},system:{changes:[]}});
 assert.deepEqual(restExpiry(f.actor() as any,'long').deletions.map(row=>row.effectId),['dependent',root._id]);
}


function containerRiderFixture(){
 const f=itemRiderFixture(),get=f.req.runtime.documents.get;
 const bag:any={_id:'bag',type:'container',name:'Source bag',system:{quantity:1,container:null,activities:{}},effects:[]};
 const child:any={_id:'contained',type:'loot',name:'Source contents',system:{quantity:3,container:'bag',activities:{}},effects:[]};
 const source:any={_id:'sourcehero',type:'character',system:{},items:[bag,child]};
 f.grant.system.activities.enchant.effects[0].riders.item=['Actor.sourcehero.Item.bag'];
 let denied=false,changed=false,reads=0,created=0,lose=false;
 f.req.runtime.documents.get=async(type,id,options)=>{
  if(type!=='Actor'||id!=='sourcehero')return get(type,id,options);
  assert.equal(options?.minOwnership,'owner');if(denied)throw Error('Source ownership unavailable');
  reads++;const current=structuredClone(source);
  if(changed&&reads>1)current.items.push({_id:'late',type:'loot',system:{container:'bag',quantity:1}});
  return current;
 };
 f.req.runtime.documents.fetchByUuid=async(uuid,options)=>{
  assert.equal(options?.minOwnership,'observer');
  const item=source.items.find((item:any)=>uuid===`Actor.sourcehero.Item.${item._id}`);
  return item?{...structuredClone(item),uuid}:null;
 };
 f.req.runtime.documents.items.create=async(parent,data)=>{
  assert.equal(f.target.effects[0].disabled,true);f.events.push('copy');
  const copy={...structuredClone(data),_id:`containercopy${++created}`};f.actor().items!.push(copy as any);
  if(lose&&created===2)throw Error('Lost contained item receipt');return copy;
 };
 f.req.runtime.documents.items.delete=async(parent,id)=>{
  assert.ok(!f.actor().items!.some(item=>record(item.system).container===id),'Contents must be deleted first');
  f.events.push(`delete:${id}`);f.actor().items=f.actor().items!.filter(item=>item._id!==id);
 };
 return {...f,source,bag,child,denySource:()=>{denied=true;},changeContents:()=>{changed=true;},loseContents:()=>{lose=true;}};
}
{
 const f=containerRiderFixture(),commands=new EnchantmentCommands(new CommandJournal()),before=JSON.stringify(f.source);
 assert.equal((await commands.apply(f.req,'hero','container','infusion','enchant','armor','profile','apply')).phase,'confirmed');
 const copies=f.actor().items!.filter(item=>String(item._id).startsWith('containercopy'));
 assert.equal(copies.length,2);assert.equal(record(copies[0].system).container,null);
 assert.equal(record(copies[1].system).container,copies[0]._id);assert.equal(record(copies[1].system).quantity,3);
 assert.equal(JSON.stringify(f.source),before);
 await commands.apply(f.req,'hero','container','infusion','enchant','armor','profile','apply');assert.equal(f.events.filter(e=>e==='copy').length,2);
 // Adding an unrelated item to the copy must block cleanup, without any deletion.
 f.actor().items!.push({_id:'unrelated',type:'loot',system:{container:copies[0]._id}} as any);
 await assert.rejects(commands.apply(f.req,'hero','foreign','infusion','enchant','armor','profile','remove'),/unrelated contents/);
 assert.ok(!f.events.some(event=>event.startsWith('delete:')));
 record(f.actor().items!.find(item=>item._id==='unrelated')!.system).container=null;
 assert.equal((await commands.apply(f.req,'hero','container-remove','infusion','enchant','armor','profile','remove')).phase,'confirmed');
 assert.deepEqual(f.events.filter(event=>event.startsWith('delete:')),['delete:containercopy2','delete:containercopy1']);
 assert.ok(f.actor().items!.some(item=>item._id==='unrelated'));assert.equal(JSON.stringify(f.source),before);
}
for(const fault of ['denied','changed','lost','cycle','unidentified','depth','count']){
 const f=containerRiderFixture(),commands=new EnchantmentCommands(new CommandJournal());
 if(fault==='denied')f.denySource();else if(fault==='changed')f.changeContents();else if(fault==='lost')f.loseContents();
 else if(fault==='cycle'){f.child.type='container';f.bag.system.container='contained';}else if(fault==='unidentified')f.child.system.identified=false;
 else if(fault==='count')for(let n=0;n<31;n++)f.source.items.push({_id:`extra${n}`,type:'loot',system:{container:'bag'}});
 else{f.child.type='container';let parent='contained';for(let n=0;n<5;n++){const id=`deep${n}`;f.source.items.push({_id:id,type:'container',system:{container:parent}});parent=id;}}
 if(['denied','cycle','unidentified','depth','count'].includes(fault)){
  await assert.rejects(commands.apply(f.req,'hero',fault,'infusion','enchant','armor','profile','apply'));assert.equal(f.writes(),0);
 }else{
  assert.notEqual((await commands.apply(f.req,'hero',fault,'infusion','enchant','armor','profile','apply')).phase,'confirmed');
  assert.ok(!f.events.includes('enable'));const count=f.events.length;
  await commands.apply(f.req,'hero',fault,'infusion','enchant','armor','profile','apply');assert.equal(f.events.length,count);
  if(fault==='lost')assert.equal((await commands.apply(f.req,'hero','cleanup','infusion','enchant','armor','profile','remove')).phase,'confirmed');
 }
}
console.log('Owned container grants preserve complete membership, remap parent IDs and clean only their own contents without replay PASS');


// Picker eligibility follows the same source restrictions as server application.
{
 const a=structuredClone(actor);
 a.items.push({_id:'spellTarget',type:'spell',name:'Spell target',system:{}},
    {_id:'wrongCategory',type:'equipment',name:'Ring',system:{type:{value:'trinket'}}});
 const c=context(a),choice=enchantmentChoice(c,c.owned[1],'enchant')!;
 assert.equal(choice.targetType,'equipment');
 assert.deepEqual(enchantmentTargetChoices(choice).map(target=>target.id),['armor']);
 assert.throws(()=>enchantmentPlan(c,'infusion','enchant','spellTarget','profile','apply'),/wrong type/);
 assert.throws(()=>enchantmentPlan(c,'infusion','enchant','wrongCategory','profile','apply'),/wrong category/);
 const appliedChoice=enchantmentChoice(projected,projected.owned[1],'enchant')!;
 assert.ok(enchantmentTargetChoices(appliedChoice).some(target=>target.id==='armor'),'Applied effect remains removable after eligibility changes');
 const spellSource=structuredClone(a);spellSource.items[1].system.activities.enchant.restrictions={type:'spell',allowMagical:true};
 const sc=context(spellSource),spellChoice=enchantmentChoice(sc,sc.owned[1],'enchant')!;
 assert.deepEqual(enchantmentTargetChoices(spellChoice).map(target=>target.id),['spellTarget'],'Explicit spell targets are not globally forbidden');
}
console.log('Shared enchantment target presentation and unchanged apply validation PASS');

for(const cost of ['1','1d2'])for(const bundled of [false,true]){
 const f=bundled?riderFixture():fixture(),pay=applicationPayments(f,'infusion','enchant',cost),commands=new EnchantmentCommands(new CommandJournal());
 const preview=await commands.preview(f.req,'hero','infusion','enchant','',applicationUse);
 const result=await commands.apply(f.req,'hero','paid-enchant','infusion','enchant','armor','profile','apply',preview.selectedLevel??'',preview.sourceToken??'',applicationUse,preview.useToken);
 assert.equal(result.phase,'confirmed',JSON.stringify(result));assert.equal(pay.payments(),1);
 assert.equal(record(pay.item.system).uses&&record(record(pay.item.system).uses).spent,cost==='1'?1:2);
 await commands.apply(f.req,'hero','paid-enchant','infusion','enchant','armor','profile','apply',preview.selectedLevel??'',preview.sourceToken??'',applicationUse,preview.useToken);
 assert.equal(pay.payments(),1);
 assert.equal((await commands.apply(f.req,'hero','remove-paid-enchant','infusion','enchant','armor','profile','remove')).phase,'confirmed');
 assert.equal(pay.payments(),1,'Removal does not charge again');
}
for(const fault of ['lost-cost','lost-effect','stale','unsupported','unaffordable']){
 const f=fixture(),pay=applicationPayments(f,'infusion','enchant',fault==='unaffordable'?'1d2':'1'),commands=new EnchantmentCommands(new CommandJournal());
 if(fault==='unaffordable')record(pay.item.system).uses={max:'1',spent:0};
 if(fault==='unsupported')(pay.item.effects as any[])[0].duration={seconds:60};
 const preview=await commands.preview(f.req,'hero','infusion','enchant','',applicationUse);
 if(fault==='stale')f.actor().name='Changed';if(fault==='lost-cost')pay.loseCost();if(fault==='lost-effect')f.lose();
 const apply=()=>commands.apply(f.req,'hero','paid-fault','infusion','enchant','armor','profile','apply',preview.selectedLevel??'',preview.sourceToken??'',applicationUse,preview.useToken);
 if(fault==='unsupported'){await assert.rejects(apply());assert.equal(pay.payments(),0);continue;}
 const result=await apply();
 assert.equal(result.phase,fault==='lost-cost'?'uncertain':fault==='lost-effect'?'partial':fault==='unaffordable'?'unaffordable':'rejected-zero-write',JSON.stringify(result));
 assert.equal(pay.payments(),['stale','unaffordable'].includes(fault)?0:1);assert.equal(f.writes(),fault==='lost-effect'?1:0);
 await apply();assert.equal(pay.payments(),['stale','unaffordable'].includes(fault)?0:1);
}
console.log('Composed enchantments: simple/bundled, deterministic/random costs, preflight, partial replies, no replay and free removal PASS');
for(const extra of [{use:{...applicationUse,forged:'x'}},{use:{...applicationUse,cause:4}},{use:applicationUse,useToken:'unexpected'}]){
 const f=fixture();Object.assign(f.req,{method:'POST',json:async()=>({action:'preview',actorId:'hero',itemId:'infusion',activityId:'enchant',level:'',...extra})});
 const response=await enchantmentRoutes.enchantment(f.req,{params:Promise.resolve({systemId:'dnd5e',route:['enchantment']})}) as {status:number};assert.equal(response.status,400);assert.equal(f.writes(),0);
}
