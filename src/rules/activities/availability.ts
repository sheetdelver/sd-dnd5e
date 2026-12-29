import {fixedSpellLevel} from '../shared/fixed-spell-level';
import {activityRelevantLevel} from './relevant-level';
import type {RulesContext} from '../shared/context';
import {number, record, text} from '../shared/source';
import {localEffectDependency,ownedItemDependency} from '../effects/dependency';

const isObject = (value: unknown) => value !== null && typeof value === 'object' && !Array.isArray(value);
function malformedConsumptionTarget(value: unknown): boolean {
    if (!isObject(value)) return true;
    const target = record(value);
    return ['type', 'target'].some(key => target[key] !== undefined && typeof target[key] !== 'string')
        || target.value !== undefined && !['string', 'number'].includes(typeof target.value);
}

/** Stored rider membership identifies templates, not independent actions.
 * Active copies live on their receiving item with a different activity identity. */
export function isActivityTemplate(item:Record<string,unknown>,activityId:string):boolean {
    const flags=record(record(item.flags).dnd5e),riders=record(flags.riders).activity;
    if(Array.isArray(riders)&&riders.includes(activityId))return true;
    const effects=Array.isArray(item.effects)?item.effects:[];
    if(effects.some(effect=>{const ids=record(record(record(effect).system).rider).activities;return Array.isArray(ids)&&ids.includes(activityId);}))return true;
    return Object.values(record(record(item.system).activities)).some(activity=>{
        const refs=record(activity).effects;
        return Array.isArray(refs)&&refs.some(ref=>{const ids=record(record(ref).riders).activity;return Array.isArray(ids)&&ids.includes(activityId);});
    });
}

/** Native6.1.2 ActivityMixin.isHidden / dependentOrigin and BaseActivityData.isRider.
 * A copied rider is an ordinary owned activity tied to its exact parent effect;
 * the template remaining on the granting item cannot be used independently. */
export function activityUnavailable(context: RulesContext, item: Record<string, unknown>, activityId: string, seen = new Set<string>()): string | undefined {
    if (seen.has(activityId) || seen.size >= 64) return 'The activity chain is cyclic or too long.';
    seen.add(activityId);
    const data = record(item.system), activity = record(record(data.activities)[activityId]);
    if (!text(activity.type)) return 'The exact activity is missing.';
    // Undefined fields can use native schema defaults. Explicitly malformed
    // objects must not erase visibility gates or resource costs via record().
    for(const field of ['activation','duration','range','target','visibility','consumption']) {
        if(activity[field]!==undefined&&!isObject(activity[field]))return `The activity's ${field} data is malformed; repair it in Foundry.`;
    }
    const consumption = record(activity.consumption);
    if (consumption.targets !== undefined && (!Array.isArray(consumption.targets) || consumption.targets.some(malformedConsumptionTarget))
        || consumption.spellSlot !== undefined && typeof consumption.spellSlot !== 'boolean')
        return 'The activity’s consumption data is malformed; repair it in Foundry.';

    if (data.identified === false) return 'This activity belongs to an unidentified item.';
    const itemDependency=ownedItemDependency(context,item);
    if(itemDependency&&itemDependency.status!=='active')return itemDependency.reason;
    if (isActivityTemplate(item,activityId)) return 'This is an attached-activity template; use its copy on the enchanted item.';
    const dependency = localEffectDependency(context, item, record(record(activity.flags).dnd5e).dependentOn);
    if (dependency && dependency.status !== 'active') return dependency.reason;
    const visibility = record(activity.visibility);
    if (visibility.requireAttunement && data.attuned !== true) return 'This activity requires attunement.';
    if (visibility.requireIdentification && data.identified === false) return 'This activity requires identification.';
    if (visibility.requireMagic || activity.type === 'cast') {
        if (context.conditions?.statuses.has('antimagic') || data.attunement === 'required' && data.attuned !== true)
            return 'This activity’s magic is unavailable: check attunement and antimagic.';
        if (['weapon', 'equipment', 'consumable', 'tool', 'loot', 'container'].includes(String(item.type)) && (!Array.isArray(data.properties) || !data.properties.includes('mgc')))
            return 'This activity requires a magical item.';
    }
    const fixed=fixedSpellLevel(item);
    if(fixed?.reason)return fixed.reason;
    const bounds = record(visibility.level), min = number(bounds.min), max = number(bounds.max);

    const relevant=activityRelevantLevel(context,item,activity),level=relevant.level;
    if(relevant.reason)return relevant.reason;
    if ((min !== null || max !== null) && (level == null || min !== null && level < min || max !== null && level > max)) return 'This activity is unavailable at the current class, character or spell level.';
    if (activity.type === 'forward') return activityUnavailable(context, item, text(record(activity.activity).id) ?? '', seen);
}


/** Presentation state for effect-granted activities. Unknown is not active.
 * Native roll eligibility remains owned by activityUnavailable. */
export function activityDependencyState(context:RulesContext,item:Record<string,unknown>,activityId:string,seen=new Set<string>()):ReturnType<typeof localEffectDependency> {
    if(seen.has(activityId)||seen.size>=64)return {status:'unavailable',reason:'The activity chain cannot be resolved.'};
    seen.add(activityId);
    const owner=ownedItemDependency(context,item);
    if(owner&&owner.status!=='active')return owner;
    const activity=record(record(record(item.system).activities)[activityId]);
    const reference=record(record(activity.flags).dnd5e).dependentOn;
    if(reference){
        const state=localEffectDependency(context,item,reference);
        if(!state)return {status:'unavailable',reason:'The granting effect is not present on this item.'};
        if(state.status!=='active')return state;
    }
    if(activity.type==='forward')return activityDependencyState(context,item,text(record(activity.activity).id)??'',seen);
    return {status:'active',reason:'No inactive or unresolved granting effect.'};
}
