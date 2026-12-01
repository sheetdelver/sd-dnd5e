import assert from 'node:assert/strict';
import evidence from '../../docs/audits/evidence/2026-12-01-class-casting.json';
import {prepareCharacterContext,evaluateCharacter} from '../rules/evaluate';
import {buildRulesContext} from '../rules/shared/context';
import {prepareClassCasting,classCastingScalars} from '../rules/shared/class-casting';
import {itemFormulaContext} from '../rules/shared/item-proficiency';
import {configuredPredicateData} from '../rules/effects/configured-predicates';
import {enchantmentApplicationChanges} from '../rules/effects/application';
import {boundFormula,findFormulaRoll,formulaRoll} from '../rules/activities/formulas';
import {castingSections} from '../rules/shared/casting';
import {record} from '../rules/shared/source';

for(const {input,result}of evidence.rows){
    const parent={_id:'parent',type:'class',system:{identifier:'parent',levels:input.parentLevels??input.levels}};
    const item={_id:'test',type:input.parentLevels===null?'class':'subclass',system:{identifier:'test',classIdentifier:'parent',
        ...(input.levels===null?{}:{levels:input.levels}),spellcasting:{ability:input.ability,progression:'full',preparation:{formula:'9'}}}};
    const context=buildRulesContext({items:[parent,item],system:{rolls:{attack:{msak:{bonus:String(input.msak)},rsak:{bonus:String(input.rsak)}}}}});
    context.proficiency=input.prof;context.conditions={rollReduction:input.reduction} as typeof context.conditions;
    Object.assign(context.bindings,{'abilities.int.mod':input.mod,'abilities.int.attack.bonus':input.attackBonus,'abilities.int.dc':input.dc});
    context.preparedClassCasting=prepareClassCasting(context);
    assert.deepEqual(classCastingScalars(context,item),{'spellcasting.preparation.max':result.preparation.max,
        'spellcasting.levels':result.levels,'spellcasting.attack':result.attack,'spellcasting.save':result.save,'spellcasting.type':result.type},input.name);
}

const options={rulesVersion:'modern' as const,proficiencyMode:'bonus' as const};
const actor:any={_id:'actor',type:'character',system:{abilities:{int:{value:18},cha:{value:16},wis:{value:12}},
    attributes:{spellcasting:'int'},rolls:{attack:{bonus:'1',msak:{bonus:'2'},rsak:{bonus:'2'}}},bonuses:{spell:{dc:'1'}}},items:[
    {_id:'wizard',name:'Wizard',type:'class',system:{identifier:'wizard',levels:5,spellcasting:{ability:'int',progression:'full',preparation:{formula:'@item.levels + @abilities.int.mod',max:999},attack:999,save:999,levels:999}}},
    {_id:'paladin',name:'Paladin',type:'class',system:{identifier:'paladin',levels:3,spellcasting:{ability:'cha',progression:'half',preparation:{formula:'@item.levels + @abilities.cha.mod'}}}},
    {_id:'feature',type:'feat',system:{activities:{read:{type:'utility',roll:{formula:'@classes.wizard.spellcasting.preparation.max + @classes.wizard.spellcasting.save'}}}}}
],effects:[]};
const original=structuredClone(actor);
let context=prepareCharacterContext(actor,options).context;
const wizard=context.owned.find(item=>item._id==='wizard')!,paladin=context.owned.find(item=>item._id==='paladin')!;
assert.deepEqual(classCastingScalars(context,wizard),{'spellcasting.preparation.max':9,'spellcasting.levels':5,'spellcasting.attack':10,'spellcasting.save':16,'spellcasting.type':'spell'});
assert.equal(classCastingScalars(context,paladin)['spellcasting.save'],15);
let inputs=itemFormulaContext(context,wizard);
assert.equal(boundFormula('@item.spellcasting.attack + @item.spellcasting.save',inputs.bindings,inputs.expressions),'26');
assert.equal(boundFormula('@item.spellcasting.save',itemFormulaContext(inputs,paladin).bindings),'15','Switching items cannot retain the preceding class values');
assert.equal(boundFormula('@item.spellcasting.save',itemFormulaContext(inputs,context.owned[2]).bindings),null);
let model=evaluateCharacter(actor,options),roll=findFormulaRoll(model,'activity:feature:read:roll');
assert.equal(roll&&formulaRoll(roll),'25','Completed class aliases feed actual utility execution');
assert.deepEqual(actor,original,'Prepared caches never mutate the source');

