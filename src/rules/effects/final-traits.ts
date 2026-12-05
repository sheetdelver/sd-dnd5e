import {actorResourceField,actorResourceParents} from '../shared/actor-resources';
import {creatureTypeTarget} from '../shared/creature-type';
import {communicationParents,communicationTarget} from '../shared/communication';
import {needsOriginContext} from './replacement';
import {actorStringTarget,rollAbilityTarget,initialActorString,applyActorString} from './actor-strings';
import type { RulesContext } from '../shared/context';
import { pathValue } from '../shared/source';
import type { EffectPlan } from './plan';
import { effectPriority } from './numeric';
import { initialPredicate } from './predicates';
import { normalizedTarget } from '../shared/normalize';
import { initializeTraitSet606, applyTraitSet606 } from '../../logic/preparation/trait-fields';
import { initializeCustomString606, applyCustomString606, customTraitPath606 } from '../../logic/preparation/trait-strings';

export const finalTraitSetTarget = (key: string) => /^system\.traits\.(?:ci|di|dr|dv|languages|armorProf|weaponProf)\.value$/.test(key)
    || /^system\.traits\.weaponProf\.mastery\.(?:value|bonus)$/.test(key)
    || /^system\.traits\.(?:di|dr|dv|dm)\.bypasses$/.test(key) || key === 'system.attributes.ac.calcs'
    || key === 'system.attributes.movement.ignoredDifficultTerrain';
export const finalTraitTarget = (key: string) => finalTraitSetTarget(key) || customTraitPath606(key) || actorStringTarget(key);
export interface FinalTraitResult {
    key: string; value: string[] | string | null; reason?: string; applied: number;
}

/** Native SetField/StringField operations on prepared traits. Conditions and
 * immunity normalization have already run; neither is repeated after this pass. */
export function composeFinalTraits(context: RulesContext, plan: EffectPlan): FinalTraitResult[] {
    const results = new Map<string, FinalTraitResult>();
    const changes = plan.entries.filter(entry => entry.eligibility !== 'excluded')
        .flatMap(entry => entry.changes.map(change => ({ entry, change: { ...change, key: normalizedTarget(change.key) } })))
        .filter(({ change }) => change.phase === 'final' && finalTraitTarget(change.key))
        .sort((a, b) => effectPriority(a.change) - effectPriority(b.change));
    for (const { entry, change } of changes) {
        const set = finalTraitSetTarget(change.key);
        const result = results.get(change.key) ?? { key: change.key, applied: 0,
            value: set ? initializeTraitSet606(pathValue(context.actor, change.key)) : actorStringTarget(change.key)?initialActorString(change.key,pathValue(context.actor,change.key),context.options.distanceUnit):initializeCustomString606(pathValue(context.actor, change.key)) };
        results.set(change.key, result);
        const fail = (reason: string) => { result.value = null; result.reason = reason; };
        if(actorResourceField(change.key)&&!actorResourceParents(context.actor,change.key)){fail('Resource parent data is malformed.');continue;}
        if (result.reason) continue;
        if((creatureTypeTarget(change.key)||communicationTarget(change.key)||rollAbilityTarget(change.key))&&!communicationParents(context.actor,change.key)){fail('Communication parent data is malformed.');continue;}
        if (plan.issues.length || plan.entries.some(e => e.eligibility !== 'excluded' && e.changesIssue)) {
            fail('Some source changes are unavailable.'); continue;
        }
        if (entry.eligibility === 'pending') { fail(entry.reason); continue; }
        const predicate = initialPredicate(context, change.conditions);
        if (predicate.status !== 'ready') { fail('Prepared trait predicate context is unavailable.'); continue; }
        if (!predicate.matches) continue;
        if (needsOriginContext(change)) { fail('Origin replacement context is unavailable.'); continue; }
        if (result.value === null) { fail('Prepared trait is unavailable.'); continue; }
        const value = set && Array.isArray(result.value)
            ? applyTraitSet606(result.value, change.operation, Array.isArray(change.value) ? JSON.stringify(change.value) : change.value, () => true)?.value ?? null
            : typeof result.value === 'string' ? actorStringTarget(change.key)?applyActorString(change.key,result.value,change.operation,change.value):applyCustomString606(result.value, change.operation, change.value) : null;
        if (value === null) { fail('Trait operation requires supported literal values.'); continue; }
        result.value = value; result.applied++;
    }
    return [...results.values()];
}
