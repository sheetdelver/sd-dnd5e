import {levelTarget,levelParents} from '../shared/level';
import {experienceNumbers,experienceTarget,experienceParents} from '../shared/experience';
import {currencyNumbers,currencyTarget,currencyParents} from '../shared/currency';
import {communicationNumbers,communicationParents,communicationTarget} from '../shared/communication';
import {needsOriginContext} from './replacement';
import type { RuleSection } from '../model';
import type { RulesContext } from '../shared/context';
import { number, pathValue } from '../shared/source';
import type { EffectPlan, EffectEntry, EffectChange } from './plan';
import { numericTarget, numericFlagTarget, cleanNumeric, type NumericTarget } from './numeric-targets';
import { deterministicFormula606 as formula } from '../../logic/preparation/deterministic-formula';
import { initialPredicate } from './predicates';

// Core14 default priorities, with stable source order when priorities tie.
const OPERATIONS: Record<string, { priority: number; apply: (base: number, delta: number) => number }> = {
    multiply: { priority: 10, apply: (a, b) => a * b },
    add: { priority: 20, apply: (a, b) => a + b },
    subtract: { priority: 20, apply: (a, b) => a - b },
    downgrade: { priority: 30, apply: Math.min },
    upgrade: { priority: 40, apply: Math.max },
    override: { priority: 50, apply: (_, b) => b },
};
const operationFor = (key: string) => Object.hasOwn(OPERATIONS, key) ? OPERATIONS[key] : undefined;
export const effectPriority = (change: EffectChange) => change.priority ?? operationFor(change.operation)?.priority ?? 0;
export interface NumericEffectResult {
    key: string; label: string; before: number | null; value: number | null; reason?: string;
    contributions: { effect: string; operation: string; before: number | null; after: number | null }[];
}

