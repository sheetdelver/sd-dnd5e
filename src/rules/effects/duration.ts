import {record} from '../shared/source';

export type EffectDurationState={status:'active'|'expired'|'unavailable';reason?:string};
/** Applications can retain rest-only expiry: the existing rest journal owns its
 * deletion. Display-only isTemporary is not a numeric timer. Other events still
 * require Foundry lifecycle execution. Never create an already-expired copy. */
export function effectApplicationDurationIssue(effect:Record<string,unknown>,existing=false):string|undefined {
    const state=effectDurationState(effect),expiry=record(effect.duration).expiry;
    if(state.status==='unavailable')return state.reason;
    if(expiry&&!['shortRest','longRest'].includes(String(expiry)))return 'This effect expires on an unsupported event; manage it in Foundry.';
    if(!existing&&state.status==='expired')return 'This effect profile is already expired; reset its expiry in Foundry before applying it.';
}
export function effectApplicationDurationSummary(effect:Record<string,unknown>):string[] {
    const expiry=record(effect.duration).expiry;
    return expiry==='shortRest'?['Expires on the next short or long rest.']
        :expiry==='longRest'?['Expires on the next long rest.']:[];
}
/** Foundry14.371 indefinite-duration preparation and D&D6.1.2 display flags.
 * Numeric durations still need authoritative time/combat. Without a numeric
 * duration, a display flag or event expiry retains the stored expired bit;
 * a genuinely permanent effect resets it. This reads state, never fires expiry. */
export function effectDurationState(effect:Record<string,unknown>):EffectDurationState {
    const raw=effect.duration;
    const unavailable=(reason:string):EffectDurationState=>({status:'unavailable',reason});
    if(raw!==undefined&&(raw===null||typeof raw!=='object'||Array.isArray(raw)))return unavailable('The effect duration data is malformed.');
    const duration=record(raw);
    if(['value','seconds','rounds','turns'].some(key=>duration[key]!=null))return unavailable('Effect duration requires an authoritative world-time/combat snapshot.');
    if(duration.expiry!=null&&typeof duration.expiry!=='string'||duration.expired!==undefined&&typeof duration.expired!=='boolean')
        return unavailable('The effect expiry state is malformed.');
    const temporary=!!duration.expiry||!!record(record(effect.flags).dnd5e).isTemporary;
    return {status:temporary&&duration.expired===true?'expired':'active'};
}
