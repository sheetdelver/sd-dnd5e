import assert from 'node:assert/strict';
import {evaluateCharacter} from '../rules/evaluate';
import {findRoll,rollFormula} from '../rules/shared/rolls';
const filter=(key:string,value:unknown)=>JSON.stringify({k:key,v:value});
const rule=(key:string,type:string,value:unknown,conditions?:unknown)=>({key,type:`dnd5e.${type}`,value,conditions});
const actor:any={type:'character',system:{abilities:{str:{value:16},dex:{value:14},con:{value:14},wis:{value:12}},skills:{ath:{value:1},prc:{value:1}},attributes:{hp:{value:0}}},items:[
    {_id:'fighter',type:'class',system:{identifier:'fighter',levels:5}},
    {_id:'sword',type:'weapon',name:'Sword',system:{type:{value:'martialM'},proficient:1,activities:{hit:{type:'attack',attack:{type:{value:'melee',classification:'weapon'}}}}}},
],effects:[{_id:'rolls',name:'Conditional roll contributions',system:{changes:[
    rule('d20','bonus','1'),rule('check','bonus','@prof',filter('roll.skill','ath')),
    rule('check','advantage','1',filter('roll.skill','ath')),rule('check','minimum','10',filter('roll.skill','ath')),
    rule('check','bonus','2',filter('roll.type','initiative')),
    rule('check','bonus','4',filter('roll.skill','prc')),
    rule('save','bonus','3',filter('roll.type','concentration')),
    rule('save','bonus','2',filter('roll.type','death')),
    rule('attack','bonus','2',filter('roll.proficient',true)),
]}}]};
const before=JSON.stringify(actor),options={rulesVersion:'modern' as const,proficiencyMode:'bonus' as const,initiativeScore:'none' as const,initiativeTiebreaker:false};
const model=evaluateCharacter(actor,options);
const formula=(key:string)=>rollFormula(findRoll(model,key)!);
assert.equal(formula('skill:ath'),'2d20kh1min10+10','STR3 + training3 + d20 rule1 + conditional class proficiency3');
assert.equal(formula('ability:str'),'1d20+4','Skill-only rule does not leak into ability check');
assert.equal(formula('save:con'),'1d20+3','Concentration-only rule does not leak into CON save');
assert.equal(formula('session:concentration'),'1d20+6','Concentration has its own roll type; no duplicate save bonus');
assert.equal(formula('session:death'),'1d20+3','Death rules do not add an ability modifier');
assert.equal(formula('initiative:initiative'),'1d20+5');
assert.equal(formula('attack:sword:hit'),'1d20+9');
assert.equal(model.groups[0].sections.find(s=>s.ruleId==='character/passive')!.cells.find(c=>c.id==='prc')!.value,19);
assert.deepEqual(model.calculation?.issues,[]);
assert.equal(JSON.stringify(actor),before);

const suppression=structuredClone(actor);
suppression.system.skills.ath.roll={mode:-1};
let modified=evaluateCharacter(suppression,options);
assert.equal(rollFormula(findRoll(modified,'skill:ath')!),'1d20min10+10','Source disadvantage and rule advantage cancel across scopes');
suppression.effects[0].system.changes.push(rule('check','advantage','>=0',filter('roll.skill','ath')));
modified=evaluateCharacter(suppression,options);
assert.equal(rollFormula(findRoll(modified,'skill:ath')!),'2d20kh1min10+10','Rule suppression survives composition with source disadvantage');

const unknown=structuredClone(actor);
unknown.effects[0].system.changes.push(rule('check','bonus','2',filter('target.distance',5)));
modified=evaluateCharacter(unknown,options);
assert.equal(rollFormula(findRoll(modified,'skill:ath')!),null,'Unknown target context keeps affected checks pending');
assert.equal(rollFormula(findRoll(modified,'save:con')!),'1d20+3','An unknown check rule does not disable unrelated saves');

const late=structuredClone(actor);
late.effects[0].system.changes.push({...rule('save','bonus','2'),phase:'final'});
modified=evaluateCharacter(late,options);
assert.equal(rollFormula(findRoll(modified,'save:con')!),'1d20+5','Final registrations enter fresh rolls');
assert.equal(modified.groups[0].sections.find(row=>row.ruleId==='character/saves')!.cells.find(row=>row.id==='con')!.value,3,'Final rules do not rewrite earlier cached save bonuses');
assert.deepEqual(modified.calculation?.issues,[]);
assert.equal(rollFormula(findRoll(modified,'skill:ath')!),'2d20kh1min10+10');
const fresh=structuredClone(actor);
fresh.effects.push({_id:'fresh',system:{conditions:JSON.stringify({k:'abilities.str.value',o:'gte',v:10}),changes:[rule('check','bonus','10')]}});
fresh.effects.push({_id:'score',system:{changes:[{key:'system.abilities.str.value',type:'override',value:8}]}});
modified=evaluateCharacter(fresh,options);
assert.equal(rollFormula(findRoll(modified,'ability:str')!),'1d20+0','Registered effect predicates re-evaluate against current roll data');

