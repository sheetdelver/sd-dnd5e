import {ownedScale,type RulesContext} from '../shared/context';
import {boundedRollFormula} from '../shared/dice-expression';
import {rebuildDiceScale} from '../shared/progression';
import {applyTraitSet606,initializeTraitSet606} from '../../logic/preparation/trait-fields';
import {applyCustomString606} from '../../logic/preparation/trait-strings';
import {effectPriority} from './numeric';
import {initialPredicate} from './predicates';
import {needsOriginContext} from './replacement';
import type {EffectPlan} from './plan';

export interface ScaleTextResult {key:string;value:string|string[]|null;reason?:string;applied:number}
export function scaleTextTarget(context:RulesContext,key:string):boolean{
    const scale=ownedScale(context,key);
    return !!scale&&(scale.type==='dice'&&key.endsWith('.modifiers')||scale.type==='string'&&key.endsWith('.value')||scale.type==='usage'&&key.endsWith('.period'));
}
/** Native StringField/SetField operations, on a uniquely owned advancement.
 * Text is not executable code; formula use still passes the bounded engine. */
export function composeScaleText(context:RulesContext,plan:EffectPlan,phase:'initial'|'final'):ScaleTextResult[]{
    const rows=plan.entries.filter(entry=>entry.eligibility!=='excluded').flatMap(entry=>entry.changes.map(change=>({entry,change})))
        .filter(({change})=>change.phase===phase&&scaleTextTarget(context,change.key)).sort((a,b)=>effectPriority(a.change)-effectPriority(b.change));
    const results=new Map<string,ScaleTextResult>();
    for(const {entry,change}of rows){
        const scale=ownedScale(context,change.key)!,set=change.key.endsWith('.modifiers'),period=change.key.endsWith('.period');
        const result=results.get(change.key)??{key:change.key,value:set?initializeTraitSet606(scale.modifiers):period?scale.period??null:typeof scale.cell.value==='string'?scale.cell.value:null,applied:0};
        results.set(change.key,result);
        const fail=(reason:string)=>{result.value=null;result.reason=reason;};
        if(result.reason)continue;
        if(plan.issues.length||plan.entries.some(row=>row.eligibility!=='excluded'&&row.changesIssue)){fail('Some source changes are unavailable.');continue;}
        if(entry.eligibility==='pending'){fail(entry.reason);continue;}
        const predicate=initialPredicate(context,change.conditions);
        if(predicate.status!=='ready'){fail('Scale change predicate context is unavailable.');continue;}
        if(!predicate.matches)continue;
        if(needsOriginContext(change)){fail('Scale change origin context is unavailable.');continue;}
        if(result.value===null){fail('Owned scale starting value is unavailable.');continue;}
        const value=set&&Array.isArray(result.value)?applyTraitSet606(result.value,change.operation,Array.isArray(change.value)?JSON.stringify(change.value):change.value,()=>true)?.value??null
            :typeof result.value==='string'?applyCustomString606(result.value,change.operation,change.value):null;
        if(value===null||period&&value===''){fail('Scale text operation requires supported literal values.');continue;}
        result.value=value;result.applied++;
    }
    return [...results.values()];
}

export function applyScaleText(context:RulesContext,results:ScaleTextResult[],phase:'initial'|'final'):void{
    for(const result of results){
        const scale=ownedScale(context,result.key)!;
        const path=result.key.slice(7,result.key.lastIndexOf('.'));
        if(result.key.endsWith('.period')){
            if(phase==='final')(context.finalScalePeriods??={})[path]=typeof result.value==='string'?result.value:null;
            else {scale.period=typeof result.value==='string'?result.value:undefined;delete context.periods[path];if(scale.period)context.periods[path]=scale.period;}
            continue;
        }
        const current=phase==='final'?structuredClone(scale):scale;
        if(current.type==='dice'){
            // Count/faces may already have final changes; metadata is composed
            // independently, then every live alias is rebuilt together.
            const numeric=phase==='final'?Object.entries(context.finalNumbers??{}).filter(([key])=>key.startsWith(`system.${path}.`)).map(([key,value])=>({key,...value})):[];
            current.modifiers=Array.isArray(result.value)?result.value:[];
            rebuildDiceScale(current,[...numeric,...(result.reason?[{key:result.key,value:null,reason:result.reason}]:[])]);
        }else{
            current.cell={...current.cell,value:typeof result.value==='string'?result.value:null,state:result.reason?'pending':'calculated',note:result.reason??'Owned string advancement with effect adjustments.'};
            current.fields=typeof result.value==='string'?{value:result.value}:{};
            current.expression=typeof result.value==='string'&&boundedRollFormula(result.value)?result.value:undefined;
        }
        scale.cell=current.cell;
        const aliases=current.type==='dice'?['','die','denom']:['','value'];
        for(const field of aliases){
            const key=field?`${path}.${field}`:path,value=field&&field!=='value'?current.fields?.[field]:current.expression;
            if(phase==='final')(context.finalScaleExpressions??={})[key]=typeof value==='string'?value:null;
            else {delete context.expressions[key];if(typeof value==='string')context.expressions[key]=value;}
        }
    }
}
