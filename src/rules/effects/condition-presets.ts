import {conditionEffectId,CONDITION_STATUS_IMAGES,CONDITION_STATUS_LABELS_606} from '../../logic/native/6.0.6/condition-identities';

/** Native6.1.2 independent presets. Secondary statuses are explicit native data,
 * never inferred from a raw parent status set; their concentration gate is separate.
 * Exhaustion initializes through its native null source level (prepared level1);
 * rider collection never increments or re-enables an existing condition.
 * Edition/content-dependent reference descriptions are deliberately not synthesized.
 * Do not expand this table by name inference. Lifecycle qualification belongs
 * to the shared rider planner, including secondary statuses and preset riders. */
const INDEPENDENT_PRESETS=new Set(['blinded','charmed','deafened','frightened','grappled',
    'invisible','poisoned','prone','restrained','surprised','dodging','exhaustion']);
const SECONDARY_STATUSES:Readonly<Record<string,readonly string[]>>={
    incapacitated:[],paralyzed:['incapacitated'],petrified:['incapacitated'],stunned:['incapacitated'],
    unconscious:['incapacitated'],dead:[],
};
/** Native CONFIG.statusEffects riders; these are separate documents, unlike
 * secondary statuses. Only newly created presets run their rider collection. */
export function conditionPresetRiders(status:string):readonly string[]{
    return status==='unconscious'?['prone']:[];
}
export function independentConditionPreset(status:string):Record<string,unknown>|undefined {
    if(!INDEPENDENT_PRESETS.has(status)&&!Object.hasOwn(SECONDARY_STATUSES,status))return;
    return {_id:conditionEffectId(status),name:CONDITION_STATUS_LABELS_606[status],
        type:'condition',img:CONDITION_STATUS_IMAGES[status],statuses:[status,...(SECONDARY_STATUSES[status]??[])],disabled:false,transfer:false,showIcon:2,
        system:{type:status,level:null,changes:[]}};
}
