import {classFilterData} from '../../logic/preparation/class-filter-data';
import {configuredPredicateData} from './configured-predicates';
import {needsOriginContext} from './replacement';
import { executionBindings,executionExpressions } from '../shared/phase-values';
import {rollBonus} from '../shared/bonus';
import {configureRules606, ruleCondition606, type RuleRoll606, type RuleSnapshot606} from '../../logic/preparation/applied-rules';
import type {EffectChange as RegisteredRule} from '../../logic/preparation/effects';
import type {RulesContext} from '../shared/context';
import {record} from '../shared/source';
import type {EffectChange, EffectPlan} from './plan';

const CATEGORIES = ['d20','check','save','attack'];
const TYPES = ['dnd5e.bonus','dnd5e.advantage','dnd5e.minimum','dnd5e.maximum'];
export const isRollRule = (change:EffectChange) => (CATEGORIES.includes(change.key) && TYPES.includes(change.operation)) || (['damage','healing'].includes(change.key) && change.operation==='dnd5e.bonus');
export interface CatalogRollRules {snapshot:RuleSnapshot606; issues:Record<string,string[]>}

/** Register initial actor rules once; conditions are evaluated again for each configured roll. */
export function collectRollRules(plan:EffectPlan,finalPlan:EffectPlan=plan):CatalogRollRules {
    const rows:RegisteredRule[]=[],issues:Record<string,string[]>={};
    const entries=[...plan.entries.map(entry=>({...entry,changes:entry.changes.filter(change=>change.phase!=='final')})),...finalPlan.entries.map(entry=>({...entry,changes:entry.changes.filter(change=>change.phase==='final')}))];
    for(const entry of entries) {
        if(entry.eligibility==='excluded')continue;
        for(const change of entry.changes.filter(isRollRule)) {
            const reason=entry.eligibility==='pending'?entry.reason:!['initial','final'].includes(change.phase)?'Unknown roll rule preparation phase.'
                :needsOriginContext(change)?'Origin replacement for roll rules is not mapped.':undefined;
            if(reason){(issues[change.key]??=[]).push(reason);continue;}
            rows.push({effectId:entry.id,itemId:entry.item?String(entry.item._id):null,key:change.key,type:change.operation,value:change.value,
                phase:change.phase as 'initial'|'final',priority:change.priority??100,order:rows.length,ruleCondition:change.conditions,effectCondition:record(entry.source.system).conditions});
        }
    }
    rows.sort((a,b)=>Number(a.phase==='final')-Number(b.phase==='final')||a.priority-b.priority||a.order-b.order);
    return {snapshot:{prepared:rows.filter(row=>row.phase==='initial'),execution:rows},issues};
}

/** Shared numeric bonuses/mode counts/bounds. Unknown predicates affect their category only. */
export function rollRules(context:RulesContext,category:'check'|'save'|'attack',roll:RuleRoll606,bindings:Record<string,number>|undefined=undefined, skipBonus=false,item?:Record<string,unknown>,phase:'prepared'|'execution'='execution', bonusContext?: Pick<RulesContext,'bindings'|'expressions'>) {
    bindings ??= phase === 'execution' ? executionBindings(context) : context.bindings;
    roll={...roll,classData:classFilterData(context.actor,bindings),predicateData:configuredPredicateData(context,item,bindings,phase)};
    const rules=rulesForItem(context,item);
    const snapshot=rules?.snapshot??{prepared:[],execution:[]};
    const selected={prepared:snapshot.prepared.filter(row=>row.type!=='dnd5e.bonus'),execution:snapshot.execution.filter(row=>row.type!=='dnd5e.bonus')};
    const result:ReturnType<typeof configureRules606>&{diceBonus?:string}=configureRules606(selected,category,roll,bindings,phase);
    if(!skipBonus) {
        const values:string[]=[];
        for(const key of ['d20',category])for(const row of snapshot[phase].filter(row=>row.key===key&&row.type==='dnd5e.bonus')) {
            const effect=ruleCondition606(row.effectCondition,roll,bindings),condition=ruleCondition606(row.ruleCondition,roll,bindings);
            if(effect.status!=='ready'||condition.status!=='ready'){result.reason??='Applied rule condition snapshot/property requires qualification';continue;}
            if(!effect.matches||!condition.matches||row.value==null||row.value==='')continue;
            if(typeof row.value!=='number'&&typeof row.value!=='string'){result.reason??='Applied rule bonus needs a formula.';continue;}
            values.push(String(row.value));
        }
        const bonus=rollBonus(values.join(' + '),bonusContext ?? {bindings,expressions:phase==='execution'?executionExpressions(context):context.expressions});
        if(bonus.flat===null)result.reason??='Applied rule expression/reference requires qualification';
        else {result.bonus=bonus.flat;result.diceBonus=bonus.dice;}
    }
    const reasons=[...(rules?.issues.d20??[]),...(rules?.issues[category]??[])];
    result.reason??=reasons[0];
    return result;
}

/** Native collection keeps Actor registrations before the selected Item's rules.
 * The D20/category grouping remains in the shared evaluator. Never transfer an
 * enchantment registration to unrelated attacks or actor checks. */
export function rulesForItem(context:RulesContext,item?:Record<string,unknown>):CatalogRollRules|undefined {
    const actor=context.rollRules,local=item?context.itemRollRules?.[String(item._id)]:undefined;
    if(!local)return actor;
    const issues:Record<string,string[]>=Object.create(null);
    for(const source of [actor?.issues,local.issues])for(const [key,values] of Object.entries(source??{})) (issues[key]??=[]).push(...values);
    return {snapshot:{prepared:[...actor?.snapshot.prepared??[],...local.snapshot.prepared],execution:[...actor?.snapshot.execution??[],...local.snapshot.execution]},issues};
}
