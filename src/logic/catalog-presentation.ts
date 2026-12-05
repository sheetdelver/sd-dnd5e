import { CONDITION_STATUS_LABELS_606, CONDITION_STATUS_IMAGES } from './native/6.0.6/condition-identities';
import { resolveImage, type ActorCardData } from '@sheet-delver/sdk';
import type { CharacterRulesModel, RuleCell } from '../rules/model';

const available = (cell: RuleCell | undefined) => cell && !['pending', 'missing'].includes(cell.state) ? cell.value : null;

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
    for (const [id, title] of [['traits', 'Defenses'], ['training', 'Training']]) {
        const cells = section(id)?.cells ?? [];
        const parts = cells.filter(cell => available(cell) !== null && cell.value !== 'None recorded').map(cell => `${cell.label}: ${cell.value}`);
        if (cells.length) blocks.push({ title, value: parts.join('; ') || (cells.some(cell => available(cell) === null) ? '—' : 'None recorded'),
            subValue: cells.some(cell => available(cell) === null) ? 'Some entries are not mapped yet; see the sheet.' : undefined });
    }
    return { name: model.name, img: resolveImage(model.img),
        statuses: model.statusIds?.filter(id => Object.hasOwn(CONDITION_STATUS_LABELS_606, id)).map(id => ({
            id, label: id === 'exhaustion'
                ? `${CONDITION_STATUS_LABELS_606[id]} ${model.statusLevels?.[id] ?? '(level unavailable)'}`
                : CONDITION_STATUS_LABELS_606[id], display: 'badge', img: CONDITION_STATUS_IMAGES[id],
            icon: id === 'dead' ? 'skull' : 'circle', tone: id === 'dead' ? 'danger' : 'neutral',
        })),
        subtext: [typeof available(level) === 'number' ? `Level ${available(level)}` : 'Level unavailable', ...species, classes.join(' / ')].filter(Boolean).join(' • '), blocks };
}
