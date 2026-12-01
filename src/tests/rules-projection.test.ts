import assert from 'node:assert/strict';
import { evaluateCharacter } from '../rules/evaluate';
import {findRoll,rollFormula} from '../rules/shared/rolls';

const change = (key: string, value: unknown, type = 'add') => ({ key, value, type });
const actor = { type: 'character', name: 'Projected wizard', system: {
    abilities: { str: { value: 10 }, dex: { value: 12 }, con: { value: 14, proficient: 1 }, int: { value: 16 }, wis: { value: 12 }, cha: { value: 10 } },
    attributes: { hp: { value: 20 } }, skills: { prc: { value: 1 } }, traits: { languages: { value: ['common'] } },
}, items: [{ _id: 'w', type: 'class', name: 'Wizard', system: { identifier: 'wizard', levels: 5, hd: { denomination: 'd6' },
    spellcasting: { progression: 'full', ability: 'int' }, advancement: [{ type: 'HitPoints', value: { 1: 'max', 2: 'avg', 3: 'avg', 4: 'avg', 5: 'avg' } }] } }],
effects: [{ name: 'Shared effects', system: { changes: [
    change('system.abilities.dex.value', 2), change('system.abilities.con.value', 2), change('system.abilities.int.value', 2),
    change('system.attributes.ac.bonus', '1'), change('system.attributes.hp.bonuses.overall', '5'),
    change('system.traits.languages.value', 'elvish'), change('flags.dnd5e.observantFeat', true, 'override'),
] } }] };
const before = JSON.stringify(actor), model = evaluateCharacter(actor);
const value = (section: string, id: string) => model.groups[0].sections.find(s => s.ruleId === `character/${section}`)!.cells.find(c => c.id === id)?.value;
assert.equal(value('abilities', 'dex-mod'), 2);
assert.equal(value('health', 'baseMax'), 42, 'CON effect recalculates all class HP levels before overall bonus');
assert.equal(value('saves', 'con'), 6);
assert.equal(value('defenses', 'baseAC'), 13);
assert.equal(value('passive', 'prc'), 19);
assert.ok(model.groups[0].sections.find(s => s.ruleId === 'character/casting-class')!.cells.some(c => c.value === 15), 'INT change reaches casting DC');
assert.equal(model.calculation?.appliedEffects, 7);
assert.deepEqual(model.calculation?.issues, []);
assert.ok(JSON.stringify(model.groups[0].sections.find(s => s.ruleId === 'character/training')).includes('Elvish'));
assert.equal(JSON.stringify(actor), before, 'Projected values never overwrite persisted source');
// Native6.1.2 pack shapes: Feral Instinct and Devil's/Witch Sight. No class-name special cases.
const native:any=structuredClone(actor);
native.effects=[{name:'Native feature grants',system:{changes:[
    change('flags.dnd5e.initiativeAdv',true,'override'),
    change('system.attributes.senses.darkvision',120,'upgrade'),
    change('system.attributes.senses.ranges.truesight',30,'upgrade'),
]}}];
native.system.attributes.senses={ranges:{darkvision:null,truesight:null,blindsight:null}};
native.system.details={race:'species'};
native.items.push({_id:'species',type:'race',system:{senses:{ranges:{darkvision:60,blindsight:10}}}});
const nativeBefore=JSON.stringify(native),options={rulesVersion:'modern' as const,proficiencyMode:'bonus' as const,initiativeScore:'none' as const,initiativeTiebreaker:false,distanceUnit:'ft' as const};
const nativeModel=evaluateCharacter(native,options);
assert.deepEqual(nativeModel.calculation?.issues,[]);
assert.equal(rollFormula(findRoll(nativeModel,'initiative:initiative')!),'2d20kh1+1');
const sense=(m:ReturnType<typeof evaluateCharacter>,id:string)=>m.groups[0].sections.find(s=>s.ruleId==='character/senses')!.cells.find(c=>c.id===id)!.value;
assert.equal(sense(nativeModel,'darkvision'),'120 ft');
assert.equal(sense(nativeModel,'truesight'),'30 ft');
assert.equal(sense(nativeModel,'blindsight'),'10 ft');
assert.equal(JSON.stringify(native),nativeBefore);
native.effects[0].system.changes.push(change('system.attributes.senses.ranges.blindsight',30,'downgrade'));
assert.equal(sense(evaluateCharacter(native,options),'blindsight'),'10 ft','Downgrade compares the already prepared species range');
native.effects[0].system.changes[0].phase='final';
assert.equal(rollFormula(findRoll(evaluateCharacter(native,options),'initiative:initiative')!),'2d20kh1+1','Legacy initiative effect shim also reaches final roll modes');
native.effects[0].disabled=true;
const disabled=evaluateCharacter(native,options);
assert.equal(rollFormula(findRoll(disabled,'initiative:initiative')!),'1d20+1');
assert.equal(sense(disabled,'darkvision'),'60 ft');
const land:any=structuredClone(actor);
land.items[0].system.identifier='druid';land.items[0].system.levels=9;
land.effects=[{name:'Arid Land',system:{conditions:JSON.stringify({k:'classes.druid.levels',o:'gte',v:10}),changes:[change('system.traits.dr.value','fire')]}}];
assert.deepEqual(evaluateCharacter(land).calculation?.issues,[]);
const resist=(a:unknown)=>evaluateCharacter(a).groups[0].sections.find(s=>s.ruleId==='character/traits')!.cells.find(c=>c.id==='dr')!.value;
assert.doesNotMatch(String(resist(land)),/Fire/);
land.items[0].system.levels=10;
assert.match(String(resist(land)),/Fire/,'Class-level gate uses the exact owned class, not total multiclass level');
land.items.push({...structuredClone(land.items[0]),_id:'duplicate'});
assert.ok(evaluateCharacter(land).calculation?.issues.some(issue=>issue.includes('Effect condition')),'Ambiguous class identity remains unavailable');
const aura:any=structuredClone(actor);aura.effects=[];
aura.system.abilities.cha.value=16;
aura.items.push({_id:'aura',type:'feat',name:'Aura of Protection',effects:[{type:'base',transfer:true,system:{origin:{actor:null,item:null,effect:null},changes:[{
    key:'system.bonuses.abilities.save',type:'add',value:'max(1, @abilities.cha.mod)',replacement:'origin',
}]}}]});
const save=(a:unknown)=>evaluateCharacter(a).groups[0].sections.find(s=>s.ruleId==='character/saves')!.cells.find(c=>c.id==='con')!.value;
const auraSource=JSON.stringify(aura);
assert.equal(save(aura),8,'Original owned feature uses its owner: CON2 + proficiency3 + CHA3');
assert.deepEqual(evaluateCharacter(aura).calculation?.issues,[]);
assert.equal(JSON.stringify(aura),auraSource);
aura.system.abilities.cha.value=18;
assert.equal(save(aura),9,'Unapplied self template retains live owner formula');
aura.items[1].effects[0].system.origin.actor='Actor.someoneElse';
assert.ok(evaluateCharacter(aura).calculation?.issues.some(issue=>issue.includes('Origin replacement')),'External actor origin cannot be rebound to the recipient');
console.log('D&D shared projection: effect changes propagate through HP, checks, AC, casting, flags and traits PASS');
