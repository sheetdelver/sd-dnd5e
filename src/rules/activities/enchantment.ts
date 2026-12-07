import {activityRelevantLevel} from './relevant-level';
import {CONDITION_STATUS_LABELS_606} from '../../logic/native/6.0.6/condition-identities';
import {activityLevelContext} from './activity-level';
import {enchantmentApplicationChanges} from '../effects/application';
import {ownedEffectRemoval} from '../shared/rest-expiry';
import {effectApplicationDurationIssue,effectApplicationDurationSummary} from '../effects/duration';
import {activityUnavailable} from './availability';
import type {RulesContext} from '../shared/context';
import {itemName, number, record, text} from '../shared/source';
import {enchantmentRiders} from './enchantment-riders';

export type EnchantmentSources = ReadonlyMap<string,{effect?:Record<string,unknown>;unavailable?:string}>;
function profileEffect(item:Record<string,unknown>,ref:Record<string,unknown>,sources:EnchantmentSources){
    const uuid=text(ref.uuid);
    return uuid?sources.get(uuid)?.effect:effects(item).find(effect=>effect._id===ref._id);
}
export interface EnchantmentChoice {
    targetType?:string;
    sourcePreview?:boolean; sourceToken?:string;
    itemId: string; activityId: string; label: string;
    levels?: {value:string;label:string}[]; selectedLevel?:string;
    profiles: {id: string; label: string; changes: string[]; unavailable?: string}[];
    targets: {id: string; type?:string; eligible?:boolean; label: string; unavailable?: string; profiles: {id:string; label:string; changes:string[]; unavailable?:string}[]; applied: {id: string; profileId: string; label: string; unavailable?: string; removalSummary?:string}[]}[];
    unavailable?: string;
}
const physical = new Set(['weapon', 'equipment', 'consumable', 'tool', 'loot', 'container']);
const enchantable = new Set([...physical, 'spell', 'feat']);
const list = (value: unknown): string[] => Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
const effects = (item: Record<string, unknown>) => (Array.isArray(item.effects) ? item.effects : []).map(record);
const nonempty = (value: unknown) => Array.isArray(value)?value.length>0:Object.values(record(value)).some(value => Array.isArray(value) ? value.length > 0 : !!value);
const origin = (context: RulesContext, itemId: string, activityId: string) => `Actor.${context.actor._id}.Item.${itemId}.Activity.${activityId}`;
function changeSummary(raw: unknown): string {
    const change = record(raw), key = String(change.key ?? ''), operation = String(change.type ?? 'add');
    const labels: Record<string, string> = {'system.armor.magicalBonus': 'Armor Class bonus', 'system.magicalBonus': 'Magic bonus', 'system.properties': 'Item properties',
        'system.uses.max': 'Maximum uses', 'system.weight.value': 'Weight', 'system.price.value': 'Price', 'activities[attack].attack.abilities': 'Available attack abilities',
        'activities[attack].attack.bonus': 'Attack bonus', 'activities[save].save.dc.formula': 'Save DC', 'name': 'Item name'};
    const label = labels[key] ?? key.replace(/^system\./, '').replace(/^activities\[([^\]]+)\]\./, '$1 ').replace(/\./g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2');
    const value = change.value === 'mgc' ? 'Magical' : String(change.value ?? '');
    return `${label}: ${operation === 'override' ? 'set to' : operation} ${value}`;
}

function permanentIssue(effect: Record<string, unknown>,removal=false): string | undefined {
    const data = record(effect.system), flags = record(record(effect.flags).dnd5e);
    if (effect.type !== 'enchantment' || data.isConcealed) return 'A visible native enchantment profile is required.';
    const durationIssue=effectApplicationDurationIssue(effect,removal);if(durationIssue)return durationIssue;
    if (flags.dependentOn || !removal&&nonempty(flags.dependents)) return 'This enchantment has dependent documents; manage it in Foundry.';
    if (!Array.isArray(data.changes)) return 'The native enchantment changes are unavailable.';
}

/** Native EnchantActivity restrictions and BaseActivityData profile level gates.
 * Application is deliberately separate from use/resource spending, as native chat application is. */
