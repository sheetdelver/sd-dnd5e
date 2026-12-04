import {effectApplicationDurationSummary} from '../effects/duration';
import {permanentActorEffectIssue as profileIssue,permanentActivityIssue,effectHasContent as hasContent} from '../effects/permanent';
import {statusRiderPlan,statusRiderSummary} from '../effects/status-riders';
import {statusApplicationSummary} from '../effects/status-application';
import {activityRelevantLevel} from './relevant-level';
import type {RulesContext} from '../shared/context';
import {itemName,number,record,text} from '../shared/source';
import {activityUnavailable} from './availability';
import {effectApplicationChanges} from '../effects/application';
import {ownedEffectRemoval} from '../shared/rest-expiry';

export interface FormChoice {
    itemId:string; activityId:string; label:string; formless:boolean;
    profiles:{id:string;label:string;changes:string[];unavailable?:string}[];
    current:{id:string;profileId:string;label:string;disabled:boolean}[];
    unavailable?:string;
}
export interface FormPlan {
    label:string; removeIds:string[];
    create?:Record<string,unknown>; enableId?:string; riders?:Record<string,unknown>[];
}
const effects=(document:Record<string,unknown>)=>(Array.isArray(document.effects)?document.effects:[]).map(record);
const identity=(value:unknown):value is string=>typeof value==='string'&&/^[\w-]{1,128}$/.test(value)&&!['constructor','prototype','__proto__'].includes(value);
const relative=(itemId:string,activityId:string)=>`.Item.${itemId}.Activity.${activityId}`;
const formOrigin=(context:RulesContext,itemId:string,activityId:string)=>[`Actor.${context.actor._id}${relative(itemId,activityId)}`,relative(itemId,activityId)];
function appliedIssue(context:RulesContext,effect:Record<string,unknown>):string|undefined {
    const issue=profileIssue(effect,true,context.conditions?.concentration,context.actor,context.effectApplicationState);if(issue)return issue;
    const removal=ownedEffectRemoval(context.actor,`Actor.${context.actor._id}.ActiveEffect.${effect._id}`);
    if(removal.exclusions.length||removal.order.length!==1)return removal.exclusions[0]??'This form has dependent documents; manage it in Foundry.';
}

/** Native6.1.2 TransformActivity form branch, scoped explicitly to this actor.
 * Creature replacement, scene targets and duration/dependency lifecycles are separate. */
