import {effectDurationState} from './duration';
import type {RulesContext} from '../shared/context';
import {record, text} from '../shared/source';
import {itemPredicate} from './item-predicates';

export type LocalEffectDependency = {status:'active'|'inactive'|'unavailable'; reason:string};

/** Stored reverse edges matter even when the parent's dependents list is empty.
 * This detects known children; it does not claim access to Foundry's registry. */
export function hasStoredEffectDependents(context: RulesContext, item: Record<string,unknown>, effectId: string): boolean {
    const uuid = `Actor.${context.actor._id}.Item.${item._id}.ActiveEffect.${effectId}`;
    for (const owner of [context.actor, ...context.owned]) {
        const documents = [owner, ...(Array.isArray(owner.effects) ? owner.effects : []),
            ...Object.values(record(record(owner.system).activities))].map(record);
        for (const document of documents) {
            const dependency = text(record(record(document.flags).dnd5e).dependentOn);
            if (dependency === uuid || owner === item && (dependency === effectId || dependency === `.ActiveEffect.${effectId}`)) return true;
        }
    }
    return false;
}
/** Native6.1.2 ActiveEffect5e.dependentOrigin/isSuppressed. Resolve an existing
 * permanent enchantment on the same owned item; never manufacture rider copies.
 * Actor effects have no dependentOrigin for calculation. Their stored dependency
 * flags still govern lifecycle cleanup, independently of this eligibility check. */
export function localEffectDependency(context: RulesContext, item: Record<string, unknown> | null, dependent: unknown): LocalEffectDependency | undefined {
    if (!item) return;
    if (dependent == null || dependent === '') return;
    const unavailable = (reason: string): LocalEffectDependency => ({status:'unavailable', reason});
    const inactive = (reason: string): LocalEffectDependency => ({status:'inactive', reason});
    if (typeof dependent !== 'string') return unavailable('The granting effect identity is malformed.');
    if (item.effects !== undefined && !Array.isArray(item.effects)) return unavailable('The granting effect collection is malformed.');
    const matches = (Array.isArray(item.effects) ? item.effects : []).map(record).filter(effect=>effect._id === dependent);
    // Native Collection.get returns no suppression parent for a missing ID or
    // an external lifecycle UUID. Do not resolve that UUID as a visibility rule.
    if (!matches.length) return;
    if (matches.length !== 1) return unavailable('The granting effect is ambiguous.');
    const effect=matches[0], data=record(effect.system), flags=record(record(effect.flags).dnd5e), duration=effectDurationState(effect);
    if (data.isConcealed || record(item.system).identified === false) return unavailable('The granting effect requires additional visibility context.');
    if (effect.type !== 'enchantment' || flags.dependentOn) return unavailable('The granting effect needs additional dependency rules.');
    if (effect.disabled === true || effect.transfer === false) return inactive('The granting enchantment is inactive.');
    if (effect.disabled !== undefined && typeof effect.disabled !== 'boolean' || effect.transfer !== undefined && typeof effect.transfer !== 'boolean') return unavailable('The granting enchantment state is malformed.');
    if(duration.status==='unavailable')return unavailable(duration.reason!);
    if(duration.status==='expired')return inactive('The granting enchantment has expired.');
    const activities=Object.values(record(record(item.system).activities)).map(record);
    if (activities.some(activity=>Array.isArray(activity.effects)&&activity.effects.some(ref=>record(ref)._id===dependent))) return inactive('The granting enchantment is still an activity template.');
    if (data.magical !== false) {
        if (context.conditions?.statuses.has('antimagic')) return inactive('The granting enchantment is suppressed by antimagic.');
        // Initial preparation precedes condition resolution. Stored antimagic
        // is not proof of either active or expired suppression.
        if (!context.conditions && [context.actor,...context.owned].some(document=>(Array.isArray(document.effects)?document.effects:[]).some(raw=>Array.isArray(record(raw).statuses)&&(record(raw).statuses as unknown[]).includes('antimagic')))) return unavailable('The granting enchantment needs antimagic applicability context.');
    }
    const predicate=itemPredicate(context,item,data.conditions);
    if (predicate.status !== 'ready') return unavailable('The granting enchantment’s condition is unresolved.');
    if (!predicate.matches) return inactive('The granting enchantment’s condition is false.');
    return {status:'active',reason:'Exact active enchantment with qualified expiry on this item.'};
}

/** Native Item5e.dependentOrigin/isHidden. Only an exact expiry-qualified enchantment
 * on another item of this character is qualified here. Concentration, nested
 * grants, transformations and external actor references need their own context. */
export function ownedItemDependency(context:RulesContext,item:Record<string,unknown>):LocalEffectDependency|undefined{
    const reference=record(record(item.flags).dnd5e).dependentOn;
    if(reference==null||reference==='')return;
    const unavailable=(reason:string):LocalEffectDependency=>({status:'unavailable',reason});
    const match=typeof reference==='string'?/^Actor\.([A-Za-z0-9_-]+)\.Item\.([A-Za-z0-9_-]+)\.ActiveEffect\.([A-Za-z0-9_-]+)$/.exec(reference):null;
    if(!match||match[1]!==context.actor._id)return unavailable('The granting item needs an exact parent enchantment on this character.');
    const owners=context.owned.filter(candidate=>candidate._id===match[2]);
    if(owners.length!==1)return unavailable('The granting item parent is missing or ambiguous.');
    if(record(record(owners[0].flags).dnd5e).dependentOn)return unavailable('Nested item grants need additional dependency context.');
    return localEffectDependency(context,owners[0],match[3]);
}
