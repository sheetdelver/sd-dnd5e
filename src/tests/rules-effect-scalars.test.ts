import assert from 'node:assert/strict';
import {evaluateCharacter, prepareCharacterContext} from '../rules/evaluate';
import {pathValue} from '../rules/shared/source';
import {planDamage} from '../rules/shared/damage';
const change=(key:string,value:unknown,type='override')=>({key:`system.${key}`,type,value});
const actor:any={type:'character',system:{abilities:{str:{value:12},dex:{value:14},con:{value:14}},attributes:{hp:{value:20,max:null},ac:{bonus:'999',min:'999',cover:99},movement:{speeds:{walk:'30'},units:'ft',multiplier:99},senses:{units:'ft'}},traits:{}},items:[{_id:'f',type:'class',system:{identifier:'fighter',levels:3}}],effects:[{name:'Mapped scalars',system:{changes:[
    change('attributes.hp.max',40),change('attributes.hp.tempmax',-5),change('attributes.hp.dt',3),
    change('attributes.ac.bonus','1','add'),change('attributes.ac.cover',2),
    change('attributes.movement.multiplier',2,'multiply'),change('attributes.senses.ranges.darkvision',60),
    change('traits.dr.value','["fire", "slashing"]'),change('traits.dr.bypasses','["mgc"]'),
    change('traits.dm.amount.fire','-2'),change('traits.languages.value','["common", "elvish"]'),
    {...change('traits.languages.value','-common','add'),priority:60},change('traits.languages.custom','A regional dialect'),
]}}]};
const before=JSON.stringify(actor),options={rulesVersion:'modern' as const},model=evaluateCharacter(actor,options);
const cell=(section:string,id:string)=>model.groups[0].sections.find(s=>s.ruleId===`character/${section}`)!.cells.find(c=>c.id===id)!;
assert.equal(cell('health','max').value,35);
assert.equal(cell('defenses','baseAC').value,15,'Initialized AC ignores poisoned cached bonus/min/cover before effects');
assert.equal(cell('saves','dex').value,4,'Mapped cover reaches DEX saves');
assert.equal(cell('movement','walk').value,'60 ft','Multiplier initializes to one before applying effects');
assert.equal(cell('senses','darkvision').value,'60 ft');
assert.ok(String(cell('training','languages').value).includes('Elvish'));
assert.ok(!String(cell('training','languages').value).includes('Common'));
const prepared=prepareCharacterContext(actor,options);
assert.equal(planDamage(prepared.context,prepared.sourceContext,[{type:'fire',amount:10,properties:[]}]).amount,4,'Projected reduction and resistance reach health application');
assert.equal(planDamage(prepared.context,prepared.sourceContext,[{type:'slashing',amount:8,properties:['mgc']}]).amount,8,'Projected bypass reaches health application');
assert.deepEqual(model.calculation?.issues,[]);
const numeric=model.groups.find(g=>g.id==='effects')!.sections.find(s=>s.ruleId==='effects/numeric')!;
assert.ok(numeric.cells.every(c=>c.state!=='pending'),'Mapped scalar/Set changes must not generate false numeric-preview failures');
assert.ok(!numeric.cells.some(c=>c.id==='system.traits.dr.value'),'Set inspection does not rerun a numeric evaluator');
assert.equal(JSON.stringify(actor),before);

const unresolved=structuredClone(actor);
unresolved.effects=[{system:{changes:[change('attributes.hp.max',5,'add'),change('traits.dr.value','@missing')]}}];
const pending=prepareCharacterContext(unresolved,options);
assert.ok(pending.projection.issues.some(issue=>issue.includes('nullable')));
assert.ok(pending.projection.issues.some(issue=>issue.includes('Set entries')));
assert.equal(pathValue(pending.context.actor,'system.attributes.hp.max'),null);
console.log('Shared effect scalars: nullable overrides, initialization, movement/senses, Set JSON and damage defenses PASS');

// Native6.1.2 ability maxima and MovementField. Species hover is prepared BEFORE
// initial effects; a late false must not be overwritten by that species again.
const movementActor:any={type:'character',system:{details:{race:'race'},abilities:{str:{value:32,max:null}},attributes:{movement:{speeds:{walk:'30',fly:'40'},units:'ft',hover:false,ignoredDifficultTerrain:['ice']}}},
    items:[{_id:'race',type:'race',system:{movement:{hover:true}}}],effects:[{system:{changes:[
        change('abilities.str.max',30),change('attributes.movement.hover',false),
        change('attributes.movement.ignoredDifficultTerrain','snow','add'),
    ]}}]};
const originalMovement=structuredClone(movementActor);
const mappedMovement=prepareCharacterContext(movementActor);
assert.deepEqual(mappedMovement.actorIssues,[]);
assert.equal(mappedMovement.context.bindings['abilities.str.max'],30);
assert.equal(mappedMovement.context.bindings['abilities.str.value'],32,'Maximum is metadata, not an automatic score clamp');
const movementCells=(source:any)=>evaluateCharacter(source).groups.flatMap(g=>g.sections).find(s=>s.ruleId==='character/movement')!.cells;
assert.equal(movementCells(movementActor).find(c=>c.id==='hover')?.value,false);
assert.equal(movementCells(movementActor).find(c=>c.id==='ignoredDifficultTerrain')?.value,'ice, snow');
movementActor.effects[0].system.changes=[
    {...change('attributes.movement.hover',false),phase:'final'},
    {...change('attributes.movement.ignoredDifficultTerrain','all'),phase:'final'},
    {...change('abilities.str.max',2,'add'),phase:'final'},
];
const lateMovement=prepareCharacterContext(movementActor);
assert.deepEqual(lateMovement.actorIssues,[]);
assert.equal(lateMovement.context.finalNumbers?.['system.abilities.str.max'].value,22,'Final arithmetic starts at native default20');
assert.equal(movementCells(movementActor).find(c=>c.id==='hover')?.value,false);
assert.equal(movementCells(movementActor).find(c=>c.id==='ignoredDifficultTerrain')?.value,'all');
assert.equal(mappedMovement.sourceContext.actor.system&&pathValue(mappedMovement.sourceContext.actor,'system.attributes.movement.hover'),false);
assert.deepEqual(originalMovement.system,movementActor.system,'Neither phase mutates source fields');

const special:any={type:'character',system:{details:{race:'race'},attributes:{senses:{special:'Actor sense'}}},items:[{_id:'race',type:'race',system:{senses:{special:'Species sense'}}}],effects:[{system:{changes:[change('attributes.senses.special','See invisible creatures')]}}]};
const specialCell=(source:any)=>evaluateCharacter(source).groups.flatMap(g=>g.sections).find(s=>s.ruleId==='character/senses')!.cells.find(c=>c.id==='special')!;
assert.equal(specialCell(special).value,'See invisible creatures','Override follows species preparation, without appending species twice');
special.effects[0].system.changes=[{...change('attributes.senses.special','; Final sense','add'),phase:'final'}];
assert.equal(specialCell(special).value,'Actor sense; Species sense; Final sense');
assert.deepEqual(prepareCharacterContext(special).actorIssues,[]);
