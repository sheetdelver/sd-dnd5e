import {randomBytes} from 'node:crypto';
import type {ModuleServerRequest} from '@sheet-delver/sdk/server';
import {callerItemSource} from '../content/catalog';
import {enchantmentItemCopy,type EnchantmentRiders} from '../../rules/activities/enchantment-riders';
import {createSpellCache} from '../../rules/activities/spell-cache';
import {record,text} from '../../rules/shared/source';
import {characterFingerprint} from './document-changes';

export interface RiderDocuments {
    activityIds:Map<string,string>;
    copies:{kind:'spell'|'item';uuid:string;sourceHash:string;data:Record<string,unknown>}[];
}
/** Resolve caller-readable sources before staging any writes. Item grants preserve native mechanics and exclude
 * additional document/advancement workflows. Precreate spell caches
 * before the activity update so native onUpdateActivities finds the exact copy.
 * No native browser or privileged source lookup is required. */
export async function prepareRiderDocuments(req:ModuleServerRequest,actor:Record<string,unknown>,targetId:string,riders:EnchantmentRiders):Promise<RiderDocuments|undefined>{
    if(!riders.items.length&&!riders.activities.some(row=>row.data.type==='cast'))return;
    const target=(Array.isArray(actor.items)?actor.items:[]).map(record).find(item=>item._id===targetId);
    if(!target)throw Error('The receiving item is unavailable.');
    const existing=record(record(target.system).activities),used=new Set(Object.keys(existing));
    const activityIds=new Map<string,string>();
    for(const row of riders.activities){let id:string;do{id=randomBytes(8).toString('hex');}while(used.has(id));used.add(id);activityIds.set(row.sourceId,id);}
    const copies:RiderDocuments['copies']=[];
    for(const row of riders.activities.filter(row=>row.data.type==='cast')){
        const uuid=text(record(row.data.spell).uuid);
        if(!uuid)throw Error('The granted Cast activity needs an exact source spell.');
        const source=(await callerItemSource(req.runtime,uuid)).source;
        // Spell templates may contain use-time effects, but creating a cache
        // must not activate transferred grants or recursively create more items.
        const effects=Array.isArray(source.effects)?source.effects.map(record):[];
        const dependent=(document:Record<string,unknown>)=>{
            const flags=record(record(document.flags).dnd5e);
            return !!flags.dependentOn||flags.dependents!==undefined&&(!Array.isArray(flags.dependents)||flags.dependents.length>0);
        };
        if(dependent(source)||effects.some(effect=>effect.transfer!==false||dependent(effect))
            ||Object.values(record(record(source.system).activities)).some(raw=>record(raw).type==='cast'||dependent(record(raw))))
            throw Error('This linked spell has automatic grants or nested spell copies; create this enchantment in Foundry.');
        const id=activityIds.get(row.sourceId)!;
        const item={...target,system:{...record(target.system),activities:{...existing,[id]:row.data}}};
        copies.push({kind:'spell',uuid,sourceHash:characterFingerprint(source),data:createSpellCache(String(actor._id),item,id,source)});
    }
    for(const uuid of riders.items){
        const source=(await callerItemSource(req.runtime,uuid)).source;
        copies.push({kind:'item',uuid,sourceHash:characterFingerprint(source),data:enchantmentItemCopy(source)});
    }
    return {activityIds,copies};
}
export async function riderDocumentsCurrent(req:ModuleServerRequest,documents:RiderDocuments):Promise<boolean>{
    for(const copy of documents.copies)if(characterFingerprint((await callerItemSource(req.runtime,copy.uuid)).source)!==copy.sourceHash)return false;
    return true;
}
