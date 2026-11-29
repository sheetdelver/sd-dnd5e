import {initialFieldFilter606} from '../../logic/preparation/constant-filters';
import {initialFilterData606} from '../../logic/preparation/initial-filter-data';
import type {RulesContext} from '../shared/context';

/** Native6.1.2 initial effect predicates read the phase-entry snapshot.
 * Reuse the qualified scalar/Set reader, never substitute later derived totals.
 * Item/origin, target, time and roll-specific inputs remain outside this snapshot.
 */
export function initialPredicate(context: RulesContext, definition: unknown) {
    return initialFieldFilter606(definition, initialFilterData606(context.actor));
}
