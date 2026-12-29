import {rollFormulaContext} from './roll-context';
import {rollBonus,combineBonusDice} from './bonus';
import {rollRules} from '../effects/roll-rules';
import type { RuleCell, RuleSection } from '../model';
import type { RulesContext } from './context';
import { number, record, text, pathValue } from './source';
import { SKILL_LABELS, TOOL_LABELS_606 } from '../../logic/preparation/check-identities';
import { resolveModes } from './modes';
import { conditionCheckModes } from './conditions';
import { cachedCheckPath, finalCell, executionContext, executionProficiency } from './phase-values';

// Native6.1.2 CONFIG skill defaults. Owned source can select a different ability.
export const SKILL_ABILITIES: Readonly<Record<string, string>> = {
    acr: 'dex', ani: 'wis', arc: 'int', ath: 'str', dec: 'cha', his: 'int',
    ins: 'wis', itm: 'cha', inv: 'int', med: 'wis', nat: 'int', prc: 'wis',
    prf: 'cha', per: 'cha', rel: 'int', slt: 'dex', ste: 'dex', sur: 'wis',
};
const ABILITIES: Record<string, string> = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };
type Kind = 'check' | 'save' | 'skill' | 'tool';
interface CheckResult { rollCoefficient?:number; diceBonus?:string; total: number | null; coefficient: number | null; roundUp?: boolean; flatProficiency?: number; proficiencyBase?: number | null; mode?: -1 | 0 | 1 | null; passiveMode?: -1 | 0 | 1 | null; reason?: string }
const BASE_NOTE = 'Flat display bonus from recorded training and mapped contributions. Rolls use the same shared configuration; unresolved rules remain explicit.';
const coefficient = (value: unknown) => value === undefined ? 0 : typeof value === 'number' && [0, .5, 1, 1.5, 2].includes(value) ? value : null;
const bonus = (source: unknown, path: string, context: RulesContext) => rollBonus(pathValue(source,path),context);

/** Native proficiency ordering, shared by abilities, skills and tools. No named-content grants. */
export function proficiency(context: RulesContext, kind: Kind, ability: string, source: unknown, combinedSkill = false, combinedTool = false): { value: number; roundUp: boolean } | null {
    const system = record(context.actor.system), flags = record(record(context.actor.flags).dnd5e);
    const own = coefficient(source), global = coefficient(pathValue(system, `rolls.ability.${kind === 'save' ? 'save' : 'check'}.proficiency`));
    const specific = kind === 'skill' || kind === 'tool' ? coefficient(pathValue(system, `rolls.ability.${kind}.proficiency`)) : 0;
    if (source === null || own === null || global === null || specific === null) return null;
    if (kind === 'save') return { value: Math.max(flags.diamondSoul === true ? 1 : own, global), roundUp: false };
    const toolGlobal = combinedTool ? coefficient(pathValue(system, 'rolls.ability.tool.proficiency')) : 0;
    const skillGlobal = combinedSkill ? coefficient(pathValue(system, 'rolls.ability.skill.proficiency')) : 0;
    if (toolGlobal === null || skillGlobal === null) return null;
    const toolBase = Math.max(own, combinedTool && kind === 'skill' ? 0 : specific, toolGlobal);
    if ((kind === 'tool' || combinedTool) && toolBase === 1 && flags.toolExpertise === true) return { value: 2, roundUp: false };
    let value = Math.max(toolBase, global, skillGlobal, specific);
    const physical = ['str', 'dex', 'con'].includes(ability);
    if (value < 1) {
        if (flags.remarkableAthlete === true && physical) {
            if (!context.options.rulesVersion) return null;
            if (context.options.rulesVersion === 'legacy') return { value: .5, roundUp: true };
        }
        if (flags.jackOfAllTrades === true) {
            if (kind !== 'skill' && !combinedSkill && !context.options.rulesVersion) return null;
            if (kind === 'skill' || combinedSkill || context.options.rulesVersion === 'legacy') value = .5;
        }
    }
    return { value, roundUp: false };
}

