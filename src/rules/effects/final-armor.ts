import type {RulesContext} from '../shared/context';
import {pathValue} from '../shared/source';
import {composeArmorFormulas,type ArmorFormula} from '../items/armor/calculations';
import {effectPriority} from './numeric';
import {initialPredicate} from './predicates';
import {needsOriginContext} from './replacement';
import type {EffectPlan} from './plan';

export const finalArmorTarget=(key:string)=>key==='system.attributes.ac.formulas';
export interface FinalArmorResult {value:ArmorFormula[]|null;reason?:string;applied:number}
/** Final AC arrays change their prepared list, not the already selected AC. */
export function composeFinalArmor(context:RulesContext,plan:EffectPlan):FinalArmorResult|undefined{
    const rows=plan.entries.filter(entry=>entry.eligibility!=='excluded').flatMap(entry=>entry.changes.map(change=>({entry,change})))
        .filter(({change})=>change.phase==='final'&&finalArmorTarget(change.key)).sort((a,b)=>effectPriority(a.change)-effectPriority(b.change));
    if(!rows.length)return;
    const source=pathValue(context.actor,'system.attributes.ac.formulas');
    const result:FinalArmorResult={value:Array.isArray(source)?source:null,applied:0};
    const fail=(reason:string)=>{result.value=null;result.reason=reason;};
    for(const {entry,change}of rows){
        if(result.reason)break;
        if(plan.issues.length||plan.entries.some(row=>row.eligibility!=='excluded'&&row.changesIssue)){fail('Some source changes are unavailable.');continue;}
        if(entry.eligibility==='pending'){fail(entry.reason);continue;}
        const predicate=initialPredicate(context,change.conditions);
        if(predicate.status!=='ready'){fail('AC formula predicate context is unavailable.');continue;}
        if(!predicate.matches)continue;
        if(needsOriginContext(change)){fail('AC formula origin context is unavailable.');continue;}
        if(result.value===null){fail('Prepared AC formulas are unavailable.');continue;}
        const value=composeArmorFormulas(result.value,change.value,change.operation,entry.name);
        if(value===null){fail('AC formula change requires supported add/override entries.');continue;}
        result.value=value as ArmorFormula[];result.applied++;
    }
    return result;
}
