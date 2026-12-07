import {planRecovery} from '../rules/shared/recovery';
import assert from 'node:assert/strict';
import {evaluateCharacter, prepareCharacterContext} from '../rules/evaluate';
import {findRoll} from '../rules/shared/rolls';
import {planConsumption} from '../rules/activities/consumption';
import {activityUnavailable,isActivityTemplate} from '../rules/activities/availability';

const actor:any={type:'character',system:{abilities:{str:{value:16}}},items:[{_id:'class',type:'class',system:{identifier:'warlock',levels:3}},
    {_id:'blade',type:'weapon',name:'Pact Weapon',system:{type:{value:'simpleM'},proficient:1,properties:['mgc'],attuned:false,uses:{max:'3',spent:0},activities:{
        hit:{_id:'hit',type:'attack',attack:{type:{classification:'weapon',value:'melee'}},consumption:{targets:[{type:'itemUses',value:'1'}]}},
        forward:{_id:'forward',type:'forward',activity:{id:'hit'},consumption:{targets:[{type:'itemUses',value:'1'}]}}
    }},effects:[]}
]};
const testBlocked=(mutate:(a:any)=>void,reason:RegExp)=>{
    const input=structuredClone(actor);mutate(input);const before=JSON.stringify(input),p=prepareCharacterContext(input,{proficiencyMode:'bonus'}),model=evaluateCharacter(input,{proficiencyMode:'bonus'});
    for (const id of ['hit','forward']) {
        assert.equal(findRoll(model,`attack:blade:${id}`),undefined);
        const cost=planConsumption(p.context,p.sourceContext,'blade',id,'');assert.equal(cost.changes.length,0);assert.match(cost.issues.join(' '),reason);
    }
    assert.equal(JSON.stringify(input),before);
};
assert.ok(findRoll(evaluateCharacter(actor,{proficiencyMode:'bonus'}),'attack:blade:hit'));
testBlocked(a=>{a.items[1].flags={dnd5e:{riders:{activity:['hit']}}};},/template/);
testBlocked(a=>{a.items[1].system.activities.hit.visibility={requireAttunement:true};},/attunement/);
testBlocked(a=>{a.items[1].system.activities.hit.visibility={identifier:'warlock',level:{min:5}};},/level/);
for(const dependency of ['missing','Actor.other.ActiveEffect.parent']){
    const orphan=structuredClone(actor);orphan.items[1].system.activities.hit.flags={dnd5e:{dependentOn:dependency}};
    const prepared=prepareCharacterContext(orphan,{proficiencyMode:'bonus'});
    assert.ok(findRoll(evaluateCharacter(orphan,{proficiencyMode:'bonus'}),'attack:blade:hit'),'A missing same-item parent does not conceal the activity');
    assert.deepEqual(planConsumption(prepared.context,prepared.sourceContext,'blade','hit','').issues,[],'Resource review shares native lookup semantics');
}
testBlocked(a=>{a.items[1].effects={};a.items[1].system.activities.hit.flags={dnd5e:{dependentOn:'effect'}};},/collection/);
testBlocked(a=>{a.items[1].effects=[{_id:'effect',type:'enchantment',disabled:true,transfer:true,system:{changes:[]}}];a.items[1].system.activities.hit.flags={dnd5e:{dependentOn:'effect'}};},/inactive/);
const active=structuredClone(actor);active.items[1].effects=[{_id:'effect',type:'enchantment',disabled:false,transfer:true,system:{changes:[]}}];active.items[1].system.activities.hit.flags={dnd5e:{dependentOn:'effect'}};
const p=prepareCharacterContext(active,{});assert.equal(activityUnavailable(p.context,p.context.owned[1],'hit'),undefined,'Exact enabled permanent parent allows the copied rider');
assert.ok(findRoll(evaluateCharacter(active,{proficiencyMode:'bonus'}),'attack:blade:hit'));
console.log('Activity availability: rider templates, copied dependencies, visibility/level gates and forwarded roll/resource consistency PASS');

// An explicitly malformed schema object must not become an empty/default object
// and silently remove action gates or resource costs. Missing fields keep native
// defaults; unrelated character rolls remain independent.
for(const field of ['activation','duration','range','target','visibility','consumption']) {
    for(const value of [null,false,[]])testBlocked(a=>{a.items[1].system.activities.hit[field]=value;},new RegExp(field));
}
for(const malformed of [{targets:[null]},{targets:{}},{spellSlot:'yes'},{targets:[{type:false}]},{targets:[{type:'itemUses',target:{}}]},{targets:[{type:'itemUses',value:{}}]}])testBlocked(a=>{a.items[1].system.activities.hit.consumption=malformed;},/consumption/);
console.log('Malformed activity fields block only their activity and forwarded actions PASS');

