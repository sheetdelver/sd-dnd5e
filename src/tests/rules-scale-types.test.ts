import {planRecovery} from '../rules/shared/recovery';
import assert from 'node:assert/strict';
import {resolveScales} from '../rules/shared/progression';
import {evaluateCharacter,prepareCharacterContext} from '../rules/evaluate';
import {fallbackIdentifier} from '../rules/shared/identifiers';
import {boundFormula} from '../rules/activities/formulas';
import {executionContext,executionBindings} from '../rules/shared/phase-values';
import {effectiveMaximumHP} from '../rules/shared/health';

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
const magician=structuredClone(actor);
magician.system.scale={druid:{'cantrips-known':{value:999}}}; // Not a trusted prepared cache.
magician.items[0].system.advancement.push(scale('Cantrips Known','number',{1:{value:2},4:{value:3}}));
magician.effects=[{name:'Primal Order: Magician',system:{changes:[{key:'system.scale.druid.cantrips-known.value',type:'add',value:1}]}}];
const magicianBefore=JSON.stringify(magician),prepared=prepareCharacterContext(magician);
assert.deepEqual(prepared.projection.issues,[]);
assert.equal(prepared.context.bindings['scale.druid.cantrips-known'],4);
assert.equal(prepared.context.bindings['scale.druid.cantrips-known.value'],4);
assert.equal([...prepared.context.scales.values()].flat().find(s=>s.identifier==='cantrips-known')!.cell.value,4);
assert.equal(prepareCharacterContext(magician).context.bindings['scale.druid.cantrips-known'],4,'Rebuilding never reapplies a previous projection');
assert.equal(JSON.stringify(magician),magicianBefore);
magician.items[0].system.levels=3;
assert.equal(prepareCharacterContext(magician).context.bindings['scale.druid.cantrips-known'],3);
magician.effects[0].disabled=true;
assert.equal(prepareCharacterContext(magician).context.bindings['scale.druid.cantrips-known'],2);
magician.effects[0].disabled=false;
magician.effects[0].system.changes[0].value='@unavailable';
assert.equal(prepareCharacterContext(magician).context.bindings['scale.druid.cantrips-known'],undefined,'Unresolved adjustment must not expose the unadjusted count as correct');
console.log('All six native scale types, inheritance, units, formula fields, identifier fallback and duplicate rejection PASS');

// Native numeric scale models remain live after final effects; earlier prepared
// capacities keep their phase-entry result. Root and .value aliases agree.
{
    const source=structuredClone(magician);
    source.system.attributes={hp:{max:null,bonuses:{overall:'@scale.druid.cantrips-known'}}};
    source.system.abilities={con:{value:10}};
    source.items[0].system.hd={denomination:'d8'};
    source.items[0].system.advancement.push({type:'HitPoints',value:{1:2,2:2,3:2,4:2,5:2}});
    source.items[0].system.levels=5;
    source.effects[0].system.changes=[
        {key:'system.scale.druid.cantrips-known.value',type:'add',value:1},
        {key:'system.scale.druid.cantrips-known.value',type:'multiply',value:2,phase:'final'},
    ];
    const original=JSON.stringify(source),result=prepareCharacterContext(source);
    assert.deepEqual(result.projection.issues,[]);
    assert.equal(result.context.bindings['scale.druid.cantrips-known'],4,'Initial preparation retains initial grant');
    const live=executionBindings(result.context);
    assert.equal(live['scale.druid.cantrips-known'],8);
    assert.equal(live['scale.druid.cantrips-known.value'],8);
    assert.equal([...result.context.scales.values()].flat().find(s=>s.identifier==='cantrips-known')!.cell.value,8);
    assert.equal(effectiveMaximumHP(result.context).value,14,'Final scale does not retroactively rebuild HP');
    assert.equal(JSON.stringify(source),original);
    source.effects[0].system.changes[1].value='@missing';
    const unavailable=prepareCharacterContext(source);
    assert.equal(executionBindings(unavailable.context)['scale.druid.cantrips-known'],undefined);
    assert.equal(executionBindings(unavailable.context)['scale.druid.cantrips-known.value'],undefined);
    assert.equal([...unavailable.context.scales.values()].flat().find(s=>s.identifier==='cantrips-known')!.cell.state,'pending');
}
console.log('Final numeric scales: live aliases, progression display, cached HP, unknown values and source preservation PASS');

