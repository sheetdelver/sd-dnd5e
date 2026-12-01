import {canAttune} from './attunement';
import type { RuleCell, RuleEdit, RuleGroup, RuleSection } from '../model';
import type { RulesContext } from './context';
import { number, pathValue, record, text } from './source';
import {resourceMaximum,preparedResourceBindings} from './resources';

/** Deliberate source edits, not calculated-stat persistence or automatic consumption. */
export function editValue(edit: RuleEdit, value: unknown): string | number | boolean | null {
    if (edit.kind === 'boolean') return typeof value === 'boolean' ? value : null;
    if (edit.kind === 'text') return typeof value === 'string' && value.trim() && value.length <= 200 ? value.trim() : null;
    const n = typeof value === 'number' ? value : typeof value === 'string' && value.trim() ? Number(value) : NaN;
    if (!Number.isFinite(n) || !Number.isInteger(n) || n < (edit.min ?? 0) || n > (edit.max ?? Number.MAX_SAFE_INTEGER)) return null;
    return edit.reverseMax === undefined ? n : edit.reverseMax - n;
}
export function resourceEdit(item: Record<string, unknown>, path: string, uses: unknown, bindings: Record<string, number>, label: string, expressions:Record<string,string>={}): RuleEdit | undefined {
    const data = record(uses), max = resourceMaximum(data, bindings, expressions), spent = data.spent === undefined ? 0 : number(data.spent);
    if (!text(item._id) || data.max === undefined || data.max === '' || max === null || spent === null || !Number.isInteger(max) || !Number.isInteger(spent) || max < 0 || spent < 0) return;
    return { label, itemId: String(item._id), path: `${path}.spent`, kind: 'number', value: Math.max(0, max - spent), min: 0, max, reverseMax: max };
}
export function attachSourceControls(context: RulesContext, groups: RuleGroup[]): void {
    const overview = groups.find(group => group.id === 'overview')!;
    const edit = (sectionId: string, id: string, path: string, kind: RuleEdit['kind'] = 'number', min = 0) => {
        const cell = overview.sections.find(section => section.ruleId === `character/${sectionId}`)?.cells.find(cell => cell.id === id);
        const raw = pathValue(context.actor, path);
        if (!cell || raw === undefined) return;
        cell.edit = { path, label: cell.label.replace(/ \(stored\)/, ''), value: typeof raw === 'boolean' || typeof raw === 'number' || typeof raw === 'string' ? raw : kind === 'number' && raw === null ? 0 : '', kind, min };
    };
    edit('health', 'hp', 'system.attributes.hp.value');
    edit('health', 'temp', 'system.attributes.hp.temp');
    const health = overview.sections.find(section => section.ruleId === 'character/health');
    const hpEdit = health?.cells.find(cell => cell.id === 'hp')?.edit, maximum = health?.cells.find(cell => cell.id === 'max')?.value;
    if (hpEdit && typeof maximum === 'number') hpEdit.max = maximum;
    edit('identity', 'inspiration', 'system.attributes.inspiration', 'boolean');
    edit('identity', 'xp', 'system.details.xp.value');
    for (const key of ['cp', 'sp', 'ep', 'gp', 'pp']) edit('currency', key, `system.currency.${key}`);
}
export function itemControls(item: Record<string, unknown>, section: RuleSection, context: RulesContext): void {
    const itemId = text(item._id); if (!itemId || record(item.system).identified === false) return;
    for (const cell of section.cells) {
        if(cell.id==='attuned'&&!canAttune(item))continue;
        if (cell.id === 'uses') cell.edit = resourceEdit(item, 'system.uses', record(item.system).uses, preparedResourceBindings(context,item), 'Uses remaining',context.expressions);
        const fields: Record<string, [string, RuleEdit['kind']]> = { equipped: ['system.equipped', 'boolean'], attuned: ['system.attuned', 'boolean'], quantity: ['system.quantity', 'number'], prepared: ['system.prepared', 'number'] };
        const field = fields[cell.id];
        if (field && (typeof cell.value === 'number' || typeof cell.value === 'boolean')) cell.edit = { label: cell.label, itemId, path: field[0], kind: field[1], value: cell.value, min: 0, ...(cell.id === 'prepared' ? { max: 2 } : {}) };
    }
}
