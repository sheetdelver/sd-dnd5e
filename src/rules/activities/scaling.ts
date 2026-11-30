import type {RulesContext} from '../shared/context';
import {executionBindings} from '../shared/phase-values';
import {number, pathValue, record} from '../shared/source';
import {boundFormula} from './formulas';
import {deterministicFormula606 as formula} from '../../logic/preparation/deterministic-formula';

/** Native6.1.2 Scaling: formulas stringify to increase + 1, not increase. */
export function scalingBindings(increase: number) {
    return {scaling: increase + 1, 'scaling.value': increase + 1, 'scaling.increase': increase};
}

/** Native6.1.2 SpellData.scalingIncrease / CharacterData.cantripLevel.
 * Cantrip roll data scales with total character level, independently of the
 * selected resource-cost increase. NPC and unknown character levels stay unknown.
 */
export function formulaScaling(context: RulesContext, item: Record<string, unknown>, increase: number): number | null {
    if (item.type !== 'spell' || number(record(item.system).level) !== 0) return increase;
    return context.actor.type === 'character' && context.level !== null
        ? Math.floor((context.level + 1) / 6) : null;
}

/** Deterministic activity-limit context. Unknown/runtime references stay unresolved. */
export function activityScalingMaximum(context: RulesContext, item: Record<string, unknown>, raw: unknown, level?: number): number | null {
    if (raw == null || raw === '') return Infinity;
    const bindings = executionBindings(context), data = record(item.system);
    for (const path of ['level', 'levels', 'quantity', 'uses.spent']) {
        const value = number(pathValue(data, path));
        if (value !== null) bindings[`item.${path}`] = value;
    }
    if (level !== undefined) bindings['item.level'] = level;
    const maximum = formula(record(data.uses).max ?? '', bindings);
    if (maximum !== null) bindings['item.uses.max'] = maximum;
    const expression = typeof raw === 'number' ? String(raw) : typeof raw === 'string' ? boundFormula(raw, bindings, context.expressions) : null;
    return expression === null ? null : formula(expression, {});
}

export interface ActivityScaling {values: number[]; initialValue?: number; note?: string; unavailable?: string}
/** Resource-strength choices for ordinary non-spell activities. Spell levels
 * and cantrip scaling have their own rules. The shared formula engine supports
 * at most100 increase steps; do not silently expand its computational bounds. */
export function activityScaling(context: RulesContext, item: Record<string, unknown>, activity: Record<string, unknown>): ActivityScaling | undefined {
    if (item.type === 'spell' || activity.type === 'cast') return;
    return scalingAmounts(context,item,activity);
}

/** Cantrips may opt into configurable resource amounts while their roll data
 * retains automatic character-level scaling. Linked cantrips use the grant's
 * choices and owning-item limit, just like native ActivityUsageDialog. */
export function resourceScaling(context: RulesContext, item: Record<string, unknown>, activity: Record<string, unknown>, grant?: {item?:Record<string,unknown>;activity?:Record<string,unknown>;level?:number}): ActivityScaling | undefined {
    if (item.type !== 'spell' || number(record(item.system).level) !== 0) return activityScaling(context,item,activity);
    const owner=grant?.item??item, definition=grant?.activity??activity;
    const result=scalingAmounts(context,owner,{...definition,type:activity.type},grant?.level);
    if(result?.values.length)result.initialValue=Math.min(result.values.at(-1)!,Math.max(1,(grant?.level??0)+1));
    return result;
}

function scalingAmounts(context:RulesContext,item:Record<string,unknown>,activity:Record<string,unknown>,level?:number):ActivityScaling|undefined{
    const scale = record(record(activity.consumption).scaling);
    if(scale.allowed!==true)return;
    if (!['attack', 'damage', 'heal', 'save', 'check', 'utility'].includes(String(activity.type))) return {values: [], unavailable: 'Scaling this activity type needs manual resolution.'};
    const maximum = activityScalingMaximum(context, item, scale.max,level);
    if (maximum === null || maximum < 1) return {values: [], unavailable: 'This activity’s scaling limit is unresolved or its resource pool is empty.'};
    const limit = Math.min(101, Math.floor(maximum));
    return {values: Array.from({length: limit}, (_, index) => index + 1),
        ...(maximum > 101 ? {note: 'Amounts above 101 require manual resolution.'} : {})};
}
