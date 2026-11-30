import assert from 'node:assert/strict';
import { evaluateCharacter } from '../rules/evaluate';
import { findRoll, rollFormula } from '../rules/shared/rolls';
const actor:any={type:'character',flags:{dnd5e:{halflingLucky:true,reliableTalent:true,elvenAccuracy:true}},system:{abilities:{str:{value:16,proficient:1},dex:{value:18},con:{value:14}},attributes:{hp:{value:0}},skills:{ath:{value:2}},traits:{weaponProf:{value:['mar']}}},items:[
 {_id:'f',type:'class',system:{levels:5,identifier:'fighter'}},
 {_id:'bow',type:'weapon',name:'Bow',system:{type:{value:'martialR'},activities:{shot:{type:'attack'}}}},
 {_id:'axe',type:'weapon',name:'Axe',system:{type:{value:'martialM'},activities:{hit:{type:'attack'}}}},
]};
const options={rulesVersion:'modern' as const,proficiencyMode:'dice' as const,initiativeScore:'none' as const,initiativeTiebreaker:false};
const before=JSON.stringify(actor),model=evaluateCharacter(actor,options);
const roll=(key:string,mode='normal')=>rollFormula(findRoll(model,key)!,{advantage:mode});
assert.equal(roll('skill:ath'),'1d20r1=1min10+3+2d6');
assert.equal(roll('skill:ath','dis'),'2d20r1=1kl1min10+3+2d6');
assert.equal(roll('save:str','adv'),'2d20r1=1kh1+3+1d6');
assert.equal(roll('attack:bow:shot','adv'),'3d20r1=1kh1+4+1d6');
assert.equal(roll('attack:axe:hit','adv'),'2d20r1=1kh1+3+1d6','Elven Accuracy excludes STR');
assert.equal(roll('ability:str'),'1d20r1=1+3','Untrained has no proficiency die');
assert.equal(rollFormula(findRoll(model,'skill:ath')!,{proficiencyTerm:'100d100'}),null);
assert.equal(model.groups[0].sections.find(s=>s.ruleId==='character/skills')!.cells.find(c=>c.id==='ath')!.value,9,'Flat display stays unchanged');
actor.flags.dnd5e={jackOfAllTrades:true};actor.system.skills.ath.value=0;
assert.equal(rollFormula(findRoll(evaluateCharacter(actor,options),'skill:ath')!),'1d20+3+floor(1d6 / 2)');
actor.flags.dnd5e={remarkableAthlete:true};
assert.equal(rollFormula(findRoll(evaluateCharacter(actor,{...options,rulesVersion:'legacy'}),'ability:str')!),'1d20+3+ceil(1d6 / 2)');
const fixed=evaluateCharacter(JSON.parse(before),{...options,initiativeScore:'all'});
assert.equal(rollFormula(findRoll(fixed,'initiative:initiative')!),'14','Fixed initiative contains no dice');
console.log('Catalog D20: proficiency dice, half rounding, Lucky, Reliable Talent, Elven Accuracy and fixed scores PASS');

// Native Proficiency.dice permits bounded integer counts and die sizes produced
// by custom proficiency effects; it returns literal zero for zero base PB.
const {prepareCatalogD20}=await import('../rules/shared/d20');
const {buildRulesContext}=await import('../rules/shared/context');
const context=buildRulesContext({type:'character',system:{}},{proficiencyMode:'dice'});
assert.equal(prepareCatalogD20(context,{ability:'str',total:21,mode:0,scopes:[],proficiencyBase:7,coefficient:3}).formula,'1d20+0+3d14');
assert.equal(prepareCatalogD20(context,{ability:'str',total:2,mode:0,scopes:[],proficiencyBase:0,coefficient:1}).formula,'1d20+2+0');

assert.equal(prepareCatalogD20(context,{ability:'str',total:4,mode:0,scopes:[],proficiencyBase:3,coefficient:1.5}).formula,'1d20+0+2d6','Native fractional counts roll ceil(count) dice; emit executable integer notation');
assert.equal(prepareCatalogD20(context,{ability:'str',total:2,mode:0,scopes:[],proficiencyBase:3,coefficient:.75}).formula,'1d20+0+1d6');

assert.equal(prepareCatalogD20(context,{ability:'str',total:4,mode:0,scopes:[],proficiencyBase:3,coefficient:101}).formula,null,'Oversized proficiency terms are unavailable before dispatch');
