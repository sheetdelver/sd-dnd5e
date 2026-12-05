import collectionNative from '../../docs/audits/evidence/2026-12-04-class-collection-predicates.json';
import classFilterNative from '../../docs/audits/evidence/2026-12-01-class-filter-absence.json';
import {initialPredicate} from '../rules/effects/predicates';
import {classFilterData,classFilterRead} from '../logic/preparation/class-filter-data';
import {ruleCondition606} from '../logic/preparation/applied-rules';
import dependencyNative from '../../docs/audits/evidence/2026-12-01-actor-effect-dependencies.json';
import assert from 'node:assert/strict';
import { buildRulesContext } from '../rules/shared/context';
import { planEffects } from '../rules/effects/plan';
import { evaluateCharacter } from '../rules/evaluate';

const bonus = { key: 'system.abilities.str.value', type: 'add', value: 2, phase: 'initial', priority: 20 };
const actor = { type: 'character', system: { traits: { ci: { value: ['poisoned'] } } }, effects: [
    { _id: 'new', name: 'New format', system: { changes: [bonus] }, changes: [{ key: 'ignored-legacy', mode: 2, value: '99' }] },
    { _id: 'old', name: 'Legacy format', changes: [{ key: 'system.abilities.con.value', mode: 5, value: '18' }] },
    { _id: 'disabled', name: 'Disabled', disabled: true, system: { changes: [bonus] } },
    { _id: 'timed', name: 'Timed', duration: { value: 60, expired: false }, system: { changes: [bonus] } },
    { _id: 'permanent', name: 'Permanent', duration: { value: null, expired: true }, system: { changes: [] } },
    { _id: 'condition', name: 'Poisoned', type: 'condition', statuses: ['poisoned'], system: { type: 'poisoned' } },
    { _id: 'antimagic', name: 'Antimagic', statuses: ['antimagic'] },
    { _id: 'magical', name: 'Magic boost', system: { magical: true, changes: [bonus] } },
    { _id: 'conditional', name: 'Conditional', system: { conditions: '{"k":"abilities.str.value","o":"gte","v":12}', changes: [bonus] } },
    { _id: 'false', name: 'False predicate', system: { conditions: '{"o":"OR","v":[]}' } },
    { _id: 'hidden', name: 'Concealed curse', system: { isConcealed: true, changes: [bonus] } },
], items: [
    { _id: 'sword', name: 'Sword', type: 'weapon', system: { equipped: false }, effects: [{ _id: 's', name: 'Weapon bonus' }] },
    { _id: 'feat', name: 'Feature', type: 'feat', system: { activities: { activity: { effects: [{ _id: 'template' }] } } }, effects: [
        { _id: 'feature', name: 'Feature bonus', system: { changes: [bonus] } },
        { _id: 'template', name: 'Activity template', transfer: true },
        { _id: 'local', name: 'Local only', transfer: false },
        { _id: 'enchant', name: 'Enchantment', type: 'enchantment' },
    ] },
    { _id: 'secret', name: 'Secret item', type: 'equipment', system: { identified: false }, effects: [{ name: 'Secret power' }] },
] };
const before = JSON.stringify(actor), plan = planEffects(buildRulesContext(actor));
const get = (name: string) => plan.entries.find(entry => entry.name === name)!;
assert.equal(get('New format').changes.length, 1, 'Modern source wins over legacy shim without double application');
assert.equal(get('New format').changes[0].phase, 'initial');
assert.equal(get('Legacy format').changes[0].operation, 'override');
assert.equal(get('Legacy format').changes[0].phase, 'initial');
assert.equal(get('Disabled').eligibility, 'excluded');
assert.equal(get('Timed').eligibility, 'pending');
assert.equal(get('Permanent').eligibility, 'eligible', 'Persisted expiry is not prepared duration');
assert.equal(get('Poisoned').eligibility, 'excluded');
assert.equal(get('Magic boost').eligibility, 'excluded');
assert.equal(get('Conditional').eligibility, 'excluded', 'Initialized STR10 does not meet STR12 condition');
assert.equal(get('False predicate').eligibility, 'excluded');
assert.equal(get('Weapon bonus').eligibility, 'excluded');
assert.equal(get('Feature bonus').eligibility, 'eligible');
for (const name of ['Activity template', 'Local only', 'Enchantment']) assert.equal(get(name).eligibility, 'excluded', name);
assert.ok(!plan.entries.some(entry => ['Concealed curse', 'Secret power'].includes(entry.name)));
const model = evaluateCharacter(actor), output = JSON.stringify(model);
assert.ok(!output.includes('Concealed curse') && !output.includes('Secret power'));
assert.ok(!output.includes('ignored-legacy'));
assert.ok(model.groups[0].sections.find(s => s.ruleId === 'character/conditions')?.cells.some(c => c.label === 'Poisoned' && c.value === 'Excluded'));
assert.equal(JSON.stringify(actor), before);
console.log('D&D effect plan: modern/legacy changes, source eligibility, templates, conditions and concealment PASS');

