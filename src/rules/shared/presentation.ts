import type { RuleGroup, RuleSection } from '../model';

const FIELDS: Record<string, string[]> = {
    'character/identity': ['level', 'alignment', 'xp'],
    'character/health': ['hp', 'max', 'temp'],
    'character/casting-class': ['ability', 'rangedAttack', 'saveDC', 'preparedCount', 'preparation'],
    'effects/source': ['state', 'eligibility'],
    'spells/shared': ['prepared', 'castingClass', 'resolvedAbility'],
    'feats/shared': ['origin', 'uses', 'recovery'],
};
const ACTION_GROUPS: Record<string, string> = { attack: 'Attacks', damage: 'Damage', heal: 'Healing', save: 'Saving throws', utility: 'Utility', enchant: 'Enchantments', cast: 'Granted spells', forward: 'Linked actions' };
const usable = (cell: RuleSection['cells'][number]) => cell.state !== 'missing' && cell.value !== 'No configured limit';

/** Contextual health display over evaluated values; roll eligibility stays in session rules. */
export function sheetHealthPresentation(groups: RuleGroup[]) {
    const overview = groups.find(group => group.id === 'overview')?.sections ?? [];
    const hp = overview.find(section => section.ruleId === 'character/health')?.cells.find(cell => cell.id === 'hp');
    const session = overview.find(section => section.ruleId === 'character/session');
    const select = (id: string, title: string, ids: string[]): RuleSection | undefined => session && ({
        id, title, ruleId: session.ruleId, cells: session.cells.filter(cell => ids.includes(cell.id)),
    });
    return {
        deathSaves: hp?.value === 0 && hp.state !== 'pending' && hp.state !== 'missing'
            ? select('death-saves', 'Death saves', ['death', 'success', 'failure']) : undefined,
        concentration: select('concentration', 'Concentration', ['concentration']),
    };
}

/** Presentation metadata from evaluated cells, never a second source-data calculation path. */
export function attachListPresentation(groups: RuleGroup[]): void {
    const effects = groups.find(group => group.id === 'effects')?.sections.filter(section => section.ruleId === 'effects/source') ?? [];
    for (const group of groups) for (const section of group.sections) {
        if (group.id !== 'effects' && section.itemId && section.ruleId !== 'items/unidentified') {
            section.effects = effects.filter(effect => effect.itemId === section.itemId);
        }
        if (section.ruleId === 'spells/shared') {
            const prepared = section.cells.find(cell => cell.id === 'prepared');
            if (prepared && typeof prepared.value === 'number') prepared.displayValue = ({0:'Unprepared',1:'Prepared',2:'Always prepared'} as Record<number,string>)[prepared.value];
        }
        const type = section.ruleId.split('/')[0];
        let label = group.title, order = 0;
        if (group.id === 'spells') {
            const level = section.cells.find(cell => cell.id === 'level')?.value;
            order = typeof level === 'number' ? level : 99;
            label = typeof level !== 'number' ? 'Other spells' : level === 0 ? 'Cantrips' : `Level ${level}`;
        } else if (group.id === 'activities') label = ACTION_GROUPS[section.ruleId.split('/')[1]] ?? 'Other actions';
        else if (type === 'classes' || type === 'subclasses') label = 'Classes';
        else if (type === 'species') label = 'Species';
        else if (type === 'backgrounds') label = 'Background';
        else if (group.id === 'features') label = 'Features';
        else if (group.id === 'effects') label = section.ruleId === 'effects/source' ? 'Effects' : 'Calculation details';
        const configured = FIELDS[section.ruleId];
        let cells = section.cells.filter(cell => usable(cell) && (configured ? configured.includes(cell.id) : cell.summary || cell.roll || cell.formulaRoll || cell.edit || cell.hitDie));
        if (section.ruleId === 'character/casting-slots') cells = section.cells.filter(cell => cell.state === 'pending' || typeof cell.edit?.max === 'number' && cell.edit.max > 0);
        if (type === 'classes') cells = section.cells.filter(cell => ['level', 'hitDie'].includes(cell.id));
        if (type === 'species') cells = section.cells.filter(cell => ['type', 'edition'].includes(cell.id) && usable(cell));
        if (!cells.length && !configured && section.ruleId !== 'character/casting-slots') cells = section.cells.filter(usable).slice(0, 2);
        section.list = { group: label, order, cells: cells.map(cell => cell.id) };
    }
}
