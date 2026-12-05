import type { ConsumptionPlan } from '../activities/consumption';

/** UI confirmation policy only; the server journal remains write authority. */
export function simpleSlotCast(plan: ConsumptionPlan): boolean {
    if (plan.issues.length || plan.rolls.length || plan.deletions?.length || plan.effectChanges?.length || plan.effectDeletions?.length || plan.activityDeletions?.length || plan.changes.length !== 1) return false;
    const change = plan.changes[0];
    return change.itemId === null && /^(spell[1-9]|pact)$/.test(plan.slot)
        && change.path === `system.spells.${plan.slot}.value`
        && typeof change.before === 'number' && Number.isSafeInteger(change.before) && change.before > 0
        && change.after === change.before - 1;
}
