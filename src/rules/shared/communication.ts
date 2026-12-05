import {number,pathValue,record} from './source';

/** Native6.1.2 Languages.communication is a MappingField of range/unit pairs.
 * Accept safe data keys, never arbitrary formula paths or prototype segments. */
export function communicationTarget(path:string):'value'|'units'|null {
    const match=/^system\.traits\.languages\.communication\.([\w-]+)\.(value|units)$/.exec(path);
    return match&&!['__proto__','prototype','constructor'].includes(match[1])?match[2] as 'value'|'units':null;
}
export function communicationParents(actor:Record<string,unknown>,path:string):boolean {
    let value:unknown=actor;
    for(const part of path.split('.').slice(0,-1)){
        if(value===undefined)return true;
        if(value===null||typeof value!=='object'||Array.isArray(value))return false;
        value=record(value)[part];
    }
    return value===undefined||value!==null&&typeof value==='object'&&!Array.isArray(value);
}
export function communicationNumbers(actor:Record<string,unknown>):Record<string,number|null> {
    const values:Record<string,number|null>=Object.create(null);
    for(const [key,data]of Object.entries(record(pathValue(actor,'system.traits.languages.communication')))){
        const path=`system.traits.languages.communication.${key}.value`;
        if(!communicationTarget(path))continue;
        const value=number(record(data).value);
        values[path]=communicationParents(actor,path)&&value!==null&&value>=0?value:null;
    }
    return values;
}
