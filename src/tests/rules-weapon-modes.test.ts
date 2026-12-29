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
{
 const a=JSON.parse(before);
 a.system.traits.weaponProf.mastery={value:['handaxe']};
 a.items[1].system.type.baseItem='handaxe';a.items[1].system.mastery='vex';
 a.effects=[{name:'Tactical Master',system:{changes:[{key:'system.traits.weaponProf.mastery.bonus',type:'add',value:['push','sap','slow']}]}}];
 const m=evaluateCharacter(a,options);
 const mastery=(m:ReturnType<typeof evaluateCharacter>)=>m.groups.find(g=>g.id==='inventory')!.sections.find(s=>s.itemId==='axe')!.cells.find(c=>c.id==='mastery')!;
 assert.deepEqual(m.calculation?.issues,[]);
 assert.equal(mastery(m).value,'Vex, Push, Sap, Slow');
 a.effects[0].system.changes[0].phase='final';
 assert.equal(mastery(evaluateCharacter(a,options)).value,'Vex, Push, Sap, Slow');
 a.system.traits.weaponProf.mastery.value=[];
 assert.equal(mastery(evaluateCharacter(a,options)).value,'Vex','Bonus masteries require training in this specific base weapon');
 assert.match(mastery(evaluateCharacter(a,options)).label,/not trained/);
}
{
 const a=JSON.parse(before);
 a.effects=[{name:'Improved Critical',system:{changes:[{key:'flags.dnd5e.weaponCriticalThreshold',type:'downgrade',value:19}]}},
 {name:'Savage Attacks',system:{changes:[{key:'flags.dnd5e.meleeCriticalDamageDice',type:'add',value:1}]}}];
 const source=JSON.stringify(a),m=evaluateCharacter(a,options);
 assert.deepEqual(m.calculation?.issues,[]);
 assert.equal(findRoll(m,'attack:axe:attack')!.check.criticalThreshold,19);
 assert.match(findRoll(m,'attack:axe:attack')!.label,/critical 19–20/);
 const d=findFormulaRoll(m,'activity:axe:attack:damage-0')!;
 assert.equal(formulaRoll(d,{attackMode:'oneHanded',damageMode:'critical'}),'3d6+3+3');
 assert.equal(formulaRoll(d,{attackMode:'thrown',damageMode:'critical'}),'2d6+3+4','Melee critical bonus does not apply to thrown ranged attacks');
 assert.equal(JSON.stringify(a),source);
 a.effects.push({name:'Superior Critical',system:{changes:[{key:'flags.dnd5e.weaponCriticalThreshold',type:'downgrade',value:18,phase:'final'},{key:'flags.dnd5e.meleeCriticalDamageDice',type:'add',value:1,phase:'final'}]}});
 const later=evaluateCharacter(a,options);
 assert.equal(findRoll(later,'attack:axe:attack')!.check.criticalThreshold,18);
 assert.equal(formulaRoll(findFormulaRoll(later,'activity:axe:attack:damage-0')!,{attackMode:'oneHanded',damageMode:'critical'}),'4d6+3+3');
 a.effects.forEach((e:any)=>e.disabled=true);
 assert.equal(findRoll(evaluateCharacter(a,options),'attack:axe:attack')!.check.criticalThreshold,20);
}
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

{
 // Native6.1.2 ConsumableData: only ammo offers base damage; attacks use
 // Tavern Brawler training, never an implicit proficiency for every consumable.
 const a=JSON.parse(before);a.system.rolls={};
 a.items.push({_id:'torch',name:'Torch',type:'consumable',system:{type:{value:'trinket'},
  damage:{base:{number:9,denomination:12}},activities:{attack:{type:'attack',attack:{ability:'str'},damage:{includeBase:true,parts:[{custom:{enabled:true,formula:'1'},types:['fire']}]}}}}});
 const source=JSON.stringify(a),m=evaluateCharacter(a,options);
 assert.equal(rollFormula(findRoll(m,'attack:torch:attack')!,{}),'1d20+3');
 assert.equal(findFormulaRoll(m,'activity:torch:attack:damage-0')?.formula,'1','Non-ammo consumables ignore base damage and retain explicit parts');
 assert.equal(findFormulaRoll(m,'activity:torch:attack:damage-1'),undefined);
 assert.equal(JSON.stringify(a),source);
 a.flags={dnd5e:{tavernBrawlerFeat:true}};
 assert.equal(rollFormula(findRoll(evaluateCharacter(a,options),'attack:torch:attack')!,{}),'1d20+6');
 a.items[a.items.length-1].system.type.value='ammo';
 a.items[a.items.length-1].system.damage.base={number:1,denomination:4};
 a.items[a.items.length-1].system.activities.attack.damage.parts=[];
 assert.equal(findFormulaRoll(evaluateCharacter(a,options),'activity:torch:attack:damage-0')?.formula,'1d4','Direct ammo base damage does not add weapon ability damage');
}
