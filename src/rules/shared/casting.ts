import type { RuleCell, RuleSection } from '../model';
import type { RulesContext } from './context';
import { record, text, number, itemName, pathValue, pending } from './source';
import { deterministicFormula606 as formula } from '../../logic/preparation/deterministic-formula';
import { CASTING_PROGRESSIONS, PACT_SLOTS, SPELL_SLOTS } from '../classes/casting-progression';

interface Caster {
    item: Record<string, unknown>; selected: Record<string, unknown>;
    casting: Record<string, unknown>; level: number | null; progression: string; reason?: string;
}
const NOTE = 'Base class calculation; effects, conditions, applied rules and native hook overrides are not included.';
const integer = (value: unknown) => { const n = number(value); return n !== null && Number.isInteger(n) && n >= 0 ? n : null; };

function casters(context: RulesContext): Caster[] {
    const classes = context.owned.filter(item => item.type === 'class' && record(item.system).identified !== false);
    return classes.map(item => {
        const data = record(item.system), identifier = text(data.identifier);
        const subclasses = context.owned.filter(child => child.type === 'subclass' && identifier && record(child.system).classIdentifier === identifier);
        const selected = subclasses.length === 1 && (text(record(record(subclasses[0].system).spellcasting).progression) ?? 'none') !== 'none' ? subclasses[0] : item;
        const casting = record(record(selected.system).spellcasting), progression = text(casting.progression) ?? 'none';
        const reason = subclasses.length > 1 || identifier && classes.filter(c => record(c.system).identifier === identifier).length > 1
            ? 'Class/subclass identity is ambiguous.' : record(selected.system).identified === false ? 'Subclass casting data is concealed.' : undefined;
        return { item, selected, casting, level: integer(data.levels), progression, ...(reason ? { reason } : {}) };
    });
}

function casterLevel(all: Caster[], pool: 'spell' | 'pact', context: RulesContext): number | null {
    // An unknown progression could contribute to either pool. Do not silently drop it.
    if (all.some(c => c.reason || c.progression !== 'none' && !Object.hasOwn(CASTING_PROGRESSIONS, c.progression))) return null;
    const relevant = all.filter(c => CASTING_PROGRESSIONS[c.progression]?.pool === pool);
    let total = 0;
    for (const caster of relevant) {
        const config = CASTING_PROGRESSIONS[caster.progression];
        if (caster.level === null || config.rounding === 'edition' && !context.options.rulesVersion) return null;
        const roundUp = config.rounding === 'up' || config.rounding === 'edition' && context.options.rulesVersion === 'modern';
        let contribution = (roundUp ? Math.ceil : Math.floor)(caster.level / config.divisor);
        // Native single-class exception is conditional on a nonzero contribution.
        if (relevant.length === 1 && config.divisor > 1 && contribution) contribution = Math.ceil(caster.level / config.divisor);
        total += contribution;
    }
    return total;
}

function slotOverride(source: Record<string, unknown>): { value: number | null; invalid: boolean } {
    const raw = source.override;
    if (raw === undefined || raw === null || raw === '') return { value: null, invalid: false };
    const n = typeof raw === 'string' && raw.trim() ? Number(raw) : number(raw);
    return n !== null && Number.isFinite(n) ? { value: Math.max(0, Math.trunc(n)), invalid: false } : { value: null, invalid: true };
}
function slotCell(key: string, label: string, source: unknown, maximum: number | null, pact = false): RuleCell {
    const data = record(source), override = slotOverride(data);
    const max = override.invalid ? null : override.value ?? maximum;
    const stored = data.value === undefined ? 0 : integer(data.value);
    const value = max === null || stored === null ? null : `${pact ? Math.min(stored, max) : stored} / ${max}`;
    return { id: key, label, value, state: value === null ? 'pending' : 'base', note: value === null
        ? 'Slot progression, override or current counter needs valid source data.'
        : `Current slots / base maximum${override.value !== null ? ' (stored override)' : ''}. ${NOTE}` };
}

