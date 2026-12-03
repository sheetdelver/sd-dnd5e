import {CONDITION_STATUS_IMAGES,CONDITION_STATUS_LABELS_606} from '../../logic/native/6.0.6/condition-identities';

/** Native6.1.2 ordinary binary presets: no levels, secondary statuses or riders.
 * Edition/content-dependent reference descriptions are deliberately not synthesized.
 * Do not expand this table by name inference or add lifecycle presets here. */
const BINARY_PRESETS=new Set(['blinded','charmed','deafened','frightened','grappled',
    'invisible','poisoned','prone','restrained','surprised','dodging']);
export function binaryConditionPreset(status:string):Record<string,unknown>|undefined {
    if(!BINARY_PRESETS.has(status))return;
    return {_id:`dnd5e${status}`.padEnd(16,'0').slice(0,16),name:CONDITION_STATUS_LABELS_606[status],
        type:'condition',img:CONDITION_STATUS_IMAGES[status],statuses:[status],disabled:false,transfer:false,showIcon:2,
        system:{type:status,level:null,changes:[]}};
}