const flat=structuredClone(actor);
flat.items[1].system.activities.hit.attack={flat:true,bonus:'7'};
flat.effects[0].system.changes.push(rule('attack','bonus','1d4'));
modified=evaluateCharacter(flat,options);
assert.equal(rollFormula(findRoll(modified,'attack:sword:hit')!),'1d20+7','Native flat attack bypasses additive rule bonuses');

const fixed=structuredClone(actor);
fixed.effects[0].system.changes.push(rule('check','advantage','1',filter('roll.type','initiative')));
modified=evaluateCharacter(fixed,{...options,initiativeScore:'all'});
assert.equal(rollFormula(findRoll(modified,'initiative:initiative')!),'15','Native fixed initiative includes rule bonuses but uses only its own passive mode');
console.log('Shared roll rules: conditional totals, type scopes, passives, mode counts/bounds, local gaps and immutable source PASS');

const lateChecks=structuredClone(actor);
lateChecks.effects[0].system.changes.push({...rule('check','bonus','5'),phase:'final'});
const earlier=evaluateCharacter(actor,options),later=evaluateCharacter(lateChecks,options);
assert.deepEqual(later.groups[0].sections.find(row=>row.ruleId==='character/passive')?.cells,earlier.groups[0].sections.find(row=>row.ruleId==='character/passive')?.cells,'Final registrations do not back-propagate into passive scores');
assert.equal(rollFormula(findRoll(later,'skill:ath')!),'2d20kh1min10+15');
const changing=structuredClone(actor);
changing.effects.push({_id:'initial-score',system:{changes:[{key:'system.abilities.str.value',type:'override',value:8}]}});
changing.effects.push({_id:'final-condition',system:{conditions:JSON.stringify({k:'abilities.str.value',o:'lt',v:10}),changes:[{...rule('save','bonus','4'),phase:'final'}]}});
assert.equal(rollFormula(findRoll(evaluateCharacter(changing,options),'save:con')!),'1d20+7','Final eligibility uses the post-initial field snapshot');
console.log('Actor rule phases: fresh final registrations, unchanged cached/passive totals, post-initial eligibility PASS');

{
 const selected=structuredClone(actor);selected.effects=[];
 selected.items[1].system.properties=['fin'];
 selected.effects=[{_id:'choice',system:{changes:[rule('attack','bonus','2',JSON.stringify({k:'roll.item.properties',o:'has',v:'fin'})),rule('attack','bonus','1',filter('roll.item.type.value','martialM'))]}}];
 const original=JSON.stringify(selected);
 assert.equal(rollFormula(findRoll(evaluateCharacter(selected,options),'attack:sword:hit')!),'1d20+9','Configured item Set and scalar predicates compose');
 selected.effects[0].system.changes.push(rule('attack','bonus','0',filter('roll.scaling.increase',0)));
 selected.items[1].system.properties=[];
 assert.equal(rollFormula(findRoll(evaluateCharacter(selected,options),'attack:sword:hit')!),'1d20+7','A different selected property set changes the bonus');
 selected.items[1].system.properties=['fin'];
 selected.effects[0].system.changes.pop();
 assert.equal(JSON.stringify(selected),original);
 selected.effects[0].system.changes.push(rule('attack','bonus','100',filter('roll.item.flags.custom.secret',true)));
 assert.equal(rollFormula(findRoll(evaluateCharacter(selected,options),'attack:sword:hit')!),null,'Unknown item internals remain unavailable, not assumed absent');
}

{
 const selected=structuredClone(actor);
 selected.items[1].system.uses={max:'@prof',spent:0};
 selected.effects=[{system:{changes:[
  {key:'system.attributes.prof',type:'override',value:9,phase:'final'},
  rule('attack','bonus','2',filter('roll.item.uses.max',3)),
 ]}}];
 const snapshot=JSON.stringify(selected);
 assert.equal(rollFormula(findRoll(evaluateCharacter(selected,options),'attack:sword:hit')!),'1d20+8',
  'Cached attack proficiency and item capacity stay3 despite final actor proficiency9; the conditional bonus still applies');
 assert.equal(JSON.stringify(selected),snapshot);
}

{
 const selected=structuredClone(actor);selected.items[1].system.prof={flat:999,hasProficiency:false};
 selected.effects=[{system:{changes:[
  {key:'system.attributes.prof',type:'override',value:9,phase:'final'},
  rule('attack','bonus','2',filter('roll.item.prof.flat',3)),
  rule('attack','bonus','1',filter('item.prof.hasProficiency',true)),
 ]}}];
 const snapshot=JSON.stringify(selected);
 assert.equal(rollFormula(findRoll(evaluateCharacter(selected,options),'attack:sword:hit')!),'1d20+9','Prepared item prof3 feeds configured predicates despite final actor9');
 selected.effects[0].system.changes.push(rule('attack','bonus','100',filter('roll.item.prof.privateValue',0)));
 assert.equal(rollFormula(findRoll(evaluateCharacter(selected,options),'attack:sword:hit')!),null,'Unregistered item internals remain unavailable');
 selected.effects[0].system.changes.pop();assert.equal(JSON.stringify(selected),snapshot);
}
console.log('Prepared item proficiency predicates: aliases, current/cached separation and unknown boundaries PASS');
