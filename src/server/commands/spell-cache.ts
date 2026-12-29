import {SdkError} from '@sheet-delver/sdk';
import type {ModuleServerRequest} from '@sheet-delver/sdk/server';
import {callerItemSource} from '../content/catalog';
import {resolveRulesContext} from '../../logic/rules-context';
import {catalogOptions} from '../../rules/shared/options';
import {prepareCharacterContext} from '../../rules/evaluate';
import {createSpellCache, spellCacheChoice, CAST_ENCHANTMENT_ID, spellCastingRefresh, castingChangesMatch} from '../../rules/activities/spell-cache';
import {record, text} from '../../rules/shared/source';
import {ownedCharacter, characterFingerprint} from './document-changes';
import {CommandJournal, commandJournal, type CommandRecord, type CommandReceipt} from './journal';

function containsSource(actual: unknown, expected: unknown, depth = 0): boolean {
    if (depth > 48) return false;
    if (Array.isArray(expected)) return Array.isArray(actual) && actual.length === expected.length && expected.every((value, index) => containsSource(actual[index], value, depth + 1));
    if (expected && typeof expected === 'object') return !!actual && typeof actual === 'object' && !Array.isArray(actual)
        && Object.entries(expected).every(([key, value]) => value === undefined || Object.hasOwn(actual, key) && containsSource(record(actual)[key], value, depth + 1));
    return actual === expected;
}

