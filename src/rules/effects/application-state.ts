import type {EffectPlan} from './plan';
import {record} from '../shared/source';

export interface EffectApplicationState {active:boolean|null;reason?:string}
export type EffectApplicationProbe=(effect:Record<string,unknown>)=>EffectApplicationState;

/** A request-local, immutable source snapshot. The caller supplies the same
 * preparation pipeline used for reads; never prepare context.actor twice.
 * This checks parent activation only. Prospective rider immunity and external
 * lifecycle hooks remain separate qualifications. No documents are written. */
export function effectApplicationProbe(source:unknown,prepare:(source:unknown)=>EffectPlan):EffectApplicationProbe {
    const snapshot=structuredClone(record(source));
    return effect=>{
        const unknown=(reason:string):EffectApplicationState=>({active:null,reason});
        if(snapshot.effects!==undefined&&!Array.isArray(snapshot.effects))return unknown('Recipient effects are unavailable.');
        const actor=structuredClone(snapshot),effects=(Array.isArray(actor.effects)?actor.effects:[]).map(record);
        let index=0,id='sdPreviewEffect0';
        while(effects.some(effect=>effect._id===id))id=`sdPreviewEffect${++index}`;
        actor.effects=[...effects,{...structuredClone(effect),_id:id,disabled:false,transfer:false}];
        const plan=prepare(actor),entry=plan.entries.find(entry=>!entry.item&&entry.source._id===id);
        if(plan.issues.length||!entry||entry.eligibility==='pending')
            return unknown('Effect applicability needs additional recipient context.');
        return {active:entry.eligibility==='eligible'};
    };
}
