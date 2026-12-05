import native from '../../docs/audits/evidence/2026-12-01-actor-resources.json';
import assert from 'node:assert/strict';
import {prepareCharacterContext,evaluateCharacter} from '../rules/evaluate';
import {findFormulaRoll,formulaRoll} from '../rules/activities/formulas';
import {planConsumption} from '../rules/activities/consumption';
import {planRecovery} from '../rules/shared/recovery';
import {preparedResourceBindings} from '../rules/shared/resources';
import {initialPredicate} from '../rules/effects/predicates';
import {configuredPredicateData} from '../rules/effects/configured-predicates';
import {effectApplicationChanges} from '../rules/effects/application';
import {executionBindings} from '../rules/shared/phase-values';

const change=(key:string,value:unknown,type='override',phase='initial')=>({key:`system.resources.primary.${key}`,value,type,phase});
const actor:any={_id:'hero',type:'character',system:{resources:{primary:{value:2,max:4,label:'Focus',sr:false,lr:false}}},items:[
 {_id:'fighter',type:'class',system:{identifier:'fighter',levels:5,hd:{denomination:'d10',spent:0}}},
 {_id:'power',name:'Power',type:'feat',system:{uses:{max:'@resources.primary.max',spent:0},activities:{use:{type:'utility',roll:{formula:'@resources.primary.value + @resources.primary.max'},consumption:{targets:[{type:'attribute',target:'resources.primary.value',value:'1'}]}}}}},
],effects:[{_id:'grant',name:'Resource changes',type:'base',system:{changes:[
 change('value','1','add'),change('max','2','add'),change('sr',true),change('label','Greater ','add'),
 change('value','2','add','final'),change('max','3','add','final'),change('sr',false,'override','final'),change('lr',true,'override','final'),change('label',' Pool','add','final'),
]}}]};
const before=structuredClone(actor),p=prepareCharacterContext(actor,{});
assert.deepEqual(p.actorIssues,[]);
assert.equal(preparedResourceBindings(p.context,p.context.owned[1])['item.uses.max'],6,'Earlier prepared capacities retain initial resource maximum');
assert.equal(formulaRoll(findFormulaRoll(evaluateCharacter(actor,{}),'activity:power:use:roll')!),'14','Fresh formulas use final value5/max9');
const spend=planConsumption(p.context,p.sourceContext,'power','use','',p.actorIssues);
assert.deepEqual(spend.issues,[]);assert.equal(spend.changes[0].before,2);assert.equal(spend.changes[0].after,4,'Subtract from effective value, compare canonical source');
const long=planRecovery(actor,{rulesVersion:'modern'},'long',false).changes.find(c=>c.path==='system.resources.primary.value')!;
assert.equal(long.after,9);assert.equal(long.before,2);assert.equal(long.label,'FocusGreater Pool');
assert.equal(planRecovery(actor,{},'short',false).changes.some(c=>c.path==='system.resources.primary.value'),false,'Final recovery flags win');
assert.deepEqual(actor,before);
const preparedFilters=configuredPredicateData(p.context,undefined,p.context.preparedFormulaInputs!.bindings,'prepared');
const executionFilters=configuredPredicateData(p.context,undefined,executionBindings(p.context));
assert.equal(preparedFilters['resources.primary.max']?.value,6);
assert.equal(executionFilters['resources.primary.max']?.value,9);
assert.equal(preparedFilters['resources.primary.sr']?.value,true);
assert.equal(executionFilters['resources.primary.sr']?.value,false);
assert.equal(preparedFilters['resources.primary.label']?.value,'FocusGreater');
assert.equal(executionFilters['resources.primary.label']?.value,'FocusGreater Pool');
const filtered=structuredClone(actor);
filtered.effects[0].system.changes=[change('value','1','add'),{...change('max','2','add'),conditions:JSON.stringify({k:'resources.primary.value',v:2})},
 {...change('max','3','add','final'),conditions:JSON.stringify({k:'resources.primary.value',v:3})}];