// Native6.1.2 dependentOrigin/isConcealed/isSuppressed, existing copied base effect.
{
    const source:any={_id:'hero',type:'character',system:{abilities:{str:{value:10}}},items:[{_id:'ring',name:'Ring',type:'equipment',system:{equipped:true,identified:true,type:{value:'trinket'}},effects:[
        {_id:'parent',type:'enchantment',name:'Parent enchantment',transfer:true,disabled:false,system:{changes:[],magical:false}},
        {_id:'copy',type:'base',name:'Copied boon',transfer:true,flags:{dnd5e:{dependentOn:'parent'}},system:{changes:[{key:'system.abilities.str.value',type:'add',value:'2'}]}},
    ]}]};
    const original=JSON.stringify(source), model=evaluateCharacter(source);
    const strength=(value:any)=>value.groups.flatMap((group:any)=>group.sections).find((section:any)=>section.ruleId==='character/abilities')?.cells.find((cell:any)=>cell.id==='str')?.value;
    assert.equal(strength(model),12,'The copied bonus contributes once');
    assert.ok(planEffects(buildRulesContext(source)).entries.some(entry=>entry.name==='Copied boon'&&entry.eligibility==='eligible'));
    assert.equal(JSON.stringify(source),original);
    source.items[0].effects[0].disabled=true;
    assert.equal(strength(evaluateCharacter(source)),10);
    assert.ok(!JSON.stringify(evaluateCharacter(source)).includes('Copied boon'),'Inactive parent conceals its dependent effect');
    source.items[0].effects[0].disabled=false;source.items[0].effects[0].system.conditions='{"o":"OR","v":[]}';
    assert.equal(strength(evaluateCharacter(source)),10);
    delete source.items[0].effects[0].system.conditions;source.items[0].effects[0].duration={seconds:60};
    assert.ok(planEffects(buildRulesContext(source)).issues.length);assert.ok(!JSON.stringify(evaluateCharacter(source)).includes('Copied boon'));
    delete source.items[0].effects[0].duration;source.items[0].effects[1].flags.dnd5e.dependentOn='Actor.other.ActiveEffect.parent';
    assert.deepEqual(planEffects(buildRulesContext(source)).issues,[],'An external lifecycle UUID is not a same-item suppression parent');
    assert.equal(strength(evaluateCharacter(source)),12);
    source.items[0].effects[1].flags.dnd5e.dependentOn='missing';
    assert.equal(strength(evaluateCharacter(source)),12,'An absent local parent is null natively, not an inactive parent');
}
console.log('Stored rider effects: permanent local parent, one contribution, suppression/concealment and unresolved dependencies PASS');

