import {ruleFilter606} from '../logic/preparation/constant-filters';
import creationApplicability from '../../docs/audits/evidence/2026-12-04-creation-applicability.json';
import {prepareCharacterContext} from '../rules/evaluate';
import assert from 'node:assert/strict';
import {evaluateCharacter} from '../rules/evaluate';
const actor:any={type:'character',system:{abilities:{str:{value:10},dex:{value:12}},traits:{languages:{value:['common']}},attributes:{prof:99}},items:[{_id:'f',type:'class',system:{identifier:'fighter',levels:5}}],effects:[
    {_id:'boost',name:'Score boost',system:{changes:[{key:'system.abilities.str.value',type:'add',value:10}]}},
    {_id:'eligible',name:'Conditional training',system:{conditions:JSON.stringify({o:'AND',v:[{k:'details.level',o:'gte',v:5},{k:'traits.languages.value',o:'has',v:'common'}]}),changes:[
        {key:'system.attributes.ac.bonus',type:'add',value:'2',conditions:JSON.stringify({k:'abilities.str.value',v:10})},
        {key:'system.traits.languages.value',type:'add',value:'dwarvish'},
    ]}},
    {_id:'late',name:'No feedback',system:{conditions:JSON.stringify({k:'abilities.str.value',o:'gte',v:15}),changes:[{key:'system.abilities.dex.value',type:'add',value:8}]}},
]};
const before=JSON.stringify(actor),model=evaluateCharacter(actor);
const cell=(section:string,id:string)=>model.groups[0].sections.find(s=>s.ruleId===`character/${section}`)!.cells.find(c=>c.id===id)!;
assert.equal(cell('abilities','str').value,20);
assert.equal(cell('abilities','dex').value,12,'Predicate snapshot does not feed earlier effect changes back into the phase');
assert.equal(cell('defenses','baseAC').value,13,'Class/Set and change predicates reach shared AC');
assert.ok(JSON.stringify(cell('training','languages')).includes('Dwarvish'));
assert.deepEqual(model.calculation?.issues,[]);
assert.equal(JSON.stringify(actor),before);
for(const native of creationApplicability.live.rows.filter(row=>row.scenario==='mixed-phase')){
 const source:any={type:'character',system:{abilities:{str:{value:10},dex:{value:10}}},items:[],effects:[
 {_id:'boost',type:'base',system:{changes:[{key:'system.abilities.str.value',type:'add',value:2,phase:'initial'}]}}
 ]};
 source.effects.push({_id:'mixed',system:{conditions:JSON.stringify({k:'abilities.str.value',v:native.predicateValue}),changes:[
  {key:'system.abilities.dex.value',type:'add',value:2,phase:'initial'},
  {key:'system.abilities.dex.value',type:'add',value:3,phase:'final'}
 ]}});
 const prepared=prepareCharacterContext(source);
 assert.equal(prepared.context.finalNumbers?.['system.abilities.dex.value']?.value??prepared.context.bindings['abilities.dex.value'],native.dexterity,'Mixed-phase effects retain their first effect-level predicate result');
}
actor.effects.push({_id:'unknown',system:{conditions:JSON.stringify({o:'OR',v:[{o:'AND',v:[]},{k:'target.distance',o:'lt',v:30}]}),changes:[{key:'system.abilities.dex.value',type:'add',value:4}]}});
assert.ok(evaluateCharacter(actor).calculation?.issues.some(issue=>issue.includes('snapshot')),'Unknown target branch cannot be hidden by a true branch');
console.log('Initial predicates: shared scalar/Set/class snapshot, phase ordering, local unknowns and immutable source PASS');

// Transferred effect conditions use their exact owning item, not a same-name
// content lookup. Origin values already substituted by forApplication are literal.
{
 const source:any={_id:'hero',type:'character',system:{abilities:{str:{value:10}}},items:[
 {_id:'f',type:'class',system:{identifier:'fighter',levels:3}},
 {_id:'ring',name:'Ring',type:'equipment',system:{equipped:true,identified:true,attunement:'',rarity:'rare'},effects:[
 {transfer:true,system:{conditions:JSON.stringify({k:'sourceItem.rarity',v:'rare'}),changes:[
 {key:'system.abilities.str.value',type:'add',value:'2',replacement:'origin',conditions:JSON.stringify({k:'item.equipped',v:true})}]}}]}]};
 const ready=prepareCharacterContext(source);
 assert.equal(ready.context.bindings['abilities.str.value'],12);
 assert.deepEqual(ready.actorIssues,[]);
 source.items[1].effects[0].system.changes[0].value='@origin.mod';
 const unknown=prepareCharacterContext(source);
 assert.ok(unknown.actorIssues.some(issue=>issue.includes('Origin replacement')));
 assert.equal(unknown.context.bindings['abilities.str.value'],10);
}

