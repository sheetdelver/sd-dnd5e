import type { ConsumptionPlan } from '../activities/consumption';

/** UI confirmation policy only; the server journal remains write authority. */
export function simpleSlotCast(plan: ConsumptionPlan): boolean {
    if (plan.issues.length || plan.rolls.length || plan.deletions?.length || plan.effectChanges?.length || plan.effectDeletions?.length || plan.activityDeletions?.length || plan.changes.length !== 1) return false;
    const change = plan.changes[0];
    return change.itemId === null && /^system\.spells\.(spell[1-9]|pact)\.value$/.test(change.path)
        && typeof change.before === 'number' && Number.isSafeInteger(change.before) && change.before > 0
        && change.after === change.before - 1;
}

/** A configured single use, including a granting feat's counter, is as direct
 * as a single slot. Destruction, multiple costs and random costs still review. */
export function simpleLimitedUse(plan: ConsumptionPlan): boolean {
    if (plan.issues.length || plan.rolls.length || plan.deletions?.length || plan.effectChanges?.length || plan.effectDeletions?.length || plan.activityDeletions?.length || plan.changes.length !== 1) return false;
    const change = plan.changes[0], before = change.before ?? 0;
    return typeof change.itemId === 'string' && /^system\.(?:activities\.[A-Za-z0-9_-]+\.)?uses\.spent$/.test(change.path)
        && typeof before === 'number' && Number.isSafeInteger(before) && before >= 0
        && change.after === before + 1;
}

export const simpleSpellConsumption = (plan: ConsumptionPlan): boolean => simpleSlotCast(plan) || simpleLimitedUse(plan);

/** Compact optional damage controls when no additional roll choices are needed. */
export function additionalDamageUse(plan?:Pick<ConsumptionPlan,'followThrough'>){
    const rows=plan?.followThrough?.rolls;
    if(!rows?.length||plan?.followThrough?.application)return;
    if(rows.every(row=>row.choiceGroup==='additional-damage'&&row.formula&&!row.repeatable
        &&[...(row.formula.choices?[row.formula.choices]:[]),...(row.formula.contexts?.fields??[])].every(field=>Object.hasOwn(row.options,field.key))))return rows;
}
