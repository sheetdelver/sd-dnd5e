import type { FieldMap, RuleCell } from '../model';
import type { RulesContext } from './context';
import { advancements } from './progression';
import { itemName, number, record, sourceCell, text } from './source';
import { deterministicFormula606 } from '../../logic/preparation/deterministic-formula';
import { baseMaximumHP, baseHitDice } from './health';

import { resourceSummary, recoverySummary } from './resources';
interface Result { value: RuleCell['value']; state?: RuleCell['state']; note?: string }
type Operation = (source: Record<string, unknown>, context: RulesContext) => Result;
const wait = (note: string): Result => ({ value: null, state: 'pending', note });
const baseNote = 'Calculated from stored inputs; effect adjustments are not included.';

const operations: Partial<Record<NonNullable<FieldMap['operation']>, Operation>> = {
    'class-parent': (source, context) => {
        const parent = context.classOwners.get(source);
        return parent ? {value:itemName(parent),state:'source',note:'Linked by the recorded class identifier.'} : wait('This subclass needs one matching owned class.');
    },
    'base-proficiency': (_, context) => ({ value: context.proficiency, note: baseNote }),
    'base-hp-maximum': (_, context) => {
        const result = baseMaximumHP(context);
        return result.value === null ? wait(result.reason ?? 'HP is not mapped yet.') : { value: result.value, note: 'Uses a stored maximum override or base Constitution and recorded HP choices; conditions/effects are not included.' };
    },
    'base-hit-dice': (_, context) => ({ value: baseHitDice(context), note: baseNote }),
    'owned-grants': (source, context) => {
        const granted = context.grants.get(source) ?? [];
        const storedIds = advancements(source).flatMap(a => a.type === 'ItemGrant' ? Object.keys(record(record(a.value).added)) : []);
        const unresolved = [...new Set(storedIds)].filter(id => !context.owned.some(item => item._id === id)).length;
        return { value: granted.map(itemName).join(', ') || (unresolved ? null : 'No linked owned features'), state: unresolved ? 'pending' : 'source',
            note: unresolved ? `${unresolved} recorded grant(s) are missing from inventory.` : 'Exact owned-item links; grants are shown once and are not reapplied.' };
    },
    'recorded-choices': source => {
        const results = advancements(source).flatMap(a => {
            const selected = record(a.value), name = text(a.name) ?? String(a.type ?? 'Choice');
            if (Array.isArray(selected.chosen) && selected.chosen.length) return [`${name}: ${selected.chosen.filter(v => typeof v === 'string').join(', ')}`];
            if (a.type === 'Size' && text(selected.size)) return [`Size: ${selected.size}`];
            if (a.type === 'AbilityScoreImprovement' && Object.keys(record(selected.assignments)).length)
                return [`${name}: ${Object.entries(record(selected.assignments)).filter(([, v]) => typeof v === 'number').map(([key, value]) => `${key.toUpperCase()} +${value}`).join(', ')}`];
            return [];
        });
        return { value: results.join('; ') || 'No choices recorded', state: 'source', note: 'Recorded choices are already part of the Actor source; they are not added again.' };
    },
    'feature-origin': (source, context) => {
        const root = context.roots.get(source);
        return root === null ? wait('The feature’s recorded origin is missing or ambiguous.')
            : { value: root && root !== source ? itemName(root) : 'Independent feature', state: 'source' };
    },
    'resource-uses': (source, context) => resourceSummary(record(source.system).uses, context.bindings),
    'grant-resources': (source, context) => {
        const children = (context.grants.get(source) ?? []).filter(item => text(record(record(item.system).uses).max));
        if (!children.length) return { value: 'No linked resource pools', state: 'source' };
        return { value: children.map(item => {
            const result = operations['resource-uses']!(item, context);
            return `${itemName(item)}: ${result.value ?? 'not mapped yet'}`;
        }).join('; '), note: baseNote };
    },
    'resource-recovery': (source, context) => recoverySummary(record(source.system).uses, context.bindings, context.periods),
    'activity-formulas': (source, context) => {
        const raw = record(record(source.system).activities), rows: string[] = [];
        for (const activity of Object.values(raw).map(record)) {
            const title = text(activity.name) ?? itemName(source);
            if (activity.type === 'heal') {
                const healing = record(activity.healing), custom = record(healing.custom);
                if (Array.isArray(healing.modifiers) && healing.modifiers.length) return wait('Healing die modifiers are not mapped yet.');
                const formula = custom.enabled === true ? deterministicFormula606(custom.formula, context.bindings)
                    : deterministicFormula606(healing.bonus ?? '', context.bindings);
                if (formula === null) return wait('An activity formula needs an unresolved rule value.');
                const count = number(healing.number), faces = number(healing.denomination);
                if (custom.enabled !== true && (count === null) !== (faces === null)) return wait('The healing dice are incomplete.');
                const dice = custom.enabled !== true && count !== null && faces !== null ? `${count}d${faces}` : '';
                if (dice && (!Number.isInteger(count) || count! < 0 || !Number.isInteger(faces) || faces! <= 0)) return wait('Healing dice are invalid.');
                const value = dice ? `${dice}${formula ? ` ${formula < 0 ? '-' : '+'} ${Math.abs(formula)}` : ''}` : String(formula);
                const type = Array.isArray(healing.types) && healing.types.includes('temphp') ? 'temporary HP' : 'HP';
                rows.push(`${title}: ${value} ${type}`);
            } else if (activity.type === 'utility') {
                const formula = record(activity.roll).formula;
                if (text(formula)) {
                    const value = deterministicFormula606(formula, context.bindings);
                    if (value === null) return wait('A utility formula needs an unresolved rule value.');
                    rows.push(`${title}: ${value}`);
                } else rows.push(`${title}: utility action`);
            } else return wait('This feature’s activity type is not mapped yet.');
        }
        return { value: rows.join('; ') || 'No activities', note: rows.length ? `${baseNote} Preview only; no resources are spent.` : undefined };
    },
};

export function evaluateField(source: unknown, field: FieldMap, context: RulesContext): RuleCell {
    if (field.operation === 'base-ability-modifier') {
        const value = context.bindings[field.input ?? ''];
        return { id: field.id, label: field.label, value: value ?? null, state: value === undefined ? 'missing' : 'base' };
    }
    const operation = field.operation && operations[field.operation];
    if (!operation) return sourceCell(source, field);
    const result = operation(record(source), context);
    return { id: field.id, label: field.label, state: result.state ?? (result.value === null ? 'missing' : 'base'), value: result.value, note: result.note ?? field.note };
}
