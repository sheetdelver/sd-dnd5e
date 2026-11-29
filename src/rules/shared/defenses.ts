import type { RuleCell, RuleSection } from '../model';
import type { RulesContext } from './context';
import { number, record, text, pending } from './source';
import { armorFormulas, type ArmorFormula } from '../items/armor/calculations';
import { deterministicFormula606 as formula } from '../../logic/preparation/deterministic-formula';
import { finalCell } from './phase-values';

const NOTE = 'Calculated from stored configuration, equipment and mapped effects/conditions. Transformation merges remain unresolved.';
const armorType = (item: Record<string, unknown>) => text(record(record(item.system).type).value);
function equipment(context: RulesContext) {
    const worn = context.owned.filter(item => item.type === 'equipment' && record(item.system).equipped === true);
    const armors = worn.filter(item => ['light', 'medium', 'heavy', 'natural'].includes(armorType(item) ?? ''));
    const shields = worn.filter(item => armorType(item) === 'shield');
    return { armor: armors[0], shield: shields[0], multiple: armors.length > 1 || shields.length > 1 };
}

function armorValue(item: Record<string, unknown> | undefined, context: RulesContext): number | null {
    if (!item) return 0;
    if (context.itemIssues?.[String(item._id)]?.length) return null;
    const data = record(item.system), armor = record(data.armor), base = number(armor.value);
    if (data.identified === false || base === null) return null;
    // Native magicAvailable: armor supports mgc; required attunement must be fulfilled.
    const magical = Array.isArray(data.properties) && data.properties.includes('mgc')
        && (data.attunement !== 'required' || data.attuned === true) && !context.conditions?.statuses.has('antimagic');
    const bonus = magical ? formula(armor.magicalBonus ?? '', context.bindings) : 0;
    return bonus === null ? null : base + bonus;
}

export function armorClassCell(context: RulesContext): RuleCell {
    if (context.finalNumbers?.['system.attributes.ac.value']) return finalCell(context, 'system.attributes.ac.value', {
        id: 'baseAC', label: 'Armor class', value: null, state: 'calculated', note: NOTE,
    });
    const ac = record(record(record(context.actor.system).attributes).ac);
    const base = pending('baseAC', 'Armor class (base)', 'An armor value or selected AC formula needs interpretation.');
    const override = number(ac.override);
    if (override !== null) return { ...base, state: 'base', value: override, note: `Stored AC override. ${NOTE}` };
    if (ac.calc === 'flat') { const value = number(ac.flat); return value === null ? base : { ...base, state: 'calculated', value }; }
    const { armor, shield, multiple } = equipment(context);
    const armorAC = armor ? armorValue(armor, context) : 10, shieldAC = armorValue(shield, context);
    if (armorAC === null || shieldAC === null) return base;
    const flat = number(ac.flat) ?? 0;
    const bindings: Record<string, number> = { ...context.bindings, 'attributes.ac.armor': armorAC, 'attributes.ac.shield': shieldAC, 'attributes.ac.flat': flat };
    const cap = record(record(armor?.system).armor).dex;
    if (cap != null && number(cap) === null) return base;
    for (const key of ['str', 'dex', 'con', 'int', 'wis', 'cha']) {
        const modifier = bindings[`abilities.${key}.mod`];
        if (modifier !== undefined) bindings[`attributes.ac.clamped.${key}`] = armor && armorType(armor) === 'heavy' ? 0 : Math.min(modifier, number(cap) ?? Infinity);
    }
    if (bindings['attributes.ac.clamped.dex'] !== undefined) bindings['attributes.ac.dex'] = bindings['attributes.ac.clamped.dex'];
    let selected = ac.calcs ?? ['unarmored', 'armored'];
    if (text(ac.calc) && Object.hasOwn(armorFormulas, String(ac.calc)) && Array.isArray(selected)) selected = [...new Set([...selected, ac.calc])];
    if (!Array.isArray(selected) || selected.some(key => typeof key !== 'string' || !Object.hasOwn(armorFormulas, key))) return base;
    if (ac.formulas !== undefined && !Array.isArray(ac.formulas)) return base;
    const candidates: ArmorFormula[] = selected.map(key => armorFormulas[key]);
    if (ac.calc === 'custom' && text(ac.formula)) candidates.push({ formula: String(ac.formula) });
    for (const source of Array.isArray(ac.formulas) ? ac.formulas : []) {
        const custom = record(source);
        if (typeof custom.formula !== 'string' || ['armored', 'shielded'].some(key => custom[key] != null && typeof custom[key] !== 'boolean')) return base;
        candidates.push({ formula: custom.formula, armored: typeof custom.armored === 'boolean' ? custom.armored : undefined, shielded: typeof custom.shielded === 'boolean' ? custom.shielded : undefined });
    }
    const values = candidates.filter(candidate => candidate.formula && (candidate.armored === undefined || candidate.armored === !!armor)
        && (candidate.shielded === undefined || candidate.shielded === !!shield)).map(candidate => formula(candidate.formula, bindings));
    const bonus = formula(ac.bonus ?? '', bindings), minimum = formula(ac.min ?? '', bindings);
    if (values.some(value => value === null) || bonus === null || minimum === null) return base;
    const cover = Math.max(number(ac.cover) ?? 0, context.conditions?.cover ?? 0);
    return { ...base, state: 'base', value: Math.max(minimum, (values.length ? Math.max(...values as number[]) : flat) + shieldAC + bonus + cover),
        note: `${NOTE}${multiple ? ' Multiple armor/shields are equipped; the first of each in source order is used, as in Foundry.' : ''}` };
}

