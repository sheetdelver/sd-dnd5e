import {experienceTarget} from './experience';
import {creatureTypeTarget,creatureTypePredicate} from './creature-type';
import {currencyTarget} from './currency';
import { finalCell, executionProficiency } from './phase-values';
import {summarizeActivities} from '../activities/summary';
import type { FieldMap, RuleCell, RuleSection } from '../model';
import type { RulesContext } from './context';
import { advancements } from './progression';
import { itemName, record, sourceCell, text } from './source';
import { baseMaximumHP, baseHitDice } from './health';

import { resourceSummary, recoverySummary, preparedResourceBindings } from './resources';
interface Result { value: RuleCell['value']; state?: RuleCell['state']; note?: string }
type Operation = (source: Record<string, unknown>, context: RulesContext, activities?: readonly RuleSection[]) => Result;
const wait = (note: string): Result => ({ value: null, state: 'pending', note });
const baseNote = 'Calculated from stored inputs; effect adjustments are not included.';

const operations: Partial<Record<NonNullable<FieldMap['operation']>, Operation>> = {
    'class-parent': (source, context) => {
        const parent = context.classOwners.get(source);
        return parent ? {value:itemName(parent),state:'source',note:'Linked by the recorded class identifier.'} : wait('This subclass needs one matching owned class.');
    },
    'base-proficiency': (_, context) => ({ value: executionProficiency(context), note: 'Calculated proficiency with mapped final adjustments; previously prepared roll proficiency stays separate.' }),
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
    'resource-uses': (source, context) => resourceSummary(record(source.system).uses, preparedResourceBindings(context,source),context.expressions),
    'grant-resources': (source, context) => {
        const children = (context.grants.get(source) ?? []).filter(item => text(record(record(item.system).uses).max));
        if (!children.length) return { value: 'No linked resource pools', state: 'source' };
        return { value: children.map(item => {
            const result = operations['resource-uses']!(item, context);
            return `${itemName(item)}: ${result.value ?? 'not mapped yet'}`;
        }).join('; '), note: baseNote };
    },
    'resource-recovery': (source, context) => recoverySummary(record(source.system).uses, context.bindings, context.periods),
    'activity-summary': (_, _context, activities) => summarizeActivities(activities),
};

export function evaluateField(source: unknown, field: FieldMap, context: RulesContext, activities?: readonly RuleSection[]): RuleCell {
    if(field.operation==='class-level-total')return finalCell(context,'system.details.level',{id:field.id,label:field.label,value:context.level,state:context.level===null?'pending':'calculated',note:field.note});
    if (field.operation === 'base-ability-modifier') {
        const value = context.bindings[field.input ?? ''];
        return finalCell(context, `system.${field.input}`, { id: field.id, label: field.label, value: value ?? null, state: value === undefined ? 'missing' : 'base' });
    }
    const operation = field.operation && operations[field.operation];
    if (!operation) {
        const cell = sourceCell(source, field);
        if(field.path&&creatureTypeTarget(field.path)){
            const read=creatureTypePredicate(context,field.path.slice(7),'execution');
            const value=typeof read?.value==='string'?read.value:null;
            return {...cell,value,state:value===null?'pending':'calculated',note:value===null?'The linked species creature type is unavailable.':undefined};
        }
        return field.path && (/^system\.abilities\.\w+\.value$/.test(field.path)||currencyTarget(field.path)||experienceTarget(field.path)) ? finalCell(context, field.path, cell) : cell;
    }
    const result = operation(record(source), context, activities);
    return { id: field.id, label: field.label, state: result.state ?? (result.value === null ? 'missing' : 'base'), value: result.value, note: result.note ?? field.note };
}
