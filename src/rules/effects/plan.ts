import {effectDurationState} from './duration';
import {preparedConditionStatuses} from '../shared/conditions';
import {bindItemPredicate} from './item-predicates';
import {localEffectDependency,ownedItemDependency} from './dependency';
import {normalizedTarget} from '../shared/normalize';
import type { RulesContext } from '../shared/context';
import { itemName, number, record, text } from '../shared/source';
import { initialPredicate } from './predicates';
import { itemEffectState606 } from '../../logic/preparation/item-effect-state';

/** Normalized source, not a mutated Actor or a claim of complete native preparation. */
export interface EffectChange {
    key: string; operation: string; value: unknown; phase: string; priority: number | null;
    conditions: unknown; replacement: string; index: number;
}
export interface EffectEntry {
    id: string; name: string; owner: string; source: Record<string, unknown>;
    item: Record<string, unknown> | null; changes: EffectChange[]; statuses: string[];
    eligibility: 'eligible' | 'excluded' | 'pending'; reason: string; changesIssue?: string;
    condition?:ReturnType<typeof initialPredicate>;
}
export interface EffectPlan { entries: EffectEntry[]; issues: string[] }
export const LEGACY_EFFECT_OPERATIONS: Readonly<Record<number, string>> = {
    0: 'custom', 1: 'multiply', 2: 'add', 3: 'downgrade', 4: 'upgrade', 5: 'override',
};

function normalizedChanges(effect: Record<string, unknown>): { changes: EffectChange[]; changesIssue?: string } {
    const data = record(effect.system), raw = Object.hasOwn(data, 'changes') ? data.changes : effect.changes;
    if (raw === undefined) return { changes: [] };
    if (!Array.isArray(raw)) return { changes: [], changesIssue: 'The effect change list is malformed.' };
    return { changes: raw.map((raw, index) => {
        const change = record(raw), mode = number(change.mode);
        const initiativeShim = change.key === 'flags.dnd5e.initiativeAdv';
        // Native ActiveEffect5e.SHIM_FIELDS changes all three operands for this legacy flag.
        return { key: initiativeShim ? 'system.attributes.init.roll.mode' : normalizedTarget(text(change.key) ?? ''), operation: initiativeShim ? 'add' : text(change.type) ?? (mode === null ? 'add' : LEGACY_EFFECT_OPERATIONS[mode] ?? `custom.${mode}`),
            value: initiativeShim ? 1 : change.value, phase: text(change.phase) ?? 'initial', priority: number(change.priority),
            conditions: change.conditions, replacement: text(change.replacement) ?? '', index };
    }) };
}

function eligibility(entry: EffectEntry, context: RulesContext,cachedCondition?:ReturnType<typeof initialPredicate>): Pick<EffectEntry, 'eligibility' | 'reason'> {
    const effect = entry.source, data = record(effect.system), type = text(effect.type) ?? 'base', item = entry.item;
    const excluded = (reason: string) => ({ eligibility: 'excluded' as const, reason });
    const pending = (reason: string) => ({ eligibility: 'pending' as const, reason });
    if (effect.disabled === true) return excluded('Disabled.');
    if (item) {
        const activities = Object.values(record(record(item.system).activities)).map(record);
        if (text(effect._id) && activities.some(activity => Array.isArray(activity.effects) && activity.effects.some(ref => record(ref)._id === effect._id)))
            return excluded('Activity effect template; applies only when the activity creates an effect.');
        if (effect.transfer === false) return excluded('Not transferred from the item to the character.');
    }
    if (type === 'enchantment') return excluded('Item enchantment; not a direct character effect.');
    if (!['base', 'condition'].includes(type)) return pending('Custom effect type requires its system rules.');
    if (item) {
        const riders = record(record(record(item.flags).dnd5e).riders).effect;
        if (Array.isArray(riders) && riders.includes(effect._id)) return excluded('Rider effect template.');
    }
    if (effect.disabled !== undefined && typeof effect.disabled !== 'boolean') return pending('Disabled state is malformed.');
    if (effect.statuses !== undefined && (!Array.isArray(effect.statuses) || effect.statuses.some(status => typeof status !== 'string')))
        return pending('Status list is malformed.');
    if (item && type === 'base') {
        const dependency=ownedItemDependency(context,item);
        if(dependency?.status==='inactive')return excluded(dependency.reason);
        if(dependency?.status==='unavailable')return pending(dependency.reason);
        const state = itemEffectState606(item);
        if (state.reason) return pending(state.reason);
        if (state.suppressed) return excluded('Item is unequipped or requires attunement.');
    }
    if (context.actor.type === 'group' && item && type === 'base') return excluded('Group actor item effects are suppressed.');
    const duration=effectDurationState(effect);
    if(duration.status==='unavailable')return pending(duration.reason!);
    if(duration.status==='expired')return excluded('Stored event/display effect has expired.');
    // Source isSuppressed/active are not prepared applicability.
    const filter = entry.condition = cachedCondition??initialPredicate(context, data.conditions);
    if (filter.status !== 'ready') return pending('Effect condition requires a prepared rule snapshot.');
    if (!filter.matches) return excluded('Effect condition is false.');
    if (type === 'condition') {
        const immunities = record(record(record(context.actor.system).traits).ci).value;
        if (Array.isArray(immunities) && immunities.includes(data.type)) return excluded('Recorded condition immunity.');
    }
    return { eligibility: 'eligible', reason: 'Eligible from base source; effect-derived suppression and application phases remain separate.' };
}

