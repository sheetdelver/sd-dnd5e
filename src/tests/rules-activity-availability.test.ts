import assert from 'node:assert/strict';
import {evaluateCharacter, prepareCharacterContext} from '../rules/evaluate';
import {findRoll} from '../rules/shared/rolls';
import {planConsumption} from '../rules/activities/consumption';
import {activityUnavailable} from '../rules/activities/availability';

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
testBlocked(a=>{a.items[1].system.activities.hit.flags={dnd5e:{dependentOn:'effect'}};},/missing/);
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
