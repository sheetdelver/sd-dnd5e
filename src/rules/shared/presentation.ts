import { contextLabel } from './action-context';
import { ACTION_FILTERS } from './section-filters';
import type { RuleGroup, RuleSection } from '../model';

const FIELDS: Record<string, string[]> = {
    'character/identity': ['level', 'alignment', 'xp'],
    'character/health': ['hp', 'max', 'temp'],
    'character/casting-class': ['ability', 'rangedAttack', 'saveDC', 'preparedCount', 'preparation'],
    'effects/source': ['owner', 'state', 'scope', 'eligibility'],
    'spells/shared': ['prepared', 'time', 'range', 'target', 'uses'],
    'feats/shared': ['origin', 'uses', 'recovery'],
};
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
            for (const [id,label] of [['time','Time'],['range','Range'],['target','Target'],['uses','Uses']]) if(!section.cells.some(cell=>cell.id===id)) section.cells.push({id,label,value:null,state:'missing'});
            const method = section.cells.find(cell => cell.id === 'method');
            if (typeof method?.value === 'string') method.displayValue = contextLabel(method.value);
            const prepared = section.cells.find(cell => cell.id === 'prepared');
            if (prepared && typeof prepared.value === 'number') prepared.displayValue = ({0:'Unprepared',1:'Prepared',2:'Always prepared'} as Record<number,string>)[prepared.value];
        }
        const type = section.ruleId.split('/')[0];
        let label = group.title, order = 0;
        if (group.id === 'spells') {
            const level = section.cells.find(cell => cell.id === 'level')?.value;
            order = typeof level === 'number' ? level : 99;
            label = typeof level !== 'number' ? 'Other spells' : level === 0 ? 'Cantrips' : `Level ${level}`;
        } else if (group.id === 'activities') {
            // The first matching filter owns the row in All: attacks precede
            // their action economy. Overlapping filters still find that row.
            order = ACTION_FILTERS.findIndex(([id]) => id !== 'all' && section.filterTags?.includes(id));
            if (order < 0) order = ACTION_FILTERS.findIndex(([id]) => id === 'other');
            label = ACTION_FILTERS[order][1];
        }
        else if (type === 'classes' || type === 'subclasses') label = 'Classes';
        else if (type === 'species') label = 'Species';
        else if (type === 'backgrounds') label = 'Background';
        else if (group.id === 'features') label = 'Features';
        else if (group.id === 'effects') label = section.ruleId === 'effects/source' ? 'Effects' : 'Calculation details';
        const contextIds = section.ruleId === 'spells/shared' ? ['castingClass', 'grantOrigin', 'method'] : section.ruleId === 'feats/shared' ? ['origin'] : [];
        const context = contextIds.flatMap(id => {
            const cell = section.cells.find(cell => cell.id === id);
            return cell && usable(cell) && cell.value != null && !['No class link', 'Independent spell', ''].includes(String(cell.value)) ? [String(cell.displayValue ?? cell.value)] : [];
        });
        const configured = section.cells.some(cell => cell.id === 'scope' && cell.value === 'Item enchantment') ? ['owner', 'state', 'scope'] : FIELDS[section.ruleId];
        let cells = section.cells.filter(cell => usable(cell) && (configured ? configured.includes(cell.id) : cell.summary || cell.roll || cell.formulaRoll || cell.edit || cell.hitDie));
        if (section.ruleId === 'spells/shared') cells = ['prepared','time','range','target','uses'].flatMap(id=>section.cells.filter(cell=>cell.id===id));
        if (section.ruleId === 'character/casting-slots') cells = section.cells.filter(cell => cell.state === 'pending' || typeof cell.edit?.max === 'number' && cell.edit.max > 0);
        if (type === 'classes') cells = section.cells.filter(cell => ['level', 'hitDie'].includes(cell.id));
        if (type === 'species') cells = section.cells.filter(cell => ['type', 'edition'].includes(cell.id) && usable(cell));
        if (!cells.length && !configured && section.ruleId !== 'character/casting-slots') cells = section.cells.filter(usable).slice(0, 2);
        section.list = { group: label, order, cells: cells.map(cell => cell.id), context: [...new Set(context)], ...(section.ruleId === 'spells/shared' ? {kind:'spell' as const} : {}) };
    }
}

