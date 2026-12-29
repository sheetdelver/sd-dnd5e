import {classFilterData} from '../../logic/preparation/class-filter-data';
import {configuredPredicateData} from '../effects/configured-predicates';
import {executionExpressions} from '../shared/phase-values';
import {rulesForItem} from '../effects/roll-rules';
import {ruleCondition606, type RuleRoll606} from '../../logic/preparation/applied-rules';
import type {RulesContext} from '../shared/context';
import {boundFormula, simpleRollFormula} from './formulas';

export interface DamageRulePart {roll:RuleRoll606; bindings:Record<string,number>}
export interface DamageRuleBonus {formula:string|null; reason?:string}

/** Native6.1.2 AppliedRules.filterWith: each rule contributes to its first matching
 * part only. A new variant starts a new consumption set; no persistent cache. */
export function damageRuleBonuses(context:RulesContext,category:'damage'|'healing',parts:DamageRulePart[],item?:Record<string,unknown>):DamageRuleBonus[] {
    parts=parts.map(part=>({...part,roll:{...part.roll,classData:classFilterData(context.actor,part.bindings),predicateData:configuredPredicateData(context,item,part.bindings)}}));
    const rules=rulesForItem(context,item);
    const rows=rules?.snapshot.execution.filter(row=>row.key===category)??[];
    const results:DamageRuleBonus[]=parts.map(()=>({formula:''}));
    const consumed=new Set<number>();
    const unavailable=(reason:string)=>parts.map(()=>({formula:null,reason}));
    const issues=rules?.issues[category];
    if(issues?.length)return unavailable(issues[0]);
    for(const [index,part] of parts.entries()) for(const [ruleIndex,row] of rows.entries()) {
        if(consumed.has(ruleIndex))continue;
        const effect=ruleCondition606(row.effectCondition,part.roll,part.bindings),condition=ruleCondition606(row.ruleCondition,part.roll,part.bindings);
        // If an earlier part is unknown, later allocation cannot safely be inferred.
        if(effect.status!=='ready'||condition.status!=='ready')return unavailable('A damage/healing rule needs unavailable predicate context.');
        if(!effect.matches||!condition.matches)continue;
        consumed.add(ruleIndex);
        if(row.value==null||row.value==='')continue;
        if(typeof row.value!=='string'&&typeof row.value!=='number')return unavailable('A damage/healing rule has an unsupported formula.');
        const raw=String(row.value),resolved=boundFormula(raw,part.bindings,executionExpressions(context));
        if(resolved===null||!simpleRollFormula(resolved))return unavailable('A damage/healing rule formula needs interpretation.');
        results[index].formula += `${results[index].formula?' + ':''}(${raw})`;
    }
    return results;
}
