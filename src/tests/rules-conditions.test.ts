import assert from 'node:assert/strict';
import { evaluateCharacter,prepareCharacterContext } from '../rules/evaluate';
const condition = (type: string, level?: number) => ({ name: type, type: 'condition', statuses: [type], system: { type, level } });
const actor = { type: 'character', system: {
    abilities: { str: { value: 16 }, dex: { value: 14 }, con: { value: 14 }, int: { value: 16 }, wis: { value: 12 }, cha: { value: 10 } },
    attributes: { hp: { max: 41 }, movement: { speeds: { walk: '30', fly: '60' }, units: 'ft' } },
    skills: { prc: { value: 1, roll: { mode: 1 } } },
}, items: [{ name: 'Wizard', type: 'class', system: { identifier: 'wizard', levels: 5, spellcasting: { progression: 'full', ability: 'int' } } }],
effects: [condition('exhaustion', 2), condition('poisoned'), condition('coverHalf')] };
const before = JSON.stringify(actor);
const cells = (model: ReturnType<typeof evaluateCharacter>, id: string) => model.groups[0].sections.find(s => s.ruleId === `character/${id}`)!.cells;
const get = (model: ReturnType<typeof evaluateCharacter>, section: string, id: string) => cells(model, section).find(c => c.id === id)!;
const modern = evaluateCharacter(actor, { rulesVersion: 'modern', disableExhaustion: false });
assert.equal(get(modern, 'skills', 'prc').value, 0, 'WIS1 + proficiency3 - exhaustion4');
assert.equal(get(modern, 'skills', 'prc').rollMode, 0, 'Source advantage and Poisoned disadvantage cancel');
assert.equal(get(modern, 'passive', 'prc').value, 10);
assert.equal(get(modern, 'ability-checks', 'str').rollMode, -1);
assert.equal(get(modern, 'movement', 'walk').value, '20 ft');
assert.equal(get(modern, 'saves', 'dex').value, 0, 'DEX2 + cover2 - exhaustion4');
assert.equal(get(modern, 'defenses', 'baseAC').value, 14, 'Cover increases AC');
assert.equal(get(modern, 'casting-class', 'meleeAttack').value, 2);
assert.equal(get(modern, 'casting-class', 'saveDC').value, 14, 'Exhaustion does not reduce spell DC');
assert.equal(get(modern, 'health', 'baseMax').value, 41);
assert.deepEqual(modern.calculation?.issues, []);

const legacyActor = structuredClone(actor); legacyActor.effects[0].system.level = 4;
const legacy = evaluateCharacter(legacyActor, { rulesVersion: 'legacy', disableExhaustion: false });
assert.equal(get(legacy, 'movement', 'walk').value, '15 ft');
assert.equal(get(legacy, 'health', 'baseMax').value, 20);
assert.equal(get(legacy, 'skills', 'prc').value, 4);
assert.equal(get(legacy, 'saves', 'str').rollMode, -1);
const disabled = evaluateCharacter(legacyActor, { rulesVersion: 'legacy', disableExhaustion: true });
assert.equal(get(disabled, 'health', 'baseMax').value, 41);
assert.equal(get(disabled, 'movement', 'walk').value, '30 ft');
const prone = evaluateCharacter({ ...actor, effects: [condition('prone')] });
assert.equal(get(prone, 'movement', 'walk').value, '30 ft');
assert.equal(get(prone, 'movement', 'fly').value, '0 ft');
const restrained = evaluateCharacter({ ...actor, effects: [condition('restrained'), condition('dodging')] });
assert.equal(get(restrained, 'movement', 'walk').value, '0 ft');
assert.equal(get(restrained, 'saves', 'dex').rollMode, -1, 'No movement prevents Dodge advantage');
assert.equal(JSON.stringify(actor), before);
const danger:any={...structuredClone(actor),effects:[{name:'Danger Sense',type:'base',system:{
    conditions:JSON.stringify({o:'NOT',v:{k:'statuses.incapacitated',v:1}}),
    changes:[{key:'system.abilities.dex.save.roll.mode',type:'add',value:1}],
}}]};
const options={rulesVersion:'modern' as const,proficiencyMode:'bonus' as const};
assert.equal(get(evaluateCharacter(danger,options),'saves','dex').rollMode,1);
assert.deepEqual(evaluateCharacter(danger,options).calculation?.issues,[]);
danger.effects.push(condition('incapacitated'));
assert.equal(get(evaluateCharacter(danger,options),'saves','dex').rollMode,0,'Known incapacitation suppresses Danger Sense before save preparation');
danger.effects[1].disabled=true;
assert.equal(get(evaluateCharacter(danger,options),'saves','dex').rollMode,1);
danger.effects[1].disabled=false;
danger.effects[1].duration={seconds:60};
assert.ok(evaluateCharacter(danger,options).calculation?.issues.some(issue=>issue.includes('Effect condition')),'An unresolved timed status cannot be treated as absent');
delete danger.effects[1].duration;
danger.effects[1].system.conditions=JSON.stringify({k:'statuses.poisoned',v:1});
assert.ok(evaluateCharacter(danger,options).calculation?.issues.some(issue=>issue.includes('Effect condition')),'Circular/status-dependent providers stay explicit');
console.log('D&D conditions: edition-aware exhaustion, settings, checks, cover, movement and mode cancellation PASS');