/** Initial-phase preview only. Does not promote an intermediate to an effective stat. */
export function composeNumericEffects(context: RulesContext, plan: EffectPlan, options: {
    phase?: 'initial' | 'final'; target?: (key: string) => NumericTarget | null; bindings?: Record<string, number>;
} = {}): NumericEffectResult[] {
    const phase = options.phase ?? 'initial', targetFor = options.target ?? ((key:string)=>numericTarget(key,context));
    const byKey = new Map<string, { entry: EffectEntry; change: EffectChange }[]>();
    for (const entry of plan.entries) if (entry.eligibility !== 'excluded') for (const change of entry.changes) {
        if (change.phase !== phase || !change.key) continue;
        const list = byKey.get(change.key) ?? [];
        list.push({ entry, change }); byKey.set(change.key, list);
    }
    // References use the phase-entry snapshot, not earlier changes in the same phase.
    // Only schema-known source numbers are supplied; prepared roll context stays pending.
    const bindings: Record<string, number> = Object.assign(Object.create(null), options.bindings);
    if (phase === 'initial' && context.proficiency !== null) {
        bindings.prof = context.proficiency;
        bindings['attributes.prof'] = context.proficiency;
    }
    for (const ability of ['str', 'dex', 'con', 'int', 'wis', 'cha']) for (const field of ['value', 'max', 'proficient']) {
        const key = `system.abilities.${ability}.${field}`, target = numericTarget(key)!;
        const raw = pathValue(context.actor, key), value = raw === undefined ? target.initial : number(raw);
        if (value !== null && phase === 'initial') bindings[key.slice(7)] = value;
    }
    if(phase==='initial'&&context.level!==null)bindings['details.level']=context.level;
    if(phase==='initial')for(const field of ['value','max']){
        const value=number(pathValue(context.actor,`system.attributes.attunement.${field}`)??(field==='max'?3:null));
        if(value!==null)bindings[`attributes.attunement.${field}`]=value;
    }
    if(phase==='initial')for(const [key,value]of Object.entries(communicationNumbers(context.actor)))if(value!==null)bindings[key.slice(7)]=value;
    if(phase==='initial')for(const [key,value]of Object.entries(experienceNumbers(context)))if(value!==null)bindings[key]=value;
    if(phase==='initial')for(const [key,value]of Object.entries(currencyNumbers(context.actor)))if(value!==null)bindings[key]=value;
    return [...byKey].map(([key, changes]) => {
        const target = targetFor(key), raw = pathValue(context.actor, key);
        // Character.prepareBaseData derives proficiency before initial effects; a
        // persisted cache must never become the starting value.
        const before = target?.derivedInitial ? target.initial : phase === 'initial' && key === 'system.attributes.prof' ? context.proficiency
            : (raw === undefined || raw === null && numericFlagTarget(key)) && target ? target.initial : number(raw);
        const result: NumericEffectResult = { key, label: target?.label ?? key, before, value: before, contributions: [] };
        const fail = (reason: string) => { result.value = null; result.reason = reason; return result; };
        if(levelTarget(key)&&!levelParents(context.actor))return fail('Character level parent data is malformed.');
        if(experienceTarget(key)&&!experienceParents(context.actor))return fail('Experience parent data is malformed.');
        if(experienceTarget(key)&&target?.derivedInitial&&target.initial===null)return fail('This prepared experience value is unavailable or unbounded.');
        if(currencyTarget(key)&&!currencyParents(context.actor))return fail('Currency parent data is malformed.');
        if(communicationTarget(key)&&!communicationParents(context.actor,key))return fail('Communication parent data is malformed.');
        if (!target) return fail(`This target schema is not mapped for ${phase} numeric composition.`);
        if (phase === 'final' && before === null && !target.nullableFinal) return fail('The prepared starting value is unavailable.');
        if (before === null && (target.initial !== null || raw != null)) return fail('The starting value is not a mapped source number.');
        if (plan.issues.length || plan.entries.some(entry => entry.eligibility !== 'excluded' && entry.changesIssue))
            return fail('Some source changes are unavailable; this preview cannot establish their impact.');
        changes.sort((a, b) => effectPriority(a.change) - effectPriority(b.change));
        for (const { entry, change } of changes) {
            if (entry.eligibility === 'pending') return fail(entry.reason);
            const filter = initialPredicate(context, change.conditions);
            if (filter.status !== 'ready') return fail('This change requires a prepared predicate snapshot.');
            if (!filter.matches) continue;
            if (needsOriginContext(change)) return fail('Origin replacement data is not mapped for this preview.');
            const operation = operationFor(change.operation);
            if (!operation) return fail('Custom or nonnumeric operation requires a separate rule.');
            const current = result.value;
            if(change.operation==='override'&&change.value===null&&target.nullableOverride){
                result.value=null;result.contributions.push({effect:entry.name,operation:change.operation,before:current,after:null});continue;
            }
            if (current === null && change.operation !== 'override' && !target.nullableArithmetic) return fail('A nullable value requires an override before arithmetic.');
            let updated: number;
            // D&D bounded add/subtract never reduce/increase an already over-limit value.
            const limitSyntax = change.operation === 'add' ? '<=' : change.operation === 'subtract' ? '>=' : null;
            if (limitSyntax && typeof change.value === 'string' && change.value.includes(limitSyntax)) {
                const parts = change.value.split(limitSyntax), delta = formula(parts[0], bindings), limit = formula(parts[1], bindings);
                if (parts.length !== 2 || delta === null || limit === null) return fail('Bounded change formula is unresolved.');
                updated = change.operation === 'add' ? Math.max(current!, Math.min(current! + delta, limit)) : Math.min(current!, Math.max(current! - delta, limit));
            } else {
                if (change.value === null || change.value === undefined) return fail('The numeric change value is missing.');
                const delta = formula(change.value, bindings);
                if (delta === null) return fail('Change formula requires unavailable context or nondeterministic evaluation.');
                // Foundry14 NumberField comparisons retain null when no upgrade/downgrade
                // wins; arithmetic coerces it to zero. Null still allows species fallback.
                if (current === null && target.nullableArithmetic && (change.operation === 'upgrade' && delta <= 0 || change.operation === 'downgrade' && delta >= 0)) {
                    result.contributions.push({ effect: entry.name, operation: change.operation, before: current, after: null });
                    continue;
                }
                updated = operation.apply(current ?? 0, delta);
            }
            const cleaned = cleanNumeric(updated, target);
            if (cleaned === null) return fail('Numeric change is outside the supported target schema.');
            result.value = cleaned;
            result.contributions.push({ effect: entry.name, operation: change.operation, before: current, after: cleaned });
        }
        return result;
    });
}

export function numericEffectSection(results: NumericEffectResult[]): RuleSection {
    return { id: 'effect-numbers', title: 'Initial numeric contributions', ruleId: 'effects/numeric', cells: results.map(result => ({
        id: result.key, label: result.label, state: result.reason ? 'pending' : 'base', value: result.value,
        detail: `Source: ${result.before ?? 'unresolved'}`,
        note: result.reason ?? `${result.contributions.map(c => `${c.effect}: ${c.before} → ${c.after}`).join('; ')}. Initial-phase contributions; their recalculated results appear on the sheet. Later phases remain separate.`,
    })) };
}
