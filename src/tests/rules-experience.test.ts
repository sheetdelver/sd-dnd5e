import assert from 'node:assert/strict';
import native from '../../docs/audits/evidence/2026-11-30-experience.json';
import {prepareCharacterContext,evaluateCharacter} from '../rules/evaluate';
import {executionBindings} from '../rules/shared/phase-values';
import {EXPERIENCE_LEVELS} from '../rules/shared/experience';
import {initialPredicate} from '../rules/effects/predicates';
import {catalogOptions} from '../rules/shared/options';
import {resolveRulesContext} from '../logic/rules-context';
import {skillWorld} from './fixtures/skill-scenarios';
import {findRoll,rollFormula} from '../rules/shared/rolls';

function actor(level:number,value:number):any{return {_id:'hero',type:'character',name:'XP',system:{abilities:{str:{value:10}},details:{xp:{value,min:999,max:999,pct:999,boonsEarned:999}}},items:level?[{_id:'class',type:'class',system:{identifier:'fighter',levels:level}}]:[],effects:[]};}
assert.deepEqual(EXPERIENCE_LEVELS,native.levels);
for(const row of native.rows){
    const source=actor(row.level,row.value),before=structuredClone(source);
    const {context}=prepareCharacterContext(source,{levelingMode:row.mode as 'xp'|'xpBoons'|'noxp'});
    for(const field of ['value','min','max','pct','boonsEarned'] as const)assert.equal(context.bindings[`details.xp.${field}`]??null,row[field],`${row.mode} level${row.level} ${field}`);
    assert.deepEqual(source,before);
}
const source=actor(5,6500);
source.effects=[{name:'XP effects',system:{changes:[
    {key:'system.details.xp.value',type:'add',value:7500,phase:'initial'},
    {key:'system.attributes.hp.temp',type:'override',value:'@details.xp.max / 1000',phase:'initial'},
    {key:'system.details.xp.value',type:'add',value:1.6,phase:'final'},
    {key:'system.details.xp.pct',type:'add',value:5,phase:'final'},
    {key:'check',type:'dnd5e.bonus',value:'@details.xp.pct',conditions:JSON.stringify({k:'details.xp.pct',v:5})},
]}}];
const before=structuredClone(source),prepared=prepareCharacterContext(source,{levelingMode:'xpBoons'});
assert.deepEqual(prepared.actorIssues,[]);
assert.equal(prepared.context.bindings['details.xp.value'],14000);
assert.equal(prepared.context.bindings['details.xp.pct'],0,'Initial XP addition does not rebuild base percentage');
for(const [context,key,value]of [[prepared.sourceContext,'details.xp.value',6500],[prepared.context,'details.xp.pct',0]] as const){
    const predicate=initialPredicate(context,JSON.stringify({k:key,v:value}));assert.ok(predicate.status==='ready'&&predicate.matches);
}
assert.equal(executionBindings(prepared.context)['details.xp.value'],14002,'Native NumberField integer cleaning');
assert.equal(executionBindings(prepared.context)['details.xp.pct'],5);
assert.equal(prepared.context.finalNumbers?.['system.attributes.hp.temp']?.value,14);
const identity=evaluateCharacter(source,{levelingMode:'xpBoons'}).groups[0].sections.find(section=>section.id==='character/identity')!;
assert.equal(rollFormula(findRoll(evaluateCharacter(source,{levelingMode:'xpBoons',proficiencyMode:'bonus'}),'ability:str')!),'1d20+5','Fresh predicates and formulas see final percentage');
assert.equal(identity.cells.find(cell=>cell.id==='xp')?.value,14002);
assert.equal(identity.cells.find(cell=>cell.id==='xp')?.edit?.value,6500,'Source edit keeps original XP');
assert.deepEqual(source,before);
const unknown=prepareCharacterContext(actor(20,400000),{}).context;
assert.equal(unknown.bindings['details.xp.pct'],undefined,'At-cap progress needs leveling mode');
assert.equal(unknown.bindings['details.xp.max'],undefined,'Infinity is not an executable numeric reference');
const boon=actor(20,400000);boon.effects=[{system:{changes:[
    {key:'system.details.xp.value',type:'add',value:30000,phase:'initial'},
    {key:'system.details.xp.boonsEarned',type:'add',value:2,phase:'final'},
]}}];
const boonContext=prepareCharacterContext(boon,{levelingMode:'xpBoons'}).context;
assert.equal(boonContext.bindings['details.xp.boonsEarned'],1,'Initial XP changes preserve base boon count');
assert.equal(executionBindings(boonContext)['details.xp.boonsEarned'],3);
const malformed=actor(5,6500);malformed.system.details.xp=null;
assert.equal(prepareCharacterContext(malformed).context.bindings['details.xp.value'],undefined);
const world=skillWorld();
(world.settings as any)['dnd5e.levelingMode']={status:'world',value:'xpBoons'};
assert.equal(catalogOptions(resolveRulesContext(world)).levelingMode,'xpBoons');
console.log('XP: native0–20 progression, all leveling modes, epic boons, effect phases, source controls and unknown bounds PASS');
