import {actorResourceField,actorResourceParents} from '../shared/actor-resources';
import {applyBooleanField} from '../../logic/preparation/boolean-field';
import {applyBooleanValue606,BOOLEAN_FLAG_KEYS_606} from '../../logic/preparation/flag-effects';
import type {RulesContext} from '../shared/context';
import {pathValue} from '../shared/source';
import type {EffectPlan} from './plan';
import {effectPriority} from './numeric';
import {initialPredicate} from './predicates';
import {needsOriginContext} from './replacement';
export const finalFlagTarget=(key:string)=>actorResourceField(key)==='boolean'||key==='system.attributes.movement.hover'||key.startsWith('flags.dnd5e.')&&(BOOLEAN_FLAG_KEYS_606 as readonly string[]).includes(key.slice(12));
export interface FinalFlagResult {key:string;value:boolean|null;reason?:string;applied:number}
/** Native Boolean change operations against phase-entry predicates. Prepared
 * capacities/passives keep the initial flags; fresh roll consumers use these. */
export function composeFinalFlags(context:RulesContext,plan:EffectPlan):FinalFlagResult[]{
    const results=new Map<string,FinalFlagResult>();
    const changes=plan.entries.filter(entry=>entry.eligibility!=='excluded').flatMap(entry=>entry.changes.map(change=>({entry,change})))
        .filter(({change})=>change.phase==='final'&&finalFlagTarget(change.key)).sort((a,b)=>effectPriority(a.change)-effectPriority(b.change));
    for(const {entry,change} of changes){
        let result=results.get(change.key);
        if(!result){const raw=pathValue(context.actor,change.key);const invalid=change.key==='system.attributes.movement.hover'?typeof raw!=='boolean':actorResourceField(change.key)?raw!==undefined&&typeof raw!=='boolean':raw!=null&&typeof raw!=='boolean';result={key:change.key,value:invalid?null:raw===true,applied:0,...(invalid?{reason:'Prepared Boolean field is unavailable.'}:{})};results.set(change.key,result);}
        if(actorResourceField(change.key)&&!actorResourceParents(context.actor,change.key)){result.value=null;result.reason='Resource parent data is malformed.';}
        if(result.reason)continue;
        const predicate=initialPredicate(context,change.conditions);
        const reason=entry.changesIssue??(entry.eligibility==='pending'?entry.reason:undefined)??(predicate.status!=='ready'?'Prepared flag predicate is unavailable.':undefined)??(needsOriginContext(change)?'Origin replacement context is unavailable.':undefined);
        if(reason){result.value=null;result.reason=reason;continue;}
        if(predicate.status!=='ready'||!predicate.matches)continue;
        const applied=(actorResourceField(change.key)==='boolean'||change.key==='system.attributes.movement.hover')?applyBooleanField(result.value===true,change.operation,change.value,context.bindings):applyBooleanValue606(result.value===true,change.operation,change.value);
        if('value' in applied){result.value=applied.value;result.applied++;}else{result.value=null;result.reason=applied.reason;}
    }
    return [...results.values()];
}