// Native getRollData supplies active status values to configured roll rules;
// absent known statuses are undefined, and exhaustion reports its level even
// when its automatic penalties are disabled.
{
 const source:any={type:'character',system:{abilities:{str:{value:16},con:{value:14}}},items:[
  {_id:'fighter',type:'class',system:{identifier:'fighter',levels:5}},
  {_id:'feature',type:'feat',name:'Condition formula',system:{activities:{utility:{type:'utility',roll:{formula:'@statuses.exhaustion'}}}}},
 ],effects:[condition('poisoned'),condition('exhaustion',2),{system:{changes:[
  {key:'check',type:'dnd5e.bonus',value:'2',conditions:JSON.stringify({k:'statuses.poisoned',v:1})},
  {key:'check',type:'dnd5e.bonus',value:'3',conditions:JSON.stringify({o:'NOT',v:{k:'statuses.poisoned',v:1}})},
 ]}}]};
 const options={rulesVersion:'modern' as const,proficiencyMode:'bonus' as const,disableExhaustion:true};
 const {findRoll,rollFormula}=await import('../rules/shared/rolls');
 const {findFormulaRoll,formulaRoll}=await import('../rules/activities/formulas');
 const before=structuredClone(source),model=evaluateCharacter(source,options);
 assert.equal(rollFormula(findRoll(model,'ability:str')!),'2d20kl1+5');
 assert.equal(formulaRoll(findFormulaRoll(model,'activity:feature:utility:roll')!),'2');
 assert.deepEqual(source,before);
 source.effects[0].disabled=true;
 assert.equal(rollFormula(findRoll(evaluateCharacter(source,options),'ability:str')!),'1d20+6','Absent status uses native undefined rather than an unknown predicate');
 source.effects[0].disabled=false;source.effects[0].duration={seconds:60};
 assert.equal(rollFormula(findRoll(evaluateCharacter(source,options),'ability:str')!),null,'Unresolved timed providers cannot prove a status present or absent');
}

// Native ConditionData prepares level-granted statuses before actor predicates,
// even when automated exhaustion penalties are disabled.
{
 const {prepareCharacterContext}=await import('../rules/evaluate');
 const source:any={...structuredClone(actor),effects:[condition('exhaustion',6),{system:{conditions:JSON.stringify({k:'statuses.dead',v:1}),changes:[{key:'system.abilities.str.value',type:'override',value:14}]}}]};
 const options={rulesVersion:'modern' as const,disableExhaustion:true};
 const before=structuredClone(source),prepared=prepareCharacterContext(source,options).context;
 assert.equal(prepared.conditions?.statuses.has('dead'),true);
 assert.equal(prepared.bindings['abilities.str.value'],14,'Level-granted status exists before ordinary initial predicates');
 assert.equal(prepared.bindings['statuses.exhaustion'],6);
 assert.ok(prepared.conditions?.rollReduction===0,'Status level and automatic penalties are distinct');
 assert.deepEqual(source,before);
 source.effects[0].system.level=7;
 assert.equal(prepareCharacterContext(source,options).context.bindings['statuses.exhaustion'],6,'Native derived condition level clamps at six');
}

