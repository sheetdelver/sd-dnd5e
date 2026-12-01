import {CONDITION_STATUS_LABELS_606} from '../../logic/native/6.0.6/condition-identities';

/** Native6.1.2 raw base-effect status sets with neither collectRiders output nor
 * concentration-end prompts. These are not ConditionData presets: do not infer
 * additional statuses from a name (e.g. paralysis can also carry incapacitated).
 * Validate every stored status, including a preset's secondary statuses. */
const STATIC_STATUSES=new Set(['blinded','charmed','deafened','frightened','grappled',
    'invisible','paralyzed','petrified','poisoned','prone','restrained','stunned',
    'surprised','dodging']);
export function staticStatusApplicationIssue(statuses:unknown):string|undefined {
    if(statuses===undefined)return;
    if(!Array.isArray(statuses)||statuses.some(status=>typeof status!=='string'||!STATIC_STATUSES.has(status)))
        return 'These conditions need additional lifecycle handling; manage the effect in Foundry.';
}
export function statusApplicationSummary(effect:Record<string,unknown>):string[] {
    const statuses=effect.statuses;
    return !staticStatusApplicationIssue(statuses)&&Array.isArray(statuses)&&statuses.length
        ? [`Conditions: ${[...new Set(statuses)].map(status=>CONDITION_STATUS_LABELS_606[status]??status).join(', ')}`]:[];
}
