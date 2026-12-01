import {actorResourceField} from '../shared/actor-resources';
import {applyBooleanField} from '../../logic/preparation/boolean-field';
import {composeScaleText,scaleTextTarget,type ScaleTextResult} from './scale-text';
import {needsOriginContext} from './replacement';
import {composeArmorFormulas} from '../items/armor/calculations';
import { rollModeTarget } from './roll-targets';
import {isRollRule} from './roll-rules';
import { initializedModeState, applyEffectMode, type EffectModeState } from '../../logic/preparation/mode-effects';
import { deterministicFormula606 } from '../../logic/preparation/deterministic-formula';
import { normalizedTarget } from '../shared/normalize';
import { applyBooleanFlag606, BOOLEAN_FLAG_KEYS_606 } from '../../logic/preparation/flag-effects';
import {initializeTraitSet606,applyTraitSet606} from '../../logic/preparation/trait-fields';
import {preparedMovement} from '../shared/defenses';
import {preparedSpecialSenses} from '../shared/traits';
import {actorStringTarget,initialActorString,applyActorString} from './actor-strings';
import { sourceRuleFlags606 } from '../../logic/preparation/rule-flags';
import type { RulesContext } from '../shared/context';
import { record, pathValue } from '../shared/source';
import type { EffectPlan } from './plan';
import { composeNumericEffects, effectPriority, type NumericEffectResult } from './numeric';
import { numericTarget } from './numeric-targets';
import { composeFormulaEffect606, checkBonusPath606 } from '../../logic/preparation/formula-effects';
import { initialPredicate } from './predicates';
import {applyCustomString606, customTraitPath606, initializeCustomString606} from '../../logic/preparation/trait-strings';
import {DAMAGE_LABELS_606} from '../../logic/native/6.0.6/defense-identities';

export interface EffectProjection { scaleText:ScaleTextResult[]; numeric: NumericEffectResult[]; modeStates: Record<string, EffectModeState>; actor: Record<string, unknown>; applied: number; paths: string[]; issues: string[] }
const FLAGS = new Set<string>(BOOLEAN_FLAG_KEYS_606);
export const formulaTarget = (key: string) => checkBonusPath606(key)
    || /^system\.attributes\.(?:ac\.(?:bonus|min)|hp\.bonuses\.(?:level|overall)|(?:death|concentration)\.roll\.bonus)$/.test(key)
    || /^system\.attributes\.encumbrance\.(?:bonuses|multipliers)\.(?:encumbered|heavilyEncumbered|maximum|overall)$/.test(key)
    || /^system\.attributes\.movement\.(?:bonus|speeds\.(?:walk|fly|swim|climb|burrow))$/.test(key)
    || /^system\.rolls\.(?:attack(?:\.(?:mwak|rwak|msak|rsak))?|damage\.(?:mwak|rwak|msak|rsak|heal|save|other))\.bonus$/.test(key)
    || /^system\.abilities\.(?:str|dex|con|int|wis|cha)\.attack\.roll\.bonus$/.test(key)
    || /^system\.bonuses\.(?:(?:mwak|rwak|msak|rsak)\.(?:attack|damage)|spell\.dc)$/.test(key);
const setTarget = (key: string) => /^system\.traits\.(?:ci|di|dr|dv|languages|armorProf|weaponProf)\.value$/.test(key)
    || /^system\.traits\.weaponProf\.mastery\.(?:value|bonus)$/.test(key)
    || /^system\.traits\.(?:di|dr|dv|dm)\.bypasses$/.test(key) || key === 'system.attributes.ac.calcs';
const damageFormula = (key:string) => key.startsWith('system.traits.dm.amount.') &&
    [...Object.keys(DAMAGE_LABELS_606),'healing','temphp','maximum','untyped','ALL','falling'].includes(key.slice('system.traits.dm.amount.'.length));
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

/** A leaf effect may fill missing schema defaults, but cannot repair a malformed
 * parent object and silently discard its unknown contents. */