export function baseCheck(context: RulesContext, kind: Kind, ability: string, source: unknown, key?: string, rollType?: string,phase:'prepared'|'execution'='execution', selection: {partner?: string; pace?: string} = {}): CheckResult {
    const preparedContext = context, preparedSystem = record(context.actor.system);
    if (phase === 'execution') context = executionContext(context);
    const system = record(context.actor.system), data = key && (kind === 'skill' || kind === 'tool') ? record(record(system[kind === 'skill' ? 'skills' : 'tools'])[key]) : record(source), abl = record(record(system.abilities)[ability]);
    const proficiencyBase = phase === 'execution' && (kind === 'skill' || kind === 'tool') ? executionProficiency(context) : context.proficiency;
    const modifier = context.bindings[`abilities.${ability}.mod`];
    if (modifier === undefined) return { total: null, coefficient: null, reason: 'The selected ability score is not recorded.' };
    // Native skill/tool effectValue retains initial training; final .value is
    // presentation/Reliable Talent metadata, not a replacement for effectValue.
    const preparedData = key && (kind === 'skill' || kind === 'tool') ? record(record(preparedSystem[kind === 'skill' ? 'skills' : 'tools'])[key]) : record(source);
    const partnerKind = kind === 'skill' ? 'tool' : 'skill';
    const partnerData = selection.partner ? record(record(preparedSystem[partnerKind === 'skill' ? 'skills' : 'tools'])[selection.partner]) : null;
    const ownTraining = coefficient(preparedData.value), partnerTraining = partnerData ? coefficient(partnerData.value) : 0;
    const prof = proficiency(kind === 'check' || kind === 'save' ? preparedContext : context, kind, ability,
        kind === 'check' ? 0 : kind === 'save' ? record(record(preparedSystem.abilities)[ability]).proficient : partnerData ? ownTraining === null || partnerTraining === null ? null : Math.max(ownTraining, partnerTraining) : preparedData.value, !!partnerData && partnerKind === 'skill', !!partnerData && partnerKind === 'tool');
    if (!prof) return { total: null, coefficient: null, reason: 'Training or an edition-dependent feature needs valid source/settings.' };
    if (prof.value !== 0 && proficiencyBase === null) return { total: null, coefficient: prof.value, reason: 'Class levels are needed for proficiency.' };
    // Native Proficiency.hasProficiency omits nonpositive bases from fresh
    // rolls; training predicates and prepared flat totals remain separate.
    const rollCoefficient = phase === 'execution' && (proficiencyBase ?? 0) <= 0 ? 0 : prof.value;
    const flat = (prof.roundUp ? Math.ceil : Math.floor)((proficiencyBase ?? 0) * rollCoefficient);
    const formulaContext = phase === 'execution'
        ? rollFormulaContext(context, {modifier, proficiencyBase, coefficient:rollCoefficient, roundUp:prof.roundUp}) : context;
    const bonuses = [bonus(system, `rolls.ability.${kind === 'save' ? 'save' : 'check'}.bonus`, formulaContext)];
    if (kind === 'check' || kind === 'save') bonuses.push(bonus(abl, `${kind}.roll.bonus`, formulaContext));
    else bonuses.push(bonus(data, 'roll.bonus', formulaContext), bonus(abl, 'check.roll.bonus', formulaContext), bonus(system, `rolls.ability.${kind}.bonus`, formulaContext));
    if (bonuses.some(value => value.flat === null)) return { total: null, coefficient: prof.value, reason: 'A bonus has an unresolved formula or unsupported dice expression.' };
    const rules = rollRules(context,kind === 'save' ? 'save' : 'check',{ability,proficient:prof.value>=1,type:rollType ?? (kind === 'skill' || kind === 'tool' ? kind : 'ability'),...(kind === 'skill' || kind === 'tool' ? {[kind]:key,...(selection.partner?{[partnerKind]:selection.partner}:{})} : {})},context.bindings,false,undefined,phase,formulaContext);
    if(rules.reason)return {total:null,coefficient:prof.value,reason:rules.reason};
    const paths = kind === 'check' || kind === 'save'
        ? [`abilities.${ability}.${kind}.roll`, `rolls.ability.${kind}`]
        : [`abilities.${ability}.check.roll`, 'rolls.ability.check', `rolls.ability.${kind}`, `${kind === 'skill' ? 'skills' : 'tools'}.${key}.roll`];
    const passivePaths = kind === 'skill' || kind === 'tool' ? [paths[0],paths[3],paths[1],paths[2]] : paths;
    const extra = conditionCheckModes(context, kind, ability);
    if (partnerData) {
        const first = proficiency(preparedContext,kind,text(preparedData.ability) ?? (kind === 'skill' ? SKILL_ABILITIES[key ?? ''] : 'int'),preparedData.value);
        const second = proficiency(preparedContext,partnerKind,text(partnerData.ability) ?? (partnerKind === 'skill' ? SKILL_ABILITIES[selection.partner!] : 'int'),partnerData.value);
        if (!first || !second) return {total:null,coefficient:null,reason:'Combined training is unavailable.'};
        if ((preparedContext.proficiency ?? 0) > 0 && first.value > 0 && second.value > 0) extra.push(1);
    }
    const skill = kind === 'skill' ? key : selection.partner;
    if (selection.pace && selection.pace !== 'none') {
        if (['prc','sur'].includes(skill ?? '')) extra.push(selection.pace === 'slow' ? 1 : selection.pace === 'fast' ? -1 : 0);
        if (skill === 'ste' && ['normal','fast'].includes(selection.pace)) extra.push(-1);
    }
    if (kind === 'skill' && key === 'ath' && context.options.rulesVersion === 'modern' && record(record(context.actor.flags).dnd5e).remarkableAthlete === true) extra.push(1);
    const cover = kind === 'save' && ability === 'dex' ? Math.max(number(pathValue(system, 'attributes.ac.cover')) ?? 0, context.conditions?.cover ?? 0) : 0;
    return { total: modifier + flat + rules.bonus + bonuses.reduce<number>((sum, value) => sum + value.flat!, 0) + (context.conditions?.rollReduction ?? 0) + cover,
        diceBonus:combineBonusDice([...bonuses.map(value=>value.dice),rules.diceBonus]), coefficient: prof.value, rollCoefficient, roundUp: prof.roundUp, flatProficiency: flat, proficiencyBase, mode: resolveModes(context, paths, extra, 'roll',rules.mode), passiveMode: resolveModes(context, passivePaths, extra, 'passive',rules.mode) };
}

