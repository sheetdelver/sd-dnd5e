import type {RulesContext} from '../shared/context';
import {number, record, text} from '../shared/source';
import {itemPredicate} from '../effects/item-predicates';

/** Native6.1.2 ActivityMixin.isHidden / dependentOrigin and BaseActivityData.isRider.
 * A copied rider is an ordinary owned activity tied to its exact parent effect;
 * the template remaining on the granting item cannot be used independently. */
export function activityUnavailable(context: RulesContext, item: Record<string, unknown>, activityId: string, seen = new Set<string>()): string | undefined {
    if (seen.has(activityId) || seen.size >= 64) return 'The activity chain is cyclic or too long.';
    seen.add(activityId);
    const data = record(item.system), activity = record(record(data.activities)[activityId]);
    if (!text(activity.type)) return 'The exact activity is missing.';
    const flags = record(record(item.flags).dnd5e), riders = record(flags.riders).activity;
    if (data.identified === false) return 'This activity belongs to an unidentified item.';
    if (Array.isArray(riders) && riders.includes(activityId)) return 'This is an attached-activity template; use its copy on the enchanted item.';
    const dependency = text(record(record(activity.flags).dnd5e).dependentOn);
    if (dependency) {
        const effects = Array.isArray(item.effects) ? item.effects.map(record).filter(effect => effect._id === dependency) : [];
        if (effects.length !== 1) return 'The effect granting this activity is missing or ambiguous.';
        const effect = effects[0], system = record(effect.system), duration = record(effect.duration);
        if (effect.disabled || effect.transfer === false || system.isConcealed) return 'The effect granting this activity is inactive.';
        if (['value', 'seconds', 'rounds', 'turns'].some(key => duration[key] != null) || record(record(effect.flags).dnd5e).isTemporary)
            return 'The granting effect needs duration context.';
        if (system.magical !== false && effect.type === 'enchantment' && context.conditions?.statuses.has('antimagic')) return 'The granting enchantment is suppressed by antimagic.';
        const condition = itemPredicate(context, item, system.conditions);
        if (condition.status !== 'ready' || !condition.matches) return 'The granting effect’s conditions are inactive or unresolved.';
    }
    const visibility = record(activity.visibility);
    if (visibility.requireAttunement && data.attuned !== true) return 'This activity requires attunement.';
    if (visibility.requireIdentification && data.identified === false) return 'This activity requires identification.';
    if (visibility.requireMagic || activity.type === 'cast') {
        if (context.conditions?.statuses.has('antimagic') || data.attunement === 'required' && data.attuned !== true)
            return 'This activity’s magic is unavailable: check attunement and antimagic.';
        if (['weapon', 'equipment', 'consumable', 'tool', 'loot', 'container'].includes(String(item.type)) && (!Array.isArray(data.properties) || !data.properties.includes('mgc')))
            return 'This activity requires a magical item.';
    }
    const bounds = record(visibility.level), min = number(bounds.min), max = number(bounds.max);

    const identifier = text(visibility.identifier), spellLevel = number(data.level);
    const level = item.type === 'spell' && spellLevel !== null && spellLevel > 0 ? spellLevel
        : identifier ? context.bindings[`classes.${identifier}.levels`] : context.level;
    if ((min !== null || max !== null) && (level == null || min !== null && level < min || max !== null && level > max)) return 'This activity is unavailable at the current class, character or spell level.';
    if (activity.type === 'forward') return activityUnavailable(context, item, text(record(activity.activity).id) ?? '', seen);
}