// A granted item inherits its exact owning-character parent enchantment's
// visibility for actions, transferred effects and rest recovery.
{
 const a=structuredClone(actor);a._id='hero';
 a.items[1].flags={dnd5e:{dependentOn:'Actor.hero.Item.grantor.ActiveEffect.grant'}};
 a.items[1].system.equipped=true;
 a.items[1].system.uses={max:'3',spent:2,recovery:[{period:'lr',type:'recoverAll'}]};
 a.items[1].effects=[{_id:'bonus',type:'base',transfer:true,system:{changes:[{key:'system.abilities.str.value',type:'add',value:'2'}]}},
  {_id:'ownmagic',type:'enchantment',transfer:true,system:{changes:[{key:'name',type:'override',value:'Enchanted granted blade'}]}}];
 a.items.push({_id:'grantor',type:'equipment',system:{properties:['mgc']},effects:[{_id:'grant',type:'enchantment',transfer:true,disabled:false,system:{changes:[]}}]});
 const before=JSON.stringify(a),prepared=prepareCharacterContext(a,{}).context;
 assert.equal(prepared.bindings['abilities.str.value'],18,'Exact active item grant enables its ordinary transferred effect');
 assert.equal(activityUnavailable(prepared,prepared.owned[1],'hit'),undefined);
 assert.ok(planRecovery(a,{},'long',false).changes.some(c=>c.itemId==='blade'&&c.path==='system.uses.spent'));
 a.items[2].effects[0].disabled=true;
 const inactive=prepareCharacterContext(a,{}).context;
 assert.equal(inactive.bindings['abilities.str.value'],16);
 assert.equal(inactive.owned[1].name,'Enchanted granted blade','Item-local enchantment still prepares when the item is hidden');
 assert.match(activityUnavailable(inactive,inactive.owned[1],'hit')!,/inactive/);
 assert.equal(findRoll(evaluateCharacter(a,{}),'attack:blade:hit'),undefined);
 assert.ok(!planRecovery(a,{},'long',false).changes.some(c=>c.itemId==='blade'));
 a.items[2].effects[0].disabled=false;assert.equal(JSON.stringify(a),before);
 for(const dependency of ['Actor.other.Item.grantor.ActiveEffect.grant','Actor.hero.Item.missing.ActiveEffect.grant','garbled']){
  const b=structuredClone(a);b.items[1].flags.dnd5e.dependentOn=dependency;
  const c=prepareCharacterContext(b,{}).context;
  assert.ok(activityUnavailable(c,c.owned[1],'hit'));
  assert.ok(!planRecovery(b,{},'long',false).changes.some(row=>row.itemId==='blade'));
 }
 const timed=structuredClone(a);timed.items[2].effects[0].duration={seconds:60};
 const t=prepareCharacterContext(timed,{}).context;assert.match(activityUnavailable(t,t.owned[1],'hit')!,/duration|expiry/);
}
console.log('Granted item dependencies: exact local parent, active/disabled effects/actions/rest, local enchantments and external/timed boundaries PASS');


// Native rider metadata is shared across spell/feature/item sources, never names.
for(const kind of ['flags','profile','reference']){
    const input=structuredClone(actor),weapon=input.items[1];
    if(kind==='flags')weapon.flags={dnd5e:{riders:{activity:['hit']}}};
    if(kind==='profile')weapon.effects=[{_id:'grant',system:{rider:{activities:['hit']}}}];
    if(kind==='reference')weapon.system.activities.grant={type:'enchant',effects:[{_id:'grant',riders:{activity:['hit']}}]};
    assert.equal(isActivityTemplate(weapon,'hit'),true);
    assert.equal(isActivityTemplate(weapon,'forward'),false);
    const before=JSON.stringify(input),p=prepareCharacterContext(input,{proficiencyMode:'bonus'});
    assert.match(activityUnavailable(p.context,p.context.owned.find(item=>item._id==='blade')!,'hit')!,/template/);
    assert.equal(planConsumption(p.context,p.sourceContext,'blade','hit','').changes.length,0);
    assert.equal(JSON.stringify(input),before);
}
assert.equal(isActivityTemplate({system:{activities:{copy:{flags:{dnd5e:{dependentOn:'parent'}}}}}},'copy'),false,'Granted copy is not the source template');
console.log('Rider metadata: flag/profile/reference membership and granted-copy distinction PASS');
