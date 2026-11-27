import type { RuleCell } from '../model';
import { number, pending, record, text } from './source';

/** Base class-scale lookup, independent of effects. No advancement grants are reapplied. */
export function classScales(item: unknown, classLevel: number | null, isPrimary: boolean | null): RuleCell[] {
    const raw = record(record(item).system).advancement;
    const entries = Array.isArray(raw) ? raw : Object.values(record(raw));
    return entries.filter(entry => record(entry).type === 'ScaleValue').map((entry, index) => {
        const advancement = record(entry), config = record(advancement.configuration);
        const id = `scale-${String(advancement._id ?? index)}`;
        const label = `${text(advancement.title) ?? text(config.identifier) ?? 'Class scale'} (base progression)`;
        const restriction = text(advancement.classRestriction);
        if (restriction && (!['primary', 'secondary'].includes(restriction) || isPrimary === null))
            return pending(id, label, 'Resolve the original class before applying this restricted scale.');
        if ((restriction === 'primary' && isPrimary === false) || (restriction === 'secondary' && isPrimary === true))
            return { id, label, state: 'base', value: 'Not applicable to this class' };
        if (classLevel === null || !Number.isInteger(classLevel) || classLevel < 0)
            return pending(id, label, 'A valid class level is needed.');
        if (!['number', 'string'].includes(String(config.type)))
            return pending(id, label, 'This progression value type is not mapped yet.');
        const steps = Object.entries(record(config.scale));
        if (steps.some(([level]) => !/^\d+$/.test(level)))
            return pending(id, label, 'Progression contains an invalid level.');
        // Native valueForLevel inherits omitted properties from earlier levels.
        const selected = steps.filter(([level]) => Number(level) <= classLevel)
            .sort(([a], [b]) => Number(b) - Number(a))
            .map(([, value]) => record(value).value).find(value => value !== null && value !== undefined);
        const value = config.type === 'number' ? number(selected) : text(selected);
        if (value === null) return { id, label, state: 'missing', value: null, note: 'No value at this class level.' };
        return { id, label, state: 'base', value, note: 'From owned advancement; effect adjustments are not mapped yet.' };
    });
}
