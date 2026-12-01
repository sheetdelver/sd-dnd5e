import type {RulesContext} from '../shared/context';
import {number} from '../shared/source';
import {numericOperation} from './numeric-operation';
import {cleanNumeric,type NumericTarget} from './numeric-targets';
import type {EffectChange} from './plan';
import {itemResourceField} from './item-resources';
import {itemActivityControl,itemActivityRollField} from './item-activity';

const physical=new Set(['weapon','equipment','consumable','tool','loot','container']);
/** Native6.1.2 PhysicalItemTemplate, EquipmentData, WeaponData, ToolData,
 * ContainerData and SpellData NumberFields. Nullable is not a zero override;
 * weapon ranges are numbers, whereas Spell RangeField.value is a formula. */
export function itemNumericTarget(type:string,key:string,item?:Record<string,unknown>):NumericTarget|null{
    const target=(initial:number|null,min=0,extra:Partial<NumericTarget>={}):NumericTarget=>({label:key,initial,min,nullableOverride:initial===null,...extra});
    if(itemResourceField(item??{type},key)==='number')return target(0,0,{integer:true});
    const activity=item&&itemActivityRollField(item,key);
    if(activity?.kind==='number')return target(activity.initial as number|null,activity.numeric?.min??1,{integer:activity.numeric?.integer??true});
    if(item&&itemActivityControl(item,key)==='number')return target(null,0,{integer:true});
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
    const result=numericOperation(before,change.operation,change.value,context.bindings);
    if(result===null)return {issue:'The numeric operation needs a qualified deterministic value and bound.'};
    const value=cleanNumeric(result,target);
    return value===null?{issue:'The numeric result is outside its field constraints.'}:{value};
}