function row(id: string, label: string, ability: string, result: CheckResult): RuleCell {
    const training = result.coefficient === null ? 'Training pending' : result.coefficient === 2 ? 'Expertise' : result.coefficient === 1 ? 'Proficient' : result.coefficient === 0 ? 'Untrained' : `${result.coefficient}× proficiency`;
    return { id, label, checkContext: { ability, training: result.coefficient, roundUp: result.roundUp, flatProficiency: result.flatProficiency, diceBonus:result.diceBonus }, value: result.total, format: 'signed', state: result.total === null ? 'pending' : 'base',
        detail: `${ability.toUpperCase()} · ${training}${result.mode === 1 ? ' · Advantage' : result.mode === -1 ? ' · Disadvantage' : result.mode === null ? ' · Roll mode pending' : ''}`, rollMode: result.mode, note: result.reason ?? BASE_NOTE };
}

function passiveCell(context: RulesContext, key: string, source: unknown): RuleCell {
    const system = record(context.actor.system), data = record(source), flags = record(record(context.actor.flags).dnd5e);
    const ability = text(data.ability) ?? SKILL_ABILITIES[key], check = baseCheck(context, 'skill', ability, data, key,undefined,'prepared');
    const passiveBonus = bonus(data, 'bonuses.passive', context).flat;
    const mode = check.passiveMode ?? null;
    const observant = flags.observantFeat === true && ['prc', 'inv'].includes(key) ? 5 : 0;
    const value = check.total === null || passiveBonus === null || mode === null ? null : 10 + check.total + passiveBonus + observant + mode * 5;
    return { id: key, label: `Passive ${SKILL_LABELS[key]}`, value, state: value === null ? 'pending' : 'base',
        note: value === null ? check.reason ?? 'Passive bonus or roll mode needs interpretation.' : 'Passive score includes mapped bonuses, modes, conditions and Observant.' };
}

export function checkSections(context: RulesContext): RuleSection[] {
    const system = record(context.actor.system), abilities = record(system.abilities), skills = record(system.skills), tools = record(system.tools);
    const section = (id: string, title: string, cells: RuleCell[]): RuleSection => ({ id: `character-${id}`, title, ruleId: `character/${id}`,
        cells: cells.map(cell => {
            const key = cachedCheckPath(`character/${id}`, cell.id);
            const result = key ? finalCell(context, key, cell) : cell;
            const trainingPath = id === 'saves' ? `system.abilities.${cell.id}.proficient`
                : id === 'skills' || id === 'tools' ? `system.${id}.${cell.id}.value` : null;
            const current = trainingPath ? context.finalNumbers?.[trainingPath] : undefined;
            if (current && current.value !== cell.checkContext?.training) result.detail = `${cell.checkContext?.ability.toUpperCase()} · Current training: ${current.value ?? 'unavailable'} · Prepared roll training: ${cell.checkContext?.training ?? 'unavailable'}`;
            return result;
        }) });
    return [
        section('ability-checks', 'Ability checks (base)', Object.keys(ABILITIES).map(key => row(key, ABILITIES[key], key, baseCheck(context, 'check', key, abilities[key],undefined,undefined,'prepared')))),
        section('saves', 'Saving throws (base)', Object.keys(ABILITIES).map(key => row(key, ABILITIES[key], key, baseCheck(context, 'save', key, abilities[key],undefined,undefined,'prepared')))),
        section('skills', 'Skills (base)', Object.keys(SKILL_ABILITIES).map(key => {
            const source = record(skills[key]), ability = text(source.ability) ?? SKILL_ABILITIES[key];
            return row(key, SKILL_LABELS[key], ability, baseCheck(context, 'skill', ability, source, key,undefined,'prepared'));
        })),
        section('tools', 'Tools (base)', Object.entries(tools).map(([key, source]) => {
            const ability = text(record(source).ability) ?? 'int';
            return row(key, TOOL_LABELS_606[key] ?? key, ability, baseCheck(context, 'tool', ability, source, key,undefined,'prepared'));
        })),
        section('passive', 'Passive senses (base)', ['prc', 'inv', 'ins'].map(key => passiveCell(context, key, skills[key]))),
    ];
}

