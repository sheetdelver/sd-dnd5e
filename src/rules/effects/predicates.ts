import {experienceTarget,experienceNumbers} from '../shared/experience';
import {actorResourceValues} from '../shared/actor-resources';
import {creatureTypePredicate} from '../shared/creature-type';
import {ruleFilter606} from '../../logic/preparation/constant-filters';
import {CONDITION_STATUS_LABELS_606} from '../../logic/native/6.0.6/condition-identities';
import {initialFilterData606} from '../../logic/preparation/initial-filter-data';
import type {RulesContext} from '../shared/context';

/** Native6.1.2 initial effect predicates read the phase-entry snapshot.
 * Reuse the qualified scalar/Set reader, never substitute later derived totals.
 * Item/origin, target, time and roll-specific inputs remain outside this snapshot.
 */
export function initialPredicate(context: RulesContext, definition: unknown) {
    const initial = initialFilterData606(context.actor);
    const resources=actorResourceValues(context.actor);
    return ruleFilter606(definition, key => {
        if(experienceTarget(`system.${key}`)){const value=experienceNumbers(context)[key];return value===null?null:{key,value,origin:'source'};}
        const creature=creatureTypePredicate(context,key);if(creature!==undefined)return creature;
        if(key.startsWith('statuses.')){
            const status=key.slice(9);
            if(!context.predicateStatuses||['exhaustion','concentrating'].includes(status)||!Object.hasOwn(CONDITION_STATUS_LABELS_606,status))return null;
            // Native getRollData omits inactive statuses rather than assigning zero.
            return context.predicateStatuses.has(status)?{key,value:1,origin:'source'}:{key,kind:'scalar',value:undefined,origin:'configured-roll'};
        }
        if(/^classes\.[\w-]+\.levels$/.test(key)) {
            const value=context.bindings[key];
            return value===undefined?null:{key,value,origin:'source'};
        }
        if (context.phaseNumbers && Object.hasOwn(context.phaseNumbers, key)) {
            const value = context.phaseNumbers[key];
            return value === null ? null : { key, value, origin: 'source' };
        }
        if(Object.hasOwn(resources,key)){
            const value=resources[key];
            return value===null?null:typeof value==='number'?{key,value,origin:'source'}:{key,kind:'scalar',value,origin:'configured-roll'};
        }
        return initial(key);
    });
}
