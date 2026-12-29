import assert from 'node:assert/strict';
import {evaluateCharacter} from '../rules/evaluate';
import {findRoll,rollFormula} from '../rules/shared/rolls';
import {findFormulaRoll,formulaRoll} from '../rules/activities/formulas';
import {primaryActionPresentation,sheetActionSections} from '../rules/shared/presentation';

const actor:any={_id:'owner',name:'Weapon modes',type:'character',system:{abilities:{str:{value:16},int:{value:18}},attributes:{spellcasting:'int'}},items:[
 {_id:'class',type:'class',system:{identifier:'fighter',levels:3}},
 {_id:'staff',name:'Quarterstaff',type:'weapon',system:{identified:true,equipped:true,type:{value:'simpleM'},proficient:1,quantity:1,properties:['mgc','ver'],magicalBonus:0,
  damage:{base:{number:1,denomination:6,types:['bludgeoning']},versatile:{number:1,denomination:8}},activities:{
   hit:{type:'attack',name:'Strike',activation:{type:'action'},attack:{type:{value:'melee',classification:'weapon'}},damage:{includeBase:true}},
   granted:{type:'attack',name:'Granted strike',flags:{dnd5e:{dependentOn:'temporary'}},attack:{ability:'int',type:{value:'melee',classification:'weapon'}},damage:{includeBase:true}}
  }},effects:[
   {_id:'permanent',name:'Permanent +2',type:'enchantment',transfer:true,system:{changes:[{key:'system.magicalBonus',type:'override',value:'2'}]}},
   {_id:'temporary',name:'Temporary infusion',type:'enchantment',transfer:true,duration:{turns:1},system:{changes:[{key:'activities[attack].attack.ability',type:'override',value:'int'},{key:'system.damage.base.types',type:'override',value:['radiant']}]}}
 ]},
 {_id:'other',name:'Other weapon',type:'weapon',system:{type:{value:'simpleM'},proficient:1,activities:{hit:{type:'attack',attack:{type:{value:'melee',classification:'weapon'}}}}}}
],effects:[{_id:'strength',name:'Strength bonus',system:{changes:[{key:'system.abilities.str.value',type:'add',value:2,phase:'initial'}]}}]};
const options={proficiencyMode:'bonus' as const,criticalMultiplyNumeric:false,powerfulCritical:false};
const before=structuredClone(actor),model=evaluateCharacter(actor,options);
const key='normal:attack:staff:hit',damageKey='normal:activity:staff:hit:damage-0';
const roll=findRoll(model,key)!;
assert.ok(roll);assert.equal(roll.check.total,8,'STR4, proficiency2, permanent magic2 survive normal use');
assert.ok(rollFormula(roll));
const damage=findFormulaRoll(model,damageKey)!;
assert.ok(damage);assert.match(formulaRoll(damage)!,/1d6/);assert.match(formulaRoll(damage,{damageMode:'critical'})!,/2d6/);
assert.equal(findRoll(model,'attack:staff:hit'),undefined,'Affected action stays unresolved');
assert.equal(findRoll(model,'normal:attack:staff:granted'),undefined,'An effect-granted attack is never an ordinary weapon attack');
assert.ok(findRoll(model,'attack:other:hit'),'Other weapons remain independent');
const inventory=model.groups.find(g=>g.id==='inventory')!.sections.find(s=>s.itemId==='staff')!;
assert.match(primaryActionPresentation(inventory).name!,/Normal/);
assert.ok(inventory.related!.some(s=>s.title.includes('With effects')));
const play=sheetActionSections(model.groups.find(g=>g.id==='activities')!.sections);
assert.ok(play.some(s=>s.id.startsWith('normal-')));
assert.ok(!play.some(s=>s.title.includes('With effects')||s.activityId==='granted'),'Unknown effect variants stay out of the play list');
assert.ok(inventory.related!.find(s=>s.id.startsWith('normal-'))!.cells.some(c=>c.id==='weapon-use'&&String(c.value).includes('Temporary infusion')));
assert.equal(inventory.related!.find(s=>s.id.startsWith('normal-'))!.consumption,undefined,'Normal roll never routes writes through an affected resource command');
assert.deepEqual(actor,before,'No persisted effect, source or duration is changed');

for(const state of ['disabled','permanent','unidentified','template','malformed-transfer','malformed-disabled','expired','not-applied']){
 const source=structuredClone(actor),weapon=source.items[1],effect=weapon.effects[1];
 if(state==='disabled')effect.disabled=true;
 if(state==='expired')effect.duration={expiry:'shortRest',expired:true};
 if(state==='not-applied')effect.transfer=false;
 if(state==='malformed-transfer')effect.transfer='true';
 if(state==='malformed-disabled')effect.disabled='false';
 if(state==='permanent')delete effect.duration;
 if(state==='unidentified')weapon.system.identified=false;
 if(state==='template')weapon.system.activities.enchant={type:'enchant',effects:[{_id:'temporary'}]};
 const changed=evaluateCharacter(source,options);
 assert.equal(findRoll(changed,key),undefined,`${state}: no stale/fabricated normal descriptor`);
 if(['disabled','expired','not-applied'].includes(state)){
  const actions=sheetActionSections(changed.groups.find(g=>g.id==='activities')!.sections);
  assert.ok(actions.some(s=>s.itemId==='staff'&&s.activityId==='hit'));
  assert.ok(!actions.some(s=>s.itemId==='staff'&&s.activityId==='granted'),`${state}: inactive granted attack hidden`);
 }
}
const unresolved=structuredClone(actor);
unresolved.items[1].effects[0].system.changes=[{key:'system.unknownMechanic',type:'override',value:'1'}];
assert.equal(findRoll(evaluateCharacter(unresolved,options),key),undefined,'Unknown permanent effects are not bypassed');
const poisoned=structuredClone(actor);
poisoned.effects.push({_id:'poisoned',type:'condition',statuses:['poisoned'],system:{type:'poisoned'}});
assert.equal(findRoll(evaluateCharacter(poisoned,options),key)?.check.sourceMode,-1,'Actor conditions still constrain normal use');
const rest=structuredClone(actor);rest.items[1].effects[1].duration={expiry:'shortRest'};
const restModel=evaluateCharacter(rest,options);
assert.ok(sheetActionSections(restModel.groups.find(g=>g.id==='activities')!.sections).some(s=>s.title.includes('With effects')),'Confirmed active variants remain playable');
assert.ok(findRoll(restModel,key));assert.ok(findRoll(restModel,'attack:staff:hit'),'Supported affected action is preserved alongside normal use');
console.log('Weapon use: separate normal/affected rolls, permanent bonuses, conditions, sources, stale descriptors and boundaries PASS');