// Native actor exhaustion references read the canonical effect even when it is
// disabled; active status levels and automated penalties are separate concepts.
{
 const {findFormulaRoll,formulaRoll}=await import('../rules/activities/formulas');
 const source:any={type:'character',system:{attributes:{exhaustion:5}},items:[{_id:'feature',type:'feat',system:{activities:{read:{type:'utility',roll:{formula:'@attributes.exhaustion'}}}}}],effects:[{...condition('exhaustion',2),_id:'dnd5eexhaustion0',disabled:true}]};
 const options={rulesVersion:'modern' as const,disableExhaustion:false};
 const result=()=>{const roll=findFormulaRoll(evaluateCharacter(source,options),'activity:feature:read:roll');return roll?formulaRoll(roll):null;};
 const original=structuredClone(source);
 assert.equal(result(),'2');assert.deepEqual(source,original);
 source.effects.push({system:{changes:[{key:'system.attributes.exhaustion',type:'override',value:'5'}]}});
 assert.equal(result(),'2','Native preparation replaces initial proxy changes with canonical condition level');
 source.effects[1].system.changes[0].phase='final';
 assert.equal(result(),'5','Final numeric reference changes do not reactivate a disabled condition');
 const prepared=prepareCharacterContext(source,options).context;
 assert.equal(prepared.conditions?.exhaustion,0);
 source.effects=[];assert.equal(result(),'0','Stale source actor exhaustion is not native authority');
}

// Native concentration roll data counts active Actor-owned effects, not item
// templates or the number of dependent targets. Qualified absence is undefined.
{
 const {conditionRollValues}=await import('../rules/shared/conditions');
 const {findFormulaRoll,formulaRoll}=await import('../rules/activities/formulas');
 const s:any={type:'character',system:{attributes:{concentration:{limit:2}}},items:[{_id:'power',type:'feat',system:{activities:{use:{type:'utility',roll:{formula:'@statuses.concentrating'}}}}}],effects:[
  {_id:'one',type:'base',statuses:['concentrating'],system:{}},
  {_id:'two',type:'base',statuses:['concentrating'],system:{}},
  {_id:'disabled',type:'base',disabled:true,statuses:['concentrating'],system:{}}
 ]};
 const options={rulesVersion:'modern' as const},before=JSON.stringify(s);
 assert.equal(conditionRollValues(prepareCharacterContext(s,options).context)['statuses.concentrating'],2);
 assert.equal(formulaRoll(findFormulaRoll(evaluateCharacter(s,options),'activity:power:use:roll')!), '2');
 assert.equal(JSON.stringify(s),before);
 for(const filter of ['{}','[]',JSON.stringify({o:'AND',v:[]})]){
  s.effects[0].system.conditions=filter;
  assert.equal(prepareCharacterContext(s,options).context.conditions?.concentration,2,'Serialized constant filters do not make concentration unknown');
 }
 s.effects[0].system.conditions=JSON.stringify({o:'OR',v:[]});
 assert.equal(prepareCharacterContext(s,options).context.conditions?.concentration,1,'A constant-false concentration provider is inactive');
 s.effects[0].system.conditions=JSON.stringify({k:'abilities.str.value',v:10});
 assert.equal(prepareCharacterContext(s,options).context.conditions?.concentration,null,'Nonconstant concentration applicability remains phase-dependent');
 delete s.effects[0].system.conditions;
 s.effects[1].disabled=true;
 assert.equal(conditionRollValues(prepareCharacterContext(s,options).context)['statuses.concentrating'],1);
 s.system.attributes.concentration.limit=0;
 assert.equal(conditionRollValues(prepareCharacterContext(s,options).context)['statuses.concentrating'],0,'A disabled native concentration capacity gives an empty count even while the status exists');
 s.system.attributes.concentration.limit=null;
 assert.equal(conditionRollValues(prepareCharacterContext(s,options).context)['statuses.concentrating'],0,'Native nullable limit also disables concentration capacity');
 s.effects=[];
 assert.equal(conditionRollValues(prepareCharacterContext(s,options).context)['statuses.concentrating'],undefined);
 s.system.attributes.concentration.limit=2;
 s.items[0].effects=[{_id:'transferred',type:'base',transfer:true,statuses:['concentrating'],system:{}}];
 assert.equal(conditionRollValues(prepareCharacterContext(s,options).context)['statuses.concentrating'],0,'Transferred status does not turn an item effect into an actor-owned concentration source');
 delete s.items[0].effects;
 s.effects=[{_id:'timed',type:'base',statuses:['concentrating'],duration:{seconds:60},system:{}}];
 assert.equal(conditionRollValues(prepareCharacterContext(s,options).context)['statuses.concentrating'],null);
 s.effects=[{_id:'hidden',type:'base',statuses:['concentrating'],system:{isConcealed:true}}];
 assert.equal(conditionRollValues(prepareCharacterContext(s,options).context)['statuses.concentrating'],null);
 s.effects=[{_id:'one',type:'base',statuses:['concentrating'],system:{}},{system:{changes:[{key:'system.attributes.concentration.limit',type:'override',value:'0'}]}}];
 assert.equal(conditionRollValues(prepareCharacterContext(s,options).context)['statuses.concentrating'],null,'Lazy cache order with changing concentration capacity remains unqualified');
}

