import {effectApplicationDurationIssue} from '../rules/effects/duration';
import assert from 'node:assert/strict';
import native from '../../docs/audits/evidence/2026-12-01-effect-duration.json';
import {prepareCharacterContext} from '../rules/evaluate';

const strength=(source:any)=>prepareCharacterContext(source).context.bindings['abilities.str.value'];
function actor(effect:any):any{return {type:'character',system:{abilities:{str:{value:10}}},items:[],effects:[effect]};}
for(const row of native.cases){
 const effect:any={_id:'bonus',type:'base',disabled:false,duration:{value:null,expiry:row.expiry,expired:row.expired},flags:{dnd5e:{isTemporary:row.flag}},system:{changes:[{key:'system.abilities.str.value',type:'add',value:2}]}};
 const source=actor(effect),before=structuredClone(source);
 assert.equal(strength(source),row.active?12:10,row.id);
 assert.deepEqual(source,before);
}

// Enchantments and copied effects use the same source-based expiry qualification.
const source:any={type:'character',system:{abilities:{str:{value:10}}},effects:[],items:[{
 _id:'ring',type:'equipment',system:{type:{value:'trinket'},equipped:true,identified:true,quantity:1},effects:[
  {_id:'parent',name:'Parent',type:'enchantment',transfer:true,disabled:false,flags:{dnd5e:{isTemporary:true}},duration:{value:null,expired:false},system:{magical:false,changes:[{key:'system.quantity',type:'add',value:1}]}},
  {_id:'rider',type:'base',transfer:true,flags:{dnd5e:{dependentOn:'parent'}},system:{changes:[{key:'system.abilities.str.value',type:'add',value:2}]}}
 ]
}]};
const before=structuredClone(source);
const prepared=prepareCharacterContext(source).context;
assert.equal(prepared.bindings['abilities.str.value'],12);
assert.equal((prepared.owned[0].system as any).quantity,2);
assert.deepEqual(source,before);
source.items[0].effects[0].duration.expired=true;
const expired=prepareCharacterContext(source).context;
assert.equal(expired.bindings['abilities.str.value'],10);
assert.equal((expired.owned[0].system as any).quantity,1);
for(const duration of [{value:60,units:'seconds'},{seconds:60},{value:1,units:'rounds'},null,{expired:'maybe'}]){
 source.items[0].effects[0].duration=duration;
 assert.ok(prepareCharacterContext(source).context.itemIssues?.ring?.length,'Numeric/invalid duration never becomes a permanent enchantment');
}
const disabled=actor({...before.items[0].effects[1],disabled:true,flags:{dnd5e:{isTemporary:true}}});
assert.equal(strength(disabled),10);
console.log('Effect duration: native indefinite/display/event states, expired suppression, shared enchantment/rider rules and source integrity PASS');

for(const duration of [{value:0,expiry:'shortRest'},{rounds:1},{expiry:'turnStart'},{expiry:'combatEnd'},null,{expiry:3},{expired:'false'}]){
 assert.ok(effectApplicationDurationIssue({duration}),'Do not turn numeric, unknown-event or malformed lifecycles into rest-only ones');
}
const ended={duration:{value:null,expiry:'longRest',expired:true}};
assert.match(effectApplicationDurationIssue(ended)!,/already expired/);
assert.equal(effectApplicationDurationIssue(ended,true),undefined,'Known existing effects can reset expiry or be removed');
