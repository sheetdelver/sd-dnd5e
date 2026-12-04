import {classFilterData,classFilterRead} from '../../logic/preparation/class-filter-data';
import {experienceTarget,experienceNumbers} from '../shared/experience';
import {actorResourceValues} from '../shared/actor-resources';
import {creatureTypePredicate} from '../shared/creature-type';
import {ruleFilter606,type RuleFilterRead606} from '../../logic/preparation/constant-filters';
import {CONDITION_STATUS_LABELS_606} from '../../logic/native/6.0.6/condition-identities';
import {initialFilterData606} from '../../logic/preparation/initial-filter-data';
import type {RulesContext} from '../shared/context';

/** Native6.1.2 initial effect predicates read the phase-entry snapshot.
 * Reuse the qualified scalar/Set reader, never substitute later derived totals.
 * Item/origin, target, time and roll-specific inputs remain outside this snapshot.
 */
export function initialPredicate(context: RulesContext, definition: unknown) {
    return ruleFilter606(definition,initialPredicateData(context));
}

/** Creation hooks for profiles without statuses/changes run after final effects.
 * Select registered final outputs without recalculating earlier derived caches. */
export function completedPredicate(context:RulesContext,definition:unknown){
    const read=initialPredicateData(context);
    return ruleFilter606(definition,key=>{
        const trait=context.finalTraits?.[`system.${key}`];
        if(trait){
            if(trait.reason||trait.value===null)return null;
            return Array.isArray(trait.value)?{key,kind:'set',value:trait.value,sourceValue:trait.value,origin:'schema-initialized-source'}
                :{key,kind:'scalar',value:trait.value,origin:'configured-roll'};
        }
        if(context.phaseNumbers&&Object.hasOwn(context.phaseNumbers,key)){
            const value=context.phaseNumbers[key];return value===null?null:{key,value,origin:'source'};
        }
        return read(key);
    });
}

/** Actor and item effects share qualified reads without changing when their
 * respective preparation phase takes its snapshot. */
export function initialPredicateData(context:RulesContext):(key:string)=>RuleFilterRead606|null {
    const initial = initialFilterData606(context.actor);
    const resources=actorResourceValues(context.actor);
    const classes=classFilterData(context.actor,context.bindings);
    return key => {
        if(experienceTarget(`system.${key}`)){const value=experienceNumbers(context)[key];return value===null?null:{key,value,origin:'source'};}
        const creature=creatureTypePredicate(context,key);if(creature!==undefined)return creature;
        if(key.startsWith('statuses.')){
            const status=key.slice(9);
            if(!context.predicateStatuses||['exhaustion','concentrating'].includes(status)||!Object.hasOwn(CONDITION_STATUS_LABELS_606,status))return null;
            // Native getRollData omits inactive statuses rather than assigning zero.
            return context.predicateStatuses.has(status)?{key,value:1,origin:'source'}:{key,kind:'scalar',value:undefined,origin:'configured-roll'};
        }
        const classLevel=classFilterRead(classes,key);if(classLevel!==undefined)return classLevel;
        if (context.phaseNumbers && Object.hasOwn(context.phaseNumbers, key)) {
            const value = context.phaseNumbers[key];
            return value === null ? null : { key, value, origin: 'source' };
        }
        if(Object.hasOwn(resources,key)){
            const value=resources[key];
            return value===null?null:typeof value==='number'?{key,value,origin:'source'}:{key,kind:'scalar',value,origin:'configured-roll'};
        }
        return initial(key);
    };
}
