import { randomUUID } from 'node:crypto';
import { SdkError } from '@sheet-delver/sdk';
import type { ModuleServerRequest } from '@sheet-delver/sdk/server';
import { resolveRulesContext } from '../../logic/rules-context';
import { catalogOptions } from '../../rules/shared/options';
import { planRecovery, type RecoveryPlan } from '../../rules/shared/recovery';
import { record } from '../../rules/shared/source';
import { characterFingerprint as fingerprint, ownedCharacter as owned, documentChangesDriver } from './document-changes';
import { CommandJournal, commandJournal, type CommandPlan, type CommandRecord, type Json } from './journal';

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
            return documentChangesDriver(req, actorId, plan, preview, () => { settings(req); });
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
