import type {ModuleServerRequest} from '@sheet-delver/sdk/server';
import {callerItemSource} from '../content/catalog';
import {documentIdentity} from '../../logic/native/6.0.6/source';
import type {EnchantmentSources} from '../../rules/activities/enchantment';
import {record,text} from '../../rules/shared/source';
import {characterFingerprint} from './document-changes';

/** Native EnchantActivity resolves profile.uuid, while collectRiders keeps the
 * granting activity's item as its relative origin. Never merge remote profiles
 * into that item's embedded collection or resolve them by name/profile ID. */
export async function enchantmentSources(req:ModuleServerRequest,item:Record<string,unknown>,activityId:string){
    const activity=record(record(record(item.system).activities)[activityId]);
    const refs=Array.isArray(activity.effects)?activity.effects.map(record):[];
    const sources=new Map<string,{effect?:Record<string,unknown>;unavailable?:string}>();
    const receipts:{uuid:string;hash:string}[]=[];
    const parents=new Map<string,Record<string,unknown>>();
    for(const uuid of new Set(refs.map(ref=>text(ref.uuid)).filter((uuid):uuid is string=>!!uuid))){
        try{
            const match=uuid.match(/^(.*)\.ActiveEffect\.([A-Za-z0-9_-]+)$/);
            if(!match||!documentIdentity(match[1]))throw Error('A canonical Item ActiveEffect UUID is required.');
            let parent=parents.get(match[1]);
            if(!parent){parent=(await callerItemSource(req.runtime,match[1])).source;parents.set(match[1],parent);receipts.push({uuid:match[1],hash:characterFingerprint(parent)});}
            if(record(parent.system).identified===false)throw Error('The linked profile is unavailable.');
            const matches=(Array.isArray(parent.effects)?parent.effects:[]).map(record).filter(effect=>effect._id===match[2]);
            if(matches.length!==1||matches[0].uuid!==undefined&&matches[0].uuid!==uuid||record(matches[0].system).isConcealed)
                throw Error('The linked profile is unavailable.');
            sources.set(uuid,{effect:structuredClone(matches[0])});
        }catch{
            // Parent/source errors may contain private names. Keep one safe
            // per-profile failure and leave other independent choices usable.
            sources.set(uuid,{unavailable:'Linked profile unavailable. Check its source, visibility and enabled content pack, then refresh the preview.'});
        }
    }
    return {sources:sources as EnchantmentSources,receipts,token:sources.size?characterFingerprint({receipts,profiles:[...sources]}):undefined};
}
export async function enchantmentSourcesCurrent(req:ModuleServerRequest,receipts:{uuid:string;hash:string}[]){
    for(const receipt of receipts){
        try{if(characterFingerprint((await callerItemSource(req.runtime,receipt.uuid)).source)!==receipt.hash)return false;}
        catch{return false;}
    }
    return true;
}
