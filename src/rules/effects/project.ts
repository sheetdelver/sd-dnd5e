import { initializedModeState, applyEffectMode, type EffectModeState } from '../../logic/preparation/mode-effects';
import { deterministicFormula606 } from '../../logic/preparation/deterministic-formula';
import { normalizedTarget } from '../shared/normalize';
import { applyBooleanFlag606, BOOLEAN_FLAG_KEYS_606 } from '../../logic/preparation/flag-effects';
import { sourceRuleFlags606 } from '../../logic/preparation/rule-flags';
import type { RulesContext } from '../shared/context';
import { record, pathValue } from '../shared/source';
import type { EffectPlan } from './plan';
import { composeNumericEffects, effectPriority } from './numeric';
import { numericTarget } from './numeric-targets';
import { composeFormulaEffect606, checkBonusPath606 } from '../../logic/preparation/formula-effects';
import { constantFilter606 } from '../../logic/preparation/constant-filters';

export interface EffectProjection { modeStates: Record<string, EffectModeState>; actor: Record<string, unknown>; applied: number; paths: string[]; issues: string[] }
const FLAGS = new Set<string>(BOOLEAN_FLAG_KEYS_606);
export const formulaTarget = (key: string) => checkBonusPath606(key)
    || /^system\.attributes\.(?:ac\.(?:bonus|min)|hp\.bonuses\.(?:level|overall)|(?:death|concentration)\.roll\.bonus)$/.test(key)
    || /^system\.attributes\.encumbrance\.(?:bonuses|multipliers)\.(?:encumbered|heavilyEncumbered|maximum|overall)$/.test(key)
    || /^system\.attributes\.movement\.(?:bonus|speeds\.(?:walk|fly|swim|climb|burrow))$/.test(key)
    || /^system\.rolls\.(?:attack(?:\.(?:mwak|rwak|msak|rsak))?|damage\.(?:mwak|rwak|msak|rsak|heal|save|other))\.bonus$/.test(key)
    || /^system\.abilities\.(?:str|dex|con|int|wis|cha)\.attack\.roll\.bonus$/.test(key)
    || /^system\.bonuses\.(?:(?:mwak|rwak|msak|rsak)\.(?:attack|damage)|spell\.dc)$/.test(key);
const setTarget = (key: string) => /^system\.traits\.(?:ci|di|dr|dv|languages|armorProf|weaponProf)\.value$/.test(key) || key === 'system.attributes.ac.calcs';
const booleanTarget = (key: string) => key.startsWith('flags.dnd5e.') && FLAGS.has(key.slice(12));

/** Writes only declared paths into a private projection, never the authorized source. */
export function setProjectedValue(actor: Record<string, unknown>, key: string, value: unknown) {
    const parts = key.split('.');
    if (parts.some(part => ['__proto__', 'prototype', 'constructor'].includes(part))) throw new Error('Invalid projection path');
    let target = actor;
    for (const part of parts.slice(0, -1)) {
        if (!target[part] || typeof target[part] !== 'object' || Array.isArray(target[part])) target[part] = {};
        target = target[part] as Record<string, unknown>;
    }
    target[parts.at(-1)!] = value;
}

