import type {RulesContext} from '../shared/context';
import {record, text} from '../shared/source';

// Native6.1.2 CastActivity.ENCHANTMENT_ID = staticID("dnd5espellchanges").
export const CAST_ENCHANTMENT_ID = 'dnd5espellchanges'.slice(0, 16);
const safeId = (value: unknown): value is string => typeof value === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(value);
export interface SpellCacheChoice {itemId: string; activityId: string; label: string; cached: boolean; needsRefresh?: boolean; replacement?: {id:string;label:string}; unavailable?: string}

/** Replacing an owned cache is distinct from updating its casting settings.
 * Stored incoming/outgoing dependencies need their own cleanup, never a blind
 * delete of a spell that still grants something to this character. */
function replacementIssue(context: RulesContext, cache: Record<string, unknown>): string | undefined {
    if (!safeId(cache._id) || record(cache.system).identified === false) return 'The old spell copy cannot be safely identified.';
    const root = `Actor.${context.actor._id}.Item.${cache._id}`;
    const documents = [context.actor, ...context.owned].flatMap(document => [document,
        ...(Array.isArray(document.effects) ? document.effects.map(record) : []),
        ...Object.values(record(record(document.system).activities)).map(record)]);
    const inside = [cache, ...(Array.isArray(cache.effects) ? cache.effects.map(record) : []), ...Object.values(record(record(cache.system).activities)).map(record)];
    const pointsInside = (value: unknown) => typeof value === 'string' && (value === root || value.startsWith(`${root}.`) || value === `.Item.${cache._id}` || value.startsWith(`.Item.${cache._id}.`));
    if (inside.some(document => {
        const flags = record(record(document.flags).dnd5e);
        return !!flags.dependentOn || flags.dependents !== undefined && (!Array.isArray(flags.dependents) || flags.dependents.length > 0);
    }) || documents.some(document => pointsInside(record(record(document.flags).dnd5e).dependentOn)
        || pointsInside(document.origin) || pointsInside(record(record(document.system).origin).activity)
        || (Array.isArray(record(record(document.flags).dnd5e).dependents) && (record(record(document.flags).dnd5e).dependents as unknown[]).some(ref=>pointsInside(record(ref).uuid)))))
        return 'The old spell has stored dependencies. Remove its linked effects in Foundry before replacing it.';
}

/** Source resolution stays server-owned. This descriptor contains only owned IDs. */
export function spellCacheChoice(context: RulesContext, item: Record<string, unknown>, activityId: string): SpellCacheChoice | undefined {
    const activity = record(record(record(item.system).activities)[activityId]);
    if (activity.type !== 'cast' || item.type === 'spell' || record(item.system).identified === false || !safeId(item._id) || !safeId(activityId)) return;
    const link = `.Item.${item._id}.Activity.${activityId}`;
    const caches = context.owned.filter(candidate => record(record(candidate.flags).dnd5e).cachedFor === link);
    const uuid = text(record(activity.spell).uuid);
    const sourceOf = (candidate: Record<string, unknown>) => text(record(candidate._stats).compendiumSource) ?? text(record(record(candidate.flags).dnd5e).sourceId);
    const cached = caches.length === 1 && caches[0].type === 'spell' && !!uuid && sourceOf(caches[0]) === uuid;
    const replacement = caches.length === 1 && caches[0].type === 'spell' && !!uuid && !!sourceOf(caches[0]) && sourceOf(caches[0]) !== uuid
        ? {id: String(caches[0]._id), label: text(caches[0].name) ?? 'Old spell'} : undefined;
    const replacementProblem = replacement ? replacementIssue(context, caches[0]) : undefined;
    let needsRefresh = false, refreshProblem: string | undefined;
    if (cached) {
        try { needsRefresh = spellCastingRefresh(activity, caches[0]).needed; }
        catch (cause) { refreshProblem = (cause as Error).message; }
    }
    return {itemId: item._id, activityId, label: text(activity.name) ?? text(item.name) ?? 'Linked spell', cached, needsRefresh, ...(replacement ? {replacement} : {}),
        ...(!uuid ? {unavailable: 'Choose a source spell on the Cast activity in Foundry.'} : caches.length > 1 || caches.length === 1 && !cached && !replacement
            ? {unavailable: 'The stored linked spell is duplicated or has an unknown source. Resolve the existing copy before loading another.'} : replacementProblem ? {unavailable: replacementProblem} : context.itemIssues?.[item._id]?.length
                ? {unavailable: 'The granting item has unresolved effects.'} : refreshProblem ? {unavailable: refreshProblem} : {})};
}

