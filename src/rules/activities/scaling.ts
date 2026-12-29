import {activityFormulaBindings} from './context';
import {fixedSpellLevel} from '../shared/fixed-spell-level';
import {executionLevel} from '../shared/level';
import {itemFormulaContext} from '../shared/item-proficiency';
import {executionExpressions} from '../shared/phase-values';
import type {RulesContext} from '../shared/context';
import {executionBindings} from '../shared/phase-values';
import {number, record} from '../shared/source';
import {boundFormula} from './formulas';
import {deterministicFormula606 as formula} from '../../logic/preparation/deterministic-formula';
import {preparedResourceBindings} from '../shared/resources';

/** Native6.1.2 Scaling: formulas stringify to increase + 1, not increase. */
export function scalingBindings(increase: number) {
    return {scaling: increase + 1, 'scaling.value': increase + 1, 'scaling.increase': increase};
}

/** Native6.1.2 SpellData.scalingIncrease / CharacterData.cantripLevel.
 * Roll-data references are separate from explicit damage/cost scaling steps.
 * Linked leveled spells prefer the configured Cast delta; cantrips use character
 * level. Full source/copy eligibility remains in linkedSpell, outside this
 * low-level lookup (which also participates in resource-limit preparation).
 */
export function formulaScaling(context: RulesContext, item: Record<string, unknown>, increase: number): number | null {
    if (item.type !== 'spell') return increase;
    const base=number(record(item.system).level);
    if (base === 0) {
        const level=executionLevel(context);
        return context.actor.type === 'character' && level !== null
            ? Math.floor((level + 1) / 6) : null;
    }
    const flag=record(record(item.flags).dnd5e).cachedFor;
    if (flag == null || flag === '') return increase;
    const match=typeof flag==='string'?/^\.Item\.([A-Za-z0-9_-]+)\.Activity\.([A-Za-z0-9_-]+)$/.exec(flag):null;
    const sources=match?context.owned.filter(source=>source._id===match[1]):[];
    if (base===null || sources.length!==1) return null;
    const activity=record(record(record(sources[0].system).activities)[match![2]]);
    if (activity.type!=='cast') return null;
    const configured=number(record(activity.spell).level);
    return configured!==null && configured>base ? configured-base : increase;
}

/** Deterministic activity-limit context. Unknown/runtime references stay unresolved. */
export function activityScalingMaximum(context: RulesContext, item: Record<string, unknown>, raw: unknown, level?: number, activity?:Record<string,unknown>): number | null {
    if (raw == null || raw === '') return Infinity;
    context=itemFormulaContext(context,item);
    const base = executionBindings(context);
    if (level !== undefined) base['item.level'] = level;
    // Item capacities are prepared before final actor effects; the limit's own
    // actor/scale references are fresh, while @item.uses remains cached.
    const prepared = {...preparedResourceBindings(context,item),...base};
    const bindings = activity?activityFormulaBindings(context,item,activity,prepared):prepared;
    const expression = typeof raw === 'number' ? String(raw) : typeof raw === 'string' ? boundFormula(raw, bindings, executionExpressions(context)) : null;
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
    const result=scalingAmounts(context,owner,definition,grant?.level,activity.type);
    if(result?.values.length)result.initialValue=Math.min(result.values.at(-1)!,Math.max(1,(grant?.level??0)+1));
    return result;
}

function scalingAmounts(context:RulesContext,item:Record<string,unknown>,activity:Record<string,unknown>,level?:number,scalableType=activity.type):ActivityScaling|undefined{
    if(fixedSpellLevel(item))return;
    const scale = record(record(activity.consumption).scaling);
    if(scale.allowed!==true)return;
    if (!['attack', 'damage', 'heal', 'save', 'check', 'utility'].includes(String(scalableType))) return {values: [], unavailable: 'Scaling this activity type needs manual resolution.'};
    const maximum = activityScalingMaximum(context, item, scale.max,level,activity);
    if (maximum === null || maximum < 1) return {values: [], unavailable: 'This activity’s scaling limit is unresolved or its resource pool is empty.'};
    const limit = Math.min(101, Math.floor(maximum));
    return {values: Array.from({length: limit}, (_, index) => index + 1),
        ...(maximum > 101 ? {note: 'Amounts above 101 require manual resolution.'} : {})};
}
