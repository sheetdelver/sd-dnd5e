import type {RuleFilterRead606} from './constant-filters';
import {record} from '../native/6.0.6/source';

export interface ClassFilterData {complete:boolean;levels:Record<string,number|null>}
/** Native roll-data classes are a keyed collection, not implicit zero levels.
 * Known absence differs from an unreadable/ambiguous owned class. */
export function classFilterData(actor:Record<string,unknown>,bindings:Record<string,number>):ClassFilterData {
    const result:ClassFilterData={complete:Array.isArray(actor.items),levels:Object.create(null)};
    for(const raw of Array.isArray(actor.items)?actor.items:[]){
        const item=record(raw);
        if(!item||typeof item.type!=='string'){result.complete=false;continue;}
        if(item.type!=='class')continue;
        const data=record(item.system),id=data?.identifier;
        if(typeof id!=='string'||!id||['__proto__','prototype','constructor'].includes(id)){result.complete=false;continue;}
        const value=bindings[`classes.${id}.levels`];
        result.levels[id]=Object.hasOwn(result.levels,id)||data?.identified===false||typeof value!=='number'||!Number.isFinite(value)?null:value;
    }
    return result;
}
export function classFilterRead(data:ClassFilterData,key:string):RuleFilterRead606|null|undefined {
    if(key==='classes'){
        if(!data.complete||Object.values(data.levels).some(value=>value===null))return null;
        return {key,kind:'collection',value:Object.values(data.levels).map(levels=>({levels:levels!})),fields:['levels'],origin:'source'};
    }
    const match=/^classes\.([\w-]+)\.levels$/.exec(key);if(!match)return undefined;
    const id=match[1];if(['__proto__','prototype','constructor'].includes(id))return null;
    if(Object.hasOwn(data.levels,id))return data.levels[id]===null?null:{key,value:data.levels[id],origin:'source'};
    return data.complete?{key,kind:'scalar',value:undefined,origin:'configured-roll'}:null;
}
