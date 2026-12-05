import type { RuleNarrative, RuleSection } from '../model';
import type { RulesContext } from './context';
import { record } from './source';

export type SheetFilter = readonly [string, string];
export const ACTION_FILTERS: readonly SheetFilter[] = [['all','All'],['attack','Attack'],['action','Action'],['bonus','Bonus Action'],['reaction','Reaction'],['other','Other'],['limited','Limited Use']];
export const INVENTORY_FILTERS: readonly SheetFilter[] = [['all','All'],['equipment','Equipment'],['backpack','Backpack'],['attunement','Attunement'],['other','Other']];
export const FEATURE_FILTERS: readonly SheetFilter[] = [['all','All'],['class','Class Features'],['species','Species Traits'],['feat','Feats']];
export const BACKGROUND_FILTERS: readonly SheetFilter[] = [['all','All'],['background','Background'],['characteristics','Characteristics'],['appearance','Appearance']];
export const NOTE_FILTERS: readonly SheetFilter[] = [['all','All'],['orgs','Orgs'],['allies','Allies'],['enemies','Enemies'],['backstory','Backstory'],['other','Other']];

export const matchesSectionFilter = (section: RuleSection, filter: string) => filter === 'all' || !!section.filterTags?.includes(filter);

/** Explicit feature type wins over its grant origin: a feat chosen through a
 * class advancement remains a feat. Legacy untyped features use resolved roots. */
export function featureFilterTag(item: Record<string, unknown>, context: RulesContext): string {
    const type = record(record(item.system).type).value;
    if (type === 'class') return 'class';
    if (type === 'race' || type === 'species') return 'species';
    if (typeof type === 'string' && type) return 'feat';
    const root = context.roots.get(item);
    return root?.type === 'class' || root?.type === 'subclass' ? 'class'
        : root?.type === 'race' || root?.type === 'species' ? 'species' : 'feat';
}

/** Inventory facets inspect authorized evaluated cells, never hidden source. */
export function inventoryFilterTags(section: RuleSection): string[] {
    const value = (id: string) => {
        const cell = section.cells.find(cell => cell.id === id);
        return cell && cell.state !== 'missing' && cell.state !== 'pending' ? cell.value : undefined;
    };
    const equipped = value('equipped'), requirement = value('attunement');
    const other = !section.inventoryCategory || section.inventoryCategory === 'Other items';
    const tags = [other ? 'other' : equipped === true ? 'equipment' : 'backpack'];
    if (value('attuned') === true || typeof requirement === 'string' && requirement !== '' || typeof requirement === 'number' && requirement > 0) tags.push('attunement');
    return tags;
}

export function narrativeFilterTag(entry: RuleNarrative): string {
    if (entry.group === 'notes') return NOTE_FILTERS.some(([id]) => id === entry.id) ? entry.id : 'other';
    if (['eyes','height','hair','weight','gender','skin','age'].includes(entry.id)) return 'appearance';
    return entry.id === 'biography' ? 'background' : 'characteristics';
}
