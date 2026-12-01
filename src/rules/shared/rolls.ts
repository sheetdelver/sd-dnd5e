import { executionBindings, executionContext } from './phase-values';
import {rollRules} from '../effects/roll-rules';
import {ruleScopes606} from '../../logic/preparation/applied-rules';
import type { RuleCell, RuleGroup, RuleRoll, CharacterRulesModel } from '../model';
import type { RulesContext } from './context';
import { initiativeMode,initiativeCell,baseCheck } from './checks';
import { SKILL_LABELS, TOOL_LABELS_606 } from '../../logic/preparation/check-identities';
import { record, pathValue } from './source';
import { catalogD20Roll, prepareCatalogD20 } from './d20';

const ABILITY_LABELS: Record<string, string> = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };

/** One builder serves the default and alternate-ability skill/tool profiles.
 * It reevaluates training, formulas, predicates, modes and bounds together. */
export function buildCheckRoll(context: RulesContext, cell: RuleCell, type: string, ability: string, selection: {partner?:string;pace?:string} = {}): RuleRoll {
    const executionSystem = record(executionContext(context).actor.system);
    const system = record(context.actor.system), flags = record(record((context.executionActor??context.actor).flags).dnd5e);
    const initiative = type === 'initiative';
    const paths = initiative ? [`abilities.${ability}.check.roll`, 'attributes.init.roll', 'rolls.ability.check'] : type === 'ability' || type === 'save'
        ? [`abilities.${ability}.${type === 'save' ? 'save' : 'check'}.roll`, `rolls.ability.${type === 'save' ? 'save' : 'check'}`]
        : [`abilities.${ability}.check.roll`, 'rolls.ability.check', `rolls.ability.${type}`, `${type === 'skill' ? 'skills' : 'tools'}.${cell.id}.roll`];
    const fresh=initiative?null:baseCheck(context,type==='save'?'save':type==='ability'?'check':type as 'skill'|'tool',ability,type==='skill'||type==='tool'?record(system[type==='skill'?'skills':'tools'])[cell.id]:record(system.abilities)[ability],cell.id,undefined,'execution',selection);
    // baseCheck already evaluated bonus formulas in the selected roll context.
    // Here only predicate-driven modes/bounds need a second projection.
    const rules = rollRules(context,type === 'save' ? 'save' : 'check',{ability,proficient:(fresh?.coefficient??cell.checkContext?.training??0)>=1,type:type==='save'?'ability':type,...(type==='skill'||type==='tool'?{[type]:cell.id,...(selection.partner?{[type==='skill'?'tool':'skill']:selection.partner}:{})}:{})},undefined,!initiative);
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
    return { key: `${type}:${initiative ? 'initiative' : cell.id}`, label: `${cell.label}${type === 'save' ? ' Saving Throw' : initiative ? '' : ' Check'}`,
        check: { ...(type === 'skill' || type === 'tool' ? { label: cell.label } : {}), ...prepareCatalogD20(context,{ ability, total,diceBonus:initiative?execution?.checkContext?.diceBonus:fresh?.diceBonus, mode:sourceMode, fixed, trailingBonus, scopes, proficiencyBase:fresh?.proficiencyBase, coefficient:fresh?.rollCoefficient ?? fresh?.coefficient ?? cell.checkContext?.training, roundUp:fresh?.roundUp ?? cell.checkContext?.roundUp, flatProficiency:fresh?.flatProficiency ?? cell.checkContext?.flatProficiency }),
            ...(reason ? { formula: null, unavailableReason: reason } : {}) } };
}

