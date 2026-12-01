import type {RulesContext} from '../shared/context';
import {pathValue,record} from '../shared/source';
import {ITEM_PREDICATE_SCALARS} from './item-predicates';

const fields=new Set(['name','img','system.rarity','system.description.value','system.unidentified.name',
    'system.unidentified.description','system.method','system.ability','system.attunement','system.price.denomination','system.weight.units']);
export const itemStringTarget=(key:string)=>fields.has(key)||/^system\.activities\.[a-zA-Z0-9_-]+\.(?:description\.(?:chatFlavor|value)|attack\.ability|save\.dc\.calculation|check\.dc\.calculation)$/.test(key);

/** Native StringField replacement and literal operations. References use the
 * unchanged owning-item snapshot. Explicit unresolved @{paths} are unavailable;
 * ordinary unresolved @tokens (including rich-text links) stay literal natively.
 * Only registered scalar item/actor inputs are read, never arbitrary flags. */
export function itemStringChange(context:RulesContext,item:Record<string,unknown>,before:unknown,operation:string,raw:unknown):string|null {
    if(before!=null&&typeof before!=='string'||!['string','number','boolean'].includes(typeof raw))return null;
    const initial=String(before??'');
    let delta=String(raw);
    if(delta.length>65536)return null;
    if(operation==='override')delta=delta.replace('{}',initial);
    const read=(key:string):unknown=>{
        if(key.split('.').some(part=>['__proto__','constructor','prototype'].includes(part)))return undefined;
        if(key.startsWith('item.')){
            const path=key.slice(5);
            if(!ITEM_PREDICATE_SCALARS.has(path))return undefined;
            return path==='name'?item.name:pathValue(record(item.system),path);
        }
        return Object.hasOwn(context.bindings,key)?context.bindings[key]:undefined;
    };
    let nodes=0;
    const replace=(value:string,depth=0):string=>{
        if(value.length>65536)throw Error('Text interpolation bound');
        return value.replace(/@\{[-.\w]+\}|@[-.\w]+/g,token=>{
        if(++nodes>256)throw Error('Text interpolation bound');
        const key=token.replace(/^@\{?|\}?$/g,''),source=read(key);
        if(typeof source==='boolean')return String(Number(source));
        if(typeof source==='number'&&Number.isFinite(source))return String(source);
        if(typeof source!=='string')return token;
        const text=source.trim();
        return depth<3&&text.includes('@')?replace(text,depth+1):text;
        });
    };
    try{delta=replace(delta);}catch{return null;}
    if(delta.length>65536||/@\{[^}\s]+\}/.test(delta))return null;
    switch(operation){
        case 'add':return (initial+delta).trim();
        case 'subtract':return initial.replace(delta,'').trim();
        case 'override':return delta.trim();
        case 'multiply':case 'upgrade':case 'downgrade':return initial;
        default:return null;
    }
}
