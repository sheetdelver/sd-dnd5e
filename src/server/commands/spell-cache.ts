import {SdkError} from '@sheet-delver/sdk';
import type {ModuleServerRequest} from '@sheet-delver/sdk/server';
import {callerItemSource} from '../content/catalog';
import {resolveRulesContext} from '../../logic/rules-context';
import {catalogOptions} from '../../rules/shared/options';
import {prepareCharacterContext} from '../../rules/evaluate';
import {createSpellCache, spellCacheChoice, CAST_ENCHANTMENT_ID} from '../../rules/activities/spell-cache';
import {record, text} from '../../rules/shared/source';
import {ownedCharacter, characterFingerprint} from './document-changes';
import {CommandJournal, commandJournal, type CommandRecord, type CommandReceipt} from './journal';

export class SpellCacheCommands {
    constructor(private journal: CommandJournal = commandJournal) {}
    async load(req: ModuleServerRequest, actorId: string, operationId: string, itemId: string, activityId: string) {
        const actor = await ownedCharacter(req, actorId), old = await this.journal.inspect(req, actorId, operationId);
        if (old) return this.view(old);
        const rules = resolveRulesContext(req.runtime.world?.snapshot());
        if (rules.status !== 'supported') throw new SdkError('not_ready', 'World rules are unavailable');
        const prepared = prepareCharacterContext(actor, catalogOptions(rules)), item = prepared.context.owned.find(item => item._id === itemId);
        const choice = item && spellCacheChoice(prepared.context, item, activityId);
        if (!item || !choice || choice.unavailable) throw new SdkError('validation', choice?.unavailable ?? 'The exact owned Cast activity is unavailable');
        const uuid = text(record(record(record(record(item.system).activities)[activityId]).spell).uuid)!;
        // Existing exact cache is reused without a privileged or unnecessary source read.
        const source = choice.cached ? null : await callerItemSource(req.runtime, uuid);
        let payload: Record<string, unknown> | null = null;
        try { if (source) payload = createSpellCache(actorId, item, activityId, source.source); }
        catch (cause) { throw new SdkError('validation', (cause as Error).message); }
        const sourceHash = source ? characterFingerprint(source.source) : null;
        const reviewed = await this.journal.review(req, actorId, operationId, {intent: {kind: 'spell-cache', message: choice.cached ? 'The linked spell is already available in Spells.' : `${String(payload!.name)} is available in Spells. No resources spent.`},
            fingerprints: {source: characterFingerprint(actor)}, steps: [{id: 'load', kind: choice.cached ? 'noop' : 'create-item', summary: choice.label}]});
        if (reviewed.phase !== 'reviewed') return this.view(reviewed);
        const matches = (row: unknown) => {
            const candidate = record(row);
            const identity = candidate.type === 'spell' && record(record(candidate.flags).dnd5e).cachedFor === `.Item.${itemId}.Activity.${activityId}`
                && (record(candidate._stats).compendiumSource ?? record(record(candidate.flags).dnd5e).sourceId) === uuid;
            if (!identity || !payload) return identity;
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
                if (characterFingerprint(await ownedCharacter(req, actorId)) !== plan.fingerprints.source) return 'Character changed; load the spell again.';
                if (source && characterFingerprint((await callerItemSource(req.runtime, uuid)).source) !== sourceHash) return 'Source spell changed; load it again.';
                return null;
            },
            dispatch: async (): Promise<CommandReceipt> => {
                if (!payload) return {ids: [`Actor.${actorId}`], details: {existing: true}};
                const row = await req.runtime.documents.items.create({type: 'Actor', id: actorId}, payload), id = text(row._id);
                if (!id || Array.isArray(actor.items) && actor.items.some(item => record(item)._id === id)) throw new SdkError('not_ready', 'New linked spell acknowledgement unavailable');
                return {ids: [`Actor.${actorId}.Item.${id}`], details: {itemId: id, matches: matches(row)}};
            },
            confirm: async (_step, receipt) => {
                const current = await ownedCharacter(req, actorId), rows = Array.isArray(current.items) ? current.items.filter(matches) : [];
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
        return {actorId: row.scope.actor, operationId: row.scope.operation, phase: row.phase, message: row.phase === 'confirmed' ? intent.message : row.reason ?? 'Check linked spell operation status.'};
    }
}
export const spellCacheCommands = new SpellCacheCommands();
