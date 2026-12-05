import assert from 'node:assert/strict';
import { planConsumption } from '../rules/activities/consumption';
import { evaluateCharacter,prepareCharacterContext } from '../rules/evaluate';
import { findRoll,rollFormula } from '../rules/shared/rolls';
import { findFormulaRoll,formulaRoll } from '../rules/activities/formulas';
const options={rulesVersion:'modern' as const,proficiencyMode:'bonus' as const,criticalMultiplyNumeric:false,powerfulCritical:false};
const actor:any={type:'character',system:{abilities:{dex:{value:16},str:{value:10}},traits:{weaponProf:{value:['sim']}},rolls:{damage:{rwak:{bonus:'2'}}}},items:[
 {_id:'f',type:'class',system:{identifier:'fighter',levels:5}},
 {_id:'bow',name:'Bow',type:'weapon',system:{type:{value:'simpleR'},properties:['amm','two','mgc'],magicalBonus:'1',ammunition:{type:'arrow'},damage:{base:{number:1,denomination:6}},activities:{attack:{type:'attack',damage:{includeBase:true,critical:{bonus:'1'}}}}}},
 {_id:'arrow',name:'Flaming arrows',type:'consumable',system:{type:{value:'ammo',subtype:'arrow'},quantity:5,properties:['mgc'],magicalBonus:'2',damage:{base:{number:1,denomination:4,types:['fire']}}}},
 {_id:'bolt',name:'Bolt',type:'consumable',system:{type:{value:'ammo',subtype:'bolt'},quantity:5}},
 {_id:'empty',name:'Empty arrows',type:'consumable',system:{type:{value:'ammo',subtype:'arrow'},quantity:0}},
 {_id:'hidden',name:'Hidden ammo',type:'consumable',system:{type:{value:'ammo',subtype:'arrow'},quantity:1,identified:false}},
]};
const before=JSON.stringify(actor),mode=JSON.stringify(['twoHanded','arrow']);
function rolls(){const m=evaluateCharacter(actor,options);return {attack:findRoll(m,'attack:bow:attack')!,base:findFormulaRoll(m,'activity:bow:attack:damage-0')!,ammo:findFormulaRoll(m,'activity:bow:attack:damage-ammunition')!};}
let r=rolls();assert.equal(r.attack.choices!.options.length,2,'Only matching available visible ammunition');
assert.equal(rollFormula(r.attack,{attackMode:mode}),'1d20+9');
assert.equal(rollFormula(r.attack,{attackMode:'twoHanded'}),'1d20+7');
assert.equal(formulaRoll(r.base,{attackMode:mode}),'1d6+(3)+(3)+(2)');
assert.equal(formulaRoll(r.ammo,{attackMode:mode}),'1d4');
assert.equal(formulaRoll(r.ammo,{attackMode:mode,damageMode:'critical'}),'2d4');
assert.equal(formulaRoll(r.ammo,{attackMode:'twoHanded'}),'0');
assert.equal(JSON.stringify(actor),before);
actor.items[2].system.damage.replace=true;r=rolls();
assert.equal(formulaRoll(r.base,{attackMode:mode}),'1d4+(3)+(3)+(2)','Replacement uses ammunition die plus weapon ability and both magic bonuses');
assert.equal(formulaRoll(r.ammo,{attackMode:mode}),'0','Replacement must not be rolled twice');
actor.items[1].system.activities.attack.damage.includeBase=false;
actor.items[1].system.activities.attack.damage.parts=[{number:1,denomination:8}];
r=rolls();assert.equal(formulaRoll(r.ammo,{attackMode:mode}),'1d4+(2)','Without weapon base ammunition is inserted first');
assert.equal(formulaRoll(r.base,{attackMode:'twoHanded'}),'1d8+(2)','No-ammunition choice still gives the first actual part its global bonus');
assert.equal(formulaRoll(r.base,{attackMode:'twoHanded',damageMode:'critical'}),'2d8+2+(1)');
function spend(){const p=prepareCharacterContext(actor,options);return planConsumption(p.context,p.sourceContext,'bow','attack','',p.actorIssues,mode);}
assert.deepEqual(spend().changes.map(c=>[c.itemId,c.path,c.after]),[['arrow','system.quantity',4]]);
actor.items[2].system.properties.push('ret');assert.equal(spend().changes.length,0,'Returning ammunition is retained');actor.items[2].system.properties.pop();
actor.items[2].system.quantity=1;actor.items[2].system.uses={autoDestroy:true};assert.equal(spend().deletions![0].itemId,'arrow');
actor.items[1].system.activities.attack.consumption={targets:[{type:'material',target:'arrow',value:'1'}]};assert.ok(spend().issues.length,'Linked costs cannot also spend a depleted arrow');assert.equal(spend().changes.length,0);
delete actor.items[1].system.activities.attack.consumption;
actor.items[2].effects=[{_id:'timed',type:'enchantment',duration:{seconds:60},changes:[{key:'system.magicalBonus',mode:2,value:'1'}]}];
r=rolls();assert.equal(rollFormula(r.attack,{attackMode:mode}),null,'Unresolved ammunition effects cannot create a complete attack');
assert.equal(rollFormula(r.attack,{attackMode:'twoHanded'}),'1d20+7','Unrelated ammunition-free roll remains available');
console.log('Ammunition: exact matching, magic, added/replaced damage, criticals, source preservation and effect boundaries PASS');

{
 const a=JSON.parse(before);a.items[2].system.properties.push('sil');
 a.effects=[{_id:'silver',system:{changes:[{key:'damage',type:'dnd5e.bonus',value:'5',conditions:JSON.stringify({k:'roll.properties',o:'has',v:'sil'})}]}}];
 const m=evaluateCharacter(a,options),base=findFormulaRoll(m,'activity:bow:attack:damage-0')!,ammo=findFormulaRoll(m,'activity:bow:attack:damage-ammunition')!;
 assert.equal(formulaRoll(base,{attackMode:mode}),'1d6 + (5)+(3)+(3)+(2)','Selected ammunition properties reach native damage predicates');
 assert.equal(formulaRoll(base,{attackMode:'twoHanded'}),'1d6+(3)+(1)+(2)');
 assert.equal(formulaRoll(ammo,{attackMode:mode}),'1d4','The bonus is not duplicated on the separate ammo part');
}