// Native ActiveEffect5e.dependentOrigin only resolves item-owned rider effects.
// An Actor effect's dependency flag registers cleanup; it does not suppress its
// calculation merely because the remote source is unknown or inactive.
{
    const source:any={_id:'hero',type:'character',system:{abilities:{str:{value:10}}},items:[],effects:[
        {_id:'child',type:'base',name:'Granted strength',flags:{dnd5e:{dependentOn:'Actor.other.ActiveEffect.parent'}},system:{changes:[bonus]}}
    ]};
    assert.deepEqual(dependencyNative.cases.filter(row=>row.id!=='item-inactive').map(row=>row.suppressed),[false,false,false,false,false]);
    assert.equal(dependencyNative.cases.find(row=>row.id==='item-inactive')?.activityHidden,true);
    const saved=structuredClone(source);
    const strength=(s:any)=>evaluateCharacter(s).groups[0].sections.find(section=>section.ruleId==='character/abilities')!.cells.find(cell=>cell.id==='str')!.value;
    assert.equal(strength(source),12,'Actor-owned effect dependency metadata does not discard the change');
    assert.deepEqual(planEffects(buildRulesContext(source)).issues,[]);
    assert.deepEqual(source,saved);
    source.effects[0].disabled=true;assert.equal(strength(source),10,'Own disabled state still excludes the effect');
    delete source.effects[0].disabled;source.effects[0].duration={seconds:60};
    assert.equal(planEffects(buildRulesContext(source)).entries[0].eligibility,'pending','Time-dependent applicability still requires its context');
    delete source.effects[0].duration;source.effects[0].system.isConcealed=true;
    assert.ok(!JSON.stringify(evaluateCharacter(source)).includes('Granted strength'),'Explicit concealment remains enforced');
    const {ownedEffectRemoval}=await import('../rules/shared/rest-expiry');
    const graph:any={_id:'hero',effects:[{_id:'parent',system:{changes:[]}},{_id:'child',flags:{dnd5e:{dependentOn:'Actor.hero.ActiveEffect.parent'}},system:{changes:[]}}]};
    assert.deepEqual(ownedEffectRemoval(graph,'Actor.hero.ActiveEffect.parent').order.map(row=>row.summary),['Actor.hero.ActiveEffect.child','Actor.hero.ActiveEffect.parent'],'Calculation does not erase lifecycle edges');
}
console.log('Actor effect dependencies: native calculation scope, retained visibility/duration rules and separate cleanup graph PASS');

{
    const source:any={type:'character',system:{abilities:{str:{value:10,proficient:0}},traits:{dr:{value:[]}}},items:[
        {_id:'fighter',type:'class',system:{identifier:'fighter',levels:5}},
        {_id:'blade',type:'weapon',system:{type:{value:'simpleM'},proficient:1,damage:{base:{number:1,denomination:6}},activities:{hit:{type:'attack',attack:{type:{value:'melee',classification:'weapon'}}}}}}
    ],effects:[{system:{conditions:JSON.stringify({k:'classes.druid.levels',o:'gte',v:10}),changes:[
        {key:'system.traits.dr.value',type:'add',value:'fire'},
        {key:'check',type:'dnd5e.bonus',value:'2'},
        {key:'damage',type:'dnd5e.bonus',value:'1d4'}
    ]}}]};
    const before=structuredClone(source),model=evaluateCharacter(source,{proficiencyMode:'bonus',criticalMultiplyNumeric:false,powerfulCritical:false});
    assert.deepEqual(model.calculation?.issues,[],'A known absent class is false, not unavailable');
    assert.ok(model.groups.flatMap(g=>g.sections).flatMap(s=>s.cells).some(c=>c.roll?.key==='ability:str'&&c.roll.check.formula),'Class-filtered checks remain usable');
    const damage=model.groups.flatMap(g=>g.sections).flatMap(s=>s.cells).find(c=>c.formulaRoll?.key==='activity:blade:hit:damage-0')?.formulaRoll;
    assert.equal(damage?.formula,'1d6+(0)');
    assert.deepEqual(source,before);
    const conditionalRule=structuredClone(source);
    for(const change of conditionalRule.effects[0].system.changes)change.conditions=conditionalRule.effects[0].system.conditions;
    conditionalRule.effects[0].system.conditions='{}';
    const configured=evaluateCharacter(conditionalRule,{proficiencyMode:'bonus',criticalMultiplyNumeric:false,powerfulCritical:false});
    const configuredCells=configured.groups.flatMap(g=>g.sections).flatMap(s=>s.cells);
    assert.ok(configuredCells.find(c=>c.roll?.key==='ability:str')?.roll?.check.formula,'Roll-time absent-class predicates also remain usable');
    assert.equal(configuredCells.find(c=>c.formulaRoll?.key==='activity:blade:hit:damage-0')?.formulaRoll?.formula,'1d6+(0)');
    source.items.push({_id:'druid',type:'class',system:{identifier:'druid',levels:10}});
    const active=evaluateCharacter(source,{proficiencyMode:'bonus',criticalMultiplyNumeric:false,powerfulCritical:false});
    assert.deepEqual(active.calculation?.issues,[]);
    assert.ok(active.groups.flatMap(g=>g.sections).flatMap(s=>s.cells).find(c=>c.formulaRoll?.key==='activity:blade:hit:damage-0')?.formulaRoll?.formula.includes('1d4'));
    source.items[2].system.levels='unknown';
    assert.ok(evaluateCharacter(source).calculation?.issues?.length,'An existing malformed class is not treated as absent');
}
console.log('Class predicates: absent classes remain false across effects/checks/damage; malformed classes stay unavailable PASS');

