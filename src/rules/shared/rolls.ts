import { executionBindings, executionContext } from './phase-values';
import {rollRules} from '../effects/roll-rules';
import {ruleScopes606} from '../../logic/preparation/applied-rules';
import type { RuleCell, RuleGroup, RuleRoll, CharacterRulesModel } from '../model';
import type { RulesContext } from './context';
import { initiativeMode,initiativeCell,baseCheck } from './checks';
import { record, pathValue } from './source';
import { catalogD20Roll, prepareCatalogD20 } from './d20';

/** Public roll descriptors are calculated once; the UI only selects a descriptor. */
export function attachCheckRolls(context: RulesContext, groups: RuleGroup[]): void {
    const executionSystem = record(executionContext(context).actor.system);
    const system = record(context.actor.system), flags = record(record(context.actor.flags).dnd5e);
    for (const section of groups.find(group => group.id === 'overview')?.sections ?? []) {
        const kind = ({ 'character/ability-checks': 'ability', 'character/saves': 'save', 'character/skills': 'skill', 'character/tools': 'tool' } as Record<string, string>)[section.ruleId];
        for (const cell of section.cells) {
            const initiative = section.ruleId === 'character/defenses' && cell.id === 'baseInitiative';
            if (!kind && !initiative) continue;
            const type = initiative ? 'initiative' : kind;
            const ability = initiative ? String(record(record(system.attributes).init).ability || 'dex')
                : type === 'ability' || type === 'save' ? cell.id : cell.checkContext?.ability ?? '';
            const paths = initiative ? [`abilities.${ability}.check.roll`, 'attributes.init.roll', 'rolls.ability.check'] : type === 'ability' || type === 'save'
                ? [`abilities.${ability}.${type === 'save' ? 'save' : 'check'}.roll`, `rolls.ability.${type === 'save' ? 'save' : 'check'}`]
                : [`abilities.${ability}.check.roll`, 'rolls.ability.check', `rolls.ability.${type}`, `${type === 'skill' ? 'skills' : 'tools'}.${cell.id}.roll`];
            const fresh=initiative?null:baseCheck(context,type==='save'?'save':type==='ability'?'check':type as 'skill'|'tool',ability,type==='skill'||type==='tool'?record(system[type==='skill'?'skills':'tools'])[cell.id]:record(system.abilities)[ability],cell.id);
            const rules = rollRules(context,type === 'save' ? 'save' : 'check',{ability,proficient:(fresh?.coefficient??cell.checkContext?.training??0)>=1,type:type==='save'?'ability':type,...(type==='skill'||type==='tool'?{[type]:cell.id}:{})});
            const scopes = [...paths.map(path => ({ path, value: pathValue(executionSystem, path) })),ruleScopes606(rules)];
            // Native Reliable Talent sets a minimum for trained skill/tool checks.
            const trainingField = context.finalNumbers?.[`system.${type === 'skill' ? 'skills' : 'tools'}.${cell.id}.value`];
            const reliable = flags.reliableTalent === true && ['skill', 'tool'].includes(type);
            const reliableTraining = trainingField ? trainingField.value : cell.checkContext?.training;
            if (reliable && reliableTraining != null && reliableTraining >= 1) scopes.push({ path: 'reliableTalent', value: { min: 10 } });
            const fixed = initiative && context.options.initiativeScore === 'all';
            const passiveMode = fixed ? initiativeMode(context, ability, true) : 0;
            const execution=initiative?initiativeCell(context,'execution'):null;
            const displayed = typeof cell.value === 'number' ? cell.value : null;
            const fixedScore = context.finalNumbers?.['system.attributes.init.score'];
            const total = fixed ? fixedScore ? fixedScore.value : displayed === null || passiveMode === null ? null : 10 + displayed + passiveMode * 5 : initiative?typeof execution?.value==='number'?execution.value:null:fresh?.total??null;
            const executionMode=initiative?execution?.rollMode:fresh?.mode;
            const reason = rules.reason ?? fresh?.reason ?? (reliable && reliableTraining == null ? 'Reliable Talent needs a known current training value.' : undefined) ?? (total === null ? cell.note ?? 'Check calculation is unavailable.'
                : !fixed && executionMode === null ? 'Roll mode needs interpretation.'
                : initiative && context.options.initiativeScore === undefined ? 'Initiative score setting is unavailable.'
                : initiative && !fixed && context.options.initiativeTiebreaker === undefined ? 'Initiative tie-breaker setting is unavailable.'
                : undefined);
            const sourceMode = fixed ? 0 : initiative?execution?.rollMode??0:fresh?.mode??0;
            const trailingBonus = initiative && !fixed && context.options.initiativeTiebreaker ? (executionBindings(context)[`abilities.${ability}.value`] ?? 0) / 100 : 0;
            if (fixed && total !== null) cell.detail = `Fixed score ${total}`;
            cell.roll = { key: `${type}:${initiative ? 'initiative' : cell.id}`, label: `${cell.label}${type === 'save' ? ' Saving Throw' : initiative ? '' : ' Check'}`,
                check: { ...prepareCatalogD20(context,{ ability, total,diceBonus:initiative?execution?.checkContext?.diceBonus:fresh?.diceBonus, mode:sourceMode, fixed, trailingBonus, scopes, proficiencyBase:fresh?.proficiencyBase, coefficient:fresh?.coefficient ?? cell.checkContext?.training, roundUp:fresh?.roundUp ?? cell.checkContext?.roundUp, flatProficiency:fresh?.flatProficiency ?? cell.checkContext?.flatProficiency }),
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
export function selectedRollCheck(roll:RuleRoll,options:Record<string,unknown>={}) {
    return roll.choices ? roll.choices.options.find(choice=>choice.value === String(options[roll.choices!.key] ?? roll.choices!.initialValue))?.check : roll.check;
}
export function rollFormula(roll: RuleRoll, options: Record<string, unknown> = {}): string | null {
    const check=selectedRollCheck(roll,options);if(!check)return null;
    const inputs={...options};if(roll.choices)delete inputs[roll.choices.key];
    return catalogD20Roll(check, inputs);
}
export function findRoll(model: CharacterRulesModel | undefined, key: string): RuleRoll | undefined {
    return model?.groups.flatMap(group => group.sections).flatMap(section => section.cells).find(cell => cell.roll?.key === key)?.roll;
}
export function rollAvailable(cell: RuleCell | undefined): boolean {
    return !!cell?.roll && ['normal', 'adv', 'dis'].some(advantage => rollFormula(cell.roll!, { advantage }) !== null);
}
