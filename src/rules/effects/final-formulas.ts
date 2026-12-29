import {needsOriginContext} from './replacement';
import { validProjectionParents } from './project';
import type { RulesContext } from '../shared/context';
import { pathValue } from '../shared/source';
import type { EffectPlan } from './plan';
import { effectPriority } from './numeric';
import { initialPredicate } from './predicates';
import { normalizedTarget } from '../shared/normalize';
import { composeFormulaEffect606 } from '../../logic/preparation/formula-effects';
import { DAMAGE_LABELS_606 } from '../../logic/native/6.0.6/defense-identities';

/** These FormulaFields retain their expressions after derived preparation.
 * A final change changes future references, not the already-calculated output.
 * Prepared AC bonus/min and movement speeds are registered separately below. */
const RETAINED_FORMULA_DEFAULTS: Readonly<Record<string, string>> = {
    'attributes.hp.bonuses.level': '', 'attributes.hp.bonuses.overall': '',
    'attributes.movement.bonus': '', 'bonuses.spell.dc': '',
    ...Object.fromEntries(['encumbered', 'heavilyEncumbered', 'maximum', 'overall'].flatMap(key => [
        [`attributes.encumbrance.bonuses.${key}`, ''], [`attributes.encumbrance.multipliers.${key}`, '1'],
    ])),
};
export const preparedFormulaTarget = (key:string) => /^system\.attributes\.(?:ac\.(?:bonus|min)|movement\.speeds\.(?:walk|fly|swim|climb|burrow))$/.test(key);
export const cachedFormulaTarget = (key: string) => preparedFormulaTarget(key) || key.startsWith('system.') && Object.hasOwn(RETAINED_FORMULA_DEFAULTS, key.slice(7));
export function retainedFormulas(actor: Record<string, unknown>): Record<string, string | null> {
    return Object.fromEntries(Object.entries(RETAINED_FORMULA_DEFAULTS).map(([key, initial]) => {
        const value = pathValue(actor, `system.${key}`);
        return [key, value === undefined ? initial : typeof value === 'string' || typeof value === 'number' ? String(value) : null];
    }));
}

/** Native6.1.2 FormulaField + live and retained-expression consumers. */
export function finalFormulaTarget(key: string): boolean {
    if (key.split('.').some(part => ['__proto__', 'constructor', 'prototype'].includes(part))) return false;
    return cachedFormulaTarget(key) || /^system\.(?:rolls\.ability\.(?:check|save|skill|tool)|abilities\.(?:str|dex|con|int|wis|cha)\.(?:check|save|attack)\.roll|(?:skills|tools)\.[\w-]+\.roll|attributes\.(?:init|death|concentration)\.roll|rolls\.attack(?:\.(?:mwak|rwak|msak|rsak))?|rolls\.damage\.(?:mwak|rwak|msak|rsak|heal|save|other))\.bonus$/.test(key)
        || key.startsWith('system.traits.dm.amount.') && [...Object.keys(DAMAGE_LABELS_606), 'healing', 'temphp', 'maximum', 'untyped', 'ALL', 'falling'].includes(key.slice('system.traits.dm.amount.'.length));
}

export interface FinalFormulaResult {
    key: string; before: unknown; value: string | null; reason?: string;
    contributions: { effect: string; operation: string; after: string }[];
}

/** Strings compose in priority order; references are evaluated by the eventual
 * consumer, not substituted while applying the effect. Predicates use phase entry. */
export function composeFinalFormulas(context: RulesContext, plan: EffectPlan): FinalFormulaResult[] {
    const results = new Map<string, FinalFormulaResult>();
    const changes = plan.entries.filter(entry => entry.eligibility !== 'excluded').flatMap(entry =>
        entry.changes.map(change => ({ entry, change: { ...change, key: normalizedTarget(change.key) } })))
        .filter(({ change }) => change.phase === 'final' && finalFormulaTarget(change.key))
        .sort((a, b) => effectPriority(a.change) - effectPriority(b.change));
    for (const { entry, change } of changes) {
        const source = pathValue(context.actor, change.key);
        const before = source === undefined && change.key.startsWith('system.attributes.encumbrance.multipliers.') ? '1' : source;
        const result: FinalFormulaResult = results.get(change.key) ?? { key: change.key, before, value: before === undefined ? '' : typeof before === 'string' || typeof before === 'number' ? String(before) : null, contributions: [] };
        results.set(change.key, result);
        if (result.reason) continue;
        const fail = (reason: string) => { result.value = null; result.reason = reason; };
        if (plan.issues.length || plan.entries.some(row => row.eligibility !== 'excluded' && row.changesIssue)) {
            fail('Some source changes are unavailable.'); continue;
        }
        if (entry.eligibility === 'pending') { fail(entry.reason); continue; }
        const filter = initialPredicate(context, change.conditions);
        if (filter.status !== 'ready') { fail('This formula needs unavailable predicate context.'); continue; }
        if (!filter.matches) continue;
        if (needsOriginContext(change)) { fail('Origin replacement data is unavailable.'); continue; }
        if (!validProjectionParents(context.actor, change.key)) { fail('Formula parent data is malformed.'); continue; }
        const value = composeFormulaEffect606(result.value, change.value, change.operation);
        if (value === null) { fail('Formula operation or source is unsupported.'); continue; }
        result.value = value;
        result.contributions.push({ effect: entry.name, operation: change.operation, after: value });
    }
    return [...results.values()];
}
