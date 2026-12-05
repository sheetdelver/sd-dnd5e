import {number,pathValue} from './source';
import {communicationParents} from './communication';

/** CharacterData.makeResourceField: three schema-defined named counters. */
export const ACTOR_RESOURCES=['primary','secondary','tertiary'] as const;
export function actorResourceField(key:string):'number'|'boolean'|'string'|undefined {
    const match=/^system\.resources\.(primary|secondary|tertiary)\.(value|max|sr|lr|label)$/.exec(key);
    return match?['value','max'].includes(match[2])?'number':['sr','lr'].includes(match[2])?'boolean':'string':undefined;
}
export const actorResourceParents=communicationParents;
export function actorResourceValues(actor:Record<string,unknown>):Record<string,number|boolean|string|null>{
    const result:Record<string,number|boolean|string|null>={};
    for(const pool of ACTOR_RESOURCES)for(const field of ['value','max','sr','lr','label']){
        const key=`system.resources.${pool}.${field}`,raw=pathValue(actor,key),type=actorResourceField(key);
        const value=raw===undefined?(type==='number'?0:type==='boolean'?false:''):type==='number'?number(raw):raw;
        result[key.slice(7)]=actorResourceParents(actor,key)&&(type==='number'?typeof value==='number'&&Number.isInteger(value):typeof value===type)?value as number|boolean|string:null;
    }
    return result;
}
export function actorResourceNumbers(actor:Record<string,unknown>):Record<string,number|null>{
    return Object.fromEntries(Object.entries(actorResourceValues(actor)).filter(([key])=>actorResourceField(`system.${key}`)==='number')) as Record<string,number|null>;
}
