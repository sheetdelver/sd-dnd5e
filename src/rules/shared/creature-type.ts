import type {RulesContext} from './context';
import type {RuleFilterRead606} from '../../logic/preparation/constant-filters';
import {record} from './source';

export const creatureTypeTarget=(key:string)=>/^system\.details\.type\.(?:value|subtype|custom)$/.test(key);
/** Native CharacterData.prepareEmbeddedData uses the exact LocalDocumentField.
 * No same-name or unique-species inference; concealed/dangling links stay unknown. */
export function prepareCreatureType(actor:Record<string,unknown>):boolean {
    if(actor.type!=='character')return false;
    const system=record(actor.system),details=record(system.details);
    if([actor.system,system.details].some(value=>value!==undefined&&(value===null||typeof value!=='object'||Array.isArray(value))))return false;
    const id=details.race,items=Array.isArray(actor.items)?actor.items.map(record):[];
    const linked=typeof id==='string'?items.filter(item=>item._id===id):[];
    let source:Record<string,unknown>|null;
    if(id==null||id==='')source={value:'humanoid'};
    else if(linked.length!==1||linked[0].type!=='race'||record(linked[0].system).identified===false)source=null;
    else {
        const raw=record(linked[0].system).type;
        source=raw===undefined?{value:'humanoid'}:raw!==null&&typeof raw==='object'&&!Array.isArray(raw)?record(raw):null;
    }
    const type=Object.fromEntries(['value','subtype','custom'].map(key=>{
        const raw=source?.[key];
        return [key,source&&(raw===undefined||typeof raw==='string')?raw??'':{unavailableCreatureType:true}];
    }));
    actor.system={...system,details:{...details,type}};
    return true;
}
/** Registered literal fields only; label/config getters and external targets
 * are not part of the caller's raw roll data. */
export function creatureTypePredicate(context:RulesContext,key:string,phase:'prepared'|'execution'='prepared'):RuleFilterRead606|null|undefined {
    const path=`system.${key}`;
    if(!creatureTypeTarget(path))return undefined;
    if(!context.creatureTypePrepared)return null;
    const final=phase==='execution'?context.finalTraits?.[path]:undefined;
    const value=final?final.reason?null:final.value:record(record(record(context.actor.system).details).type)[key.split('.').at(-1)!];
    return typeof value==='string'?{key,kind:'scalar',value,origin:'configured-roll'}:null;
}
