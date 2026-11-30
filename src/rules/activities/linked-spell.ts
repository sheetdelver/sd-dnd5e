import {spellCastingRefresh} from './spell-cache';
import {activityUnavailable} from './availability';
import {INVENTORY_TYPES} from '../shared/inventory';
import type {RulesContext} from '../shared/context';
import {number, record, text} from '../shared/source';
import {executionBindings} from '../shared/phase-values';
import {boundFormula} from './formulas';
import {deterministicFormula606 as formula} from '../../logic/preparation/deterministic-formula';

export interface LinkedSpell {
    linked: boolean;
    item?: Record<string, unknown>;
    activity?: Record<string, unknown>;
    activityId?: string;
    level?: number;
    levels?: number[];
    reason?: string;
}

/** Native6.1.2 SpellData.linkedActivity / CastActivity.cachedSpell.
 * Resolve an existing owned cache by identity, never by the spell's name or a
 * second source lookup. This does not create a cache or perform native use hooks.
 */
export function linkedSpell(context: RulesContext, spell: Record<string, unknown>): LinkedSpell {
    const flag = record(record(spell.flags).dnd5e).cachedFor;
    if (flag == null || flag === '') return {linked: false};
    const missing = (reason: string): LinkedSpell => ({linked: true, reason});
    const match = typeof flag === 'string' ? /^\.Item\.([A-Za-z0-9_-]+)\.Activity\.([A-Za-z0-9_-]+)$/.exec(flag) : null;
    if (spell.type !== 'spell' || !match) return missing('The linked spell needs an exact owned Cast activity reference.');
    const items = context.owned.filter(item => item._id === match[1]);
    if (items.length !== 1 || record(items[0].system).identified === false) return missing('The linked spell’s source item is missing, ambiguous or concealed.');
    const item = items[0], data = record(item.system), activity = record(record(data.activities)[match[2]]);
    if (item.type === 'spell' || activity.type !== 'cast') return missing('The linked source is not a Cast activity.');
    const unavailable = activityUnavailable(context, item, match[2]);
    if (unavailable) return missing(unavailable);
    const sourceUuid = text(record(activity.spell).uuid);
    const cachedUuid = text(record(spell._stats).compendiumSource) ?? text(record(record(spell.flags).dnd5e).sourceId);
    const caches = context.owned.filter(other => record(record(other.flags).dnd5e).cachedFor === flag && other.type === 'spell');
    if (!sourceUuid || sourceUuid !== cachedUuid || caches.length !== 1) return missing('The cached spell no longer uniquely matches its Cast activity. Refresh the linked spell in Foundry.');
    try {
        if (spellCastingRefresh(activity, spell).needed) return missing('Item casting settings changed. Refresh spell from the granting item’s Actions.');
    } catch (cause) { return missing((cause as Error).message); }
    if (context.itemIssues?.[String(item._id)]?.length) return missing('The linked source item has unresolved effects.');
    if (data.attunement === 'required' && data.attuned !== true || context.conditions?.statuses.has('antimagic')) return missing('The linked source’s magic is unavailable: check attunement and antimagic.');
    if (INVENTORY_TYPES.has(String(item.type)) && (!Array.isArray(data.properties) || !data.properties.includes('mgc'))) return missing('The linked source is not marked as a magical item.');
    const base = number(record(spell.system).level), requested = number(record(activity.spell).level);
    if (base === null || !Number.isInteger(base) || base < 0 || base > 9 || requested !== null && (!Number.isInteger(requested) || requested < 0 || requested > 9)) return missing('The linked spell’s casting level is invalid.');
    const level = Math.max(base, requested ?? base);
    const result: LinkedSpell = {linked: true, item, activity, activityId: match[2], level};
    const scaling = record(record(activity.consumption).scaling);
    // Native6.1.2 ActivityUsageDialog._prepareScalingContext: max is the
    // number of selectable levels starting at the configured casting level.
    // These choices use the granting item's resources, not actor slot pools.
    if (base > 0 && scaling.allowed === true) {
        const bindings = executionBindings(context);
        bindings['item.level'] = level;
        if (number(data.levels) !== null) bindings['item.levels'] = Number(data.levels);
        const uses = formula(record(data.uses).max ?? '', bindings);
        if (uses !== null) bindings['item.uses.max'] = uses;
        const raw = scaling.max;
        const expression = raw == null || raw === '' ? '9' : typeof raw === 'number' ? String(raw)
            : typeof raw === 'string' ? boundFormula(raw, bindings, context.expressions) : null;
        const count = expression === null ? null : formula(expression, {});
        if (count === null || !Number.isSafeInteger(count) || count < 1) return missing('The granting item’s maximum casting level is unresolved. Check its Cast activity scaling limit.');
        result.levels = Array.from({length: Math.min(10 - level, count)}, (_, index) => level + index);
    }
    return result;
}