const fp=prepareCharacterContext(filtered,{});
assert.deepEqual(fp.actorIssues,[]);assert.equal(fp.context.finalNumbers?.['system.resources.primary.max'].value,9,'Conditions use phase-entry values');
const malformed=structuredClone(actor);malformed.system.resources.primary=null;malformed.effects=[];
assert.equal(initialPredicate(prepareCharacterContext(malformed,{}).context,JSON.stringify({k:'resources.primary.max',v:0})).status,'unavailable');
const recipient=structuredClone(actor);recipient.effects=[];recipient.system.resources.primary.max=2;
const applied=effectApplicationChanges(p.context,p.context.owned[1],p.context.owned[1],[
 {key:'system.attributes.hp.temp',value:'@resources.primary.max',replacement:'origin'},
 {key:'system.attributes.hp.temp',value:'@resources.primary.max',replacement:'target'},
],{},prepareCharacterContext(recipient,{}).context);
assert.deepEqual(applied.map(c=>c.value),['9','2'],'Independent origin and recipient resources substitute once');
for(const key of ['primary','secondary','tertiary']){
 const a=structuredClone(actor);a.effects=[{_id:'resource',type:'base',system:{changes:[{key:`system.resources.${key}.max`,value:'3',type:'override'}]}}];
 const prepared=prepareCharacterContext(a,{});assert.deepEqual(prepared.actorIssues,[]);assert.equal(prepared.context.bindings[`resources.${key}.max`],3);
}
for(const phase of ['initial','final']){
 for(const malformed of [null,[],42]){
  const a=structuredClone(actor);a.system.resources.primary=malformed;a.effects[0].system.changes=[change('max',3,'override',phase),change('lr',true,'override',phase),change('label','Bad','override',phase)];
  assert.ok(prepareCharacterContext(a,{}).actorIssues.length,'Malformed resource parents remain unavailable');
 }
 const a=structuredClone(actor);a.effects[0].system.changes=[{key:'system.resources.custom.max',value:3,type:'override',phase}];
 assert.ok(prepareCharacterContext(a,{}).actorIssues.length,'Unregistered resource schemas are not invented');
}
console.log('Character resource family: initial/final fields, cached/fresh formulas, spending/recovery, source preservation and malformed parents PASS');

for(const row of native.rows){
 const a=structuredClone(actor);a.effects=[];a.system.resources=structuredClone(native.resources);
 const result=planRecovery(a,{rulesVersion:'modern'},row.type as 'short'|'long',false);
 assert.deepEqual(Object.fromEntries(result.changes.filter(c=>c.path.startsWith('system.resources.')).map(c=>[c.path,c.after])),row.updates);
}
for(const phase of ['initial','final']){
 const a=structuredClone(actor);a.effects[0].system.changes=[change('max','2.7','add',phase)];
 assert.equal(prepareCharacterContext(a,{}).context.finalNumbers?.['system.resources.primary.max'].value,7,'Native integer field rounds without imposing a maximum');
 a.system.resources.primary.max=null;a.effects[0].system.changes=[change('max','3','upgrade',phase)];
 assert.equal(prepareCharacterContext(a,{}).context.finalNumbers?.['system.resources.primary.max'].value,3,'Nullable NumberField permits replacement');
 a.system.resources.primary.max=4;a.effects[0].system.changes=[change('max',null,'override',phase)];
 assert.equal(prepareCharacterContext(a,{}).context.finalNumbers?.['system.resources.primary.max'].value,null,'Null remains distinct from zero');
 a.effects[0].system.changes=[change('max','-3','override',phase)];
 assert.equal(prepareCharacterContext(a,{}).context.finalNumbers?.['system.resources.primary.max'].value,-3,'Native named resource schema has no minimum');
}

// Item enchantments read the same qualified Actor schema, at their earlier
// phase entry. They must not see the Actor's later initial/final resource changes.
{
 const a=structuredClone(actor);
 a.items[1].effects=[{_id:'conditional-pool',type:'enchantment',system:{
  conditions:JSON.stringify({o:'AND',v:[{k:'resources.primary.value',v:2},{k:'resources.primary.sr',v:false}]}),
  changes:[{key:'system.uses.max',type:'add',value:'1'}]
 }}];
 const before=structuredClone(a),q=prepareCharacterContext(a,{});
 assert.deepEqual(q.context.itemIssues?.power??[],[],'Item effects share qualified actor-resource predicates');
 assert.equal(preparedResourceBindings(q.context,q.context.owned[1])['item.uses.max'],7,'Earlier item predicate is true before later Actor changes');
 assert.deepEqual(a,before);
 a.system.resources.primary.value=4;
 const excluded=prepareCharacterContext(a,{});assert.deepEqual(excluded.context.itemIssues?.power??[],[]);
 assert.equal(preparedResourceBindings(excluded.context,excluded.context.owned[1])['item.uses.max'],6,'A false predicate excludes rather than invalidating the item');
 a.items[1].effects[0].system.conditions=JSON.stringify({k:'resources.custom.value',v:0});
 assert.ok(prepareCharacterContext(a,{}).context.itemIssues?.power?.length,'Unknown resource predicates remain unresolved');
}
