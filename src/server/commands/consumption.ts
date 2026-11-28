import { randomUUID } from 'node:crypto';
import { SdkError } from '@sheet-delver/sdk';
import type { ModuleServerRequest } from '@sheet-delver/sdk/server';
import { resolveRulesContext } from '../../logic/rules-context';
import { catalogOptions } from '../../rules/shared/options';
import { prepareCharacterContext } from '../../rules/evaluate';
import { planConsumption, type ConsumptionPlan } from '../../rules/activities/consumption';
import { record } from '../../rules/shared/source';
import { characterFingerprint, ownedCharacter, documentChangesDriver } from './document-changes';
import { CommandJournal, commandJournal, type CommandPlan, type CommandRecord, type Json } from './journal';

function settings(req: ModuleServerRequest) {
    const rules = resolveRulesContext(req.runtime.world?.snapshot());
    if (rules.status !== 'supported') throw new SdkError('not_ready', 'World rules are unavailable');
    return rules;
}
function consumption(plan: Readonly<CommandPlan>): ConsumptionPlan {
    const intent = record(plan.intent);
    if (intent.kind !== 'consumption' || !Array.isArray(intent.changes) || !Array.isArray(intent.deletions) || !Array.isArray(intent.issues)) throw new SdkError('conflict', 'This is not a resource-spending review');
    return intent as unknown as ConsumptionPlan;
}
export class ConsumptionCommands {
    constructor(private journal: CommandJournal = commandJournal) {}
    async review(req: ModuleServerRequest, actorId: string, itemId: string, activityId: string, slot: string,weaponChoice = '') {
        const rules = settings(req), actor = await ownedCharacter(req, actorId);
        req.runtime.world!.assertRevision(rules.identity!.contextRevision);
        const prepared = prepareCharacterContext(actor, catalogOptions(rules));
        const preview = planConsumption(prepared.context, prepared.sourceContext, itemId, activityId, slot, prepared.actorIssues,weaponChoice);
        if (preview.issues.length || !preview.changes.length && !preview.deletions?.length) return { operationId: null, actorId, phase: preview.issues.length ? 'unavailable' : 'no-cost', preview, completed: [] as string[] };
        const targets = [...new Set(preview.changes.map(change => change.itemId))];
        const plan: CommandPlan = { intent: { kind: 'consumption', ...preview } as unknown as Json, fingerprints: { source: characterFingerprint(actor) }, steps: [
            ...targets.map((target, i) => ({ id: `spend-${i}`, kind: target ? 'item' : 'actor', summary: target ?? actorId })),
            ...(preview.deletions ?? []).map((row, i) => ({ id: `delete-${i}`, kind: 'delete-item', summary: row.itemId })),
        ] };
        return this.view(await this.journal.review(req, actorId, randomUUID(), plan));
    }
    async execute(req: ModuleServerRequest, actorId: string, operationId: string) {
        return this.view(await this.journal.executeReviewed(req, actorId, operationId, plan => documentChangesDriver(req, actorId, plan, consumption(plan), () => { settings(req); })));
    }
    async status(req: ModuleServerRequest, actorId: string, operationId: string) {
        await ownedCharacter(req, actorId);
        const row = await this.journal.inspect(req, actorId, operationId);
        if (!row) throw new SdkError('not_found', 'Resource-spending review not found');
        return this.view(row);
    }
    private view(row: CommandRecord) {
        return { operationId: row.scope.operation, actorId: row.scope.actor, phase: row.phase, preview: consumption(row.plan), completed: row.steps.filter(step => step.state === 'confirmed').map(step => step.summary), ...(row.reason ? { reason: row.reason } : {}) };
    }
}
export const consumptionCommands = new ConsumptionCommands();