/** Native6.1.2 CastActivity.getSpellChanges; shared by creation and refresh. */
export function spellCastingChanges(activity: Record<string, unknown>): Record<string, unknown>[] {
    const spell = record(activity.spell);
    const changes: Record<string, unknown>[] = [{key: 'system.method', type: 'override', value: 'spell'}];
    for (const field of ['activation', 'duration', 'range', 'target']) {
        const value = record(activity[field]);
        if (value.override !== true) continue;
        const copy = structuredClone(value); delete copy.override;
        changes.push({key: `system.${field}`, type: 'override', value: JSON.stringify(copy)});
        if (field === 'duration') changes.push({key: 'system.properties', type: copy.concentration ? 'add' : 'subtract', value: 'concentration'});
    }
    if (text(spell.ability)) changes.push({key: 'system.ability', type: 'override', value: spell.ability});
    const properties = spell.properties ?? ['vocal', 'somatic', 'material'];
    if (!Array.isArray(properties) || properties.some(property => typeof property !== 'string')) throw Error('The linked spell component overrides are malformed.');
    for (const property of properties) changes.push({key: 'system.properties', type: 'add', value: `-${property}`});
    const challenge = record(spell.challenge);
    if (challenge.override && text(challenge.attack)) changes.push(
        {key: 'activities[attack].attack.bonus', type: 'override', value: challenge.attack},
        {key: 'activities[attack].attack.flat', type: 'override', value: true},
        {key: 'activities[summon].flat.attack', type: 'override', value: challenge.attack});
    if (challenge.override && text(challenge.save)) changes.push(
        {key: 'activities[save].save.dc.calculation', type: 'override', value: ''},
        {key: 'activities[save].save.dc.formula', type: 'override', value: challenge.save},
        {key: 'activities[summon].flat.save', type: 'override', value: challenge.save});
    return changes;
}

/** Only the native casting adjustment is refreshed, never the spell's content,
 * resources, other enchantments or enabled state. The source UUID is checked by
 * spellCacheChoice before callers can offer or execute a refresh. */
export function spellCastingRefresh(activity: Record<string, unknown>, cache: Record<string, unknown>) {
    const effects = (Array.isArray(cache.effects) ? cache.effects : []).map(record)
        .filter(effect => effect._id === CAST_ENCHANTMENT_ID);
    if (effects.length !== 1 || effects[0].type !== 'enchantment') {
        throw Error('The linked casting adjustment is missing or ambiguous. Recreate the linked spell in Foundry.');
    }
    const changes = spellCastingChanges(activity);
    return {cacheId: String(cache._id), effectId: CAST_ENCHANTMENT_ID, changes,
        needed: !castingChangesMatch(record(effects[0].system).changes, changes)};
}

export function castingChangesMatch(actual: unknown, expected: Record<string, unknown>[]): boolean {
    return Array.isArray(actual) && actual.length === expected.length && expected.every((change, index) =>
        ['key', 'type', 'value'].every(key => record(actual[index])[key] === change[key]));
}

/** Native CastActivity.getCachedSpellData/getSpellChanges. No I/O or source mutation. */
export function createSpellCache(actorId: string, item: Record<string, unknown>, activityId: string, source: Record<string, unknown>) {
    if (!safeId(actorId) || !safeId(item._id) || !safeId(activityId)) throw Error('Exact character, item and activity identities are required.');
    const data = record(item.system), activity = record(record(data.activities)[activityId]), spell = record(activity.spell), uuid = text(spell.uuid);
    if (item.type === 'spell' || activity.type !== 'cast' || !uuid || !text(data.identifier)) throw Error('The Cast activity needs a source spell and a source item identifier.');
    if (source.type !== 'spell' || record(source.system).identified === false) throw Error('The referenced source must be a readable spell.');
    if (record(record(source.flags).dnd5e).cachedFor || record(record(source.flags).dnd5e).dependentOn) throw Error('A linked or dependent spell cannot be used as the source of another cache.');
    const changes = spellCastingChanges(activity);
    const copy = structuredClone(source);
    delete copy._id; delete copy.id; delete copy.uuid; delete copy.folder; delete copy.ownership;
    copy.system = {...record(copy.system), sourceItem: `${item.type}:${data.identifier}`};
    copy.flags = {...record(copy.flags), dnd5e: {...record(record(copy.flags).dnd5e), cachedFor: `.Item.${item._id}.Activity.${activityId}`}};
    copy._stats = {...record(copy._stats), compendiumSource: uuid};
    if (copy.effects !== undefined && !Array.isArray(copy.effects)) throw Error('The source spell effects are malformed.');
    const effects = (Array.isArray(copy.effects) ? copy.effects : []).map(record);
    if (effects.some(effect => effect._id === CAST_ENCHANTMENT_ID)) throw Error('The source already contains a linked casting enchantment.');
    copy.effects = [...effects, {_id: CAST_ENCHANTMENT_ID, type: 'enchantment', name: 'Linked spell adjustments', img: 'systems/dnd5e/icons/svg/activity/cast.svg', transfer: true,
        system: {changes, origin: {activity: `Actor.${actorId}.Item.${item._id}.Activity.${activityId}`}}}];
    return copy;
}