export function validProjectionParents(source: Record<string, unknown>, key: string): boolean {
    let value: unknown = source;
    for (const part of key.split('.').slice(0, -1)) {
        if (value === undefined) return true;
        if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
        value = record(value)[part];
    }
    return value === undefined || value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** Compose mapped initial source fields before rebuilding the shared derived context. */
export function projectEffects(context: RulesContext, plan: EffectPlan): EffectProjection {
    const projection: EffectProjection = { scaleText:composeScaleText(context,plan,'initial'), numeric: [], modeStates: {}, actor: structuredClone(context.actor), applied: 0, paths: [], issues: [...plan.issues] };
    if(validProjectionParents(projection.actor,'system.attributes.movement.hover'))
        setProjectedValue(projection.actor,'system.attributes.movement.hover',preparedMovement(context).hover);
    if(validProjectionParents(projection.actor,'system.attributes.senses.special'))
        setProjectedValue(projection.actor,'system.attributes.senses.special',preparedSpecialSenses(context));
    const write = (key: string, value: unknown, count = 1) => {
        setProjectedValue(projection.actor, key, value); projection.applied += count; projection.paths.push(key);
    };
    const numericPlan = { ...plan, entries: plan.entries.map(entry => ({ ...entry, changes: entry.changes.filter(change => numericTarget(change.key,context)) })) };
    projection.numeric = composeNumericEffects(context, numericPlan);
    for (const result of projection.numeric) {
        if (result.reason) projection.issues.push(`${result.label}: ${result.reason}`);
        else if (result.contributions.length) write(result.key, result.value, result.contributions.length);
    }
    for(const result of projection.scaleText){
        if(result.reason)projection.issues.push(`${result.key}: ${result.reason}`);
        else {projection.applied+=result.applied;if(result.applied)projection.paths.push(result.key);}
    }
    const changes = plan.entries.filter(entry => entry.eligibility !== 'excluded').flatMap(entry => {
        if (entry.changesIssue) projection.issues.push(entry.changesIssue);
        return entry.changes.map(change => ({ entry, change: { ...change, key: normalizedTarget(change.key) } }));
    }).sort((a, b) => effectPriority(a.change) - effectPriority(b.change));
    for (const { entry, change } of changes) {
        if (!change.key) continue;
        if (isRollRule(change)) continue; // Registered separately; predicates need configured roll data.
        if (change.phase === 'final') continue; // Evaluated against the completed prepared snapshot.
        if (change.phase !== 'initial') { projection.issues.push(`${change.key}: ${change.phase} phase is not composed yet.`); continue; }
        if (numericTarget(change.key,context)||scaleTextTarget(context,change.key)) continue;
        const issue = (message: string) => projection.issues.push(`${change.key}: ${message}`);
        if (entry.eligibility === 'pending') { issue(entry.reason); continue; }
        const filter = initialPredicate(context, change.conditions);
        if (filter.status !== 'ready') { issue('Prepared predicate context needed.'); continue; }
        if (!filter.matches) continue;
        if (needsOriginContext(change)) { issue('Origin replacement context needed.'); continue; }
        const previous = pathValue(projection.actor, change.key);
        if(change.key==='system.attributes.ac.formulas'){
            if(!validProjectionParents(context.actor,change.key)){issue('AC formula parent data is malformed.');continue;}
            const value=composeArmorFormulas(previous,change.value,change.operation,entry.name);
            if(value===null)issue('AC formula grant requires valid add/override entries.');else write(change.key,value);
        } else if (formulaTarget(change.key) || damageFormula(change.key)) {
            if (!validProjectionParents(context.actor, change.key)) { issue('Formula parent data is malformed.'); continue; }
            const value = composeFormulaEffect606(previous, change.value, change.operation);
            if (value === null) issue('Formula composition is unresolved.'); else write(change.key, value);
        } else if(change.key==='system.attributes.movement.ignoredDifficultTerrain'){
            if(!validProjectionParents(context.actor,change.key)){issue('Movement parent data is malformed.');continue;}
            const initial=initializeTraitSet606(previous);
            const value=initial&&applyTraitSet606(initial,change.operation,Array.isArray(change.value)?JSON.stringify(change.value):change.value,()=>true);
            if(value)write(change.key,value.value);else issue('Terrain exemptions require literal Set operations.');
        } else if(actorResourceField(change.key)==='boolean'){
            if(!validProjectionParents(context.actor,change.key)||previous!==undefined&&typeof previous!=='boolean'){issue('Resource recovery flag is unavailable.');continue;}
            const value=applyBooleanField(previous===true,change.operation,change.value,context.bindings);
            if('value' in value)write(change.key,value.value);else issue(value.reason);
        } else if(change.key==='system.attributes.movement.hover'){
            if(!validProjectionParents(context.actor,change.key)||typeof previous!=='boolean'){issue('Prepared hover is unavailable.');continue;}
            const value=applyBooleanField(previous,change.operation,change.value,context.bindings);
            if('value' in value)write(change.key,value.value);else issue(value.reason);
        } else if (setTarget(change.key)) {
            const initial = previous ?? (change.key === 'system.attributes.ac.calcs' ? ['unarmored', 'armored'] : []);
            let raw = change.value;
            if (typeof raw === 'string') { try { raw = JSON.parse(raw); } catch { /* A literal Set member. */ } }
            const delta = Array.isArray(raw) ? raw : [raw];
            if (!Array.isArray(initial) || initial.some(v => typeof v !== 'string') || delta.some(v => typeof v !== 'string' || v.includes('@'))) { issue('Set entries need string values.'); continue; }
            const values = new Set<string>(initial.map(value=>value.trim())), incoming = new Set<string>(delta);
            if (change.operation === 'override') write(change.key, [...incoming]);
            else if (change.operation === 'add') {
                for (const value of incoming) if (/^\s*-\s*/.test(value)) values.delete(value.replace(/^\s*-\s*/, '')); else values.add(value);
                write(change.key, [...values]);
            } else if (change.operation === 'subtract') write(change.key, [...values].filter(value => !incoming.has(value)));
            else if (change.operation === 'upgrade') write(change.key, [...values].every(value => incoming.has(value)) ? [...incoming] : [...values]);
            else if (change.operation === 'downgrade') write(change.key, [...incoming].every(value => values.has(value)) ? [...incoming] : [...values]);
            else if (change.operation === 'multiply') write(change.key, [...values]);
            else issue('Unsupported set operation.');
            const result = pathValue(projection.actor, change.key);
            if (Array.isArray(result)) setProjectedValue(projection.actor,change.key,[...new Set(result.map(value=>String(value).trim()))]);
        } else if(actorStringTarget(change.key)){
            if(!validProjectionParents(context.actor,change.key)){issue('String field parent data is malformed.');continue;}
            const initial=initialActorString(change.key,previous,context.options.distanceUnit);
            const value=initial===null?null:applyActorString(change.key,initial,change.operation,change.value);
            if(value===null)issue('String field operation is unavailable.');else write(change.key,value);
        } else if (customTraitPath606(change.key)) {
            const initial = initializeCustomString606(previous);
            const value = initial === null ? null : applyCustomString606(initial,change.operation,change.value);
            if (value === null) issue('Custom trait text requires a literal string operation.'); else write(change.key,value);
        } else if (rollModeTarget(change.key)) {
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
