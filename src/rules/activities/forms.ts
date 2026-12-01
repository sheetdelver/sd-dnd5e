import {executionLevel} from '../shared/level';
import type {RulesContext} from '../shared/context';
import {itemName,number,record,text} from '../shared/source';
import {activityUnavailable} from './availability';
import {itemRollLevel} from './linked-spell';
import {enchantmentApplicationChanges} from '../effects/application';
import {ownedEffectRemoval} from '../shared/rest-expiry';

export interface FormChoice {
    itemId:string; activityId:string; label:string; formless:boolean;
    profiles:{id:string;label:string;changes:string[];unavailable?:string}[];
    current:{id:string;profileId:string;label:string;disabled:boolean}[];
    unavailable?:string;
}
export interface FormPlan {
    label:string; removeIds:string[];
    create?:Record<string,unknown>; enableId?:string;
}
const effects=(document:Record<string,unknown>)=>(Array.isArray(document.effects)?document.effects:[]).map(record);
const hasContent=(value:unknown):boolean=>Array.isArray(value)?value.length>0:value!==null&&typeof value==='object'?Object.values(value).some(hasContent):!!value;
const identity=(value:unknown):value is string=>typeof value==='string'&&/^[\w-]{1,128}$/.test(value)&&!['constructor','prototype','__proto__'].includes(value);
const relative=(itemId:string,activityId:string)=>`.Item.${itemId}.Activity.${activityId}`;
const formOrigin=(context:RulesContext,itemId:string,activityId:string)=>[`Actor.${context.actor._id}${relative(itemId,activityId)}`,relative(itemId,activityId)];
function profileIssue(effect:Record<string,unknown>):string|undefined {
    const system=record(effect.system),flags=record(record(effect.flags).dnd5e),duration=record(effect.duration);
    if(effect.type!=='base'||system.isConcealed)return 'A visible base-effect form is required.';
    if(['value','seconds','rounds','turns'].some(key=>duration[key]!=null)||text(duration.expiry)||flags.isTemporary)
        return 'Timed forms must be managed in Foundry.';
    if(hasContent(flags.dependentOn)||hasContent(flags.dependents)||hasContent(system.rider)||hasContent(effect.statuses)||hasContent(system.origin))
        return 'This form has statuses, riders or dependent effects; manage it in Foundry.';
    if(!Array.isArray(system.changes))return 'The form changes are unavailable.';
    // Core applies persisted effects but does not execute arbitrary third-party hooks.
    if(Object.keys(record(effect.flags)).some(key=>key!=='dnd5e'))return 'This form has module-specific behavior; manage it in Foundry.';
}
function appliedIssue(context:RulesContext,effect:Record<string,unknown>):string|undefined {
    const copy=structuredClone(effect);delete record(copy.system).origin;
    const issue=profileIssue(copy);if(issue)return issue;
    const removal=ownedEffectRemoval(context.actor,`Actor.${context.actor._id}.ActiveEffect.${effect._id}`);
    if(removal.exclusions.length||removal.order.length!==1)return removal.exclusions[0]??'This form has dependent documents; manage it in Foundry.';
}

/** Native6.1.2 TransformActivity form branch, scoped explicitly to this actor.
 * Creature replacement, scene targets and duration/dependency lifecycles are separate. */
export function formChoice(context:RulesContext,item:Record<string,unknown>,activityId:string):FormChoice|undefined {
    const itemId=text(item._id),data=record(item.system),activity=record(record(data.activities)[activityId]),settings=record(activity.transform);
    if(!itemId||activity.type!=='transform'||settings.mode!=='form'||data.identified===false)return;
    const duration=record(activity.duration),itemDuration=record(data.duration),rollLevel=itemRollLevel(context,item);
    let unavailable=activityUnavailable(context,item,activityId)??rollLevel.reason??undefined;
    if(!identity(itemId)||!identity(activityId)||context.owned.filter(row=>row._id===itemId).length!==1)unavailable='The form activity identity is ambiguous.';
    if(context.itemIssues?.[itemId]?.length)unavailable='The granting item has unresolved effects.';
    if(duration.concentration||!duration.override&&itemDuration.concentration||Array.isArray(data.properties)&&data.properties.includes('concentration'))unavailable='Concentration-linked forms must be managed in Foundry.';
    if([duration,...(item.type==='spell'&&!duration.override?[itemDuration]:[])].some(d=>text(d.units)&&!['inst','perm'].includes(String(d.units))))unavailable='Timed forms must be managed in Foundry.';
    const refs=Array.isArray(activity.effects)?activity.effects.map(record):[];
    if(!Array.isArray(activity.effects)||refs.length>32||refs.some(ref=>!identity(ref._id))||new Set(refs.map(ref=>ref._id)).size!==refs.length)unavailable='The form profiles are missing or ambiguous.';
    const identifier=text(record(activity.visibility).identifier),baseLevel=number(data.level);
    const level=item.type==='spell'&&baseLevel!==null&&baseLevel>0?rollLevel.level:identifier?context.bindings[`classes.${identifier}.levels`]:executionLevel(context);
    const profiles=refs.flatMap(ref=>{
        const bounds=record(ref.level),min=number(bounds.min),max=number(bounds.max);
        let issue=['min','max'].some(key=>bounds[key]!=null&&bounds[key]!==''&&number(bounds[key])===null)?'The form level bounds are malformed.':level==null?'The form’s relevant level is unavailable.':undefined;
        if(!issue&&level!=null&&(min!==null&&level<min||max!==null&&level>max))return [];
        const matches=effects(item).filter(effect=>effect._id===ref._id),source=matches.length===1?matches[0]:undefined;
        issue??=text(ref.uuid)?'Use an effect on this item for configured forms.':!source?'The exact owned form effect is unavailable.':profileIssue(source);
        if(hasContent(ref.riders))issue='This form has attached documents; manage it in Foundry.';
        let changes:Record<string,unknown>[]=[];
        if(!issue&&source)try{changes=enchantmentApplicationChanges(context,item,context.actor,record(source.system).changes,activity,true);}catch(error){issue=(error as Error).message;}
        return [{id:String(ref._id),label:source&&!record(source.system).isConcealed?text(source.name)??'Unnamed form':'Unavailable form',changes:changes.map(change=>`${String(change.key??'').replace(/^system\./,'')}: ${change.type??'add'} ${change.value??''}`),...(issue?{unavailable:issue}:{})}];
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
    if(existing)return {label,removeIds,enableId:existing.id};
    if(!profile)return {label,removeIds};
    const activity=record(record(record(item.system).activities)[activityId]),source=effects(item).find(effect=>effect._id===profileId)!,payload=structuredClone(source);
    delete payload._id;delete payload.id;delete payload.uuid;delete payload.origin;
    payload.disabled=false;
    payload._stats={compendiumSource:null,duplicateSource:`Actor.${context.actor._id}.Item.${itemId}.ActiveEffect.${profileId}`};
    payload.system={...record(payload.system),origin:{activity:relative(itemId,activityId),profile:profileId},changes:enchantmentApplicationChanges(context,item,context.actor,record(source.system).changes,activity,true)};
    const spellLevel=number(record(item.system).level),scaling=number(record(record(item.flags).dnd5e).scaling);
    payload.flags={...record(payload.flags),dnd5e:{...record(record(payload.flags).dnd5e),...(spellLevel!==null?{spellLevel}:{}),...(scaling!==null?{scaling}:{})}};
    return {label,removeIds,create:payload};
}
