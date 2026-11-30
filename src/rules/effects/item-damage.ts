import type {EffectChange} from './plan';
import type {RulesContext} from '../shared/context';
import {pathValue,record} from '../shared/source';
import {setProjectedValue} from './project';
import {itemSetChange} from './item-legacy';
import {prepareDamageSource606} from '../../logic/preparation/damage-source';
import {composeFormulaEffect606} from '../../logic/preparation/formula-effects';
import {deterministicFormula606 as formula} from '../../logic/preparation/deterministic-formula';

/** Native6.1.2 DamageData schema, shared by weapon bases, healing and existing
 * activity parts. Resolve the array element explicitly; never create an index. */
export function applyItemDamageField(item:Record<string,unknown>,key:string,change:EffectChange,context:RulesContext,issue:(reason:string)=>void):boolean|undefined {
    const base=/^system\.damage\.(base|versatile)\.(.+)$/.exec(key);
    const activity=/^system\.activities\.([\w-]+)\.(healing|damage\.parts\.(\d+))\.(.+)$/.exec(key);
    if(!base&&!activity)return;
    const field=base?.[2]??activity![4];
    const kind=['bonus','custom.formula','scaling.formula'].includes(field)?'formula'
        :['number','denomination','scaling.number'].includes(field)?'number'
        :['types','modifiers'].includes(field)?'set':field==='custom.enabled'?'boolean':field==='scaling.mode'?'text':null;
    if(!kind)return;
    const data=record(item.system),act=activity?record(record(data.activities)[activity[1]]):null;
    const parts=act?record(act.damage).parts:null;
    let raw=base?record(data.damage)[base[1]]:activity![2]==='healing'?act?.healing
        :Array.isArray(parts)?parts[Number(activity![3])]:undefined;
    if(raw===undefined&&(base&&(item.type==='weapon'||item.type==='consumable'&&base[1]==='base')||activity?.[2]==='healing'&&act?.type==='heal')){
        raw={};setProjectedValue(item,base?`system.damage.${base[1]}`:`system.activities.${activity![1]}.healing`,raw);
    }
    if(!raw||typeof raw!=='object'||Array.isArray(raw)){
        issue(`${key}: choose an existing damage part.`);return false;
    }
    const target=record(raw),fact=prepareDamageSource606(target);
    if(!fact.value){issue(`${key}: damage source is malformed.`);return false;}
    const before=pathValue(fact.value as unknown as Record<string,unknown>,field);let value:unknown;
    if(kind==='formula')value=composeFormulaEffect606(before??'',change.value,change.operation);
    else if(kind==='set')value=itemSetChange(before,change);
    else if(kind==='number'){
        if(change.operation==='override'&&change.value===null)value=null;
        else {
            const delta=change.value==null?null:formula(change.value,context.bindings);
            if(delta===null){issue(`${key}: numeric delta needs mapped deterministic inputs.`);return false;}
            const current=typeof before==='number'?before:0;
            const operations:Record<string,()=>number|null>={add:()=>current+delta,subtract:()=>current-delta,multiply:()=>current*delta,override:()=>delta,
                upgrade:()=>delta>current?delta:before as number|null,downgrade:()=>delta<current?delta:before as number|null};
            if(!Object.hasOwn(operations,change.operation)){issue(`${key}: numeric operation is not mapped.`);return false;}
            const result=operations[change.operation]();value=result===null?null:Math.max(0,Math.round(result));
            if(value!==null&&(typeof value!=='number'||!Number.isSafeInteger(value)||value>1000)){issue(`${key}: damage number exceeds supported bounds.`);return false;}
        }
    } else if(kind==='boolean'){
        if(change.value!==null&&!['boolean','string','number'].includes(typeof change.value)){issue(`${key}: invalid Boolean delta.`);return false;}
        const current=Boolean(before),delta=change.value==='false'?false:Boolean(change.value);
        const operations:Record<string,()=>boolean>={add:()=>current||delta,subtract:()=>current!==delta,multiply:()=>current&&delta,override:()=>delta,upgrade:()=>current||delta,downgrade:()=>current&&delta};
        if(!Object.hasOwn(operations,change.operation)){issue(`${key}: Boolean operation is not mapped.`);return false;}
        value=operations[change.operation]();
    } else if(typeof change.value==='string'&&['add','override'].includes(change.operation)){
        value=change.operation==='add'?String(before??'')+change.value:change.value.replace('{}',String(before??''));
    }
    if(value===undefined||value===null&&kind!=='number'){issue(`${key}: field operation is not mapped.`);return false;}
    setProjectedValue(target,field,value);
    return true;
}
