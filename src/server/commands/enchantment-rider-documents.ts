import {enchantmentContainerSource} from './enchantment-container-sources';
import {randomBytes} from 'node:crypto';
import type {ModuleServerRequest} from '@sheet-delver/sdk/server';
import {callerItemSource} from '../content/catalog';
import {enchantmentItemCopy,type EnchantmentRiders} from '../../rules/activities/enchantment-riders';
import {createSpellCache} from '../../rules/activities/spell-cache';
import {record,text} from '../../rules/shared/source';
import {characterFingerprint} from './document-changes';

export interface RiderDocuments {
    activityIds:Map<string,string>;
    containers:{uuid:string;hash:string}[];
    copies:{kind:'spell'|'item';uuid:string;sourceHash:string;data:Record<string,unknown>;ownerCopy?:number;containerCopy?:number;activityId?:string;activities?:Record<string,unknown>}[];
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
    const copies:RiderDocuments['copies']=[],containers:RiderDocuments['containers']=[];
    for(const row of riders.activities.filter(row=>row.data.type==='cast')){
        const uuid=text(record(row.data.spell).uuid);
        if(!uuid)throw Error('The granted Cast activity needs an exact source spell.');
        const source=(await callerItemSource(req.runtime,uuid)).source;
        qualifySpell(source);
        const id=activityIds.get(row.sourceId)!;
        const item={...target,system:{...record(target.system),activities:{...existing,[id]:row.data}}};
        copies.push({kind:'spell',uuid,sourceHash:characterFingerprint(source),data:createSpellCache(String(actor._id),item,id,source)});
    }
    for(const uuid of riders.items){
        const source=(await callerItemSource(req.runtime,uuid)).source;
        const tree=source.type==='container'?await enchantmentContainerSource(req,uuid):undefined;
        if(tree)containers.push({uuid,hash:tree.hash});
        const containerCopies=new Map<string,number>();
        for(const entry of tree?.entries??[{uuid,source,parent:undefined}]){
            const entrySource=tree?(await callerItemSource(req.runtime,entry.uuid)).source:entry.source;
            const data=enchantmentItemCopy(entrySource,true,!!tree),activities=record(record(data.system).activities);
            const casts=Object.entries(activities).filter(([,raw])=>record(raw).type==='cast');
            const ownerCopy=copies.length;
            const containerCopy=entry.parent?containerCopies.get(entry.parent):undefined;
            if(entry.parent&&containerCopy===undefined)throw Error('The source container hierarchy changed.');
            containerCopies.set(String(entry.source._id),ownerCopy);
            copies.push({kind:'item',uuid:entry.uuid,sourceHash:characterFingerprint(entrySource),data,...(containerCopy!==undefined?{containerCopy}:{}),...(casts.length?{activities:structuredClone(activities)}:{})});
            for(const [activityId,raw] of casts){
                const spellUuid=text(record(record(raw).spell).uuid);
                if(!spellUuid)throw Error('The granted Cast activity needs an exact source spell.');
                const spell=(await callerItemSource(req.runtime,spellUuid)).source;qualifySpell(spell);
                // Validate casting settings before any writes. The actual cache is
                // bound to the SDK-receipted item ID, never the source or a guessed ID.
                createSpellCache(String(actor._id),{...data,_id:'validation'},activityId,spell);
                copies.push({kind:'spell',uuid:spellUuid,sourceHash:characterFingerprint(spell),data:spell,ownerCopy,activityId});
            }
            if(casts.length)data.system={...record(data.system),activities:{}};
            if(copies.length+riders.effects.length+riders.activities.length>32)throw Error('The enchantment has too many attached documents for one operation.');
        }
    }
    return {activityIds,copies,containers};
}
export async function riderDocumentsCurrent(req:ModuleServerRequest,documents:RiderDocuments):Promise<boolean>{
    for(const container of documents.containers)if((await enchantmentContainerSource(req,container.uuid)).hash!==container.hash)return false;
    for(const copy of documents.copies)if(characterFingerprint((await callerItemSource(req.runtime,copy.uuid)).source)!==copy.sourceHash)return false;
    return true;
}

/** Copying a cache must not execute transferred effects or recursively grant
 * more items. Shared by direct and item-owned Cast riders. */
function qualifySpell(source:Record<string,unknown>):void {
    if(source.effects!==undefined&&!Array.isArray(source.effects))throw Error('The source spell effects are malformed.');
    const activities=record(source.system).activities;
    if(activities!==undefined&&(!activities||typeof activities!=='object'||Array.isArray(activities)))throw Error('The source spell activities are malformed.');
    const effects=Array.isArray(source.effects)?source.effects.map(record):[];
    const dependent=(document:Record<string,unknown>)=>{
        const flags=record(record(document.flags).dnd5e);
        return !!flags.dependentOn||flags.dependents!==undefined&&(!Array.isArray(flags.dependents)||flags.dependents.length>0);
    };
    if(dependent(source)||effects.some(effect=>effect.transfer!==false||dependent(effect))
        ||Object.values(record(activities)).some(raw=>record(raw).type==='cast'||dependent(record(raw))))
        throw Error('This linked spell has automatic grants or nested spell copies; create this enchantment in Foundry.');
}
