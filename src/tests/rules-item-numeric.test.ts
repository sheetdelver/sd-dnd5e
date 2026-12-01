import assert from 'node:assert/strict';
import native from '../../docs/audits/evidence/2026-11-30-item-numeric.json';
import wrapper from '../../docs/audits/evidence/2026-12-01-numeric-wrapper.json';
import {itemNumericTarget,itemNumericChange} from '../rules/effects/item-numeric';
import {prepareCharacterContext} from '../rules/evaluate';
import {record} from '../rules/shared/source';
import {armorClassCell} from '../rules/shared/defenses';
import type {EffectChange} from '../rules/effects/plan';
const context=prepareCharacterContext({_id:'hero',type:'character',system:{},items:[]},{}).context;
const targets:Record<string,[string,string]>={quantity:['weapon','quantity'],armor:['equipment','armor.value'],'dex cap':['equipment','armor.dex'],
 'weapon training':['weapon','proficient'],'tool training':['tool','proficient'],'container quantity':['container','quantity'],
 weight:['weapon','weight.value'],range:['weapon','range.value'],'nullable range':['weapon','range.long'],'nullable dex':['equipment','armor.dex']};
for(const row of native.rows){
 const [type,path]=targets[row.field],target=itemNumericTarget(type,'system.'+path)!;
 assert.ok(target,row.field);
 const result=itemNumericChange(target,row.before,{operation:row.operation,value:row.delta} as EffectChange,context);
 // The old fixture tests bare Foundry fields. D&D's enclosing method turns a
 // null upgrade into override; the full wrapper oracle owns this expectation.
 const expected=row.before===null&&row.operation==='upgrade'?wrapper.cases.find(c=>c.id==='empty-upgrade')!.value:row.value;
 assert.deepEqual(result,{value:expected},row.field+' '+row.operation);
}
for(const row of wrapper.cases){
 const target=row.field==='actor maximum'||row.field==='damage count'?{label:row.field,initial:null,integer:true,min:0,nullableOverride:true}:itemNumericTarget(...((): [string,string]=>{const [type,path]=targets[row.field];return [type,'system.'+path];})())!;
 const result=itemNumericChange(target,row.before,{operation:row.operation,value:row.delta} as EffectChange,{...context,bindings:{...context.bindings,...row.bindings}});
 assert.deepEqual(result,{value:row.value},row.id);
}
const armor:any={_id:'armor',name:'Armor',type:'equipment',system:{type:{value:'medium'},equipped:true,properties:[],quantity:1,weight:{value:5,units:'lb'},armor:{value:14,dex:2}},effects:[{
 _id:'enchant',type:'enchantment',transfer:true,system:{changes:[
  {key:'system.armor.value',type:'add',value:'1.7'},{key:'system.armor.dex',type:'override',value:'1'},
  {key:'system.quantity',type:'add',value:'1.6'},{key:'system.weight.value',type:'multiply',value:'.5'},
 ]}
}]};
const actor:any={_id:'hero',type:'character',system:{abilities:{str:{value:10},dex:{value:18}}},items:[armor]};
const before=JSON.stringify(actor),prepared=prepareCharacterContext(actor,{}).context,system=record(prepared.owned[0].system);
assert.equal(record(system.armor).value,16);assert.equal(record(system.armor).dex,1);assert.equal(system.quantity,3);assert.equal(record(system.weight).value,2.5);
assert.equal(armorClassCell(prepared).value,17,'AC consumes the same rounded armor and Dexterity cap');
assert.equal(JSON.stringify(actor),before,'Projected quantity and weight never overwrite source controls');
for(const [type,path] of [['container','capacity.count'],['container','capacity.weight.value'],['container','capacity.volume.value'],['weapon','range.long'],['weapon','range.reach']]){
 const target=itemNumericTarget(type,'system.'+path)!;assert.ok(target);
 assert.deepEqual(itemNumericChange(target,null,{operation:'add',value:'3'} as EffectChange,context),{value:3});
}
assert.equal(itemNumericTarget('spell','system.range.value'),null,'Spell range remains a FormulaField');
assert.equal(itemNumericTarget('weapon','system.prepared'),null,'Numeric types are selected by item schema');
assert.ok('issue' in itemNumericChange(itemNumericTarget('weapon','system.quantity')!,1,{operation:'override',value:'@missing'} as EffectChange,context));
assert.deepEqual(itemNumericChange(itemNumericTarget('weapon','system.quantity')!,1,{operation:'override',value:null} as EffectChange,context),{value:0},'Native nonnullable NumberField casts null to zero');
assert.deepEqual(itemNumericChange(itemNumericTarget('weapon','system.quantity')!,1,{operation:'add',value:true} as EffectChange,context),{value:2});
{
 const a:any={_id:'hero',type:'character',system:{abilities:{str:{value:10,max:null}}},items:[{_id:'weapon',type:'weapon',system:{quantity:5,range:{value:20},damage:{base:{number:null,denomination:6}}},effects:[{_id:'enchant',type:'enchantment',transfer:true,system:{changes:[
  {key:'system.quantity',type:'subtract',value:'4 >= 3'},
  {key:'system.range.value',type:'add',value:'10 <= 25'},
  {key:'system.damage.base.number',type:'downgrade',value:'3'},
 ]}}]}],effects:[{_id:'ability',type:'base',system:{changes:[{key:'system.abilities.str.max',type:'upgrade',value:'-2',phase:'initial'}]}}]};
 const before=JSON.stringify(a),prepared=prepareCharacterContext(a,{}).context,item:any=prepared.owned[0].system;
 assert.equal(item.quantity,3);assert.equal(item.range.value,25);assert.equal(item.damage.base.number,3);
 assert.equal((prepared.actor.system as any).abilities.str.max,0,'D&D turns a schema-null maximum upgrade into override before cleaning');
 assert.equal(JSON.stringify(a),before,'Numeric wrappers do not change source controls');
 a.items[0].effects[0].system.changes[1].value='@missing <= 25';
 assert.ok(prepareCharacterContext(a,{}).context.itemIssues?.weapon?.some(s=>s.includes('deterministic')),'Unknown limits remain explicit');
}
console.log('Item numeric schemas: native oracle, rounding/clamping/steps/nulls, weapon ranges, AC consumers and unchanged source PASS');
