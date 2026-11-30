import {applyBooleanFlag606,BOOLEAN_FLAG_KEYS_606} from '../../logic/preparation/flag-effects';
import {sourceRuleFlags606} from '../../logic/preparation/rule-flags';
import type {RulesContext} from '../shared/context';
import {pathValue} from '../shared/source';
import type {EffectPlan} from './plan';
import {effectPriority} from './numeric';
import {initialPredicate} from './predicates';
import {needsOriginContext} from './replacement';
export const finalFlagTarget=(key:string)=>key.startsWith('flags.dnd5e.')&&(BOOLEAN_FLAG_KEYS_606 as readonly string[]).includes(key.slice(12));
export interface FinalFlagResult {key:string;value:boolean|null;reason?:string;applied:number}
/** Native Boolean change operations against phase-entry predicates. Prepared
 * capacities/passives keep the initial flags; fresh roll consumers use these. */
export function composeFinalFlags(context:RulesContext,plan:EffectPlan):FinalFlagResult[]{
    const state=sourceRuleFlags606(context.actor),results=new Map<string,FinalFlagResult>();
    const changes=plan.entries.filter(entry=>entry.eligibility!=='excluded').flatMap(entry=>entry.changes.map(change=>({entry,change})))
        .filter(({change})=>change.phase==='final'&&finalFlagTarget(change.key)).sort((a,b)=>effectPriority(a.change)-effectPriority(b.change));
    for(const {entry,change} of changes){
        let result=results.get(change.key);
        if(!result){const raw=pathValue(context.actor,change.key);result={key:change.key,value:raw===true,applied:0,...(raw!=null&&typeof raw!=='boolean'?{reason:'Prepared Boolean flag is malformed.'}:{})};results.set(change.key,result);}
        if(result.reason)continue;
        const predicate=initialPredicate(context,change.conditions);
        const reason=entry.changesIssue??(entry.eligibility==='pending'?entry.reason:undefined)??(predicate.status!=='ready'?'Prepared flag predicate is unavailable.':undefined)??(needsOriginContext(change)?'Origin replacement context is unavailable.':undefined);
        if(reason){result.value=null;result.reason=reason;continue;}
        if(predicate.status!=='ready'||!predicate.matches)continue;
        const applied=applyBooleanFlag606(state,{key:change.key,type:change.operation,value:change.value,phase:'final',effectId:entry.id,order:change.index,priority:effectPriority(change)});
        if('value' in applied){result.value=applied.value;result.applied++;}else{result.value=null;result.reason=applied.reason;}
    }
    return [...results.values()];
}
