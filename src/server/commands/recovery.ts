import { createHash, randomUUID } from 'node:crypto';
import { SdkError } from '@sheet-delver/sdk';
import type { ModuleServerRequest } from '@sheet-delver/sdk/server';
import { resolveRulesContext } from '../../logic/rules-context';
import { catalogOptions } from '../../rules/shared/options';
import { planRecovery, type RecoveryPlan } from '../../rules/shared/recovery';
import { pathValue, record } from '../../rules/shared/source';
import { setProjectedValue } from '../../rules/effects/project';
import { CommandJournal, commandJournal, type CommandPlan, type CommandRecord, type Json } from './journal';

function fingerprint(actor: unknown): string {
    const json = JSON.stringify(actor, (key, value) => key === '_stats' ? undefined : value && typeof value === 'object' && !Array.isArray(value)
        ? Object.fromEntries(Object.keys(value).sort().map(k => [k, value[k]])) : value);
    if (!json || json.length > 8 * 1024 * 1024) throw new SdkError('not_ready', 'Character source exceeds recovery bounds');
    return createHash('sha256').update(json).digest('hex');
}
async function owned(req: ModuleServerRequest, actorId: string) {
    if (!/^[\w-]{1,128}$/.test(actorId)) throw new SdkError('validation', 'Exact character identity required');
    const actor = await req.runtime.documents.get('Actor', actorId, { minOwnership: 'owner' });
    if (!actor || actor._id !== actorId || actor.type !== 'character') throw new SdkError('permission_denied', 'Current character ownership required');
    return actor;
}
function settings(req: ModuleServerRequest) {
    const rules = resolveRulesContext(req.runtime.world?.snapshot());
    if (rules.status !== 'supported') throw new SdkError('not_ready', 'World rules are unavailable');
    const allow = rules.settings['dnd5e.allowRests'];
    if (!req.getAccessContext().isGM && (!allow || allow.status === 'unavailable' || allow.value !== true)) throw new SdkError('permission_denied', 'Player rests are disabled or their setting is unavailable');
    return rules;
}
function recovery(plan: Readonly<CommandPlan>): RecoveryPlan {
    const intent = record(plan.intent);
    if (intent.kind !== 'rest' || !['short', 'long'].includes(String(intent.type)) || typeof intent.newDay !== 'boolean' || !Array.isArray(intent.changes) || !Array.isArray(intent.exclusions)) throw new SdkError('conflict', 'This is not a rest review');
    return intent as unknown as RecoveryPlan;
}
export class RecoveryCommands {
    constructor(private journal: CommandJournal = commandJournal) {}
    async review(req: ModuleServerRequest, actorId: string, type: 'short' | 'long', newDay: boolean) {
        if (!['short', 'long'].includes(type) || typeof newDay !== 'boolean') throw new SdkError('validation', 'Choose a short or long rest and whether a day passed');
        const rules = settings(req), actor = await owned(req, actorId);
        req.runtime.world!.assertRevision(rules.identity!.contextRevision);
        const preview = planRecovery(actor, catalogOptions(rules), type, newDay);
        if (!preview.changes.length) return { operationId: null, actorId, phase: 'nothing-to-recover', preview, completed: [] as string[] };
        const targets = [...new Set(preview.changes.map(change => change.itemId))];
        const plan: CommandPlan = { intent: { kind: 'rest', ...preview } as unknown as Json, fingerprints: { source: fingerprint(actor) },
            steps: targets.map((target, i) => ({ id: `recovery-${i}`, kind: target ? 'item' : 'actor', summary: target ?? actorId })) };
        return this.view(await this.journal.review(req, actorId, randomUUID(), plan));
    }
    async execute(req: ModuleServerRequest, actorId: string, operationId: string) {
        return this.view(await this.journal.executeReviewed(req, actorId, operationId, plan => {
            const preview = recovery(plan);
            let expected: Record<string, unknown> | null = null;
            const changes = (step: { kind: string; summary: string }) => preview.changes.filter(change => change.itemId === (step.kind === 'item' ? step.summary : null));
            return {
                revalidate: async () => {
                    settings(req);
                    const actor = await owned(req, actorId);
                    if (fingerprint(actor) !== (expected ? fingerprint(expected) : plan.fingerprints.source)) return 'Character changed; review recovery again';
                    expected ??= structuredClone(actor);
                    return null;
                },
                dispatch: async step => {
                    const rows = changes(step), patch = Object.fromEntries(rows.map(change => [change.path, change.after]));
                    const receipt = step.kind === 'item'
                        ? await req.runtime.documents.items.update({ type: 'Actor', id: actorId }, step.summary, patch)
                        : await req.runtime.documents.patch('Actor', actorId, patch);
                    if (receipt._id !== (step.kind === 'item' ? step.summary : actorId)) throw new SdkError('not_ready', 'Exact recovery acknowledgement unavailable');
                    return { ids: [step.kind === 'item' ? `Actor.${actorId}.Item.${step.summary}` : `Actor.${actorId}`], details: { matches: rows.every(change => pathValue(receipt, change.path) === change.after) } };
                },
                confirm: async (step, receipt) => {
                    if (record(receipt.details).matches !== true || !expected) return false;
                    const target = step.kind === 'item' ? (Array.isArray(expected.items) ? expected.items.map(record).find(item => item._id === step.summary) : null) : expected;
                    if (!target) return false;
                    for (const change of changes(step)) setProjectedValue(target, change.path, change.after);
                    return fingerprint(await owned(req, actorId)) === fingerprint(expected);
                },
            };
        }));
    }
    async status(req: ModuleServerRequest, actorId: string, operationId: string) {
        await owned(req, actorId);
        const row = await this.journal.inspect(req, actorId, operationId);
        if (!row) throw new SdkError('not_found', 'Rest review not found');
        return this.view(row);
    }
    private view(row: CommandRecord) {
        return { operationId: row.scope.operation, actorId: row.scope.actor, phase: row.phase, preview: recovery(row.plan),
            completed: row.steps.filter(step => step.state === 'confirmed').map(step => step.summary), ...(row.reason ? { reason: row.reason } : {}) };
    }
}
export const recoveryCommands = new RecoveryCommands();