/** Public roll descriptors are calculated once; the UI only selects a descriptor. */
export function attachCheckRolls(context: RulesContext, groups: RuleGroup[]): void {
    const system = record(executionContext(context).actor.system);
    for (const section of groups.find(group => group.id === 'overview')?.sections ?? []) {
        const kind = ({ 'character/ability-checks': 'ability', 'character/saves': 'save', 'character/skills': 'skill', 'character/tools': 'tool' } as Record<string, string>)[section.ruleId];
        for (const cell of section.cells) {
            const initiative = section.ruleId === 'character/defenses' && cell.id === 'baseInitiative';
            if (!kind && !initiative) continue;
            const type = initiative ? 'initiative' : kind;
            const ability = initiative ? String(record(record(system.attributes).init).ability || 'dex')
                : type === 'ability' || type === 'save' ? cell.id : String(record(record(system[type==='skill'?'skills':'tools'])[cell.id]).ability??cell.checkContext?.ability??'');
            const roll = buildCheckRoll(context, cell, type, ability);
            if (type === 'skill' || type === 'tool') roll.choices = {
                key: 'ability', label: 'Ability', initialValue: ability,
                options: Object.entries(ABILITY_LABELS).map(([value, label]) => ({ value, label,
                    check: value === ability ? roll.check : buildCheckRoll(context, cell, type, value).check })),
            };
            if (type === 'skill' || type === 'tool') {
                const partnerKey = type === 'skill' ? 'tool' : 'skill';
                const partners = type === 'skill' ? Object.keys(record(system.tools)) : Object.keys(SKILL_LABELS);
                const fields = [
                    {key:partnerKey,label:type==='skill'?'Use with tool':'Use with skill',initialValue:'',options:[{value:'',label:'None'},...partners.map(value=>({value,label:(type==='skill'?TOOL_LABELS_606:SKILL_LABELS)[value]??value}))]},
                    {key:'pace',label:'Travel pace',initialValue:'none',options:[{value:'none',label:'Not travelling'},{value:'slow',label:'Slow'},{value:'normal',label:'Normal'},{value:'fast',label:'Fast'}]},
                ];
                const profiles: NonNullable<RuleRoll['contexts']>['profiles'] = Object.create(null);
                for (const ability of Object.keys(ABILITY_LABELS)) for (const partner of ['',...partners]) {
                    const skill = type === 'skill' ? cell.id : partner;
                    for (const pace of ['none',...(['prc','sur','ste'].includes(skill)?['slow','normal','fast']:[])]) {
                        profiles[JSON.stringify([ability,partner,pace])] = buildCheckRoll(context,cell,type,ability,{partner,pace}).check;
                    }
                }
                roll.contexts = {fields,profiles};
            }
            if (roll.check.fixed && roll.check.total !== null) cell.detail = `Fixed score ${roll.check.total}`;
            if (cell.rollMode !== roll.check.sourceMode && !roll.check.unavailableReason)
                cell.detail = `${cell.detail ?? ''} · Current roll: ${roll.check.sourceMode === 1 ? 'Advantage' : roll.check.sourceMode === -1 ? 'Disadvantage' : 'Normal'}`;
            cell.roll = roll;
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
    if (roll.contexts && roll.choices) {
        const ability = String(options.ability ?? roll.choices.initialValue);
        const [partnerField,paceField] = roll.contexts.fields;
        const partner = String(options[partnerField.key] ?? partnerField.initialValue);
        let pace = String(options.pace ?? paceField.initialValue);
        if (!partnerField.options.some(row=>row.value===partner) || !paceField.options.some(row=>row.value===pace)) return undefined;
        const skill = roll.key.startsWith('skill:') ? roll.key.slice(6) : partner;
        if (!['prc','sur','ste'].includes(skill)) pace = 'none';
        return roll.contexts.profiles[JSON.stringify([ability,partner,pace])];
    }
    return roll.choices ? roll.choices.options.find(choice=>choice.value === String(options[roll.choices!.key] ?? roll.choices!.initialValue))?.check : roll.check;
}
export function rollFormula(roll: RuleRoll, options: Record<string, unknown> = {}): string | null {
    const check=selectedRollCheck(roll,options);if(!check)return null;
    const inputs={...options};if(roll.choices)delete inputs[roll.choices.key];for(const field of roll.contexts?.fields??[])delete inputs[field.key];
    return catalogD20Roll(check, inputs);
}
export function findRoll(model: CharacterRulesModel | undefined, key: string): RuleRoll | undefined {
    return model?.groups.flatMap(group => group.sections).flatMap(section => section.cells).find(cell => cell.roll?.key === key)?.roll;
}
export function rollLabel(roll: RuleRoll, options: Record<string, unknown> = {}): string {
    const check = selectedRollCheck(roll, options);
    return check?.label && ABILITY_LABELS[check.ability] ? `${ABILITY_LABELS[check.ability]} (${check.label}) Check` : roll.label;
}
export function rollAvailable(cell: RuleCell | undefined): boolean {
    const roll = cell?.roll;
    if (!roll) return false;
    const choices = roll.choices ? roll.choices.options.map(choice => ({ [roll.choices!.key]: choice.value })) : [{}];
    return choices.some(options => ['normal', 'adv', 'dis'].some(advantage => rollFormula(roll, { ...options, advantage }) !== null));
}