export function planEffects(context: RulesContext,initialPlan?:EffectPlan): EffectPlan {
    delete context.predicateStatuses;
    // Native effect-level conditions cache their first evaluation. Statuses
    // trigger it during pre-collection; otherwise the first initial change does.
    // Final-only changes must still evaluate against the final phase entry.
    const initialConditions=new Map((initialPlan?.entries??[])
        .filter(entry=>entry.statuses.length||entry.changes.some(change=>change.key&&change.phase==='initial'))
        .map(entry=>[entry.id,entry.condition]));
    const entries: EffectEntry[] = [], issues: string[] = [];
    const hiddenIds = new Set(context.owned.filter(item => record(item.system).identified === false).map(item => item._id));
    const groups = [{ source: context.actor, item: null as Record<string, unknown> | null, owner: 'Character' },
        ...context.owned.map(item => ({ source: item, item, owner: itemName(item) }))];
    for (const [ownerIndex, group] of groups.entries()) {
        if (group.source.effects !== undefined && !Array.isArray(group.source.effects)) { issues.push('An effect collection needs interpretation.'); continue; }
        for (const [index, raw] of (Array.isArray(group.source.effects) ? group.source.effects : []).entries()) {
            const effect = record(raw), data = record(effect.system);
            const origin = text(effect.origin)?.split('.'), position = origin?.indexOf('Item') ?? -1;
            const systemOrigin = text(record(data.origin).item)?.split('.');
            const dependency = localEffectDependency(context, group.item, record(record(effect.flags).dnd5e).dependentOn);
            if (dependency?.status === 'inactive') continue; // Native conceals children of inactive parents.
            const itemDependency=group.item?ownedItemDependency(context,group.item):undefined;
            // Native item enchantments still prepare even when their item is hidden;
            // ordinary transfers and activity use inherit parent suppression.
            if(itemDependency?.status==='inactive'&&(effect.type===undefined||effect.type==='base'))continue;
            if (group.item && hiddenIds.has(group.item._id) || itemDependency?.status==='unavailable' || data.isConcealed || dependency?.status === 'unavailable'
                || position >= 0 && hiddenIds.has(origin?.[position + 1]) || systemOrigin?.some((part, i) => part === 'Item' && hiddenIds.has(systemOrigin[i + 1]))) {
                issues.push('Some effects require additional visibility or dependency context.'); continue;
            }
            const statuses = preparedConditionStatuses(effect);
            const entry: EffectEntry = { id: `effect-${ownerIndex}-${text(effect._id) ?? index}`, name: text(effect.name) ?? 'Unnamed effect',
                owner: group.owner, source: effect, item: group.item, ...normalizedChanges(effect), statuses,
                eligibility: 'pending', reason: '' };
            if(group.item) {
                entry.source={...entry.source,system:{...record(entry.source.system),conditions:bindItemPredicate(context,group.item,data.conditions)}};
                entry.changes=entry.changes.map(change=>({...change,conditions:bindItemPredicate(context,group.item!,change.conditions)}));
                // A transferred template with no application origin is evaluated on its
                // owner. Native forApplication substitution applies to created copies,
                // not a feature's original self effect (for example Aura of Protection).
                if((effect.type===undefined||effect.type==='base')&&effect.transfer!==false&&!effect.origin
                    &&!Object.values(record(data.origin)).some(Boolean)&&!record(record(effect.flags).dnd5e).dependentOn)
                    entry.changes=entry.changes.map(change=>change.replacement==='origin'&&!JSON.stringify(change.value)?.includes('@origin.')?{...change,replacement:''}:change);
            }
            Object.assign(entry, eligibility(entry, context,initialConditions.get(entry.id)));
            entries.push(entry);
        }
    }
    const suppressMagic=()=>{
        const antimagic = entries.filter(entry => entry.statuses.includes('antimagic') && entry.eligibility !== 'excluded');
        for (const entry of entries) if (record(entry.source.system).magical === true && entry.eligibility === 'eligible' && antimagic.length) {
            const known = antimagic.some(candidate => candidate.eligibility === 'eligible' && record(candidate.source.system).magical !== true);
            entry.eligibility = known ? 'excluded' : 'pending';
            entry.reason = known ? 'Suppressed by base-source antimagic.' : 'Antimagic applicability needs further evaluation.';
        }
    };
    suppressMagic();
    // Native Actor5e pre-collects statuses before evaluating ordinary initial changes.
    // Do not resolve circular/hidden/timed status providers by assuming absence.
    const immunity=record(record(record(context.actor.system).traits).ci).value;
    if(!issues.length&&(immunity===undefined||Array.isArray(immunity)&&immunity.every(v=>typeof v==='string'))
        &&!entries.some(entry=>entry.eligibility==='pending'&&(entry.statuses.length||entry.source.type==='condition'||!Array.isArray(entry.source.statuses)&&entry.source.statuses!==undefined))){
        context.predicateStatuses=new Set(entries.filter(entry=>entry.eligibility==='eligible').flatMap(entry=>entry.statuses)
            .filter(status=>!Array.isArray(immunity)||!immunity.includes(status)&&!immunity.includes('ALL')));
        for(const entry of entries)if(entry.eligibility==='pending'&&entry.reason==='Effect condition requires a prepared rule snapshot.')Object.assign(entry,eligibility(entry,context,initialConditions.get(entry.id)));
        suppressMagic();
    }
    return { entries, issues: [...new Set(issues)] };
}
