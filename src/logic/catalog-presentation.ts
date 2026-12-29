import { CONDITION_STATUS_LABELS_606, CONDITION_STATUS_IMAGES } from './native/6.0.6/condition-identities';
import { resolveImage, type ActorCardData, type ActorCardStatus } from '@sheet-delver/sdk';
import type { CharacterRulesModel, RuleCell } from '../rules/model';

const available = (cell: RuleCell | undefined) => cell && !['pending', 'missing'].includes(cell.state) ? cell.value : null;

/** Named icons/colors are optional Core SDK 3.11 / UI API 3.9 presentation.
 * Older hosts keep the accessible label and their neutral fallback icon. */
const defenseIcons: Record<string, Pick<ActorCardStatus, 'icon' | 'color'>> = {
    Cold: { icon: 'snowflake', color: 'blue' }, Poison: { icon: 'droplet', color: 'purple' },
    Fire: { icon: 'flame', color: 'red' }, Acid: { icon: 'flask', color: 'green' },
    Lightning: { icon: 'zap', color: 'yellow' }, Thunder: { icon: 'waves', color: 'cyan' },
    Radiant: { icon: 'sun', color: 'yellow' }, Necrotic: { icon: 'skull', color: 'purple' },
    Psychic: { icon: 'brain', color: 'pink' }, Force: { icon: 'orbit', color: 'cyan' },
    Bludgeoning: { icon: 'hammer', color: 'gray' }, Piercing: { icon: 'arrow-up-right', color: 'gray' },
    Slashing: { icon: 'swords', color: 'gray' },
};

/** Icons summarize prepared cells only; full qualifications remain on the sheet. */
export function dashboardDefenses(cells: RuleCell[], limit = 8): ActorCardStatus[] {
    const suffixes: Record<string, string> = { dr: 'resistance', di: 'immunity', dv: 'vulnerability', ci: 'immunity' };
    const rows: ActorCardStatus[] = [];
    for (const cell of cells) {
        const value = available(cell);
        if (value === 'None recorded' || value === 'None' || value === '' || value === 0 || value === '0') continue;
        if (value === null) {
            rows.push({ id: `defense-${rows.length}`, label: 'Some defenses unavailable — see sheet', icon: 'shield', display: 'indicator' });
            continue;
        }
        for (const entry of String(value).split(';').map(part => part.trim()).filter(Boolean)) {
            const label = suffixes[cell.id] ? `${entry} ${suffixes[cell.id]}` : `${cell.label}: ${entry}`;
            rows.push({ id: `defense-${rows.length}`, label: label.length <= 80 ? label : 'Additional defenses — see sheet',
                icon: 'shield', ...(cell.id !== 'ci' && Object.hasOwn(defenseIcons, entry) ? defenseIcons[entry] : {}), display: 'indicator' });
        }
    }
    const capacity = Math.max(0, Math.min(8, limit));
    if (!capacity) return [];
    const visible: ActorCardStatus[] = rows.length <= capacity ? rows
        : [...rows.slice(0, capacity - 1), { id: 'defense-more', label: 'More defenses — see sheet', icon: 'shield', display: 'indicator' }];
    return visible.map(row => ({ ...row, section: 'Defenses' }));
}

/** Public host card hook formats the same model as the character sheet. No rules
 * are calculated here and unresolved cells never fall back to older projections. */
export function catalogActorCard(model: CharacterRulesModel): ActorCardData {
    const overview = model.groups.find(group => group.id === 'overview');
    const section = (id: string) => overview?.sections.find(section => section.ruleId === `character/${id}`);
    const cell = (group: string, id: string) => section(group)?.cells.find(cell => cell.id === id);
    const block = (title: string, source: RuleCell | undefined, signed = false) => {
        const value = available(source);
        return { title, value: value === null ? '—' : signed && typeof value === 'number' && value >= 0 ? `+${value}` : typeof value === 'boolean' ? value ? 'Yes' : 'No' : value,
            ...(value === null ? { subValue: source?.note ?? 'Not mapped yet', valueClass: 'text-muted-foreground' } : {}) };
    };
    const hp = block('HP', cell('health', 'hp')), maximum = available(cell('health', 'max'));
    const level = cell('identity', 'level');
    const species = model.groups.find(group => group.id === 'species')?.sections.filter(section => section.id !== 'species-unresolved').map(section => section.title) ?? [];
    const classes = model.groups.find(group => group.id === 'classes')?.sections.filter(section => section.ruleId.startsWith('classes/')).map(section => {
        const level = available(section.cells.find(cell => cell.id === 'level'));
        return `${section.title}${typeof level === 'number' ? ` ${level}` : ''}`;
    }) ?? [];
    const blocks: NonNullable<ActorCardData['blocks']> = [
        { ...hp,
            subValue: typeof maximum === 'number' ? `/ ${maximum}` : cell('health', 'max')?.note ?? 'Maximum HP unavailable',
            valueClass: available(cell('health', 'hp')) === null ? 'text-muted-foreground' : 'text-green-400' },
        { ...block('AC', cell('defenses', 'baseAC')), valueClass: available(cell('defenses', 'baseAC')) === null ? 'text-muted-foreground' : 'text-blue-400' },
        block('Level', level),
        block('Prof', cell('checks', 'baseProficiency'), true),
    ];
    const conditions: ActorCardStatus[] = model.statusIds?.filter(id => Object.hasOwn(CONDITION_STATUS_LABELS_606, id)).map(id => ({
            id, label: id === 'exhaustion'
                ? `${CONDITION_STATUS_LABELS_606[id]} ${model.statusLevels?.[id] ?? '(level unavailable)'}`
                : CONDITION_STATUS_LABELS_606[id], display: 'badge', img: CONDITION_STATUS_IMAGES[id],
            icon: id === 'dead' ? 'skull' : 'circle', tone: id === 'dead' ? 'danger' : 'neutral',
        })) ?? [];
    return { name: model.name, img: resolveImage(model.img),
        statuses: [...conditions, ...dashboardDefenses(section('traits')?.cells ?? [], 8 - conditions.length)],
        subtext: [typeof available(level) === 'number' ? `Level ${available(level)}` : 'Level unavailable', ...species, classes.join(' / ')].filter(Boolean).join(' • '), blocks };
}
