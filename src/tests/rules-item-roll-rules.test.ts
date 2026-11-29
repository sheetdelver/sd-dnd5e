import assert from 'node:assert/strict';
import {evaluateCharacter} from '../rules/evaluate';
import {findRoll,rollFormula} from '../rules/shared/rolls';
import {findFormulaRoll,formulaRoll} from '../rules/activities/formulas';
const rule=(key:string,value:unknown,conditions?:string)=>({key,type:'dnd5e.bonus',value,conditions});
const sword=(id:string)=>({
    _id:id,name:id,type:'weapon',
    system:{
        type:{value:'martialM'},proficient:1,
        damage:{base:{number:1,denomination:8,types:['slashing']}},
        activities:{hit:{
            type:'attack',attack:{type:{value:'melee',classification:'weapon'}},
            damage:{includeBase:true,parts:[{number:1,denomination:6,types:['fire']}]},
        }},
    },
});
const actor:any={type:'character',system:{abilities:{str:{value:16}}},items:[{_id:'class',type:'class',system:{identifier:'fighter',levels:5}},sword('enchanted'),sword('plain')],effects:[{system:{changes:[rule('d20','1'),rule('damage','1')]}}]};
actor.items[1].effects=[{_id:'local',type:'enchantment',transfer:true,system:{changes:[rule('d20','2'),rule('attack','3',JSON.stringify({k:'roll.attack.type',v:'melee'})),rule('damage','@mod'),rule('damage','1d6',JSON.stringify({k:'roll.damage.type',v:'fire'}))]}}];
const before=JSON.stringify(actor),options={proficiencyMode:'bonus' as const,criticalMultiplyNumeric:false,powerfulCritical:false};
const model=evaluateCharacter(actor,options);
assert.equal(rollFormula(findRoll(model,'attack:enchanted:hit')!),'1d20+12');
assert.equal(rollFormula(findRoll(model,'attack:plain:hit')!),'1d20+7','Item rules do not leak into another weapon');
assert.equal(rollFormula(findRoll(model,'ability:str')!),'1d20+4','Item D20 rules do not become Actor checks');
assert.equal(formulaRoll(findFormulaRoll(model,'activity:enchanted:hit:damage-0')!),'1d8 + (1) + ((3))');
assert.equal(formulaRoll(findFormulaRoll(model,'activity:enchanted:hit:damage-1')!),'1d6 + (1d6)');
assert.equal(formulaRoll(findFormulaRoll(model,'activity:plain:hit:damage-1')!),'1d6');
assert.deepEqual(model.calculation?.issues,[]);
assert.equal(JSON.stringify(actor),before);

for(const change of [{disabled:true},{transfer:false},{duration:{seconds:60}}]) {
    const altered=structuredClone(actor); Object.assign(altered.items[1].effects[0],change);
    const updated=evaluateCharacter(altered,options);
    assert.equal(rollFormula(findRoll(updated,'attack:plain:hit')!),'1d20+7');
    if('duration' in change)assert.equal(findRoll(updated,'attack:enchanted:hit'),undefined,'Timed enchantments require authoritative time');
    else assert.equal(rollFormula(findRoll(updated,'attack:enchanted:hit')!),'1d20+7','Disabled/template enchantments do not register rules');
}
const unknown=structuredClone(actor);
unknown.items[1].effects[0].system.changes.push(rule('damage','1d6',JSON.stringify({k:'sourceItem.unmapped',v:true})));
const pending=evaluateCharacter(unknown,options);
assert.equal(findFormulaRoll(pending,'activity:enchanted:hit:damage-0'),undefined);
assert.ok(findFormulaRoll(pending,'activity:plain:hit:damage-0'));
assert.equal(rollFormula(findRoll(pending,'attack:enchanted:hit')!),'1d20+12','Unknown damage predicate does not disable mapped attack');
console.log('Item-local rules: actor/item composition, no cross-item/check leakage, damage allocation and disabled/timed isolation PASS');

const conditional=structuredClone(actor);
conditional.items[1].system.properties=['fin','mgc'];
conditional.items[1].effects=[{_id:'conditional',type:'enchantment',transfer:true,system:{conditions:JSON.stringify({k:'item.type.value',v:'martialM'}),changes:[
    {key:'system.magicalBonus',type:'add',value:'1',phase:'final',conditions:JSON.stringify({k:'item.properties',o:'has',v:'fin'})},
    {...rule('attack','2',JSON.stringify({o:'AND',v:[{k:'sourceItem.name',v:'enchanted'},{k:'roll.attack.type',v:'melee'}]})),phase:'final'},
]}}];
const original=JSON.stringify(conditional),conditionalModel=evaluateCharacter(conditional,options);
assert.equal(rollFormula(findRoll(conditionalModel,'attack:enchanted:hit')!),'1d20+10','Item final changes share native single-pass preparation');
assert.deepEqual(conditionalModel.calculation?.issues,[]);
assert.equal(JSON.stringify(conditional),original);
conditional.items[1].system.type.value='simpleM';
assert.equal(rollFormula(findRoll(evaluateCharacter(conditional,options),'attack:enchanted:hit')!),'1d20+7','Whole item predicate excludes enchantment');
conditional.items[1].effects[0].system.conditions=JSON.stringify({k:'item.uses.value',o:'gt',v:0});
assert.equal(findRoll(evaluateCharacter(conditional,options),'attack:enchanted:hit'),undefined,'Derived item inputs are never read as raw facts');
console.log('Item predicates: qualified scalar/Set snapshots, whole/per-change conditions and native item phases PASS');
const priority=structuredClone(actor);
priority.items[1].system.properties=['mgc'];priority.items[1].system.magicalBonus='1';
priority.items[1].effects=[
    {_id:'add',type:'enchantment',transfer:true,system:{changes:[{key:'system.magicalBonus',type:'add',value:'3',phase:'final'}]}},
    {_id:'multiply',type:'enchantment',transfer:true,system:{changes:[{key:'system.magicalBonus',type:'multiply',value:'2'}]}},
];
assert.equal(rollFormula(findRoll(evaluateCharacter(priority,options),'attack:enchanted:hit')!),'1d20+12','Priorities are global across item effects: multiply first, then add');