// Native CR/Distance/Usage subclasses share numeric scale fields, with their
// own schema bounds. Units and recovery period are not changed by value effects.
{
    const source=structuredClone(actor);
    source.effects=[{system:{changes:[
        {key:'system.scale.druid.wild-shape-cr.value',type:'multiply',value:2},
        {key:'system.scale.druid.movement-bonus.value',type:'add',value:1.5},
        {key:'system.scale.druid.daily-uses.value',type:'add',value:1.5},
        {key:'system.scale.druid.daily-uses.value',type:'subtract',value:2,phase:'final'},
    ]}}];
    const original=JSON.stringify(source),p=prepareCharacterContext(source);
    assert.deepEqual(p.projection.issues,[]);
    assert.equal(p.context.bindings['scale.druid.wild-shape-cr'],1);
    assert.equal(p.context.bindings['scale.druid.movement-bonus'],7.5);
    assert.equal(p.context.bindings['scale.druid.daily-uses'],5,'Usage applies integer field cleaning');
    assert.equal(executionBindings(p.context)['scale.druid.daily-uses'],3);
    assert.equal(p.context.periods['scale.druid.daily-uses'],'lr');
    assert.ok([...p.context.scales.values()].flat().find(s=>s.identifier==='movement-bonus')!.cell.detail?.includes('(m)'));
    assert.equal(JSON.stringify(source),original);
    source.effects[0].system.changes[0]={key:'system.scale.druid.wild-shape-cr.value',type:'subtract',value:9};
    assert.equal(prepareCharacterContext(source).context.bindings['scale.druid.wild-shape-cr'],0,'CR remains nonnegative');
    source.effects[0].system.changes[0]={key:'system.scale.druid.movement-bonus.value',type:'override',value:-2};
    assert.equal(prepareCharacterContext(source).context.bindings['scale.druid.movement-bonus'],-2,'Native distance value has no added minimum');
}
console.log('Numeric CR, distance and usage scale effects retain native bounds, periods, units and phase separation PASS');

// Native Dice ScaleValue count/faces fields are NumberFields. Rebuild every
// derived dice alias; fresh action formulas must not reuse the prepared die.
{
    const source=structuredClone(actor);
    source.items.push({_id:'healing',type:'feat',name:'Healing',system:{activities:{heal:{type:'utility',roll:{formula:'@scale.druid.healing-die'}}}}});
    source.effects=[{system:{changes:[
        {key:'system.scale.druid.healing-die.number',type:'add',value:1},
        {key:'system.scale.druid.healing-die.number',type:'add',value:2,phase:'final'},
        {key:'system.scale.druid.healing-die.faces',type:'add',value:2,phase:'final'},
    ]}}];
    const original=JSON.stringify(source),p=prepareCharacterContext(source);
    assert.deepEqual(p.projection.issues,[]);
    assert.equal(p.context.expressions['scale.druid.healing-die'],'3d8kh1');
    assert.equal(p.context.bindings['scale.druid.healing-die.number'],3);
    const fresh=executionContext(p.context);
    assert.equal(fresh.expressions['scale.druid.healing-die'],'5d10kh1');
    assert.equal(fresh.expressions['scale.druid.healing-die.die'],'d10kh1');
    assert.equal(fresh.expressions['scale.druid.healing-die.denom'],'d10');
    assert.equal(fresh.bindings['scale.druid.healing-die.number'],5);
    assert.equal([...p.context.scales.values()].flat().find(s=>s.identifier==='healing-die')!.cell.value,'5d10kh1');
    const model=evaluateCharacter(source);
    assert.equal(model.groups.flatMap(g=>g.sections).flatMap(s=>s.cells).find(c=>c.formulaRoll?.key.includes('healing'))?.formulaRoll?.formula,'(5d10kh1)');
    assert.equal(JSON.stringify(source),original);
    source.effects[0].system.changes[2].value='@missing';
    const unknown=executionContext(prepareCharacterContext(source).context);
    assert.equal(boundFormula('@scale.druid.healing-die',unknown.bindings,unknown.expressions),null);
    assert.equal(unknown.expressions['scale.druid.healing-die.die'],undefined);
    source.effects[0].system.changes[2]={key:'system.scale.druid.healing-die.faces',type:'override',value:0,phase:'final'};
    const zero=prepareCharacterContext(source);
    assert.equal([...zero.context.scales.values()].flat().find(s=>s.identifier==='healing-die')!.cell.state,'pending');
}
console.log('Dice scale effects: ordered count/faces, fresh action aliases, cached preparation, invalid dice and immutable source PASS');