export class SpellCacheCommands {
    constructor(private journal: CommandJournal = commandJournal) {}
    async load(req: ModuleServerRequest, actorId: string, operationId: string, itemId: string, activityId: string, action: 'load' | 'refresh' | 'replace' = 'load') {
        const actor = await ownedCharacter(req, actorId), old = await this.journal.inspect(req, actorId, operationId);
        if (old) return this.view(old);
        const rules = resolveRulesContext(req.runtime.world?.snapshot());
        if (rules.status !== 'supported') throw new SdkError('not_ready', 'World rules are unavailable');
        const prepared = prepareCharacterContext(actor, catalogOptions(rules)), item = prepared.context.owned.find(item => item._id === itemId);
        const choice = item && spellCacheChoice(prepared.context, item, activityId);
        if (!item || !choice || choice.unavailable) throw new SdkError('validation', choice?.unavailable ?? 'The exact owned Cast activity is unavailable');
        const activity = record(record(record(item.system).activities)[activityId]);
        const uuid = text(record(activity.spell).uuid)!;
        if (action === 'replace' && !choice.replacement) throw new SdkError('validation', 'The granting item no longer needs a source-spell replacement.');
        if (choice.replacement && action !== 'replace') throw new SdkError('validation', 'The source spell changed. Choose Replace spell to replace the old copy.');
        if (action === 'refresh' && !choice.cached) throw new SdkError('validation', 'Add the linked spell before refreshing casting settings.');
        if (action === 'load' && choice.needsRefresh) throw new SdkError('validation', 'Item casting settings changed. Choose Refresh spell.');
        const cache = choice.cached ? prepared.context.owned.find(candidate => candidate.type === 'spell'
            && record(record(candidate.flags).dnd5e).cachedFor === `.Item.${itemId}.Activity.${activityId}`)! : null;
        const refresh = action === 'refresh' && cache ? spellCastingRefresh(activity, cache) : null;
        // Existing exact cache is reused without a privileged or unnecessary source read.
        const source = choice.cached ? null : await callerItemSource(req.runtime, uuid);
        let payload: Record<string, unknown> | null = null;
        try { if (source) payload = createSpellCache(actorId, item, activityId, source.source); }
        catch (cause) { throw new SdkError('validation', (cause as Error).message); }
        const sourceHash = source ? characterFingerprint(source.source) : null;
        const replacement = action === 'replace' ? choice.replacement : undefined;
        const expectedActor = {...structuredClone(actor), items: structuredClone(Array.isArray(actor.items) ? actor.items : [])};
        const reviewed = await this.journal.review(req, actorId, operationId, {intent: {kind: 'spell-cache', replacement: !!replacement, message: replacement ? `${replacement.label} was replaced by ${String(payload!.name)} in Spells. No resources spent.` : refresh?.needed ? 'Spell casting settings refreshed. Existing spell content and resources are unchanged.' : choice.cached ? 'The linked spell is already available in Spells.' : `${String(payload!.name)} is available in Spells. No resources spent.`},
            fingerprints: {source: characterFingerprint(actor)}, steps: [{id: 'load', kind: refresh?.needed ? 'update-effect' : choice.cached ? 'noop' : 'create-item', summary: choice.label},
                ...(replacement ? [{id: 'remove-old', kind: 'delete-item', summary: replacement.label}] : [])]});
        if (reviewed.phase !== 'reviewed') return this.view(reviewed);
        const matches = (row: unknown) => {
            const candidate = record(row);
            const identity = candidate.type === 'spell' && record(record(candidate.flags).dnd5e).cachedFor === `.Item.${itemId}.Activity.${activityId}`
                && (record(candidate._stats).compendiumSource ?? record(record(candidate.flags).dnd5e).sourceId) === uuid;
            if (!identity || !payload) return identity;
            // Replacement must not discard the old copy on a receipt that only
            // has the expected name/identity but lost the spell's actual content.
            if (replacement && !containsSource(candidate.system, payload.system)) return false;
            const actual = (Array.isArray(candidate.effects) ? candidate.effects : []).map(record).find(effect => effect._id === CAST_ENCHANTMENT_ID);
            const expected = (payload.effects as Record<string, unknown>[]).find(effect => effect._id === CAST_ENCHANTMENT_ID)!;
            const changes = record(actual?.system).changes;
            return candidate.name === payload.name && record(candidate.system).sourceItem === record(payload.system).sourceItem
                && Array.isArray(changes) && (record(expected.system).changes as Record<string, unknown>[]).every((change, index) =>
                    Object.entries(change).every(([key, value]) => record(changes[index])[key] === value));
        };
        return this.view(await this.journal.executeReviewed(req, actorId, operationId, plan => ({
            revalidate: async () => {
                req.runtime.world!.assertRevision(rules.identity!.contextRevision);
                if (characterFingerprint(await ownedCharacter(req, actorId)) !== (replacement ? characterFingerprint(expectedActor) : plan.fingerprints.source)) return 'Character changed; inspect the spell copies before trying again.';
                if (source && characterFingerprint((await callerItemSource(req.runtime, uuid)).source) !== sourceHash) return 'Source spell changed; load it again.';
                return null;
            },
            dispatch: async (step): Promise<CommandReceipt> => {
                if (step.id === 'remove-old' && replacement) {
                    await req.runtime.documents.items.delete({type: 'Actor', id: actorId}, replacement.id);
                    expectedActor.items = expectedActor.items.filter(item => item._id !== replacement.id);
                    return {ids: [`Actor.${actorId}.Item.${replacement.id}`]};
                }
                if (refresh?.needed) {
                    const effect = await req.runtime.documents.effects.update({type: `Actor.${actorId}.Item`, id: refresh.cacheId}, refresh.effectId,
                        {'system.changes': refresh.changes});
                    return {ids: [`Actor.${actorId}.Item.${refresh.cacheId}.ActiveEffect.${refresh.effectId}`],
                        details: {matches: effect._id === refresh.effectId && castingChangesMatch(record(effect.system).changes, refresh.changes)}};
                }
                if (!payload) return {ids: [`Actor.${actorId}`], details: {existing: true}};
                const row = await req.runtime.documents.items.create({type: 'Actor', id: actorId}, payload), id = text(row._id);
                if (!id || Array.isArray(actor.items) && actor.items.some(item => record(item)._id === id)) throw new SdkError('not_ready', 'New linked spell acknowledgement unavailable');
                if (replacement) expectedActor.items.push(structuredClone(row));
                return {ids: [`Actor.${actorId}.Item.${id}`], details: {itemId: id, matches: matches(row)}};
            },
            confirm: async (step, receipt) => {
                const current = await ownedCharacter(req, actorId), rows = Array.isArray(current.items) ? current.items.filter(matches) : [];
                if (replacement && characterFingerprint(current) !== characterFingerprint(expectedActor)) return false;
                if (step.id === 'remove-old' && replacement) return rows.length === 1 && Array.isArray(current.items) && !current.items.some(item => item._id === replacement.id);
                if (refresh?.needed) {
                    const effects = rows.length === 1 && rows[0]._id === refresh.cacheId && Array.isArray(rows[0].effects) ? rows[0].effects.map(record) : [];
                    const effect = effects.find((candidate: Record<string, unknown>) => candidate._id === refresh.effectId);
                    return record(receipt.details).matches === true && !!effect && castingChangesMatch(record(effect.system).changes, refresh.changes);
                }
                if (!payload) return rows.length === 1;
                return record(receipt.details).matches === true && rows.length === 1 && rows[0]._id === record(receipt.details).itemId;
            },
        })));
    }
    async status(req: ModuleServerRequest, actorId: string, operationId: string) {
        await ownedCharacter(req, actorId);
        const row = await this.journal.inspect(req, actorId, operationId);
        if (!row) throw new SdkError('not_found', 'Linked spell operation not found');
        return this.view(row);
    }
    private view(row: CommandRecord) {
        const intent = record(row.plan.intent);
        if (intent.kind !== 'spell-cache') throw new SdkError('conflict', 'Not a linked spell operation');
        return {actorId: row.scope.actor, operationId: row.scope.operation, phase: row.phase, message: row.phase === 'confirmed' ? intent.message
            : intent.replacement && ['partial', 'uncertain'].includes(row.phase) ? 'Replacement could not be fully confirmed. Inspect the old and new spell copies in Foundry before clearing this operation; do not add another copy.'
                : row.reason ?? 'Check linked spell operation status.'};
    }
}
export const spellCacheCommands = new SpellCacheCommands();