// Dashboard consumes the qualified rule model, not raw effects or HP guesses.
const { catalogActorCard } = await import('../logic/catalog-presentation');
const cardSource = { ...actor, effects: [{ _id: 'poison', name: 'Poisoned', type: 'base', statuses: ['poisoned'], changes: [] }] };
const badges = (source: unknown) => (catalogActorCard(evaluateCharacter(source, { rulesVersion: 'modern', disableExhaustion: false })).statuses ?? []).filter(row => !row.id.startsWith('defense-'));
assert.deepEqual(badges(cardSource).map(status => status.id), ['poisoned']);
assert.equal(badges(cardSource)[0].img, 'systems/dnd5e/icons/svg/statuses/poisoned.svg');
assert.deepEqual(badges({ ...cardSource, effects: [{ ...cardSource.effects[0], disabled: true }] }), []);
assert.deepEqual(badges({ ...cardSource, effects: [{ ...cardSource.effects[0], duration: { value: 3, units: 'minute' } }] }), []);
assert.deepEqual(badges({ ...cardSource, effects: [], system: { ...actor.system, attributes: { hp: { value: 0, max: 41 } } } }), []);
assert.deepEqual(badges({ ...cardSource, system: { ...actor.system, traits: { ci: { value: ['poisoned'] } } } }), []);

// Dashboard must carry qualified condition levels, even with automation disabled.
for (const rulesVersion of ['modern', 'legacy'] as const) {
    for (const disableExhaustion of [false, true]) {
        const source = { ...actor, effects: [condition('exhaustion', 2)] };
        const model = evaluateCharacter(source, { rulesVersion, disableExhaustion });
        assert.equal(catalogActorCard(model).statuses?.find(row => row.id === 'exhaustion')?.label, 'Exhaustion 2');
    }
}
assert.equal(badges({ ...actor, effects: [condition('exhaustion', 4)] }).find(row => row.id === 'exhaustion')?.label, 'Exhaustion 4');
assert.deepEqual(badges({ ...actor, effects: [] }), [], 'Removing exhaustion removes its dashboard entry');
assert.deepEqual(badges({ ...actor, effects: [{ ...condition('exhaustion', 2), disabled: true }] }), []);
assert.deepEqual(badges({ ...actor, effects: [condition('exhaustion', -1)] }), [], 'Invalid levels remain unqualified');
assert.equal(badges({ ...actor, effects: [{ type: 'base', statuses: ['exhaustion'], changes: [] }] })
    .find(row => row.id === 'exhaustion')?.label, 'Exhaustion (level unavailable)', 'A status without a qualified level must not invent one');


{
 const empty:any={type:'character',system:{abilities:{str:{value:10}}},items:[],effects:[{type:'base',system:{changes:[{key:'system.attributes.concentration.limit',type:'override',value:'2'}]}}]};
 const before=structuredClone(empty);
 assert.equal(prepareCharacterContext(empty,{rulesVersion:'modern'}).context.conditions?.concentration,0,'Changing capacity cannot activate a nonexistent provider');
 assert.deepEqual(empty,before);
 empty.effects.push({type:'base',disabled:true,statuses:['concentrating'],system:{changes:[]}});
 assert.equal(prepareCharacterContext(empty,{rulesVersion:'modern'}).context.conditions?.concentration,null,'Existing providers retain the phase qualification boundary');
}