// String and Set progression changes share native field semantics. Literal
// labels are displayable but cannot be executed as arbitrary formulas.
{
    const source=structuredClone(actor);
    source.items.push({_id:'pool',type:'feat',name:'Recovery pool',system:{uses:{max:'3',spent:2,recovery:[{period:'@scale.druid.daily-uses',type:'recoverAll'}]}}});
    source.effects=[{name:'Progression adjustments',system:{changes:[
        {key:'system.scale.druid.formula.value',type:'add',value:'+1'},
        {key:'system.scale.druid.formula.value',type:'override',value:'2d4',phase:'final'},
        {key:'system.scale.druid.healing-die.modifiers',type:'add',value:'min2'},
        {key:'system.scale.druid.healing-die.modifiers',type:'subtract',value:'kh1',phase:'final'},
        {key:'system.scale.druid.healing-die.faces',type:'override',value:10,phase:'final'},
        {key:'system.scale.druid.daily-uses.period',type:'override',value:'sr',phase:'final'},
    ]}}];
    const original=JSON.stringify(source),p=prepareCharacterContext(source),live=executionContext(p.context);
    assert.deepEqual(p.projection.issues,[]);
    assert.equal(p.context.expressions['scale.druid.formula'],'1d6+2+1');
    assert.equal(p.context.expressions['scale.druid.formula.value'],'1d6+2+1');
    assert.equal(live.expressions['scale.druid.formula'],'2d4');
    assert.equal(live.expressions['scale.druid.formula.value'],'2d4');
    assert.equal(p.context.expressions['scale.druid.healing-die'],'2d8kh1min2');
    assert.equal(live.expressions['scale.druid.healing-die'],'2d10min2');
    assert.equal(p.context.periods['scale.druid.daily-uses'],'lr');
    assert.equal(live.periods['scale.druid.daily-uses'],'sr');
    const rest=planRecovery(source,{rulesVersion:'modern',restVariant:'normal'},'short',false);
    assert.equal(rest.changes.find(c=>c.itemId==='pool')?.after,0,'Fresh rest uses final period');
    assert.equal(JSON.stringify(source),original);
    source.effects[0].system.changes[1].value='A visible narrative label';
    const label=prepareCharacterContext(source);
    assert.equal([...label.context.scales.values()].flat().find(s=>s.identifier==='formula')!.cell.value,'A visible narrative label');
    assert.equal(executionContext(label.context).expressions['scale.druid.formula'],undefined);
    source.effects[0].system.changes[1].value='@unknown';
    const unknown=prepareCharacterContext(source);
    assert.ok(unknown.projection.issues.some(issue=>issue.includes('literal values')));
    assert.equal(executionContext(unknown.context).expressions['scale.druid.formula'],undefined);
}
console.log('String, modifier-set and recovery-period effects: composed phases, live rest, literal display and no stale formula fallback PASS');
