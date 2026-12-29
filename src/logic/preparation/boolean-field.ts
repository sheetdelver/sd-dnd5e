/** Foundry14 BooleanField._castChangeDelta/_cast and change operations.
 * Schema strings mean true only when exactly "true". D&D character flags have
 * an earlier, different coercion step; callers must not confuse the two. */
export function applyBooleanField(before:boolean,type:string,raw:unknown,bindings:Record<string,number>={}):{before:boolean;value:boolean;reason?:undefined}|{reason:string}{
    if(raw!=null&&!['boolean','number','string'].includes(typeof raw)||typeof raw==='number'&&!Number.isFinite(raw)
        ||typeof raw==='string'&&raw.length>1024)return {reason:'Boolean delta is outside the supported primitive profile.'};
    if(typeof raw==='string'){
        raw=raw.replace(/@([a-zA-Z][\w.-]*)/g,(token,key)=>Object.hasOwn(bindings,key)&&Number.isFinite(bindings[key])?String(bindings[key]):token);
        if((raw as string).includes('@'))return {reason:'Boolean delta has an unresolved reference.'};
    }
    const delta=typeof raw==='string'?raw==='true':Boolean(raw);
    const operations:Record<string,()=>boolean>={add:()=>before||delta,subtract:()=>before!==delta,multiply:()=>before&&delta,
        override:()=>delta,upgrade:()=>before||delta,downgrade:()=>before&&delta};
    return Object.hasOwn(operations,type)?{before,value:operations[type]()}:{reason:'Boolean operation is not mapped.'};
}