/** Compose mapped initial source fields before rebuilding the shared derived context. */
export function projectEffects(context: RulesContext, plan: EffectPlan): EffectProjection {
    const projection: EffectProjection = { modeStates: {}, actor: structuredClone(context.actor), applied: 0, paths: [], issues: [...plan.issues] };
    const write = (key: string, value: unknown, count = 1) => {
        setProjectedValue(projection.actor, key, value); projection.applied += count; projection.paths.push(key);
    };
    const numericPlan = { ...plan, entries: plan.entries.map(entry => ({ ...entry, changes: entry.changes.filter(change => numericTarget(change.key)) })) };
    for (const result of composeNumericEffects(context, numericPlan)) {
        if (result.reason) projection.issues.push(`${result.label}: ${result.reason}`);
        else if (result.contributions.length) write(result.key, result.value, result.contributions.length);
    }
    const changes = plan.entries.filter(entry => entry.eligibility !== 'excluded').flatMap(entry => {
        if (entry.changesIssue) projection.issues.push(entry.changesIssue);
        return entry.changes.map(change => ({ entry, change: { ...change, key: normalizedTarget(change.key) } }));
    }).sort((a, b) => effectPriority(a.change) - effectPriority(b.change));
    for (const { entry, change } of changes) {
        if (!change.key) continue;
        if (change.phase !== 'initial') { projection.issues.push(`${change.key}: ${change.phase} phase is not composed yet.`); continue; }
        if (numericTarget(change.key)) continue;
        const issue = (message: string) => projection.issues.push(`${change.key}: ${message}`);
        if (entry.eligibility === 'pending') { issue(entry.reason); continue; }
        const filter = constantFilter606(change.conditions);
        if (filter.status !== 'ready') { issue('Prepared predicate context needed.'); continue; }
        if (!filter.matches) continue;
        if (change.replacement && change.replacement !== 'target') { issue('Origin replacement context needed.'); continue; }
        const previous = pathValue(projection.actor, change.key);
        if (formulaTarget(change.key)) {
            const value = composeFormulaEffect606(previous, change.value, change.operation);
            if (value === null) issue('Formula composition is unresolved.'); else write(change.key, value);
        } else if (setTarget(change.key)) {
            const initial = previous ?? (change.key === 'system.attributes.ac.calcs' ? ['unarmored', 'armored'] : []);
            const delta = Array.isArray(change.value) ? change.value : [change.value];
            if (!Array.isArray(initial) || initial.some(v => typeof v !== 'string') || delta.some(v => typeof v !== 'string')) { issue('Set entries need string values.'); continue; }
            const values = new Set<string>(initial), incoming = new Set<string>(delta);
            if (change.operation === 'override') write(change.key, [...incoming]);
            else if (change.operation === 'add') {
                for (const value of incoming) if (/^\s*-\s*/.test(value)) values.delete(value.replace(/^\s*-\s*/, '')); else values.add(value);
                write(change.key, [...values]);
            } else if (change.operation === 'subtract') write(change.key, [...values].filter(value => !incoming.has(value)));
            else if (change.operation === 'upgrade') write(change.key, [...values].every(value => incoming.has(value)) ? [...incoming] : [...values]);
            else if (change.operation === 'downgrade') write(change.key, [...incoming].every(value => values.has(value)) ? [...incoming] : [...values]);
            else issue('Unsupported set operation.');
        } else if (/^system\.(?:abilities\.(?:str|dex|con|int|wis|cha)\.(?:check|save|attack)\.roll|(?:skills|tools)\.[a-zA-Z0-9_-]+\.roll|attributes\.(?:init|death|concentration)\.roll|rolls\.ability\.(?:check|save|skill|tool)|rolls\.attack(?:\.(?:mwak|rwak|msak|rsak))?)\.mode$/.test(change.key)) {
            const state = projection.modeStates[change.key] ?? initializedModeState(previous);
            const delta = deterministicFormula606(change.value, context.bindings);
            const value = state && delta !== null ? applyEffectMode(state, change.operation, delta) : null;
            if (value === null || !state) issue('Roll mode contribution is unresolved.');
            else { projection.modeStates[change.key] = state; write(change.key, value); }
        } else if (booleanTarget(change.key)) {
            const flags = sourceRuleFlags606(projection.actor);
            const result = applyBooleanFlag606(flags, { key: change.key, type: change.operation, value: change.value, phase: 'initial', effectId: entry.id, order: change.index, priority: effectPriority(change) });
            if ('value' in result) write(change.key, result.value); else issue(result.reason);
        } else if (['system.attributes.ac.calc', 'system.attributes.ac.formula'].includes(change.key)) {
            if (change.operation === 'override' && typeof change.value === 'string') write(change.key, change.value);
            else issue('AC selection requires a string override.');
        } else issue('Target rule is not mapped yet.');
    }
    if (record(record(context.actor.flags).dnd5e).isPolymorphed) projection.issues.push('Transformation source merging remains to be mapped.');
    projection.issues = [...new Set(projection.issues)]; projection.paths = [...new Set(projection.paths)];
    return projection;
}
