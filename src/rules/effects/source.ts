import type { RuleCell, RuleSection } from '../model';
import { record, text, number } from '../shared/source';
import type { ConditionState } from '../shared/conditions';
import type { RulesContext } from '../shared/context';
import { planEffects, type EffectPlan } from './plan';
import { CONDITION_STATUS_LABELS_606 } from '../../logic/native/6.0.6/condition-identities';

/** Shared normalized inspection; source eligibility is not final effect application. */
export function sourceEffects(context: RulesContext, plan = planEffects(context)): RuleSection[] {
    return plan.entries.map(entry => {
        const cells: RuleCell[] = [
            { id: 'owner', label: 'Source', state: 'source', value: entry.owner },
            { id: 'state', label: 'Stored state', state: 'source', value: entry.source.disabled === true ? 'Disabled' : 'Enabled' },
            { id: 'type', label: 'Effect type', state: 'source', value: text(entry.source.type) ?? 'base' },
            { id: 'eligibility', label: 'Base eligibility', state: entry.eligibility === 'pending' ? 'pending' : 'base',
                value: entry.eligibility === 'eligible' ? 'Eligible' : entry.eligibility === 'excluded' ? 'Excluded' : null, note: entry.reason },
        ];
        for (const change of entry.changes) {
            const value = change.value === undefined ? 'Unrecorded value' : JSON.stringify(change.value);
            cells.push({ id: `change-${change.index}`, label: change.key || 'Unknown target', state: 'source',
                value: `${change.operation}: ${value}`, detail: `${change.phase} phase${change.priority === null ? '' : ` · priority ${change.priority}`}` });
        }
        cells.push({ id: 'application', label: 'Effective application', state: 'pending', value: null,
            note: entry.changesIssue ?? 'Base eligibility is mapped separately from ordering, target composition and effective totals.' });
        return { id: entry.id, title: entry.name, ruleId: 'effects/source', cells };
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
