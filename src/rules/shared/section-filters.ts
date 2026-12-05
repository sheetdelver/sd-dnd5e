import type { RuleNarrative, RuleSection } from '../model';
import type { RulesContext } from './context';
import { record } from './source';

export type SheetFilter = readonly [string, string];
export const ACTION_FILTERS: readonly SheetFilter[] = [['all','All'],['attack','Attack'],['action','Action'],['bonus','Bonus Action'],['reaction','Reaction'],['other','Other'],['limited','Limited Use']];
/** One vocabulary/order for evaluated inventory groups and their filters. */
export const INVENTORY_CATEGORIES: Readonly<Record<string, string>> = {
    weapon: 'Weapons', equipment: 'Equipment', armor: 'Armor', consumable: 'Consumables',
    tool: 'Tools', container: 'Containers', loot: 'Loot', other: 'Other items',
};
export const INVENTORY_FILTERS: readonly SheetFilter[] = [['all','All'], ...Object.entries(INVENTORY_CATEGORIES)];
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

/** Use the authorized category already displayed, without inspecting hidden source. */
export function inventoryFilterTags(section: RuleSection): string[] {
    return [Object.entries(INVENTORY_CATEGORIES).find(([, label]) => label === section.inventoryCategory)?.[0] ?? 'other'];
}

export function narrativeFilterTag(entry: RuleNarrative): string {
    if (entry.group === 'notes') return NOTE_FILTERS.some(([id]) => id === entry.id) ? entry.id : 'other';
    if (['eyes','height','hair','weight','gender','skin','age'].includes(entry.id)) return 'appearance';
    return entry.id === 'biography' ? 'background' : 'characteristics';
}
