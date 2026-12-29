import type {RulesContext} from '../shared/context';
import {evaluateCasting} from '../shared/casting';
import {number,record} from '../shared/source';
import {itemRollLevel,linkedSpell,linkedRollLevels} from './linked-spell';

/** A selected activity uses a private scaled item, like native activity usage.
 * No source flags, spell slots or resource counters are written. */
export function activityLevelContext(context:RulesContext,item:Record<string,unknown>,requested='',activityId=''){
    const base=number(record(item.system).level),linked=linkedSpell(context,item),current=itemRollLevel(context,item,linked);
    const configurable=item.type==='spell'&&base!==null&&base>0&&current.level!==null&&!current.reason;
    const defaultLevel=configurable?String(current.level):'';
    let levels:number[]=[];
    if(configurable&&!record(record(item.flags).dnd5e).spellLevel){
        const method=record(item.system).method??'';
        levels=linked.linked?linkedRollLevels(context,item,record(record(record(item.system).activities)[activityId]),linked)??[]:['spell','pact'].includes(String(method))
            ?evaluateCasting(context).slots.filter(pool=>pool.maximum!==null&&pool.maximum>0&&pool.level>=base!).map(pool=>pool.level):[];
    }
    levels=[...new Set([...(configurable?[current.level!]:[]),...levels])].filter(level=>Number.isInteger(level)&&level>=1&&level<=9).sort((a,b)=>a-b);
    const selected=requested||defaultLevel;
    if(requested&&(!/^[1-9]$/.test(requested)||!levels.includes(Number(requested))))throw Error('Choose an available casting level.');
    if(!requested||requested===defaultLevel)return {context,item,levels,selected};
    const copy=structuredClone(item);
    copy.flags={...record(copy.flags),dnd5e:{...record(record(copy.flags).dnd5e),scaling:Number(selected)-base!}};
    const owned=context.owned.map(row=>row===item?copy:row),roots=new Map(context.roots);
    const root=roots.get(item);if(root!==undefined)roots.set(copy,root===item?copy:root);
    // Reuse already prepared actor values; rebuilding would apply effects twice.
    const rekey=<T>(values:Map<Record<string,unknown>,T>|undefined)=>{
        if(!values)return values;
        const copied=new Map(values);if(values.has(item))copied.set(copy,values.get(item)!);
        return copied;
    };
    const scoped:RulesContext={...context,owned,roots,actor:{...context.actor,items:owned},
        ...(context.executionActor?{executionActor:{...context.executionActor,items:owned}}:{}),
        classOwners:rekey(context.classOwners)!,grants:rekey(context.grants)!,scales:rekey(context.scales)!,
        preparedItemProficiencies:rekey(context.preparedItemProficiencies),
        preparedClassCasting:rekey(context.preparedClassCasting),preparedClassHitDice:rekey(context.preparedClassHitDice)};
    return {context:scoped,item:copy,levels,selected};
}
