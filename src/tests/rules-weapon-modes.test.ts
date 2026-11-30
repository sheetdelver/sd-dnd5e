import assert from 'node:assert/strict';
import { evaluateCharacter } from '../rules/evaluate';
import { findRoll, rollFormula } from '../rules/shared/rolls';
import { findFormulaRoll, formulaRoll } from '../rules/activities/formulas';
const actor:any={type:'character',system:{abilities:{str:{value:16},dex:{value:12}},traits:{weaponProf:{value:['sim','mar']}},rolls:{attack:{mwak:{bonus:'1'},rwak:{bonus:'2'}},damage:{mwak:{bonus:'3'},rwak:{bonus:'4'}}}},items:[
 {_id:'f',type:'class',system:{levels:5,identifier:'fighter'}},
 {_id:'axe',name:'Axe',type:'weapon',system:{type:{value:'simpleM'},properties:['lgt','thr'],damage:{base:{number:1,denomination:6}},activities:{attack:{type:'attack',damage:{includeBase:true}}}}},
 {_id:'sword',name:'Sword',type:'weapon',system:{type:{value:'martialM'},properties:['ver'],damage:{base:{number:1,denomination:8},versatile:{}},activities:{attack:{type:'attack',damage:{includeBase:true}}}}},
]};
const options={rulesVersion:'modern' as const,proficiencyMode:'bonus' as const,criticalMultiplyNumeric:false,powerfulCritical:false};
const before=JSON.stringify(actor),model=evaluateCharacter(actor,options);
const attack=findRoll(model,'attack:axe:attack')!,damage=findFormulaRoll(model,'activity:axe:attack:damage-0')!;
assert.equal(rollFormula(attack,{attackMode:'thrown'}),'1d20+8','Thrown uses ranged attack bonuses with STR');
assert.equal(rollFormula(attack,{attackMode:'oneHanded'}),'1d20+7');
assert.equal(rollFormula(attack,{attackMode:'twoHanded'}),null,'Unlisted modes are rejected');
assert.equal(formulaRoll(damage,{attackMode:'offhand'}),'1d6+(3)','Offhand omits positive ability but preserves global damage bonus');
assert.equal(formulaRoll(damage,{attackMode:'thrown-offhand'}),'1d6+(4)');
assert.equal(formulaRoll(damage,{attackMode:'thrown'}),'1d6+(3)+(4)');
const sword=findFormulaRoll(model,'activity:sword:attack:damage-0')!;
assert.equal(formulaRoll(sword,{attackMode:'twoHanded'}),'1d10+(3)+(3)','Versatile default steps up the die');
assert.equal(formulaRoll(sword,{attackMode:'twoHanded',damageMode:'critical'}),'2d10+3+3');
assert.equal(JSON.stringify(actor),before);
actor.system.abilities.str.value=8;
const weak=findFormulaRoll(evaluateCharacter(actor,options),'activity:axe:attack:damage-0')!;
assert.equal(formulaRoll(weak,{attackMode:'offhand'}),'1d6+(-1)+(3)','Offhand retains negative ability modifier');
actor.flags={dnd5e:{enhancedDualWielding:true}};
assert.ok(findRoll(evaluateCharacter(actor,options),'attack:sword:attack')!.choices!.options.some(o=>o.value==='offhand'));
console.log('Weapon modes: offhand, thrown scopes, versatile fallback, critical composition and source preservation PASS');

// One action can have both a native weapon mode and an independently selected
// resource strength. Offhand/throwing rules still apply to each damage variant.
{
    const a=JSON.parse(before);
    a.items[1].system.damage.base.scaling={mode:'whole',number:1};
    a.items[1].system.activities.attack.consumption={scaling:{allowed:true,max:'3'},targets:[{type:'itemUses',value:'1',scaling:{mode:'amount'}}]};
    a.items[1].system.uses={max:'10',spent:0};
    a.items[1].system.quantity=5;
    const original=JSON.stringify(a);
    const roll=findFormulaRoll(evaluateCharacter(a,options),'activity:axe:attack:damage-0')!;
    assert.ok(roll,'Combined amount and weapon setup must remain rollable');
    assert.equal(formulaRoll(roll,{attackMode:'oneHanded',scaling:'3'}),'3d6+(3)+(3)');
    assert.equal(formulaRoll(roll,{attackMode:'thrown-offhand',scaling:'2'}),'2d6+(4)');
    assert.equal(formulaRoll(roll,{attackMode:'thrown-offhand',scaling:'2',damageMode:'critical'}),'4d6+4');
    assert.equal(formulaRoll(roll),'1d6+(3)+(3)');
    for(const input of [{attackMode:'twoHanded',scaling:'2'},{attackMode:'thrown',scaling:'4'},{attackMode:'thrown',scaling:'2',injected:true}])assert.equal(formulaRoll(roll,input),null);
    const {prepareCharacterContext}=await import('../rules/evaluate');
    const {planConsumption}=await import('../rules/activities/consumption');
    const q=prepareCharacterContext(a,options);
    const spend=planConsumption(q.context,q.sourceContext,'axe','attack','',q.actorIssues,'thrown',{},'','2');
    assert.deepEqual(spend.issues,[]);
    assert.equal(spend.changes.find(c=>c.path==='system.uses.spent')?.after,2);
    assert.equal(spend.changes.find(c=>c.path==='system.quantity')?.after,4);
    assert.equal(JSON.stringify(a),original);
}
