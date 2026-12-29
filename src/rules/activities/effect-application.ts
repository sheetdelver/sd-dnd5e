import {effectApplicationDurationSummary} from '../effects/duration';
import type {RulesContext} from '../shared/context';
import {activityRelevantLevel} from './relevant-level';
import {record,text,number,itemName} from '../shared/source';
import {activityUnavailable} from './availability';
import {itemRollLevel} from './linked-spell';
import {activityLevelContext} from './activity-level';
import {effectApplicationChanges} from '../effects/application';
import {permanentActivityIssue,permanentActorEffectIssue,effectHasContent} from '../effects/permanent';
import {statusRiderPlan,statusRiderSummary} from '../effects/status-riders';
import {statusApplicationSummary} from '../effects/status-application';
import type {EnchantmentSources} from './enchantment';
import {ownedEffectRemoval} from '../shared/rest-expiry';

export interface ActivityEffectChoice {
    itemId:string;activityId:string;label:string;targetId:string;
    levels:{value:string;label:string}[];selectedLevel:string;
    profiles:{id:string;label:string;changes:string[];existingId?:string;unavailable?:string}[];
    unavailable?:string;
}
const TYPES=new Set(['attack','check','save','damage','heal','utility']);
const documentId=(value:unknown):value is string=>typeof value==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(value)&&!['constructor','prototype','__proto__'].includes(value);
const effects=(item:Record<string,unknown>)=>(Array.isArray(item.effects)?item.effects:[]).map(record);
export function hasApplicableEffectProfiles(item:Record<string,unknown>,activityId:string):boolean {
    const activity=record(record(record(item.system).activities)[activityId]);
    return record(item.system).identified!==false&&TYPES.has(String(activity.type))&&Array.isArray(activity.effects)&&activity.effects.length>0;
}
function effectSource(context:RulesContext,item:Record<string,unknown>,ref:Record<string,unknown>,sources:EnchantmentSources){
    const linked=text(ref.uuid),uuid=linked??`Actor.${context.actor._id}.Item.${item._id}.ActiveEffect.${ref._id}`;
    const key=linked?.startsWith('Compendium.')?'compendiumSource':'duplicateSource';
    const matches=linked?[]:effects(item).filter(row=>row._id===ref._id);
    const source=linked?sources.get(linked)?.effect:matches.length===1?matches[0]:undefined;
    const unavailable=ref.uuid!=null&&ref.uuid!==''&&!linked?'The linked profile identity is malformed.':!source
        ? linked?sources.get(linked)?.unavailable??'Linked profile unavailable. Refresh the preview to check its source.':'The exact owned effect is unavailable.':undefined;
    return {source,uuid,key,unavailable};
}
function existingEffect(target:RulesContext,uuid:string,key:string){return effects(target.actor).filter(effect=>record(effect._stats)[key]===uuid);}
function details(changes:unknown):string[]{return Array.isArray(changes)?changes.map(raw=>{const change=record(raw);return `${String(change.key??'').replace(/^system\./,'')}: ${change.type??'add'} ${change.value??''}`;}):[];}
/** Native EffectApplicationElement._prepareEffectData without scene/message/time inference. */
export function activityEffectChoice(context:RulesContext,target:RulesContext,itemId:string,activityId:string,level='',sources:EnchantmentSources=new Map()):ActivityEffectChoice {
    let item=context.owned.find(row=>row._id===itemId);
    if(!item||![context.actor._id,target.actor._id,itemId,activityId].every(documentId)||!hasApplicableEffectProfiles(item,activityId)||context.owned.filter(row=>row._id===itemId).length!==1)throw Error('Choose an owned activity with effect profiles.');
    const selected=activityLevelContext(context,item,level,activityId);context=selected.context;item=selected.item;
    const data=record(item.system),activity=record(record(data.activities)[activityId]),refs=(activity.effects as unknown[]).map(record),rollLevel=itemRollLevel(context,item);
    let unavailable=activityUnavailable(context,item,activityId)??rollLevel.reason??permanentActivityIssue(item,activity);
    if(context.itemIssues?.[itemId]?.length)unavailable='The granting item has unresolved effects.';
    if(refs.length>32||refs.some(ref=>!documentId(ref._id))||new Set(refs.map(ref=>ref._id)).size!==refs.length)unavailable='The activity effect profiles are missing or ambiguous.';
    const relevantLevel=activityRelevantLevel(context,item,activity),relevant=relevantLevel.level;
    unavailable??=relevantLevel.reason;
    const profiles=refs.slice(0,32).flatMap(ref=>{
        const bounds=record(ref.level),min=number(bounds.min),max=number(bounds.max);
        let issue=relevant==null?'The profile’s relevant level is unavailable.':['min','max'].some(key=>bounds[key]!=null&&bounds[key]!==''&&number(bounds[key])===null)?'The profile level bounds are malformed.':undefined;
        if(!issue&&relevant!=null&&(min!==null&&relevant<min||max!==null&&relevant>max))return [];
        const resolved=effectSource(context,item,ref,sources),{source,uuid,key}=resolved;
        let application=source;
        if(source)try{application={...source,system:{...record(source.system),changes:effectApplicationChanges(context,item,target.actor,record(source.system).changes,activity,target)}};}catch(error){issue??=(error as Error).message;}
        issue??=resolved.unavailable??(application?permanentActorEffectIssue(application,false,target.conditions?.concentration,target.actor,target.effectApplicationState):undefined);
        if(effectHasContent(ref.riders))issue='This profile has attached documents; apply it in Foundry.';
        const existing=existingEffect(target,uuid,key);
        if(existing.length>1)issue='Multiple copies match this source effect; reconcile them in Foundry.';
        if(existing[0]&&!documentId(existing[0]._id))issue='The existing effect identity is unavailable.';
        if(existing[0])issue??=permanentActorEffectIssue(existing[0],true,target.conditions?.concentration,target.actor,target.effectApplicationState);
        if(existing[0]&&!issue){
            const graph=ownedEffectRemoval(target.actor,`Actor.${target.actor._id}.ActiveEffect.${existing[0]._id}`);
            if(graph.exclusions.length||graph.order.length!==1)issue='This effect has dependent documents; manage it in Foundry.';
        }
        let changes:unknown=[];
        if(!issue&&source)try{changes=existing[0]?record(existing[0].system).changes:record(application!.system).changes;}catch(error){issue=(error as Error).message;}
        return [{id:String(ref._id),label:source&&!record(source.system).isConcealed?text(source.name)??'Unnamed effect':'Unavailable effect',changes:[...details(changes),...(!issue&&source?[...effectApplicationDurationSummary(existing[0]??source),...statusApplicationSummary(existing[0]??source,target.conditions?.concentration,true),...(existing[0]?[]:statusRiderPlan(application!,target.actor,target.conditions?.concentration,target.effectApplicationState).map(statusRiderSummary))]:[])],...(existing[0]?{existingId:String(existing[0]._id)}:{}),...(issue?{unavailable:issue}:{})}];
    });
    return {itemId,activityId,label:text(activity.name)??itemName(item),targetId:String(target.actor._id),levels:selected.levels.map(value=>({value:String(value),label:`Level ${value}`})),selectedLevel:selected.selected,profiles,...(unavailable?{unavailable}:{})};
}
export function activityEffectPlan(context:RulesContext,target:RulesContext,itemId:string,activityId:string,profileId:string,level='',sources:EnchantmentSources=new Map()):{label:string;payload:Record<string,unknown>;existingId?:string;riders:Record<string,unknown>[]}{
    const choice=activityEffectChoice(context,target,itemId,activityId,level,sources),profile=choice.profiles.find(row=>row.id===profileId);
    if(choice.unavailable||!profile||profile.unavailable)throw Error(choice.unavailable??profile?.unavailable??'Choose an available effect.');
    const selected=activityLevelContext(context,context.owned.find(row=>row._id===itemId)!,level,activityId);context=selected.context;const item=selected.item,activity=record(record(record(item.system).activities)[activityId]);
    const ref=(activity.effects as unknown[]).map(record).find(row=>row._id===profileId)!;
    const {source,uuid,key}=effectSource(context,item,ref,sources),roll=itemRollLevel(context,item),origin={activity:`Actor.${context.actor._id}.Item.${itemId}.Activity.${activityId}`,profile:profileId};
    const flags={...(item.type==='spell'&&roll.level!==null?{spellLevel:roll.level}:{}),...(roll.increase!==null?{scaling:roll.increase}:{})};
    if(profile.existingId){
        const existing=effects(target.actor).find(effect=>effect._id===profile.existingId)!;
        return {label:`Re-enable ${profile.label}`,existingId:profile.existingId,riders:[],payload:{disabled:false,'duration.expired':false,'system.origin':origin,'flags.dnd5e':{...record(record(existing.flags).dnd5e),...flags}}};
    }
    const payload=structuredClone(source!);delete payload._id;delete payload.id;delete payload.uuid;delete payload.origin;
    payload.disabled=false;payload.transfer=false;
    payload._stats={compendiumSource:null,duplicateSource:null,[key]:uuid};
    payload.system={...record(payload.system),origin,changes:effectApplicationChanges(context,item,target.actor,record(source!.system).changes,activity,target)};
    payload.flags={...record(payload.flags),dnd5e:{...record(record(payload.flags).dnd5e),...flags}};
    return {label:`Apply ${profile.label}`,payload,riders:statusRiderPlan(payload,target.actor,target.conditions?.concentration,target.effectApplicationState)};
}