{
 const source:any={type:'character',system:{details:{race:'fae',type:{value:'undead'}},abilities:{str:{value:10},con:{value:10}},attributes:{hp:{value:10,max:10}}},items:[
  {_id:'class',type:'class',system:{identifier:'fighter',levels:3}},
  {_id:'fae',name:'Custom species',type:'race',system:{type:{value:'fey',subtype:'wood',custom:''}}},
 ],effects:[
  {system:{conditions:JSON.stringify({k:'details.type.value',v:'fey'}),changes:[{key:'system.abilities.str.value',type:'add',value:2}]}},
  {system:{changes:[{key:'system.details.type.value',type:'override',value:'celestial',phase:'final'},
   {key:'save',type:'dnd5e.bonus',value:3,conditions:JSON.stringify({k:'details.type.value',v:'celestial'})}]}},
 ]};
 source.system.skills={ath:{value:0}};
 source.effects[1].system.changes.push({key:'check',type:'dnd5e.bonus',value:4,conditions:JSON.stringify({k:'details.type.value',v:'fey'})});
 const before=structuredClone(source),settings={proficiencyMode:'bonus' as const},prepared=prepareCharacterContext(source,settings);
 assert.equal(prepared.context.bindings['abilities.str.value'],12,'Exact linked species replaces persisted actor type');
 const {findRoll,rollFormula}=await import('../rules/shared/rolls');
 assert.equal(rollFormula(findRoll(evaluateCharacter(source,settings),'save:con')!),'1d20+3','Fresh roll conditions read final creature type');
 assert.equal(rollFormula(findRoll(evaluateCharacter(source,settings),'skill:ath')!),'1d20+1','Final type retires an earlier Fey-only bonus for a fresh roll');
 assert.equal(evaluateCharacter(source,settings).groups[0].sections.find(s=>s.ruleId==='character/skills')!.cells.find(c=>c.id==='ath')?.value,5,'Prepared skill total retains earlier Fey-only bonus');
 assert.equal(evaluateCharacter(source,settings).groups[0].sections.find(s=>s.ruleId==='character/identity')!.cells.find(c=>c.id==='creature-type')?.value,'celestial');
 assert.deepEqual(source,before);
 source.system.details.race=undefined;source.effects=[];
 assert.equal((prepareCharacterContext(source,settings).context.actor as any).system.details.type.value,'humanoid','No name or unique-item inference when native link is absent');
 source.system.details.race='fae';source.items[1].system.identified=false;
 source.effects=[{system:{conditions:JSON.stringify({k:'details.type.value',v:'fey'}),changes:[{key:'system.abilities.str.value',type:'add',value:2}]}}];
 assert.ok(prepareCharacterContext(source,settings).actorIssues.length,'Concealed linked species cannot supply a guessed type');
}
console.log('Creature type: exact species link, initial/final predicates, visibility and immutable source PASS');

// Native scalar filters distinguish empty from falsy, and relational comparisons
// retain string ordering when both operands are strings.
for(const [value,empty]of [[undefined,true],[null,true],['',true],[0,false],[false,false],[' ',false]] as const){
 const read=()=>typeof value==='number'?{key:'value',value,origin:'source' as const}:{key:'value',kind:'scalar' as const,value,origin:'configured-roll' as const};
 for(const expected of [true,false]){
  const result=ruleFilter606(JSON.stringify({k:'value',o:'empty',v:expected}),read);
  assert.equal(result.status,'ready');if(result.status==='ready')assert.equal(result.matches,empty===expected);
 }
 const defaulted=ruleFilter606(JSON.stringify({k:'value',o:'empty'}),read);
 assert.equal(defaulted.status,'ready');if(defaulted.status==='ready')assert.equal(defaulted.matches,empty);
}
for(const [input,literal,operation,expected]of [['2','10','gt',true],['2',10,'gt',false],[2,'10','lt',true],[null,'0','gte',true],[undefined,0,'lte',false],[false,1,'lt',true]] as const){
 const result=ruleFilter606(JSON.stringify({k:'value',o:operation,v:literal}),()=>typeof input==='number'?{key:'value',value:input,origin:'source'}:{key:'value',kind:'scalar',value:input,origin:'configured-roll'});
 assert.equal(result.status,'ready');if(result.status==='ready')assert.equal(result.matches,expected);
}
{
 const source:any={type:'character',system:{abilities:{str:{value:10}}},items:[{_id:'fighter',type:'class',system:{identifier:'fighter',levels:3}}],effects:[
  {system:{conditions:JSON.stringify({k:'classes.wizard.levels',o:'empty'}),changes:[{key:'system.abilities.str.value',type:'add',value:2}]}},
 ]};
 assert.equal(prepareCharacterContext(source).context.bindings['abilities.str.value'],12,'Known absent class is empty, not unqualified');
 source.effects[0].system.conditions=JSON.stringify({k:'target.distance',o:'empty'});
 assert.ok(prepareCharacterContext(source).actorIssues.some(issue=>issue.includes('snapshot')),'Unknown target remains unqualified, not empty');
}
