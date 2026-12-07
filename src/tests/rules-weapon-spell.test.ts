import assert from 'node:assert/strict';
import sourceSpell from './fixtures/true-strike-2024.json';
import {evaluateCharacter} from '../rules/evaluate';
import {findRoll,rollFormula} from '../rules/shared/rolls';
import {findFormulaRoll,formulaRoll} from '../rules/activities/formulas';
const options={rulesVersion:'modern' as const,proficiencyMode:'bonus' as const,criticalMultiplyNumeric:false,powerfulCritical:false};
const actor:any={_id:'hero',type:'character',name:'Weapon spell',system:{abilities:{str:{value:8},dex:{value:14},int:{value:18}},attributes:{spellcasting:'int'}},items:[
 {_id:'wizard',type:'class',system:{identifier:'wizard',levels:5,spellcasting:{progression:'full',ability:'int'}}},
 {...structuredClone(sourceSpell),system:{...structuredClone(sourceSpell.system),method:'spell',sourceItem:'class:wizard'}},
 {_id:'staff',name:'Quarterstaff',type:'weapon',system:{type:{value:'simpleM'},quantity:1,proficient:1,price:{value:2,denomination:'sp'},properties:['ver','mgc'],magicalBonus:1,
 damage:{base:{number:1,denomination:6,types:['bludgeoning']},versatile:{number:1,denomination:8}},activities:{hit:{name:'Attack',type:'attack',attack:{type:{value:'melee',classification:'weapon'}},damage:{includeBase:true}}}}}],effects:[]};
const choice=(a=actor)=>evaluateCharacter(a,options).groups.find(g=>g.id==='activities')!.sections.find(s=>s.itemId==='trueStrike'&&s.weaponSpell)?.weaponSpell;
const before=structuredClone(actor),model=evaluateCharacter(actor,options),result=choice()!;
assert.ok(result);assert.equal(result.unavailable,undefined);assert.equal(result.targets.length,2,JSON.stringify(result));
const target=result.targets.find(t=>t.label.endsWith('radiant'))!;
assert.equal(target.unavailable,undefined,JSON.stringify(target));
const attack=target.cells.find(c=>c.roll)!.roll!,damage=target.cells.filter(c=>c.formulaRoll).map(c=>c.formulaRoll!);
assert.equal(attack.check.total,8,'INT4 + proficiency3 + permanent weapon magic1');
assert.equal(attack.check.ability,'int');assert.ok(findRoll(model,attack.key));assert.ok(rollFormula(attack));
assert.equal(damage.length,2,'Weapon damage and extra radiant damage remain distinct typed parts');
assert.match(formulaRoll(damage[0])!,/1d6/);assert.match(formulaRoll(damage[1])!,/1d6/);
assert.match(formulaRoll(damage[1],{damageMode:'critical'})!,/2d6/);
assert.ok(findFormulaRoll(model,damage[1].key));assert.equal(findRoll(model,'attack:staff:hit')!.check.total,3,'Ordinary STR attack remains unchanged');
assert.deepEqual(actor,before,'No item/effect/slot/actor state is changed');
for(const [level,dice] of [[1,0],[5,1],[11,2],[17,3]]){
 const a=structuredClone(actor);a.items[0].system.levels=level;
 const row=choice(a)!.targets.find(t=>t.label.endsWith('radiant'))!;assert.equal(row.unavailable,undefined);
 const formulas=row.cells.filter(c=>c.formulaRoll).map(c=>formulaRoll(c.formulaRoll!));
 assert.equal(formulas.length,dice?2:1);if(dice)assert.match(formulas[1]!,new RegExp(`${dice}d6`));
}
for(const [reason,mutate] of [
 ['proficiency',(a:any)=>{a.items[2].system.proficient=0;}],
 ['worth',(a:any)=>{a.items[2].system.price.value=0;}],
 ['value',(a:any)=>{delete a.items[2].system.price;}],
 ['Ammunition',(a:any)=>{a.items[2].system.properties.push('amm');}],
] as const){const a=structuredClone(actor);mutate(a);assert.match(choice(a)!.targets[0].unavailable!,new RegExp(reason));}
const legacy=structuredClone(actor);legacy.items[1].system.source.rules='2014';assert.equal(choice(legacy),undefined);
const unknown=structuredClone(actor);unknown.items[1].system.identifier='another-spell';assert.equal(choice(unknown),undefined,'Display name never admits another spell');
const modified=structuredClone(actor);modified.items[1].effects[0].system.changes.push({key:'system.magicalBonus',type:'add',value:10});assert.ok(choice(modified)?.unavailable,'Modified mechanics must not be silently replaced');
const poisoned=structuredClone(actor);poisoned.effects=[{_id:'poisoned',type:'condition',statuses:['poisoned'],system:{type:'poisoned'}}];
assert.equal(choice(poisoned)!.targets[0].cells.find(c=>c.roll)!.roll!.check.sourceMode,-1,'Actor conditions still apply');
console.log('Weapon spell: source identity/graph, owned qualified targets, original attacks, scaling/critical, conditions and source preservation PASS');

// Ordinary roll lookup is still authoritative after deletion or mechanics changes.
const removed=structuredClone(actor);removed.items=removed.items.filter((i:any)=>i._id!=='staff');
assert.equal(findRoll(evaluateCharacter(removed,options),attack.key),undefined);
const noTraining=structuredClone(actor);noTraining.items[2].system.proficient=0;
assert.equal(findRoll(evaluateCharacter(noTraining,options),attack.key),undefined);
assert.equal(rollFormula(attack,{formula:'100d20'}),null);
assert.equal(rollFormula(attack,{attackMode:'offhand'}),null);
const exactCopy=structuredClone(actor);
exactCopy.items[2].effects=[{_id:'old',type:'enchantment',transfer:true,duration:{value:1,units:'turns'},system:{origin:{activity:'Actor.hero.Item.trueStrike.Activity.4TlVwMTDg8tqME2z'},changes:[{key:'system.damage.base.bonus',type:'add',value:'99'}]}}];
assert.equal(choice(exactCopy)!.targets[0].unavailable,undefined,'Only the exact previous casting is replaced in the private use projection');
const otherCopy=structuredClone(exactCopy);otherCopy.items[2].effects[0].system.origin.activity='Actor.hero.Item.other.Activity.other';
assert.ok(choice(otherCopy)!.targets.every(t=>t.unavailable),'Unrelated timed effects keep their gates');
const conditional=structuredClone(actor);conditional.items[1].effects[0].system.predicate='false';
assert.ok(choice(conditional)?.unavailable,'Unknown predicates cannot disappear during a use');
const riderCost=structuredClone(actor);riderCost.items[1].system.activities.CiLsaHBi9F6eIXUS.consumption.targets=[{type:'itemUses',value:'1'}];
assert.ok(choice(riderCost)?.unavailable,'Rider costs cannot disappear during a use');

const noBase=structuredClone(actor);noBase.items[2].system.activities.hit.damage.includeBase=false;
assert.ok(choice(noBase)!.targets.every(t=>t.unavailable),'An attack without weapon base damage cannot stand in for this spell');
const brokenPart=structuredClone(actor);brokenPart.items[2].system.activities.hit.damage.parts=[{number:1,denomination:6,types:['fire'],bonus:'@missing.weaponBonus'}];
assert.ok(choice(brokenPart)!.targets.every(t=>t.unavailable),'A missing damage part must not leave a partial spell attack available');
console.log('Weapon spell freshness, exact-source replacement and incomplete-damage boundaries PASS');
