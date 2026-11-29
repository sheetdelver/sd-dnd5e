import {configureRules606, type RuleRoll606, type RuleSnapshot606} from '../../logic/preparation/applied-rules';
import type {EffectChange as RegisteredRule} from '../../logic/preparation/effects';
import type {RulesContext} from '../shared/context';
import {record} from '../shared/source';
import type {EffectChange, EffectPlan} from './plan';

const CATEGORIES = ['d20','check','save','attack'];
const TYPES = ['dnd5e.bonus','dnd5e.advantage','dnd5e.minimum','dnd5e.maximum'];
export const isRollRule = (change:EffectChange) => (CATEGORIES.includes(change.key) && TYPES.includes(change.operation)) || (['damage','healing'].includes(change.key) && change.operation==='dnd5e.bonus');
export interface CatalogRollRules {snapshot:RuleSnapshot606; issues:Record<string,string[]>}

/** Register initial actor rules once; conditions are evaluated again for each configured roll. */
export function collectRollRules(plan:EffectPlan):CatalogRollRules {
    const rows:RegisteredRule[]=[],issues:Record<string,string[]>={};
    for(const entry of plan.entries) {
        if(entry.eligibility==='excluded')continue;
        for(const change of entry.changes.filter(isRollRule)) {
            const reason=entry.eligibility==='pending'?entry.reason:change.phase!=='initial'?'Later-phase roll rule registration is not mapped.'
                :change.replacement&&change.replacement!=='target'?'Origin replacement for roll rules is not mapped.':undefined;
            if(reason){(issues[change.key]??=[]).push(reason);continue;}
            rows.push({effectId:entry.id,itemId:entry.item?String(entry.item._id):null,key:change.key,type:change.operation,value:change.value,
                phase:'initial',priority:change.priority??100,order:rows.length,ruleCondition:change.conditions,effectCondition:record(entry.source.system).conditions});
        }
    }
    rows.sort((a,b)=>a.priority-b.priority||a.order-b.order);
    return {snapshot:{prepared:rows,execution:rows},issues};
}

/** Shared numeric bonuses/mode counts/bounds. Unknown predicates affect their category only. */
export function rollRules(context:RulesContext,category:'check'|'save'|'attack',roll:RuleRoll606,bindings=context.bindings, skipBonus=false,item?:Record<string,unknown>) {
    const rules=rulesForItem(context,item);
    const snapshot=rules?.snapshot??{prepared:[],execution:[]};
    const selected=skipBonus?{prepared:snapshot.prepared.filter(row=>row.type!=='dnd5e.bonus'),execution:snapshot.execution.filter(row=>row.type!=='dnd5e.bonus')}:snapshot;
    const result=configureRules606(selected,category,roll,bindings);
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
