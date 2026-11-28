import type { RuleCell, RuleGroup, RuleRoll, CharacterRulesModel } from '../model';
import type { RulesContext } from './context';
import { record, pathValue } from './source';
import { numericD20Roll, prepareD20Configuration } from '../../logic/preparation/d20-configuration';

/** Public roll descriptors are calculated once; the UI only selects a descriptor. */
export function attachCheckRolls(context: RulesContext, groups: RuleGroup[]): void {
    const system = record(context.actor.system), flags = record(record(context.actor.flags).dnd5e);
    for (const section of groups.find(group => group.id === 'overview')?.sections ?? []) {
        const kind = ({ 'character/ability-checks': 'ability', 'character/saves': 'save', 'character/skills': 'skill', 'character/tools': 'tool' } as Record<string, string>)[section.ruleId];
        for (const cell of section.cells) {
            const initiative = section.ruleId === 'character/defenses' && cell.id === 'baseInitiative';
            if (!kind && !initiative) continue;
            const type = initiative ? 'initiative' : kind;
            const ability = initiative ? String(record(record(system.attributes).init).ability || 'dex')
                : type === 'ability' || type === 'save' ? cell.id : cell.checkContext?.ability ?? '';
            const paths = initiative ? ['attributes.init.roll'] : type === 'ability' || type === 'save'
                ? [`abilities.${ability}.${type === 'save' ? 'save' : 'check'}.roll`, `rolls.ability.${type === 'save' ? 'save' : 'check'}`]
                : [`${type === 'skill' ? 'skills' : 'tools'}.${cell.id}.roll`, `abilities.${ability}.check.roll`, 'rolls.ability.check', `rolls.ability.${type}`];
            const scopes = paths.map(path => ({ path, value: pathValue(system, path) }));
            // Native Reliable Talent sets a minimum for trained skill/tool checks.
            if (flags.reliableTalent === true && ['skill', 'tool'].includes(type) && Number(pathValue(system, `${type === 'skill' ? 'skills' : 'tools'}.${cell.id}.value`)) >= 1) scopes.push({ path: 'reliableTalent', value: { min: 10 } });
            const total = typeof cell.value === 'number' ? cell.value : null;
            const reason = total === null ? cell.note ?? 'Check calculation is unavailable.'
                : cell.rollMode === null ? 'Roll mode needs interpretation.'
                : context.options.proficiencyMode !== 'bonus' ? 'This roll requires the standard proficiency-bonus setting.'
                : flags.halflingLucky === true ? 'Automatic Lucky rerolls are not mapped; resolve this roll in Foundry.' : undefined;
            const sourceMode = cell.rollMode ?? 0;
            cell.roll = { key: `${type}:${initiative ? 'initiative' : cell.id}`, label: `${cell.label}${type === 'save' ? ' Saving Throw' : initiative ? '' : ' Check'}`,
                check: { ability, total, sourceMode, ...(total === null ? { formula: null } : prepareD20Configuration(total, sourceMode, scopes)),
                    ...(reason ? { formula: null, unavailableReason: reason } : {}) } };
        }
    }
    // Ability tiles use the same check descriptor as the expanded check rows.
    const overview = groups.find(group => group.id === 'overview');
    const checks = overview?.sections.find(section => section.ruleId === 'character/ability-checks');
    for (const cell of overview?.sections.find(section => section.ruleId === 'character/abilities')?.cells ?? []) {
        if (cell.id.endsWith('-mod')) cell.roll = checks?.cells.find(check => check.id === cell.id.slice(0, -4))?.roll;
    }
}
export function rollFormula(roll: RuleRoll, options: Record<string, unknown> = {}): string | null {
    return numericD20Roll(roll.check, options);
}
export function findRoll(model: CharacterRulesModel | undefined, key: string): RuleRoll | undefined {
    return model?.groups.flatMap(group => group.sections).flatMap(section => section.cells).find(cell => cell.roll?.key === key)?.roll;
}
export function rollAvailable(cell: RuleCell | undefined): boolean {
    return !!cell?.roll && ['normal', 'adv', 'dis'].some(advantage => rollFormula(cell.roll!, { advantage }) !== null);
}