export function formChoice(context:RulesContext,item:Record<string,unknown>,activityId:string):FormChoice|undefined {
    const itemId=text(item._id),data=record(item.system),activity=record(record(data.activities)[activityId]),settings=record(activity.transform);
    if(!itemId||activity.type!=='transform'||settings.mode!=='form'||data.identified===false)return;
    const relevant=activityRelevantLevel(context,item,activity);
    let unavailable=activityUnavailable(context,item,activityId)??relevant.reason??undefined;
    if(!identity(itemId)||!identity(activityId)||context.owned.filter(row=>row._id===itemId).length!==1)unavailable='The form activity identity is ambiguous.';
    if(context.itemIssues?.[itemId]?.length)unavailable='The granting item has unresolved effects.';
    unavailable??=permanentActivityIssue(item,activity);
    const refs=Array.isArray(activity.effects)?activity.effects.map(record):[];
    if(!Array.isArray(activity.effects)||refs.length>32||refs.some(ref=>!identity(ref._id))||new Set(refs.map(ref=>ref._id)).size!==refs.length)unavailable='The form profiles are missing or ambiguous.';
    const level=relevant.level;
    const profiles=refs.flatMap(ref=>{
        const bounds=record(ref.level),min=number(bounds.min),max=number(bounds.max);
        let issue=['min','max'].some(key=>bounds[key]!=null&&bounds[key]!==''&&number(bounds[key])===null)?'The form level bounds are malformed.':level==null?'The form’s relevant level is unavailable.':undefined;
        if(!issue&&level!=null&&(min!==null&&level<min||max!==null&&level>max))return [];
        const matches=effects(item).filter(effect=>effect._id===ref._id),source=matches.length===1?matches[0]:undefined;
        let application=source;
        if(source)try{application={...source,system:{...record(source.system),changes:effectApplicationChanges(context,item,context.actor,record(source.system).changes,activity,context)}};}catch(error){issue??=(error as Error).message;}
        issue??=text(ref.uuid)?'Use an effect on this item for configured forms.':!application?'The exact owned form effect is unavailable.':profileIssue(application,false,context.conditions?.concentration,context.actor,context.effectApplicationState);
        if(hasContent(ref.riders))issue='This form has attached documents; manage it in Foundry.';
        let changes:Record<string,unknown>[]=[];
        if(!issue&&source)try{changes=record(application!.system).changes as Record<string,unknown>[];}catch(error){issue=(error as Error).message;}
        const current=effects(context.actor).find(effect=>formOrigin(context,itemId,activityId).includes(String(record(record(effect.system).origin).activity))&&record(record(effect.system).origin).profile===ref._id);
        if(current)issue??=profileIssue(current,true,context.conditions?.concentration,context.actor,context.effectApplicationState);
        return [{id:String(ref._id),label:source&&!record(source.system).isConcealed?text(source.name)??'Unnamed form':'Unavailable form',changes:[...changes.map(change=>`${String(change.key??'').replace(/^system\./,'')}: ${change.type??'add'} ${change.value??''}`),...(!issue&&source?[...effectApplicationDurationSummary(current??source),...statusApplicationSummary(current??source,context.conditions?.concentration,true),...(current?[]:statusRiderPlan(application!,context.actor,context.conditions?.concentration,context.effectApplicationState).map(statusRiderSummary))]:[])],...(issue?{unavailable:issue}:{})}];
    });
    const origins=formOrigin(context,itemId,activityId),applied=effects(context.actor).filter(effect=>origins.includes(String(record(record(effect.system).origin).activity)));
    if(applied.some(effect=>!identity(effect._id)||!refs.some(ref=>ref._id===record(record(effect.system).origin).profile))||new Set(applied.map(effect=>record(record(effect.system).origin).profile)).size!==applied.length)unavailable='The applied forms have ambiguous identities; reconcile them in Foundry.';
    for(const effect of applied)unavailable??=appliedIssue(context,effect);
    return {itemId,activityId,label:text(activity.name)??itemName(item),formless:settings.formless===true,profiles,
        current:applied.map(effect=>({id:String(effect._id),profileId:String(record(record(effect.system).origin).profile),label:record(effect.system).isConcealed?'Unavailable form':text(effect.name)??'Unnamed form',disabled:effect.disabled===true})),...(unavailable?{unavailable}:{})};
}
export function formPlan(context:RulesContext,itemId:string,activityId:string,profileId:string):FormPlan {
    const item=context.owned.find(row=>row._id===itemId),choice=item&&formChoice(context,item,activityId);
    if(!item||!choice)throw Error('Choose an owned configured-form activity.');
    if(choice.unavailable)throw Error(choice.unavailable);
    if(!profileId&&!choice.formless)throw Error('This activity does not allow No form.');
    const profile=choice.profiles.find(row=>row.id===profileId);
    if(profileId&&(!profile||profile.unavailable))throw Error(profile?.unavailable??'Choose an available form.');
    const existing=choice.current.find(row=>row.profileId===profileId),removeIds=choice.current.filter(row=>row.profileId!==profileId).map(row=>row.id);
    const label=profile?`Change form to ${profile.label}`:'Return to No form';
    if(existing)return {label,removeIds,enableId:existing.id,riders:[]};
    if(!profile)return {label,removeIds};
    const activity=record(record(record(item.system).activities)[activityId]),source=effects(item).find(effect=>effect._id===profileId)!,payload=structuredClone(source);
    delete payload._id;delete payload.id;delete payload.uuid;delete payload.origin;
    payload.disabled=false;
    payload._stats={compendiumSource:null,duplicateSource:`Actor.${context.actor._id}.Item.${itemId}.ActiveEffect.${profileId}`};
    payload.system={...record(payload.system),origin:{activity:relative(itemId,activityId),profile:profileId},changes:effectApplicationChanges(context,item,context.actor,record(source.system).changes,activity,context)};
    const spellLevel=number(record(item.system).level),scaling=number(record(record(item.flags).dnd5e).scaling);
    payload.flags={...record(payload.flags),dnd5e:{...record(record(payload.flags).dnd5e),...(spellLevel!==null?{spellLevel}:{}),...(scaling!==null?{scaling}:{})}};
    return {label,removeIds,create:payload,riders:statusRiderPlan(payload,context.actor,context.conditions?.concentration,context.effectApplicationState)};
}