for(const row of classFilterNative.cases){
    const items=Object.entries(row.data.classes).map(([identifier,data])=>({_id:identifier,type:'class',system:{identifier,levels:(data as {levels:number}).levels}}));
    const context=buildRulesContext({type:'character',system:{},items});
    const definition=JSON.stringify(row.filter),initial=initialPredicate(context,definition);
    const configured=ruleCondition606(definition,{classData:classFilterData(context.actor,context.bindings)},context.bindings);
    assert.equal(initial.status,'ready',row.id);assert.equal(configured.status,'ready',row.id);
    if(initial.status==='ready')assert.equal(initial.matches,row.matches,`${row.id}:${row.filter.o}`);
    if(configured.status==='ready')assert.equal(configured.matches,row.matches,`${row.id}:${row.filter.o}`);
}
for(const items of [undefined,[{}],[{type:'class',system:{}}],[{type:'class',system:{identifier:'druid',identified:false}}],[{type:'class',system:{identifier:'druid'}},{type:'class',system:{identifier:'druid'}}]]){
    const data=classFilterData({items},{'classes.druid.levels':10});
    assert.equal(classFilterRead(data,'classes.druid.levels'),null,'Malformed, ambiguous or concealed classes stay unavailable');
}
console.log('Class predicate snapshots match installed native comparisons without fabricating zero levels PASS');


// Qualified collection predicates use native Object-member matching, including
// empty collections. Unknown member fields cannot hide behind an empty class list.
{
    const make=(items:unknown)=>buildRulesContext({type:'character',system:{},items});
    const items=[{type:'class',system:{identifier:'fighter',levels:5}},{type:'class',system:{identifier:'wizard',levels:2}}];
    const ctx=make(items),before=JSON.stringify(ctx.actor);
    for(const [filter,expected] of [
        [{k:'classes',o:'has',v:{k:'levels',o:'gte',v:5}},true],
        [{k:'classes',o:'has',v:{k:'levels',o:'gt',v:5}},false],
        [{k:'classes',o:'has',v:{o:'AND',v:[{k:'levels',o:'gt',v:1},{k:'levels',o:'lt',v:3}]}},true],
        [{k:'classes',o:'empty'},false],
    ] as const){
        const definition=JSON.stringify(filter);
        for(const result of [initialPredicate(ctx,definition),ruleCondition606(definition,{classData:classFilterData(ctx.actor,ctx.bindings)},ctx.bindings)]){
            assert.equal(result.status,'ready');if(result.status==='ready')assert.equal(result.matches,expected);
        }
    }
    const empty=make([]),has=JSON.stringify({k:'classes',o:'has',v:{k:'levels',o:'gt',v:0}});
    const absent=initialPredicate(empty,has);assert.equal(absent.status,'ready');if(absent.status==='ready')assert.equal(absent.matches,false);
    const emptyResult=initialPredicate(empty,JSON.stringify({k:'classes',o:'empty'}));assert.equal(emptyResult.status,'ready');if(emptyResult.status==='ready')assert.equal(emptyResult.matches,true);
    for(const invalid of [undefined,[...items,{type:'class',system:{identifier:'wizard',levels:1}}],[{type:'class',system:{identifier:'rogue',identified:false,levels:2}}]])
        assert.equal(initialPredicate(make(invalid),has).status,'unavailable');
    for(const ctx of [make([]),make(items)])assert.equal(initialPredicate(ctx,JSON.stringify({k:'classes',o:'has',v:{k:'spellcasting.progression',v:'full'}})).status,'unavailable');
    assert.equal(JSON.stringify(ctx.actor),before);
}
console.log('Qualified class-collection predicates share effect and roll semantics; unknown member data stays unavailable PASS');

for(const row of collectionNative.observations){
    const items=Object.entries(row.data.classes).map(([identifier,data])=>({type:'class',system:{identifier,levels:data.levels}}));
    const context=buildRulesContext({type:'character',system:{},items});
    const result=initialPredicate(context,JSON.stringify(row.filter));assert.equal(result.status,'ready',row.id);
    if(result.status==='ready')assert.equal(result.matches,row.observed,row.id);
}
