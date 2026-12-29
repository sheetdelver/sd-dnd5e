import type {RulesContext} from './context';
import {record} from './source';

export const levelTarget=(key:string)=>key==='system.details.level';
export function levelParents(actor:Record<string,unknown>){
    return [actor.system,record(actor.system).details].every(value=>value===undefined||value!==null&&typeof value==='object'&&!Array.isArray(value));
}
/** Level is derived from classes at base preparation, never a persisted cache. */
export function prepareLevel(context:RulesContext){
    if(!levelParents(context.actor))return;
    const system=record(context.actor.system);context.actor.system={...system,details:{...record(system.details),level:context.level}};
}
export function executionLevel(context:RulesContext):number|null {
    const result=context.finalNumbers?.['system.details.level'];
    return result?result.value:context.level;
}
export const characterTier=(level:number|null)=>level===null?null:Math.ceil((level-4)/6)+1;