export function enchantmentChoice(context: RulesContext, item: Record<string, unknown>, activityId: string, requestedLevel='',sources:EnchantmentSources=new Map()): EnchantmentChoice | undefined {
    if(record(record(record(item.system).activities)[activityId]).type!=='enchant')return;
    const selected=activityLevelContext(context,item,requestedLevel,activityId);
    const choice=baseEnchantmentChoice(selected.context,selected.item,activityId,sources);
    return choice?{...choice,...(selected.levels.length>1?{levels:selected.levels.map(level=>({value:String(level),label:`Level ${level}`})),selectedLevel:selected.selected}:{})}:undefined;
}
function baseEnchantmentChoice(context: RulesContext, item: Record<string, unknown>, activityId: string,sources:EnchantmentSources=new Map()): EnchantmentChoice | undefined {
    const data = record(item.system), activity = record(record(data.activities)[activityId]), itemId = text(item._id);
    if (!itemId || activity.type !== 'enchant' || data.identified === false) return;
    const relevant=activityRelevantLevel(context,item,activity),level=relevant.level;
    const refs = Array.isArray(activity.effects) ? activity.effects.map(record) : [];
    const profiles = refs.flatMap(ref => {
        const id = text(ref._id), bounds = record(ref.level), min = number(bounds.min), max = number(bounds.max);
        if (!id || level !== null && (min !== null && level < min || max !== null && level > max)) return [];
        const effect = profileEffect(item,ref,sources);
        let riderIssue:string|undefined;
        if(effect)try{enchantmentRiders(item,effect,ref);}catch(error){riderIssue=(error as Error).message;}
        const unavailable = text(ref.uuid)&&!effect ? sources.get(String(ref.uuid))?.unavailable??'Load the linked profile preview to review this enchantment.' : !effect ? 'The owned effect profile is missing.'
            : level === null ? 'The profile’s class or character level is unresolved.'
                : riderIssue ?? permanentIssue(effect);
        return [{id, label: effect && !record(effect.system).isConcealed ? text(effect.name) ?? 'Enchantment' : 'Unavailable profile',
            changes: !unavailable ? (record(effect!.system).changes as unknown[]).map(changeSummary) : [],
            ...(unavailable ? {unavailable} : {})}];
    });
    const restrictions = record(activity.restrictions), self = record(activity.enchant).self === true;
    const targets = context.owned.filter(target => enchantable.has(String(target.type)) && record(target.system).identified !== false && (!self || target._id === itemId)).flatMap(target => {
        const id = text(target._id); if (!id) return [];
        const system = record(target.system), properties = list(system.properties), categories = list(restrictions.categories), required = list(restrictions.properties);
        const applied = effects(target).filter(effect => effect.type === 'enchantment' && effect.transfer === true && record(record(effect.system).origin).activity === origin(context, itemId, activityId)).flatMap(effect => {
            const effectId = text(effect._id), profileId = text(record(record(effect.flags).dnd5e).enchantmentProfile);
            const removal=effectId?ownedEffectRemoval(context.actor,`Actor.${context.actor._id}.Item.${id}.ActiveEffect.${effectId}`):undefined;
            const removalIssue = permanentIssue(effect,true) ?? removal?.exclusions[0]
                ?? (removal&&removal.order.length>64?'The removal exceeds the supported transaction size.':undefined);
            return effectId && profileId ? [{id: effectId, profileId, label: record(effect.system).isConcealed ? 'Unavailable enchantment' : text(effect.name) ?? 'Enchantment',
                ...(removalIssue ? {unavailable: removalIssue} : removal&&removal.order.length>1
                    ? {removalSummary:`Removing it also removes ${removal.order.length-1} attached effects, activities or items.`}: {})}] : [];
        });
        const restrictionIssue = !restrictions.allowMagical && physical.has(String(target.type)) && properties.includes('mgc') ? 'This activity requires a nonmagical item.'
                : restrictions.type && target.type !== restrictions.type ? 'This item has the wrong type.'
                    : restrictions.type && categories.length && !categories.includes(String(record(system.type).value)) ? 'This item has the wrong category.'
                        : restrictions.type && required.length && !required.some(p => properties.includes(p)) ? 'This item lacks a required property.' : undefined;
        const unavailable = context.itemIssues?.[id]?.length ? 'This item has unresolved enchantment calculations.' : restrictionIssue;
        const applications=profiles.map(profile=>{
            try {
                if(profile.unavailable)return {...profile,changes:[]};
                const changes=enchantmentApplicationChanges(context,item,target,record(profileEffect(item,refs.find(ref=>ref._id===profile.id)!,sources)!.system).changes,activity);
                const riders=enchantmentRiders(item,profileEffect(item,refs.find(ref=>ref._id===profile.id)!,sources)!,refs.find(ref=>ref._id===profile.id)!);
                return {id:profile.id,label:profile.label,changes:[...changes.map(changeSummary),...effectApplicationDurationSummary(profileEffect(item,refs.find(ref=>ref._id===profile.id)!,sources)!),
                    ...(riders.items.length?[`Grants ${riders.items.length} attached item${riders.items.length===1?'':'s'}`]:[]),
                    ...riders.activities.map(row=>`Grants activity: ${text(row.data.name)??row.sourceId}`),
                    ...riders.effects.map(row=>{
                        const statuses=Array.isArray(row.data.statuses)?row.data.statuses.map(status=>CONDITION_STATUS_LABELS_606[String(status)]??String(status)):[];
                        return `${row.template?'Activity effect':'Grants effect'}: ${text(row.data.name)??row.sourceId}${statuses.length?` · ${statuses.join(', ')}`:''}`;
                    })]};
            } catch(error) { return {id:profile.id,label:profile.label,changes:[],unavailable:(error as Error).message}; }
        });
        return [{id, type:String(target.type), eligible:!restrictionIssue, label: itemName(target), applied, profiles:applications, ...(unavailable ? {unavailable} : {})}];
    });
    const duration = record(activity.duration), itemDuration = record(data.duration);
    const unavailable = activityUnavailable(context, item, activityId) ?? (context.itemIssues?.[itemId]?.length ? 'The granting item has unresolved effects.'
        : relevant.reason ? relevant.reason
            : duration.concentration || (!duration.override && itemDuration.concentration) || list(data.properties).includes('concentration') ? 'Concentration-linked enchantments must be applied in Foundry.'
                : [duration, ...(item.type === 'spell' && !duration.override ? [itemDuration] : [])].some(d => text(d.units) && !['inst', 'perm'].includes(String(d.units))) ? 'This activity has a duration; apply it in Foundry until duration tracking is supported.' : undefined);
    return {...(text(restrictions.type)?{targetType:String(restrictions.type)}:{}),...(refs.some(ref=>text(ref.uuid))?{sourcePreview:true}:{}),itemId, activityId, label: text(activity.name) ?? itemName(item), profiles, targets, ...(unavailable ? {unavailable} : {})};
}

