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
