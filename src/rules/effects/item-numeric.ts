import type {RulesContext} from '../shared/context';
import {number} from '../shared/source';
import {deterministicFormula606 as formula} from '../../logic/preparation/deterministic-formula';
import {cleanNumeric,type NumericTarget} from './numeric-targets';
import type {EffectChange} from './plan';

const physical=new Set(['weapon','equipment','consumable','tool','loot','container']);
/** Native6.1.2 PhysicalItemTemplate, EquipmentData, WeaponData, ToolData,
 * ContainerData and SpellData NumberFields. Nullable is not a zero override;
 * weapon ranges are numbers, whereas Spell RangeField.value is a formula. */
export function itemNumericTarget(type:string,key:string):NumericTarget|null{
    const target=(initial:number|null,min=0,extra:Partial<NumericTarget>={}):NumericTarget=>({label:key,initial,min,nullableOverride:initial===null,...extra});
    if(physical.has(type)){
        if(key==='system.quantity')return type==='container'?target(null,1,{max:1}):target(1,0,{integer:true});
        if(key==='system.price.value'||key==='system.weight.value')return target(0);
    }
    if(['equipment','weapon','tool'].includes(type)&&key==='system.proficient')return target(null,0,type==='tool'?{max:2,step:0.5}:{max:1,integer:true});
    if(['equipment','weapon'].includes(type)&&key==='system.armor.value')return target(null,0,{integer:true});
    if(type==='equipment'){
        if(key==='system.armor.dex')return target(null,-Infinity,{integer:true});
        if(key==='system.strength')return target(null,0,{integer:true});
    }
    if(type==='weapon'&&/^system\.range\.(value|long|reach)$/.test(key))return target(null);
    if(type==='container'){
        if(key==='system.capacity.count')return target(null,0,{integer:true});
        if(/^system\.capacity\.(weight|volume)\.value$/.test(key))return target(null);
    }
    if(type==='spell'&&key==='system.prepared')return target(0,0,{integer:true});
    return null;
}
export function itemNumericChange(target:NumericTarget,previous:unknown,change:EffectChange,context:RulesContext):{value:number|null}|{issue:string}{
    const before=previous===undefined?target.initial:previous===null?null:number(previous);
    if(before===null&&previous!=null||before===null&&!target.nullableOverride)return {issue:'The numeric starting value is unavailable.'};
    if(change.operation==='override'&&change.value===null&&target.nullableOverride)return {value:null};
    const delta=change.value===null?0:typeof change.value==='boolean'?Number(change.value):formula(change.value,context.bindings);
    if(change.value===undefined||delta===null)return {issue:'The numeric change needs a qualified deterministic value.'};
    const current=Number(before);
    const operations:Record<string,()=>number|null>={add:()=>current+delta,subtract:()=>current-delta,multiply:()=>current*delta,override:()=>delta,
        upgrade:()=>delta>current?delta:before,downgrade:()=>delta<current?delta:before};
    if(!Object.hasOwn(operations,change.operation))return {issue:'This numeric operation is not mapped.'};
    const result=operations[change.operation]();
    if(result===null)return {value:null};
    const value=cleanNumeric(result,target);
    return value===null?{issue:'The numeric result is outside its field constraints.'}:{value};
}
