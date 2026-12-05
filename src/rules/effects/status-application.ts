import {CONDITION_STATUS_LABELS_606} from '../../logic/native/6.0.6/condition-identities';

/** Native6.1.2 raw base-effect status sets without unhandled rider output or
 * concentration-end work (conditionally allowing Incapacitated/Dead for a
 * recipient with zero concentration). These are not ConditionData presets: do not infer
 * additional statuses from a name (e.g. paralysis can also carry incapacitated).
 * withRiders is reserved for callers using the shared rider planner/journal.
 * Validate every stored status, including a preset's secondary statuses. */
const STATIC_STATUSES=new Set(['blinded','charmed','deafened','frightened','grappled',
    'invisible','paralyzed','petrified','poisoned','prone','restrained','stunned',
    'surprised','dodging']);
export function staticStatusApplicationIssue(statuses:unknown,concentration?:number|null,withRiders=false):string|undefined {
    if(statuses===undefined)return;
    if(!Array.isArray(statuses)||statuses.some(status=>typeof status!=='string'||!STATIC_STATUSES.has(status)&&!['incapacitated','dead',...(withRiders?['unconscious']:[])].includes(status)))
        return 'These conditions need additional lifecycle handling; manage the effect in Foundry.';
    // Native _shouldPromptConcentrationEnd has nothing to end when the target's
    // qualified concentration count is zero. Unknown/active counts remain gated.
    if(statuses.some(status=>status==='incapacitated'||status==='dead')&&concentration!==0)
        return 'These conditions need concentration handling; end or resolve concentration in Foundry first.';
}
export function statusApplicationSummary(effect:Record<string,unknown>,concentration?:number|null,withRiders=false):string[] {
    const statuses=effect.statuses;
    return !staticStatusApplicationIssue(statuses,concentration,withRiders)&&Array.isArray(statuses)&&statuses.length
        ? [`Conditions: ${[...new Set(statuses)].map(status=>CONDITION_STATUS_LABELS_606[status]??status).join(', ')}`]:[];
}
