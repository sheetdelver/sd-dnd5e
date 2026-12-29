import type { FieldMap, RuleCell } from '../model';

export function record(value: unknown): Record<string, unknown> {
    return value !== null && typeof value === 'object' && !Array.isArray(value)
        ? value as Record<string, unknown> : {};
}
export function pathValue(source: unknown, path: string): unknown {
    return path.split('.').reduce<unknown>((value, key) =>
        Object.hasOwn(record(value), key) ? record(value)[key] : undefined, source);
}
export function text(value: unknown): string | null {
    return typeof value === 'string' && value.trim() ? value : null;
}
export function number(value: unknown): number | null {
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
}
export function sourceCell(source: unknown, field: FieldMap): RuleCell {
    if (field.pending) return { id: field.id, label: field.label, state: 'pending', value: null, note: field.pending };
    if (field.operation === 'class-level-total') {
        const items = record(source).items;
        const levels = (Array.isArray(items) ? items : []).map(record)
            .filter(item => item.type === 'class').map(item => number(record(item.system).levels));
        const valid = levels.length > 0 && levels.every(level => level !== null && Number.isInteger(level) && level >= 0);
        return { id: field.id, label: field.label, state: valid ? 'base' : 'missing',
            value: valid ? levels.reduce<number>((sum, level) => sum + level!, 0) : null,
            note: valid ? field.note : 'A valid level is needed for each owned class.' };
    }
    const raw = pathValue(source, field.path ?? '');
    let value: RuleCell['value'] = null;
    switch (field.kind) {
        case 'number': value = number(raw); break;
        case 'boolean': value = typeof raw === 'boolean' ? raw : null; break;
        case 'list': value = Array.isArray(raw) && raw.every(v => typeof v === 'string') ? raw.join(', ') || 'None' : null; break;
        default: value = text(raw);
    }
    return { id: field.id, label: field.label, state: value === null ? 'missing' : 'source', value, note: field.note };
}
export const pending = (id: string, label: string, note: string): RuleCell =>
    ({ id, label, state: 'pending', value: null, note });

export function itemName(item: unknown): string {
    const system = record(record(item).system);
    return system.identified === false
        ? text(record(system.unidentified).name) ?? 'Unidentified item'
        : text(record(item).name) ?? 'Unnamed item';
}
