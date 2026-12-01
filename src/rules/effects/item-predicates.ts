import {creatureTypePredicate} from '../shared/creature-type';
import {ruleFilter606,type RuleFilterRead606} from '../../logic/preparation/constant-filters';
import {initialFilterData606} from '../../logic/preparation/initial-filter-data';
import type {RulesContext} from '../shared/context';
import {pathValue,record} from '../shared/source';

// Schema-backed item values which exist before enchantments are applied. Derived
// uses, scaling, activity/target data and arbitrary flags are not source facts.
export const ITEM_PREDICATE_SCALARS=new Set(['name','identifier','type.value','type.subtype','equipped','attuned','attunement','identified','level','levels','quantity','rarity','method']);
export const ITEM_PREDICATE_SETS=new Set(['properties','damage.base.types']);
export function itemPredicate(context:RulesContext,item:Record<string,unknown>,definition:unknown){
    const readActor=initialFilterData606(context.actor);
    return ruleFilter606(definition,key=>{
        const prefix=['item.','sourceItem.'].find(prefix=>key.startsWith(prefix));
        if(!prefix){const creature=creatureTypePredicate(context,key);return creature===undefined?readActor(key):creature;}
        if(record(record(item.flags).dnd5e).cachedFor)return null;
        const path=key.slice(prefix.length),value=path==='name'?item.name:pathValue(record(item.system),path);
        if(ITEM_PREDICATE_SETS.has(path)&&Array.isArray(value)&&value.every(v=>typeof v==='string'))return {key,kind:'set',value,sourceValue:value,origin:'schema-initialized-source'};
        if(!ITEM_PREDICATE_SCALARS.has(path)||value===undefined)return null;
        if(typeof value==='number'&&Number.isFinite(value))return {key,value,origin:'source'};
        if(value===null||typeof value==='string'||typeof value==='boolean')return {key,kind:'scalar',value,origin:'configured-roll'} satisfies RuleFilterRead606;
        return null;
    });
}
/** Bind qualified item leaves while retaining configured-roll conditions. The
 * filter evaluator still validates unknown leaves instead of guessing false. */
export function bindItemPredicate(context:RulesContext,item:Record<string,unknown>,definition:unknown):unknown{
    if(typeof definition!=='string'||definition.length>8192)return definition;
    let tree:unknown;try{tree=JSON.parse(definition);}catch{return definition;}
    let nodes=0;
    const visit=(raw:unknown,depth:number):unknown=>{
        if(++nodes>256||depth>16)throw Error('Predicate bounds');
        if(Array.isArray(raw))return raw.map(value=>visit(value,depth+1));
        const node=record(raw);
        if(typeof node.k==='string'&&['item.','sourceItem.'].some(prefix=>String(node.k).startsWith(prefix))){
            const result=itemPredicate(context,item,JSON.stringify(node));
            return result.status==='ready'?{o:result.matches?'AND':'OR',v:[]}:raw;
        }
        if(Object.hasOwn(node,'o')&&Object.hasOwn(node,'v')&&!Object.hasOwn(node,'k'))return {...node,v:visit(node.v,depth+1)};
        return raw;
    };
    try{return JSON.stringify(visit(tree,0));}catch{return definition;}
}
