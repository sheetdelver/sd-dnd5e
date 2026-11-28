import type { RuleCell } from '../model';
import { number, pending, record, text } from './source';

export interface ScaleResult { identifier: string | null; cell: RuleCell; numeric?: number; expression?: string; period?: string }
export function advancements(item: unknown): Record<string, unknown>[] {
    const raw = record(record(item).system).advancement;
    return (Array.isArray(raw) ? raw : Object.values(record(raw))).map(record);
}

/** Native ScaleValue's property inheritance, without effects or reapplied grants. */
export function resolveScales(item: unknown, level: number | null, primary: boolean | null): ScaleResult[] {
    return advancements(item).filter(entry => entry.type === 'ScaleValue').map((advancement, index) => {
        const config = record(advancement.configuration), identifier = text(config.identifier);
        const id = `scale-${String(advancement._id ?? index)}`;
        const label = `${text(advancement.name) ?? text(advancement.title) ?? identifier ?? 'Class scale'} (base progression)`;
        const fail = (note: string): ScaleResult => ({ identifier, cell: pending(id, label, note) });
        const restriction = text(advancement.classRestriction);
        if (restriction && (!['primary', 'secondary'].includes(restriction) || primary === null))
            return fail('Resolve the original class before applying this restricted scale.');
        if ((restriction === 'primary' && primary === false) || (restriction === 'secondary' && primary === true))
            return { identifier, cell: { id, label, state: 'base', value: 'Not applicable to this class' } };
        if (level === null || !Number.isInteger(level) || level < 0) return fail('A valid advancement level is needed.');
        if (!['number', 'string', 'usage', 'dice'].includes(String(config.type))) return fail('This progression value type is not mapped yet.');
        const steps = Object.entries(record(config.scale));
        if (steps.some(([key]) => !/^\d+$/.test(key))) return fail('Progression contains an invalid level.');
        const merged: Record<string, unknown> = {};
        for (const [, raw] of steps.filter(([key]) => Number(key) <= level).sort(([a], [b]) => Number(a) - Number(b)))
            for (const [key, value] of Object.entries(record(raw))) if (value !== null && value !== undefined) merged[key] = value;
        let value: RuleCell['value'] = null, numeric: number | undefined;
        if (config.type === 'string') value = text(merged.value);
        else if (config.type === 'dice') {
            const faces = number(merged.faces), count = number(merged.number);
            if (Array.isArray(merged.modifiers) && merged.modifiers.length) return fail('Modified scale dice are not mapped yet.');
            if (faces !== null && Number.isInteger(faces) && faces > 0 && (count === null || Number.isInteger(count) && count >= 0))
                value = `${count ?? ''}d${faces}`;
        } else {
            value = number(merged.value);
            if (config.type === 'usage' && value !== null && (!Number.isInteger(value) || value < 0)) return fail('Usage progression needs a nonnegative integer.');
            if (typeof value === 'number') numeric = value;
        }
        const period = text(merged.period) ?? undefined;
        return { identifier, numeric, expression: config.type === 'dice' && typeof value === 'string' ? value : undefined, period, cell: { id, label, state: value === null ? 'missing' : 'base', value,
            note: value === null ? 'No value at this level.' : 'From owned advancement; effect adjustments are not included.' } };
    });
}
export const classScales = (item: unknown, level: number | null, primary: boolean | null): RuleCell[] =>
    resolveScales(item, level, primary).map(result => result.cell);