/** Named shortcuts retain their owning action; every variant stays in the inspector. */
export function listActionCells(section: RuleSection) {
    return (section.related ?? []).filter(action=>isPlayableActivity(action)).flatMap(action => action.cells
        .filter(cell => cell.roll || cell.formulaRoll || cell.id === 'dc')
        .map(cell => {
            const name = action.title.startsWith(section.title + ' · ') ? action.title.slice(section.title.length + 3) : action.title;
            const label = cell.id === 'attack' ? 'To hit' : cell.id.startsWith('damage-')
                ? cell.label.includes('Temporary') ? 'Temp HP' : cell.label.includes('Healing') ? 'Healing' : 'Damage'
                : cell.label.replace(/ \((?:base|source|stored|configured)\)/g, '');
            return {action,cell,shortLabel:label,actionLabel:name.charAt(0).toUpperCase()+name.slice(1),label:`${name.charAt(0).toUpperCase()+name.slice(1)} · ${label}`};
        }));
}

/** Keep one named activity together; never imply that different variants are one use. */
export function primaryActionPresentation(section: RuleSection) {
    const all = listActionCells(section), action = all[0]?.action;
    const priority = (entry: typeof all[number]) => ['attack','dc'].includes(entry.cell.id) ? 0 : entry.cell.formulaRoll ? 1 : 2;
    const entries = all.filter(entry => entry.action === action).sort((a,b)=>priority(a)-priority(b)).slice(0, 2);
    return {entries, name: entries[0]?.actionLabel, more: all.length > entries.length};
}

/** The header previews active/unknown conditions; excluded and immune sources stay in Details. */
export function conditionPreview(section: RuleSection | undefined) {
    const cells = section?.cells ?? [];
    return cells.filter(cell => cell.value === 'Active').concat(cells.filter(cell => cell.state === 'pending' || cell.value === 'Needs evaluation'));
}

/** Play summary references original cells, preserving pending states and command identity. */
export function inspectorSummary(section: RuleSection) {
    const primary = primaryActionPresentation(section);
    const entries = primary.entries.map(entry => ({key:`${entry.action.id}:${entry.cell.id}`, label:entry.label, cell:entry.cell}));
    const own = (id:string) => section.cells.find(cell => cell.id === id && usable(cell));
    const activity = (id:string) => primary.entries[0]?.action.cells.find(cell => cell.id === id && usable(cell));
    const ids = section.ruleId === 'spells/shared' ? ['time','range','target','duration','components','uses']
        : section.ruleId.startsWith('items/') ? ['range','time','properties','uses','recovery']
        : section.list?.cells ?? section.cells.filter(cell => cell.summary).map(cell => cell.id);
    for (const id of ids) {
        const cell = own(id) ?? activity(id);
        if(cell && !entries.some(entry => entry.cell === cell)) entries.push({key:`context:${id}`,label:cell.label,cell});
    }
    if(!entries.length) for(const cell of section.cells.filter(cell => cell.summary || section.list?.cells.includes(cell.id)).slice(0,4)) entries.push({key:cell.id,label:cell.label,cell});
    return entries;
}


/** The Actions tab is a play list; owning-item inspectors retain every activity. */
export function sheetActionSections(sections:RuleSection[]):RuleSection[] {
    return sections.filter(section=>isPlayableActivity(section)
        &&(section.activityPresentation?.source!=='spell'||section.activityPresentation.type==='attack'));
}


/** Keep an unavailable profile selected when none can run, so its reason is visible. */
export function preferredProfileId(profiles:readonly {id:string;unavailable?:string}[]):string {
    return (profiles.find(profile=>!profile.unavailable)??profiles[0])?.id??'';
}


/** Inactive/unknown effect variants are inspectable definitions, not play controls. */
export function isPlayableActivity(section:RuleSection):boolean {
    return !section.activityPresentation||section.activityPresentation.role==='action';
}
