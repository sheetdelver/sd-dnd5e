import {boundConstant} from '../activities/formulas';
import type { RulesContext } from './context';
import { advancements } from './progression';
import { number, record, text } from './source';
import { deterministicFormula606 } from '../../logic/preparation/deterministic-formula';

export interface BaseTotal { value: number | null; reason?: string }

/** Native HP advancement arithmetic from stored choices. No grants, effects or conditions reapplied. */
function unconditionedMaximumHP(context: RulesContext): BaseTotal {
    const hp = record(record(record(context.actor.system).attributes).hp);
    const override = number(hp.max);
    if (override !== null) return override >= 0 && Number.isInteger(override)
        ? { value: override } : { value: null, reason: 'The stored HP maximum is invalid.' };
    if (hp.max !== null && hp.max !== undefined) return { value: null, reason: 'The stored HP maximum is invalid.' };
    const constitution = context.bindings['abilities.con.mod'];
    if (constitution === undefined) return { value: null, reason: 'A base Constitution score is needed.' };
    const classes = context.owned.filter(item => item.type === 'class' && record(item.system).identified !== false);
    if (!classes.length || context.level === null) return { value: null, reason: 'Class levels are needed.' };
    let total = 0;
    for (const item of classes) {
        const data = record(item.system), level = number(data.levels);
        const tracks = advancements(item).filter(entry => entry.type === 'HitPoints');
        if (level === 0 && !tracks.length) continue;
        if (tracks.length !== 1 || level === null) return { value: null, reason: 'Each class needs one HP advancement record.' };
        const values = record(tracks[0].value), die = text(record(data.hd).denomination);
        const sides = die && /^d\d+$/.test(die) ? Number(die.slice(1)) : null;
        if (!sides || !Number.isInteger(sides) || sides < 1) return { value: null, reason: 'A class hit die is missing.' };
        if (Object.keys(values).length !== level || Object.keys(values).some(key => !/^[1-9]\d*$/.test(key) || Number(key) > level))
            return { value: null, reason: 'Recorded HP choices do not match the class level.' };
        for (let i = 1; i <= level; i++) {
            const choice = values[String(i)];
            const gained = choice === 'max' ? sides : choice === 'avg' ? sides / 2 + 1 : number(choice);
            if (gained === null || gained <= 0) return { value: null, reason: 'A level is missing its HP choice.' };
            total += Math.max(gained + constitution, 1);
        }
    }
    const bonuses = record(hp.bonuses);
    const perLevel = deterministicFormula606(bonuses.level ?? '', context.bindings);
    const overall = deterministicFormula606(bonuses.overall ?? '', context.bindings);
    if (perLevel === null || overall === null) return { value: null, reason: 'An HP bonus formula is not mapped yet.' };
    const value = Math.floor(total + perLevel * context.level + overall);
    return Number.isFinite(value) ? { value } : { value: null, reason: 'The HP calculation is invalid.' };
}

export function baseMaximumHP(context: RulesContext): BaseTotal {
    if (context.finalNumbers?.['system.attributes.hp.max']) return context.finalNumbers['system.attributes.hp.max'];
    const result = unconditionedMaximumHP(context);
    return result.value === null ? result : { value: Math.floor(result.value * (context.conditions?.halfHealth ? 0.5 : 1)) };
}

/** ClassData.prepareFinalData resolves one class pool from its own roll data.
 * Capacities retain pre-final actor inputs; callers may spend a fresh counter. */
export function classHitDice(context:RulesContext,item:Record<string,unknown>):{die:string;max:number;remaining:number;spent:number;additional:number}|null {
    if(item.type!=='class'||record(item.system).identified===false||context.itemIssues?.[String(item._id)]?.length)return null;
    const data=record(item.system),hd=record(data.hd),die=text(hd.denomination);
    const level=number(data.levels),spent=number(hd.spent??0),inputs=context.preparedFormulaInputs??context;
    if(!die||!/^d[1-9]\d*$/.test(die)||level===null||spent===null||![level,spent].every(Number.isSafeInteger)||level<0||spent<0)return null;
    if(context.preparedClassHitDice?.has(item)){
        const pool=context.preparedClassHitDice.get(item);
        return pool?{...pool,spent,remaining:Math.max(pool.max-spent,0)}:null;
    }
    const additional=boundConstant(hd.additional??'',{...inputs.bindings,'item.levels':level},inputs.expressions);
    if(additional===null||!Number.isSafeInteger(additional))return null;
    const max=Math.max(level+additional,0);
    return Number.isSafeInteger(max)?{die,max,remaining:Math.max(max-spent,0),spent,additional}:null;
}

export function hitDicePools(context: RulesContext): Map<string, { max: number; remaining: number }> | null {
    const classes = context.owned.filter(item => item.type === 'class' && record(item.system).identified !== false);
    if (!classes.length) return null;
    const pools = new Map<string, { max: number; remaining: number }>();
    for (const item of classes) {
        const prepared=classHitDice(context,item);if(!prepared)return null;
        const pool = pools.get(prepared.die) ?? { max: 0, remaining: 0 };
        pool.max += prepared.max; pool.remaining += prepared.remaining; pools.set(prepared.die, pool);
    }
    return pools;
}

export function baseHitDice(context: RulesContext): string | null {
    const pools = hitDicePools(context);
    return pools ? [...pools].map(([die, pool]) => `${pool.remaining} / ${pool.max} ${die}`).join('; ') : null;
}

export function effectiveMaximumHP(context: RulesContext): BaseTotal {
    if (context.finalNumbers?.['system.attributes.hp.effectiveMax']) return context.finalNumbers['system.attributes.hp.effectiveMax'];
    const base = baseMaximumHP(context), raw = record(record(record(context.actor.system).attributes).hp).tempmax;
    const adjustment = raw === undefined || raw === null ? 0 : number(raw);
    return base.value === null || adjustment === null ? { value: null, reason: base.reason ?? 'Temporary maximum HP needs a numeric value.' } : { value: Math.max(0, base.value + adjustment) };
}
