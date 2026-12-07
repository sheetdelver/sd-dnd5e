import type { RuleCell, RuleSection } from '../model';
import { record, text, number } from '../shared/source';
import type { ConditionState } from '../shared/conditions';
import type { RulesContext } from '../shared/context';
import { planEffects, type EffectPlan, type EffectEntry } from './plan';
import {localEffectDependency} from './dependency';
import { CONDITION_STATUS_LABELS_606 } from '../../logic/native/6.0.6/condition-identities';

/** A source record is neither proof of a cast nor proof of current applicability. */
function inspectionStatus(entry:EffectEntry,current:RulesContext,currentPlan:EffectPlan):RuleCell {
    const result=(value:string,note?:string):RuleCell=>({id:'status',label:'Effect status',state:'source',value,note});
    if(entry.reason.includes('template'))return result('Stored definition','Available for an activity to apply; not an active effect on this item or character.');
    if(entry.source.disabled===true)return result('Inactive','This effect is disabled.');
    if(entry.item&&entry.source.transfer===false)return result('Not applied','Stored on the item, but not applied.');
    if(entry.item&&entry.source.type==='enchantment'){
        const item=current.owned.find(item=>item._id===entry.item!._id);
        const state=item&&localEffectDependency(current,item,entry.source._id);
        if(!state)return result('Unresolved','The effect’s current applicability could not be established.');
        if(state.status==='inactive')return result('Inactive',state.reason);
        if(state.status==='unavailable')return result('Unresolved',state.reason);
        if(current.itemIssues?.[String(entry.item._id)]?.length)return result('Unresolved','This item has effect calculations that are not supported yet.');
        return result('Active','This enchantment currently modifies the item. This is not a record of when it was cast.');
    }
    const evaluated=currentPlan.entries.find(candidate=>candidate.id===entry.id)??entry;
    return evaluated.eligibility==='pending'?result('Unresolved',evaluated.reason)
        :evaluated.eligibility==='excluded'?result('Inactive',evaluated.reason)
        :result('Eligible','This effect is eligible to affect the character; eligibility alone does not confirm every change is supported.');
}

/** Shared normalized inspection; source eligibility is not final effect application. */
export function sourceEffects(context: RulesContext, plan = planEffects(context), current = context, currentPlan = plan): RuleSection[] {
    return plan.entries.map(entry => {
        const cells: RuleCell[] = [
            { id: 'owner', label: 'Source', state: 'source', value: entry.owner },
            inspectionStatus(entry,current,currentPlan),
            { id: 'state', technical:true, label: 'Stored disabled flag', state: 'source', value: entry.source.disabled === true },
            { id: 'type', technical:true, label: 'Effect type', state: 'source', value: text(entry.source.type) ?? 'base' },
            { id: 'eligibility', technical:true, label: 'Character effect eligibility', state: entry.eligibility === 'pending' ? 'pending' : 'base',
                value: entry.eligibility === 'eligible' ? 'Eligible' : entry.eligibility === 'excluded' ? 'Excluded' : null, note: entry.reason },
        ];
        if (entry.source.type === 'enchantment') cells.push({id:'scope',label:'Effect scope',state:'source',value:'Item enchantment',note:'Describes what the effect can modify, not whether it is active.'});
        for (const change of entry.changes) {
            const value = change.value === undefined ? 'Unrecorded value' : JSON.stringify(change.value);
            cells.push({ id: `change-${change.index}`, technical:true, label: change.key || 'Unknown target', state: 'source',
                value: `${change.operation}: ${value}`, detail: `${change.phase} phase${change.priority === null ? '' : ` · priority ${change.priority}`}` });
        }
        if (entry.changesIssue) cells.push({id:'application',technical:true,label:'Change definitions',state:'pending',value:null,note:entry.changesIssue});
        return { id: entry.id, title: entry.name, ruleId: 'effects/source', itemId: entry.item ? text(entry.item._id) ?? undefined : undefined, cells };
    });
}

export function conditionSection(plan: EffectPlan, state?: ConditionState): RuleSection {
    const cells: RuleCell[] = plan.entries.filter(entry => entry.statuses.length || entry.source.type === 'condition').map(entry => {
        const data = record(entry.source.system), level = number(data.level);
        const statuses = entry.statuses.map(status => CONDITION_STATUS_LABELS_606[status] ?? status).join(', ');
        return { id: entry.id, label: entry.name, state: 'source',
            value: entry.eligibility === 'eligible' ? state && entry.statuses.length && !entry.statuses.some(status => state.statuses.has(status)) ? 'Immune' : 'Active' : entry.eligibility === 'excluded' ? 'Excluded' : 'Needs evaluation',
            detail: [statuses || text(data.type), level !== null ? `Level ${level}` : null].filter(Boolean).join(' · '), note: entry.reason };
    });
    if (!cells.length) cells.push({ id: 'none', label: 'Conditions', state: 'source', value: 'None recorded' });
    if (state?.issues.length) cells.push({ id: 'condition-context', label: 'Condition calculations', state: 'pending', value: null, note: state.issues.join(' ') });
    if (plan.issues.length) cells.push({ id: 'context', label: 'Additional effects', state: 'pending', value: null, note: plan.issues.join(' ') });
    return { id: 'conditions', title: 'Conditions', ruleId: 'character/conditions', cells };
}