actor.effects=[{system:{changes:[{key:'system.abilities.int.mod',type:'add',value:'4',phase:'final'},
    {key:'system.attributes.prof',type:'add',value:'2',phase:'final'},
    {key:'system.attributes.hp.temp',type:'override',value:'@classes.wizard.spellcasting.save',phase:'final'}]}}];
context=prepareCharacterContext(actor,options).context;
assert.equal(context.finalNumbers?.['system.attributes.hp.temp'].value,16,'Final effects can read completed class aliases');
assert.equal(classCastingScalars(context,context.owned[0])['spellcasting.save'],16,'Final Actor changes do not rebuild class caches');
assert.equal(castingSections(context).find(row=>row.title==='Wizard spellcasting')?.cells.find(cell=>cell.id==='preparation')?.value,9);
const predicate=configuredPredicateData(context,context.owned[0],context.bindings);
assert.equal(predicate['item.spellcasting.save']?.value,16);
assert.equal(predicate['roll.item.spellcasting.type']?.value,'spell');
const changes=enchantmentApplicationChanges(context,context.owned[0],context.owned[1],
    [{key:'system.armor.magicalBonus',type:'override',value:'@item.spellcasting.save',replacement:'origin'}],{type:'enchant'});
assert.equal(changes[0].value,'16');

const subclass={_id:'school',type:'subclass',system:{identifier:'school',classIdentifier:'wizard',spellcasting:{ability:'wis',progression:'full',preparation:{formula:'@classes.wizard.levels + @abilities.wis.mod'}}}};
actor.items.push(subclass);context=prepareCharacterContext(actor,options).context;
assert.equal(context.bindings['classes.wizard.subclass.spellcasting.preparation.max'],6);
assert.equal(context.bindings['classes.wizard.subclass.spellcasting.levels'],5);
assert.equal(castingSections(context).find(row=>row.title==='Wizard spellcasting')?.cells.find(cell=>cell.id==='preparation')?.value,6,'Selected subclass summary uses its own cached preparation');
actor.items.push(structuredClone(subclass));context=prepareCharacterContext(actor,options).context;
assert.equal(context.bindings['classes.wizard.subclass.spellcasting.save'],undefined,'Ambiguous subclass aliases stay unavailable');
actor.items.pop();actor.items[0].system.identified=false;context=prepareCharacterContext(actor,options).context;
assert.equal(context.bindings['classes.wizard.spellcasting.save'],undefined);
assert.equal(classCastingScalars(context,context.owned.at(-1)!)['spellcasting.levels'],undefined,'A concealed class cannot provide subclass levels');

const unknown=structuredClone(original);unknown.items[0].system.spellcasting.preparation.formula='@item.spellcasting.preparation.max + 1';
context=prepareCharacterContext(unknown,options).context;
assert.equal(context.preparedClassCasting?.get(context.owned[0])?.['preparation.max'],null,'A self-reference cannot read persisted max999');
assert.equal(classCastingScalars(context,context.owned[0])['spellcasting.save'],16,'Unknown preparation does not erase independent DC');
const early=buildRulesContext(original,options);
assert.deepEqual(classCastingScalars(early,early.owned[0]),{},'Initial phase has no completed class fields');
assert.equal(configuredPredicateData(early,early.owned[0],early.bindings)['item.spellcasting.save'],null);
assert.equal(record(original.items[0].system.spellcasting).attack,999);
console.log('Class casting: installed-method oracle, scoped aliases, class/subclass identity, pre-final snapshot, filters, application and source integrity PASS');
