import type { RuleCell } from '../model';
import type { RulesContext } from '../shared/context';
import { record, number, text, pathValue } from '../shared/source';
import { combinedMode } from '../shared/conditions';
import { deterministicFormula606 as formula } from '../../logic/preparation/deterministic-formula';
import { prepareD20Configuration } from '../../logic/preparation/d20-configuration';

const TYPES: Record<string, string> = { simpleM: 'melee', simpleR: 'ranged', martialM: 'melee', martialR: 'ranged', siege: 'ranged' };
const PROFICIENCIES: Record<string, string> = { simpleM: 'sim', simpleR: 'sim', martialM: 'mar', martialR: 'mar' };
const ABILITIES = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
export function attackProfile(context: RulesContext, item: Record<string, unknown>, activity: Record<string, unknown>, spellAbility: string | null) {
    const system = record(context.actor.system), data = record(item.system), attack = record(activity.attack), weaponType = text(record(data.type).value) ?? '';
    const attackType = text(record(attack.type).value) ?? TYPES[weaponType] ?? 'melee';
    const classification = text(record(attack.type).classification) ?? (item.type === 'spell' ? 'spell' : 'weapon');
    const actionType = `${attackType === 'ranged' ? 'r' : 'm'}${classification === 'spell' ? 'sak' : 'wak'}`;
    const properties = Array.isArray(data.properties) ? data.properties : [];
    const selected = text(attack.ability);
    const candidates = selected === 'none' ? [] : selected === 'spellcasting' ? [spellAbility] : selected ? [selected]
        : item.type === 'weapon' && (classification === 'weapon' || weaponType === 'natural' && classification !== 'spell')
            ? properties.includes('fin') || weaponType === 'natural' ? ['str', 'dex'] : [TYPES[weaponType] === 'ranged' ? 'dex' : 'str']
            : classification === 'spell' ? [spellAbility] : [attackType === 'ranged' ? 'dex' : 'str'];
    const ability = candidates.filter((key): key is string => !!key && ABILITIES.includes(key)).sort((a, b) => (context.bindings[`abilities.${b}.mod`] ?? -Infinity) - (context.bindings[`abilities.${a}.mod`] ?? -Infinity))[0] ?? null;
    const bindings: Record<string, number> = { ...context.bindings, ...(ability ? { mod: context.bindings[`abilities.${ability}.mod`] } : selected === 'none' ? { mod: 0 } : {}) };
    const magic = properties.includes('mgc') && (data.attunement !== 'required' || data.attuned === true) && !context.conditions?.statuses.has('antimagic');
    const magicalBonus = magic ? formula(data.magicalBonus ?? '', bindings) : 0;
    const explicit = number(data.proficient), traits = record(record(system.traits).weaponProf).value;
    const trained = Array.isArray(traits) ? traits : [];
    const proficiency = item.type === 'weapon' ? explicit ?? Number(weaponType === 'natural' || weaponType === 'improv' && record(record(context.actor.flags).dnd5e).tavernBrawlerFeat === true
        || trained.includes(PROFICIENCIES[weaponType]) || trained.includes(record(data.type).baseItem)) : 1;
    return { ability, bindings, magicalBonus, actionType, proficiency, flat: attack.flat === true, selected };
}

/** Native6.1.2 AttackData/WeaponData, default attack mode; targets/ammunition remain explicit choices. */
export function attackCell(context: RulesContext, item: Record<string, unknown>, activity: Record<string, unknown>, key: string, spellAbility: string | null): RuleCell {
    const profile = attackProfile(context, item, activity, spellAbility), attack = record(activity.attack), system = record(context.actor.system);
    const paths = [`abilities.${profile.ability}.attack.roll`, 'rolls.attack', `rolls.attack.${profile.actionType}`];
    const bonuses = [formula(attack.bonus ?? '', profile.bindings), ...(profile.flat ? [] : paths.map(path => formula(pathValue(system, `${path}.bonus`) ?? '', profile.bindings)))];
    const modifier = profile.flat ? 0 : profile.bindings.mod;
    const total = modifier === undefined || bonuses.some(value => value === null) || !profile.flat && (profile.magicalBonus === null || context.proficiency === null)
        ? null : bonuses.reduce<number>((sum, value) => sum + value!, 0) + modifier
            + (profile.flat ? 0 : Math.floor(context.proficiency! * profile.proficiency) + profile.magicalBonus! + (context.conditions?.rollReduction ?? 0));
    const statuses = context.conditions?.statuses ?? new Set();
    const disadvantage = statuses.has('poisoned') || statuses.has('heavilyEncumbered') && ['str', 'dex', 'con'].includes(profile.ability ?? '')
        || context.options.rulesVersion === 'legacy' && (context.conditions?.exhaustion ?? 0) >= 3;
    const mode = combinedMode([...paths.map(path => pathValue(system, `${path}.mode`)), disadvantage ? -1 : 0]);
    const reason = total === null ? 'An attack ability, training or bonus needs interpretation.' : mode === null ? 'Attack mode needs interpretation.'
        : context.options.proficiencyMode !== 'bonus' ? 'This roll requires standard proficiency bonuses.'
        : record(record(context.actor.flags).dnd5e).halflingLucky === true ? 'Automatic Lucky rerolls need manual resolution.' : undefined;
    return { id: 'attack', label: 'Attack bonus', format: 'signed', value: total, state: total === null ? 'pending' : 'calculated', rollMode: mode,
        detail: `${profile.ability?.toUpperCase() ?? 'No ability'} · ${profile.actionType.toUpperCase()}`,
        note: reason ?? 'Default attack mode; select situational advantage/disadvantage in the dialog. Rolling does not spend resources or ammunition.',
        roll: { key: `attack:${String(item._id)}:${key}`, label: `${String(item.name ?? 'Item')} Attack`, check: {
            ability: profile.ability ?? '', total, sourceMode: mode ?? 0,
            ...(total === null ? { formula: null } : prepareD20Configuration(total, mode ?? 0, paths.map(path => ({ path, value: pathValue(system, path) })))),
            ...(reason ? { formula: null, unavailableReason: reason } : {}),
        } } };
}
