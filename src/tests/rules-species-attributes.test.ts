import assert from 'node:assert/strict';
import native from '../../docs/audits/evidence/2026-12-01-species-attributes.json';
import {speciesAttributeSources} from '../rules/shared/species-attributes';
import {prepareCharacterContext} from '../rules/evaluate';
import {movementSection} from '../rules/shared/defenses';
import {sensesSection} from '../rules/shared/traits';
import {executionBindings} from '../rules/shared/phase-values';

function actor(){return {_id:'hero',type:'character',system:{details:{race:'chosen'},attributes:{movement:{speeds:{walk:''},hover:false,units:null},senses:{ranges:{darkvision:null,blindsight:0},special:'Actor sense',units:null}}},items:[
 {_id:'other',type:'race',name:'Same name',system:{movement:{speeds:{walk:'99'},units:'ft'},senses:{ranges:{darkvision:999},units:'ft'}}},
 {_id:'chosen',type:'race',name:'Same name',system:{type:{value:'fey'},movement:{speeds:{walk:'35',fly:'60'},hover:true,units:'m'},senses:{ranges:{darkvision:120,blindsight:10},special:'Species sense',units:'m'}}},
 ]} as any;}
for(const row of native.rows){
 const a=actor();if(row.selection==='none')a.system.details.race=null;
 if(row.selection==='explicit-values'){a.system.attributes.movement.speeds.walk='20';a.system.attributes.movement.units='ft';a.system.attributes.senses.ranges.darkvision=0;a.system.attributes.senses.units='ft';}
 const attributes=speciesAttributeSources(a,'ft');
 // fromSpecies is native diagnostic/cache metadata, not used by this projection.
 const {fromSpecies,...movement}=row.movement as typeof row.movement&{fromSpecies?:unknown};
 assert.deepEqual(attributes,{movement,senses:row.senses},row.selection);
}
const a=actor(),before=JSON.stringify(a);
a.effects=[{system:{changes:[
 {key:'system.attributes.movement.speeds.walk',type:'add',value:'5',phase:'initial'},
 {key:'system.attributes.senses.ranges.darkvision',type:'add',value:30,phase:'initial'},
 {key:'system.attributes.senses.ranges.blindsight',type:'override',value:0,phase:'initial'},
 {key:'system.attributes.movement.hover',type:'override',value:false,phase:'initial'},
 {key:'system.attributes.senses.special',type:'override',value:'Replacement sense',phase:'initial'},
]}}];
const original=JSON.stringify(a),prepared=prepareCharacterContext(a,{distanceUnit:'ft'}).context;
assert.equal(movementSection(prepared).cells.find(c=>c.id==='walk')?.value,'40 m');
assert.equal(movementSection(prepared).cells.find(c=>c.id==='hover')?.value,false);
assert.equal(sensesSection(prepared).cells.find(c=>c.id==='darkvision')?.value,'150 m');
assert.equal(sensesSection(prepared).cells.find(c=>c.id==='blindsight')?.value,'0 m');
assert.equal(sensesSection(prepared).cells.find(c=>c.id==='special')?.value,'Replacement sense');
assert.equal(executionBindings(prepared)['attributes.senses.ranges.darkvision'],150);
assert.equal(JSON.stringify(a),original);assert.notEqual(before,original);
const zero=actor();zero.effects=[{system:{changes:[{key:'system.attributes.movement.speeds.walk',type:'override',value:'0',phase:'initial'}]}}];
assert.equal(movementSection(prepareCharacterContext(zero,{distanceUnit:'ft'}).context).cells.find(c=>c.id==='walk')?.value,'0 m','Zero after initial effects must not re-inherit species speed');
for(const fault of ['dangling','hidden','duplicate','wrong-type']){
 const a=actor();if(fault==='dangling')a.system.details.race='missing';if(fault==='hidden')a.items[1].system.identified=false;
 if(fault==='duplicate')a.items.push(structuredClone(a.items[1]));if(fault==='wrong-type')a.items[1].type='feat';
 a.system.attributes.movement.speeds.fly='40';a.system.attributes.movement.units='ft';a.system.attributes.senses.units='ft';
 const context=prepareCharacterContext(a,{distanceUnit:'ft'}).context;
 assert.equal(movementSection(context).cells.find(c=>c.id==='walk')?.state,'pending',fault);
 assert.equal(movementSection(context).cells.find(c=>c.id==='fly')?.value,'40 ft',fault);
 assert.equal(sensesSection(context).cells.find(c=>c.id==='darkvision')?.state,'pending',fault);
 assert.equal(sensesSection(context).cells.find(c=>c.id==='blindsight')?.value,'0 ft',fault);
}
console.log('Selected species: native oracle, exact link, initial effect ordering, no re-inheritance, bounded unknowns and source preservation PASS');