export function enchantmentPlan(context: RulesContext, itemId: string, activityId: string, targetId: string, profileId: string, action: 'apply' | 'remove',requestedLevel='',sources:EnchantmentSources=new Map()) {
    let item=context.owned.find(item => item._id === itemId);
    if(action==='remove'&&requestedLevel)throw Error('Casting level does not apply to removal.');
    if(item&&action==='apply')({context,item}=activityLevelContext(context,item,requestedLevel,activityId));
    const choice = item && baseEnchantmentChoice(context, item, activityId,sources);
    const target = choice?.targets.find(target => target.id === targetId);
    if (!item || !choice || !target) throw Error('Choose an owned enchantment activity and item target.');
    const existing = target.applied.filter(effect => effect.profileId === profileId);
    if (action === 'remove') {
        if (existing.length !== 1 || existing[0].unavailable) throw Error(existing[0]?.unavailable ?? 'One exact applied enchantment is required.');
        const removals=ownedEffectRemoval(context.actor,`Actor.${context.actor._id}.Item.${targetId}.ActiveEffect.${existing[0].id}`);
        if(removals.exclusions.length||removals.order.length>64)throw Error(removals.exclusions[0]??'The removal exceeds the supported transaction size.');
        return {action, targetId, effectId: existing[0].id, removals,
            label: `Remove ${existing[0].label} from ${target.label}${removals.order.length>1?` and ${removals.order.length-1} attached documents`:''}`};
    }
    const profile = target.profiles.find(profile => profile.id === profileId);
    if (choice.unavailable || target.unavailable || !profile || profile.unavailable) throw Error(choice.unavailable ?? target.unavailable ?? profile?.unavailable ?? 'Choose an available profile.');
    if (target.applied.length) throw Error('Remove the existing enchantment from this activity before applying another.');
    const activity=record(record(record(item.system).activities)[activityId]);
    const source = profileEffect(item,(activity.effects as unknown[]).map(record).find(ref=>ref._id===profileId)!,sources)!;
    const riders=enchantmentRiders(item,source,(activity.effects as unknown[]).map(record).find(ref=>ref._id===profileId)!);
    const payload = structuredClone(source);
    delete payload._id; delete payload.id; delete payload.uuid; delete payload.origin;
    payload.disabled = false; payload.transfer = true;
    payload.flags = {...record(payload.flags), dnd5e: {...record(record(payload.flags).dnd5e), enchantmentProfile: profileId}};
    payload.system = {...record(payload.system), changes:enchantmentApplicationChanges(context,item,context.owned.find(target=>target._id===targetId)!,record(payload.system).changes,activity), origin: {activity: origin(context, itemId, activityId), profile: profileId}};
    return {action, targetId, payload, riders, label: `Apply ${profile.label} to ${target.label}`};
}


/** Presentation only: retain applied effects for removal even if eligibility changed. */
export function enchantmentTargetChoices(choice:EnchantmentChoice) {
    return choice.targets.filter(target=>target.applied.length||target.eligible!==false&&(!choice.targetType||target.type===choice.targetType));
}