function casterSection(caster: Caster, index: number, context: RulesContext): RuleSection {
    const { casting, item, selected, level, progression } = caster;
    const ability = text(casting.ability), system = record(context.actor.system);
    const bindings = { ...context.bindings };
    if (level !== null && selected.type === 'class') bindings['item.levels'] = level;
    const bonus = (path: string) => formula(pathValue(system, path) ?? '', bindings);
    const modifier = ability ? bindings[`abilities.${ability}.mod`] : 0;
    const prof = context.proficiency;
    const cell = (id: string, label: string, value: number | null, signed = false): RuleCell => ({
        id, label, value: caster.reason ? null : value, state: caster.reason || value === null ? 'pending' : 'base',
        ...(signed ? { format: 'signed' as const } : {}), note: caster.reason ?? (value === null ? 'A required ability, level or formula reference is unresolved.' : NOTE),
    });
    const attack = (kind: string) => {
        const terms = [bonus('rolls.attack.bonus'), ability ? bonus(`abilities.${ability}.attack.roll.bonus`) : 0, bonus(`rolls.attack.${kind}.bonus`)];
        return modifier === undefined || prof === null || terms.some(t => t === null) ? null : modifier + prof + terms.reduce<number>((sum, t) => sum + t!, 0);
    };
    const dcBonus = bonus('bonuses.spell.dc');
    const prep = formula(record(casting.preparation).formula ?? '', bindings);
    return { id: `casting-class-${index}`, title: `${itemName(item)} spellcasting`, ruleId: 'character/casting-class', cells: [
        { id: 'progression', label: 'Progression', state: caster.reason ? 'pending' : 'source', value: caster.reason ? null : progression, note: caster.reason },
        { id: 'ability', label: 'Casting ability', state: caster.reason ? 'pending' : 'source', value: caster.reason ? null : ability?.toUpperCase() ?? 'None configured' },
        cell('meleeAttack', 'Melee spell attack (base)', attack('msak'), true),
        cell('rangedAttack', 'Ranged spell attack (base)', attack('rsak'), true),
        cell('saveDC', 'Spell save DC (base)', modifier === undefined || prof === null || dcBonus === null ? null : 8 + modifier + prof + dcBonus),
        cell('preparation', 'Preparation limit (base)', prep),
        ...(selected !== item && !caster.reason ? [{ id: 'castingSource', label: 'Casting source', value: itemName(selected), state: 'source' as const }] : []),
    ] };
}

/** Shared slot pools combine class contributions. Class/subclass identities never grant casting by name. */
export function castingSections(context: RulesContext): RuleSection[] {
    const all = casters(context), spellLevel = casterLevel(all, 'spell', context), pactLevel = casterLevel(all, 'pact', context);
    const spells = record(record(context.actor.system).spells);
    const slots = spellLevel === null ? null : SPELL_SLOTS[Math.min(spellLevel, 20) - 1] ?? [];
    const pact = pactLevel === null ? null : [...PACT_SLOTS].reverse().find(row => row.level <= Math.min(pactLevel, 20));
    const rows = Array.from({ length: 9 }, (_, i) => slotCell(`spell${i + 1}`, `Level ${i + 1} slots`, spells[`spell${i + 1}`], slots === null ? null : slots[i] ?? 0));
    const pactData = record(spells.pact), pactMax = slotOverride(pactData).value ?? pact?.slots ?? 0;
    rows.push(slotCell('pact', `Pact slots${pactLevel === null ? '' : pactMax ? ` · level ${pact?.tier ?? 1}` : ''}`, pactData, pactLevel === null ? null : pact?.slots ?? 0, true));
    const pool: RuleSection = { id: 'casting-slots', title: 'Spell slots (base)', ruleId: 'character/casting-slots', cells: rows };
    const classes = all.filter(c => c.reason || c.progression !== 'none').map((caster, index) => casterSection(caster, index, context));
    return [pool, ...classes, { id: 'casting-effective', title: 'Spellcasting mapping', ruleId: 'character/casting-effective', cells: [
        pending('effective', 'Effective spellcasting', 'Effects, applied rules, spell-specific abilities and casting actions remain to be mapped.'),
    ] }];
}