export function initiativeCell(context: RulesContext,phase:'prepared'|'execution'='prepared'): RuleCell {
    if (phase === 'prepared' && context.finalNumbers?.['system.attributes.init.total']) return finalCell(context, 'system.attributes.init.total', {
        ...initiativeCell({ ...context, finalNumbers: undefined }),
    });
    const preparedAbility = text(pathValue(context.actor, 'system.attributes.init.ability')) ?? 'dex';
    const cachedModifier=context.finalNumbers?.['system.attributes.init.mod'];
    const modifier=phase==='execution'&&cachedModifier?cachedModifier.value:context.bindings[`abilities.${preparedAbility}.mod`];
    const preparedFlags=record(record(context.actor.flags).dnd5e);
    if (phase === 'execution') context = executionContext(context);
    const ability=text(pathValue(context.actor,'system.attributes.init.ability'))??'dex';
    const system = record(context.actor.system), init = record(record(system.attributes).init), flags = record(record(context.actor.flags).dnd5e);
    const base: RuleCell = { id: 'baseInitiative', label: 'Initiative (base)', state: 'pending', value: null, format: 'signed' };
    if (modifier == null) return { ...base, note: 'Initiative ability modifier is unavailable.' };
    if(init.ability!==undefined&&typeof init.ability!=='string')return {...base,note:'Initiative ability selection is unavailable.'};
    const dependsOnEdition = flags.initiativeAlert === true || flags.jackOfAllTrades === true || flags.remarkableAthlete === true;
    if (dependsOnEdition && !context.options.rulesVersion) return { ...base, note: 'World rules edition is needed for initiative features.' };
    const legacy = context.options.rulesVersion === 'legacy';
    const athlete = legacy && preparedFlags.remarkableAthlete === true && ['str', 'dex', 'con'].includes(preparedAbility);
    const multiple = preparedFlags.initiativeAlert === true && !legacy ? 1 : legacy && preparedFlags.jackOfAllTrades === true || athlete ? .5 : 0;
    if (multiple && context.proficiency === null) return { ...base, note: 'Class levels are needed for initiative proficiency.' };
    const bonuses = [bonus(init, 'roll.bonus', context), bonus(system, `abilities.${ability}.check.roll.bonus`, context), bonus(system, 'rolls.ability.check.bonus', context), bonus(system, 'attributes.quality.value', context)];
    if (bonuses.some(value => value.flat === null)) return { ...base, note: 'Initiative bonus requires an unresolved formula or dice term.' };
    const rules = rollRules(context,'check',{ability,proficient:multiple>=1,type:'initiative'},context.bindings,false,undefined,phase);
    if(rules.reason)return {...base,note:rules.reason};
    const mode = initiativeMode(context, ability);
    return { ...base, checkContext: {ability, training:multiple, roundUp:athlete,diceBonus:combineBonusDice([...bonuses.map(value=>value.dice),rules.diceBonus])}, state: 'base', value: modifier + (athlete ? Math.ceil : Math.floor)((context.proficiency ?? 0) * multiple)
        + rules.bonus + (legacy && flags.initiativeAlert === true ? 5 : 0) + bonuses.reduce<number>((sum, value) => sum + value.flat!, 0) + (context.conditions?.rollReduction ?? 0),
        rollMode: mode, detail: mode === 1 ? 'Advantage' : mode === -1 ? 'Disadvantage' : undefined, note: BASE_NOTE };
}

/** Native fixed scores use the initiative field's passive mode; rolls combine check scopes. */
export function initiativeMode(context: RulesContext, ability: string, passive = false) {
    const flags = record(record(context.actor.flags).dnd5e);
    const rules = rollRules(context,'check',{ability,proficient:context.options.rulesVersion==='modern' && flags.initiativeAlert===true,type:'initiative'});
    if(rules.reason)return null;
    return resolveModes(context, passive ? ['attributes.init.roll'] : [`abilities.${ability}.check.roll`, 'attributes.init.roll', 'rolls.ability.check'], [
        context.options.rulesVersion === 'modern' && flags.remarkableAthlete === true || context.conditions?.initiativeAdvantage ? 1 : 0,
        context.conditions?.initiativeDisadvantage ? -1 : 0,
    ], passive ? 'passive' : 'roll', passive ? undefined : rules.mode);
}
