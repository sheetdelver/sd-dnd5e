import {constantFilter606} from '../../logic/preparation/constant-filters';
import {record} from '../shared/source';
import {CONDITION_STATUS_IMAGES} from '../../logic/native/6.0.6/condition-identities';

export const PRONE_EFFECT_ID='dnd5eprone000000';
/** Native6.1.2 collectRiders creates a separate canonical condition, not a
 * dependent of Unconscious. Existing canonical IDs (even disabled) are untouched.
 * Only unconditional permanent base profiles are admitted by the caller. */
export function statusRiderPlan(effect:Record<string,unknown>,target:Record<string,unknown>):Record<string,unknown>[] {
    const system=record(effect.system),raw=system.rider,rider=record(raw),explicit=rider.statuses;
    if(raw!=null&&(typeof raw!=='object'||Array.isArray(raw)||Object.keys(rider).some(key=>key!=='statuses'))
        ||explicit!==undefined&&(!Array.isArray(explicit)||explicit.some(status=>status!=='prone')))
        throw Error('This profile declares unmapped status riders; manage it in Foundry.');
    const requested=Array.isArray(explicit)&&explicit.includes('prone')
        ||Array.isArray(effect.statuses)&&effect.statuses.includes('unconscious');
    if(!requested)return [];
    const conditions=constantFilter606(system.conditions);
    if(conditions.status!=='ready'||!conditions.matches)
        throw Error('Conditional status riders require additional applicability handling.');
    if(target.effects!==undefined&&!Array.isArray(target.effects))throw Error('Recipient effects are unavailable.');
    const existing=(Array.isArray(target.effects)?target.effects:[]).filter(raw=>record(raw)._id===PRONE_EFFECT_ID);
    if(existing.length>1)throw Error('The canonical Prone condition is ambiguous.');
    if(existing.length)return [];
    return [{_id:PRONE_EFFECT_ID,name:'Prone',type:'condition',img:CONDITION_STATUS_IMAGES.prone,
        statuses:['prone'],disabled:false,transfer:false,showIcon:2,
        system:{type:'prone',level:null,changes:[]}}];
}