const MOVEMENT: Record<string, string> = { walk: 'Walking', burrow: 'Burrowing', climb: 'Climbing', fly: 'Flying', swim: 'Swimming' };
// Native 6.1.2 uses simplified distance conversions, not physical SI conversion.
const FEET_PER_UNIT: Record<string, number> = { ft: 1, mi: 5280, m: 10 / 3, km: 10000 / 3 };
export function movementSection(context: RulesContext): RuleSection {
    const system = record(context.actor.system), source = record(record(system.attributes).movement), speeds = record(source.speeds);
    const species = context.owned.filter(item => item.type === 'race' && record(item.system).identified !== false);
    const racial = species.length === 1 ? record(record(species[0].system).movement) : {};
    const racialSpeeds = record(racial.speeds), units = text(source.units) ?? text(racial.units) ?? context.options.distanceUnit;
    const { armor } = equipment(context), strength = context.bindings['abilities.str.value'];
    const requirement = number(record(armor?.system).strength) ?? 0;
    const ignores = record(record(context.actor.flags).dnd5e).ignoreArmorSpeedReduction === true;
    const needsStrength = armor && requirement > 0 && !ignores;
    const reduction = needsStrength && strength !== undefined && strength < requirement ? units && Object.hasOwn(FEET_PER_UNIT, units) ? 10 / FEET_PER_UNIT[units] : null : 0;
    const bonus = formula(source.bonus ?? '', context.bindings);
    const condition = context.conditions, conditionReduction = condition?.speedReduction ?? 0;
    const reduced = conditionReduction === 0 ? 0 : units && Object.hasOwn(FEET_PER_UNIT, units) ? conditionReduction / FEET_PER_UNIT[units] : null;
    const multiplier = (source.multiplier === undefined ? 1 : number(source.multiplier));
    const cells = Object.entries(MOVEMENT).map(([key, label]): RuleCell => {
        const own = speeds[key], fallback = !own;
        const raw = fallback ? racialSpeeds[key] ?? '' : own;
        const speed = formula(raw, context.bindings);
        const unavailable = speed === null || bonus === null || reduction === null || reduced === null || multiplier === null || needsStrength && strength === undefined
            || fallback && species.length > 1 || armor && record(armor.system).identified === false;
        const restricted = condition?.noMovement || condition?.crawl && key !== 'walk';
        const remaining = Math.max(0, (restricted ? 0 : speed ?? 0) - (reduction ?? 0) - (reduced ?? 0));
        let value = unavailable ? null : remaining * multiplier! > 0 ? Math.max(0, remaining + bonus!) * multiplier! * (condition?.halfMovement ? .5 : 1) : 0;
        if (value !== null && value > 0 && condition) {
            const penalties = units === 'm' ? [3, 6, 1.5] : units === 'ft' ? [10, 20, 5] : [0, 0, 0];
            if (condition.statuses.has('heavilyEncumbered')) value = Math.max(0, value - penalties[1]);
            else if (condition.statuses.has('encumbered')) value = Math.max(0, value - penalties[0]);
            if (condition.statuses.has('exceedingCarryingCapacity')) value = Math.min(value, penalties[2]);
        }
        return { id: key, label: `${label} speed (base)`, state: value === null ? 'pending' : 'base', value: value === null ? null : units ? `${value} ${units}` : value,
            note: value === null ? 'Speed formula, species selection, armor strength or distance units need interpretation.'
                : `Stored speed with species fallback, speed bonus and armor strength reduction. Mapped effects, conditions and recorded encumbrance included.${units ? '' : ' Distance units are not recorded.'}` };
    });
    cells.push({ id: 'hover', label: 'Hover (base)', state: species.length > 1 ? 'pending' : 'base', value: species.length > 1 ? null : source.hover === true || racial.hover === true });
    return { id: 'character-movement', title: 'Movement (base)', ruleId: 'character/movement', cells };
}
