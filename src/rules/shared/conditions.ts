import type { EffectPlan } from '../effects/plan';
import type { RulesContext } from './context';
import { number, record } from './source';

/** Native6.1.2 condition families. The legacy edition adds graded exhaustion. */
const NO_MOVEMENT = ['grappled', 'paralyzed', 'petrified', 'restrained', 'unconscious'];
export interface ConditionState {
    statuses: Set<string>; exhaustion: number; rollReduction: number; speedReduction: number;
    noMovement: boolean; crawl: boolean; halfMovement: boolean; halfHealth: boolean; cover: number;
    checkDisadvantage: boolean; saveDisadvantage: boolean; physicalDisadvantage: boolean;
    dexSaveAdvantage: boolean; dexSaveDisadvantage: boolean; initiativeAdvantage: boolean; initiativeDisadvantage: boolean;
    issues: string[];
}
export function prepareConditions(context: RulesContext, plan: EffectPlan): ConditionState {
    const rawImmunities = record(record(record(context.actor.system).traits).ci).value;
    const immune = new Set(Array.isArray(rawImmunities) ? rawImmunities : []);
    const statuses = new Set<string>(), issues: string[] = [];
    let level = 0;
    for (const entry of plan.entries) {
        if (entry.eligibility === 'pending' && entry.statuses.length) issues.push(`${entry.name}: condition applicability needs evaluation.`);
        if (entry.eligibility !== 'eligible') continue;
        for (const status of entry.statuses) if (!immune.has(status) && !immune.has('ALL')) statuses.add(status);
        if (entry.source.type === 'condition' && record(entry.source.system).type === 'exhaustion' && !immune.has('exhaustion')) {
            const value = number(record(entry.source.system).level);
            if (value !== null && Number.isInteger(value) && value >= 1 && value <= 6) level = value;
            else if (record(entry.source.system).level === undefined || record(entry.source.system).level === null) level = 1;
            else issues.push(`${entry.name}: exhaustion level must be an integer from 1 to 6.`);
        }
    }
    const legacy = context.options.rulesVersion === 'legacy';
    const editionNeeded = ['exhaustion', 'stunned', 'invisible', 'incapacitated', 'surprised'].some(status => statuses.has(status));
    if (editionNeeded && !context.options.rulesVersion) issues.push('World rules edition is needed for condition differences.');
    const exhaustionPresent = statuses.has('exhaustion');
    if (exhaustionPresent && context.options.disableExhaustion === undefined) issues.push('Exhaustion automation setting is unavailable.');
    const exhaustion = exhaustionPresent && context.options.disableExhaustion === false && context.options.rulesVersion ? level : 0;
    if (exhaustion === 6) statuses.add('dead');
    const noMovement = NO_MOVEMENT.some(status => statuses.has(status)) || legacy && (statuses.has('stunned') || exhaustion >= 5);
    return { statuses, exhaustion, issues, noMovement, crawl: statuses.has('prone') || statuses.has('exceedingCarryingCapacity'),
        rollReduction: legacy ? 0 : -2 * exhaustion, speedReduction: legacy ? 0 : 5 * exhaustion,
        halfMovement: legacy && exhaustion >= 2, halfHealth: legacy && exhaustion >= 4,
        cover: statuses.has('coverThreeQuarters') ? 5 : statuses.has('coverHalf') ? 2 : 0,
        checkDisadvantage: statuses.has('poisoned') || legacy && exhaustion >= 1,
        saveDisadvantage: legacy && exhaustion >= 3, physicalDisadvantage: statuses.has('heavilyEncumbered'),
        dexSaveAdvantage: statuses.has('dodging') && !statuses.has('incapacitated') && !noMovement,
        dexSaveDisadvantage: statuses.has('restrained'),
        initiativeAdvantage: !legacy && !!context.options.rulesVersion && statuses.has('invisible'),
        initiativeDisadvantage: !legacy && !!context.options.rulesVersion && (statuses.has('incapacitated') || statuses.has('surprised')) };
}

/** Any advantage and disadvantage cancel, regardless of the number of sources. */
export function combinedMode(values: unknown[]): -1 | 0 | 1 | null {
    if (values.some(value => value !== undefined && value !== null && ![-1, 0, 1].includes(value as number))) return null;
    return values.includes(1) === values.includes(-1) ? 0 : values.includes(1) ? 1 : -1;
}
export function conditionCheckModes(context: RulesContext, kind: 'check' | 'save' | 'skill' | 'tool', ability: string): number[] {
    const state = context.conditions;
    if (!state) return [];
    const physical = ['str', 'dex', 'con'].includes(ability);
    return kind === 'save'
        ? [state.saveDisadvantage || physical && state.physicalDisadvantage || ability === 'dex' && state.dexSaveDisadvantage ? -1 : 0, ability === 'dex' && state.dexSaveAdvantage ? 1 : 0]
        : [state.checkDisadvantage || physical && state.physicalDisadvantage ? -1 : 0];
}
