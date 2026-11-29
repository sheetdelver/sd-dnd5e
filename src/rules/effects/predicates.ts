import {initialFieldFilter606} from '../../logic/preparation/constant-filters';
import {initialFilterData606} from '../../logic/preparation/initial-filter-data';
import type {RulesContext} from '../shared/context';

/** Native6.1.2 initial effect predicates read the phase-entry snapshot.
 * Reuse the qualified scalar/Set reader, never substitute later derived totals.
 * Item/origin, target, time and roll-specific inputs remain outside this snapshot.
 */
export function initialPredicate(context: RulesContext, definition: unknown) {
    const initial = initialFilterData606(context.actor);
    return initialFieldFilter606(definition, key => {
        if (context.phaseNumbers && Object.hasOwn(context.phaseNumbers, key)) {
            const value = context.phaseNumbers[key];
            return value === null ? null : { key, value, origin: 'source' };
        }
        return initial(key);
    });
}
