import type {EffectPlan} from './plan';
import type {RulesContext} from '../shared/context';
import {executionContext} from '../shared/phase-values';
import {completedPredicate} from './predicates';
import {record,pathValue} from '../shared/source';

export interface EffectApplicationState {active:boolean|null;reason?:string}
export interface EffectApplicationSnapshot {added?:Record<string,unknown>[];removed?:string[]}
export type EffectApplicationProbe=(effect:Record<string,unknown>,snapshot?:EffectApplicationSnapshot)=>EffectApplicationState;
interface PreparedApplication {
    effects:EffectPlan;context:RulesContext;projection?:{issues:string[]};
    final?:{plan:EffectPlan;phaseContext:RulesContext};
}

/** A request-local, immutable source snapshot. The caller supplies the same
 * preparation pipeline used for reads; never prepare context.actor twice.
 * Creation hooks see completed immunity after the proposed parent and rider
 * batch have prepared. External lifecycle hooks remain separate. No writes. */
export function effectApplicationProbe(source:unknown,prepare:(source:unknown)=>PreparedApplication):EffectApplicationProbe {
    const snapshot=structuredClone(record(source));
    return (effect,changeset={})=>{
        const unknown=(reason:string):EffectApplicationState=>({active:null,reason});
        if(snapshot.effects!==undefined&&!Array.isArray(snapshot.effects))return unknown('Recipient effects are unavailable.');
        const actor=structuredClone(snapshot),effects=(Array.isArray(actor.effects)?actor.effects:[]).map(record)
            .filter(effect=>!changeset.removed?.includes(String(effect._id)));
        for(const [index,added] of (changeset.added??[]).entries()){
            const data=structuredClone(added);
            let id=typeof data._id==='string'?data._id:`sdPreviewAdded${index}`;
            while(effects.some(effect=>effect._id===id))id+='0';
            effects.push({...data,_id:id,disabled:false,transfer:false});
        }
        let index=0,id='sdPreviewEffect0';
        while(effects.some(effect=>effect._id===id))id=`sdPreviewEffect${++index}`;
        const candidate:Record<string,unknown>={...structuredClone(effect),_id:id,disabled:false,transfer:false},data=record(candidate.system);
        const changes=(Array.isArray(data.changes)?data.changes:[]).map(record).filter(change=>change.key);
        if(changes.some(change=>!['initial','final'].includes(String(change.phase??'initial'))))return unknown('Effect applicability uses an unsupported preparation phase.');
        const initial=Array.isArray(candidate.statuses)&&candidate.statuses.length>0||changes.some(change=>(change.phase??'initial')==='initial');
        const final=!initial&&changes.length>0;
        // With no statuses or changes, native D&D first checks the predicate
        // after final effects. A neutral condition cannot change this inert
        // candidate's preparation, and lets structural suppression be checked.
        if(!initial&&!final)candidate.system={...data,conditions:'{}'};
        actor.effects=[...effects,candidate];
        const prepared=prepare(actor),plan=final?prepared.final?.plan:prepared.effects;
        const entry=plan?.entries.find(entry=>!entry.item&&entry.source._id===id);
        if(!plan||plan.issues.length||!entry||entry.eligibility==='pending')
            return unknown('Effect applicability needs additional recipient context.');
        if(candidate.type==='condition'){
            // Native ConditionData.isSuppressed reads the current trait set,
            // even when immunity changed after initial condition preparation.
            const finalImmunity=prepared.context.finalTraits?.['system.traits.ci.value'];
            const immunity=finalImmunity?finalImmunity.value:pathValue(prepared.context.actor,'system.traits.ci.value')??[];
            if(prepared.projection?.issues.some(issue=>/^system\.traits\.ci(?:\.|:)/.test(issue))||finalImmunity?.reason||!Array.isArray(immunity)||immunity.some(value=>typeof value!=='string'))
                return unknown('Condition rider immunity needs a qualified prepared value.');
            if(immunity.includes(data.type))return {active:false};
            if(entry.reason==='Recorded condition immunity.')return {active:true};
        }
        if(entry.eligibility==='eligible'&&!initial&&!final){
            const current=executionContext(prepared.context);
            current.phaseNumbers={...prepared.final?.phaseContext.phaseNumbers,...Object.fromEntries(Object.entries(current.finalNumbers??{}).map(([key,value])=>[key.slice(7),value.value]))};
            const filter=completedPredicate(current,data.conditions);
            if(filter.status!=='ready')return unknown('Effect applicability needs additional recipient context.');
            return {active:filter.matches};
        }
        return {active:entry.eligibility==='eligible'};
    };
}
