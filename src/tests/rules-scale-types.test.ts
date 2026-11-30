import assert from 'node:assert/strict';
import {resolveScales} from '../rules/shared/progression';
import {prepareCharacterContext} from '../rules/evaluate';
import {fallbackIdentifier} from '../rules/shared/identifiers';
import {boundFormula} from '../rules/activities/formulas';

// Native6.1.2 ScaleValueType variants and property-wise valueForLevel inheritance.
const scale=(name:string,type:string,scale:unknown)=>({type:'ScaleValue',name,configuration:{type,identifier:'',scale,distance:{units:'m'}}});
const actor:any={type:'character',system:{details:{originalClass:'class'}},items:[{_id:'class',name:'Druid',type:'class',system:{levels:5,advancement:[
    scale('Wild Shape CR','cr',{2:{value:.25},4:{value:.5},8:{value:1}}),
    scale('Movement Bonus','distance',{2:{value:3},5:{value:6}}),
    scale('Healing Die','dice',{1:{number:1,faces:6,modifiers:['kh1']},3:{number:2},5:{faces:8}}),
    scale('Daily Uses','usage',{1:{value:2,period:'lr'},5:{value:3}}),
    scale('Formula','string',{1:{value:'1d6+2'}}),
    scale('Bonus','number',{1:{value:2},5:{value:0}}),
]}}]};
const before=JSON.stringify(actor),{context}=prepareCharacterContext(actor,{});
assert.equal(context.bindings['scale.druid.wild-shape-cr'],.5);
assert.equal(context.bindings['scale.druid.movement-bonus.value'],6,'Distance formulas keep their configured units rather than converting the scalar');
assert.equal(context.expressions['scale.druid.healing-die'],'2d8kh1');
assert.equal(context.bindings['scale.druid.healing-die.number'],2);
assert.equal(context.bindings['scale.druid.healing-die.faces'],8);
assert.equal(context.expressions['scale.druid.healing-die.denom'],'d8');
assert.equal(context.periods['scale.druid.daily-uses'],'lr');
assert.equal(context.bindings['scale.druid.bonus'],0,'Explicit zero must replace the previous level');
assert.equal(boundFormula('@scale.druid.formula',context.bindings,context.expressions),'(1d6+2)');
assert.equal(JSON.stringify(actor),before);
assert.equal(fallbackIdentifier('Tools & Training'),'tools-and-training');
assert.equal(fallbackIdentifier('Short/Long Rest'),'short-long-rest');
assert.equal(fallbackIdentifier('Élan'),null,'Unqualified transliteration remains unavailable');
const duplicate=structuredClone(actor);duplicate.items[0].system.advancement.push(scale('Bonus','number',{1:{value:9}}));
assert.equal(prepareCharacterContext(duplicate,{}).context.bindings['scale.druid.bonus'],undefined,'Ambiguous scales cannot silently win');
assert.equal(resolveScales({system:{advancement:[scale('Future','number',{10:{value:2}})]}},5,true)[0].cell.state,'missing');
console.log('All six native scale types, inheritance, units, formula fields, identifier fallback and duplicate rejection PASS');
