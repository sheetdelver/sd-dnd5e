import {needsOriginContext} from './replacement';
import { applyEffectMode, initializedModeState, resolvedEffectMode, type EffectModeState } from '../../logic/preparation/mode-effects';
import { deterministicFormula606 } from '../../logic/preparation/deterministic-formula';
import type { RulesContext } from '../shared/context';
import { pathValue } from '../shared/source';
import { normalizedTarget } from '../shared/normalize';
import type { EffectPlan } from './plan';
import { effectPriority } from './numeric';
import { initialPredicate } from './predicates';
import { rollModeTarget } from './roll-targets';

export interface FinalModeResult {
    key: string; value: -1 | 0 | 1 | null; state?: EffectModeState; reason?: string; applied: number;
}

/** Native AdvantageModeField retains its counts across initial/final phases.
 * Clone those qualified counts; reconstructing them from the resolved mode loses
 * multiplicity, suppression and cross-scope cancellation. */
export function composeFinalModes(context: RulesContext, plan: EffectPlan): FinalModeResult[] {
    const results = new Map<string, FinalModeResult>();
    const changes = plan.entries.filter(entry => entry.eligibility !== 'excluded')
        .flatMap(entry => entry.changes.map(change => ({ entry, change: { ...change, key: normalizedTarget(change.key) } })))
        .filter(({ change }) => change.phase === 'final' && rollModeTarget(change.key))
        .sort((a, b) => effectPriority(a.change) - effectPriority(b.change));
    for (const { entry, change } of changes) {
        let result = results.get(change.key);
        if (!result) {
            const state = context.modeStates?.[change.key] ? structuredClone(context.modeStates[change.key])
                : initializedModeState(pathValue(context.actor, change.key));
            result = { key: change.key, value: state ? resolvedEffectMode(state) : null, state: state ?? undefined, applied: 0 };
            results.set(change.key, result);
            if (!state) result.reason = 'Prepared roll mode is unavailable.';
        }
        const fail = (reason: string) => { result!.reason = reason; result!.value = null; delete result!.state; };
        if (result.reason) continue;
        if (plan.issues.length || plan.entries.some(e => e.eligibility !== 'excluded' && e.changesIssue)) {
            fail('Some source changes are unavailable.'); continue;
        }
        if (entry.eligibility === 'pending') { fail(entry.reason); continue; }
        const predicate = initialPredicate(context, change.conditions);
        if (predicate.status !== 'ready') { fail('Prepared predicate context is unavailable.'); continue; }
        if (!predicate.matches) continue;
        if (needsOriginContext(change)) { fail('Origin replacement context is unavailable.'); continue; }
        const delta = deterministicFormula606(change.value, context.bindings);
        const value = delta === null ? null : applyEffectMode(result.state!, change.operation, delta);
        if (value === null) { fail('Roll mode contribution is unresolved.'); continue; }
        result.value = value; result.applied++;
    }
    return [...results.values()];
}
