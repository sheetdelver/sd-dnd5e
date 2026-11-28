import type { RuleCell } from '../model';
import { number, record, text } from './source';
import { deterministicFormula606 as formula } from '../../logic/preparation/deterministic-formula';

type Summary = Pick<RuleCell, 'state' | 'value' | 'note'>;
export function resourceSummary(source: unknown, bindings: Record<string, number>): Summary {
    const uses = record(source);
    if (uses.max === undefined || uses.max === null || uses.max === '') return { state: 'source', value: 'No configured limit' };
    const max = formula(uses.max, bindings), spent = uses.spent === undefined ? 0 : number(uses.spent);
    if (max === null || spent === null || max < 0 || spent < 0 || !Number.isInteger(max) || !Number.isInteger(spent))
        return { state: 'pending', value: null, note: 'Resource maximum or spent counter needs a valid formula/source.' };
    return { state: 'base', value: `${Math.max(0, Math.min(max, max - spent))} / ${max}`, note: 'Remaining / base maximum; effects excluded.' };
}

const PERIODS: Record<string, string> = { sr: 'Short rest', lr: 'Long rest', day: 'Day', dawn: 'Dawn', dusk: 'Dusk', recharge: 'Recharge roll', turn: 'Turn', round: 'Round' };
export function recoverySummary(source: unknown, bindings: Record<string, number>, periods: Record<string, string>): Summary {
    const recovery = record(source).recovery;
    if (recovery === undefined || Array.isArray(recovery) && !recovery.length) return { state: 'source', value: 'No recovery configured' };
    const pending: Summary = { state: 'pending', value: null, note: 'Recovery period or formula needs interpretation.' };
    if (!Array.isArray(recovery)) return pending;
    const rows: string[] = [];
    for (const source of recovery) {
        const row = record(source), period = text(row.period) ?? 'lr';
        const resolved = period.startsWith('@scale.') ? periods[period.slice(1)] : period;
        if (!resolved) return pending;
        if (resolved === 'recharge') { rows.push(`Recharge roll: ${text(row.formula) ?? '6'}`); continue; }
        const type = text(row.type) ?? 'recoverAll', label = PERIODS[resolved] ?? resolved;
        if (type === 'recoverAll') rows.push(`${label}: all uses`);
        else if (type === 'formula') {
            const value = formula(row.formula, bindings);
            rows.push(`${label}: ${value ?? text(row.formula) ?? 'unresolved formula'} use(s)`);
        } else return pending;
    }
    return { state: 'source', value: rows.join('; '), note: 'Configured recovery schedule; no recovery is executed here.' };
}
