import {preparedActivityResourceBindings} from '../shared/resources';
import {scalingBindings} from './scaling';
import {itemRollLevel} from './linked-spell';
import { executionBindings, executionContext } from '../shared/phase-values';
import {rollBonus,combineBonusDice} from '../shared/bonus';
import {rollRules} from '../effects/roll-rules';
import {ruleScopes606} from '../../logic/preparation/applied-rules';
import { ammunitionMagic } from './ammunition';
import { weaponRollChoices } from './weapon-modes';
import type { RuleCell } from '../model';
import type { RulesContext } from '../shared/context';
import { record, number, text, pathValue } from '../shared/source';
import { resolveModes } from '../shared/modes';
import { deterministicFormula606 as formula } from '../../logic/preparation/deterministic-formula';
import { prepareCatalogD20 } from '../shared/d20';

const TYPES: Record<string, string> = { simpleM: 'melee', simpleR: 'ranged', martialM: 'melee', martialR: 'ranged', siege: 'ranged' };
const PROFICIENCIES: Record<string, string> = { simpleM: 'sim', simpleR: 'sim', martialM: 'mar', martialR: 'mar' };
const ABILITIES = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
export function attackProfile(context: RulesContext, item: Record<string, unknown>, activity: Record<string, unknown>, spellAbility: string | null, mode = '', ammunition?:Record<string,unknown>, phase: 'prepared' | 'execution' = 'execution') {
    if (phase === 'execution') context = { ...context, preparedFormulaInputs:context.preparedFormulaInputs??{bindings:{...context.bindings},expressions:{...context.expressions}}, bindings: executionBindings(context) };
    const system = record(context.actor.system), data = record(item.system), attack = record(activity.attack), weaponType = text(record(data.type).value) ?? '';
    const attackType = mode.includes('thrown') || mode === 'ranged' ? 'ranged' : text(record(attack.type).value) ?? TYPES[weaponType] ?? 'melee';
    const classification = text(record(attack.type).classification) ?? (item.type === 'spell' ? 'spell' : 'weapon');
    const actionType = `${attackType === 'ranged' ? 'r' : 'm'}${classification === 'spell' ? 'sak' : 'wak'}`;
    const properties = Array.isArray(data.properties) ? data.properties : [];
    const selected = text(attack.ability);
    const candidates = selected === 'none' ? [] : selected === 'spellcasting' ? [spellAbility] : selected ? [selected]
        : item.type === 'weapon' && (classification === 'weapon' || weaponType === 'natural' && classification !== 'spell')
            ? properties.includes('fin') || weaponType === 'natural' ? ['str', 'dex'] : [TYPES[weaponType] === 'ranged' ? 'dex' : 'str']
            : classification === 'spell' ? [spellAbility] : [attackType === 'ranged' ? 'dex' : 'str'];
    const seeded = Array.isArray(attack.abilities) ? attack.abilities : [];
    const eligible = [...new Set([...seeded, ...candidates])].filter((key): key is string => !!key && ABILITIES.includes(key));
    const bestAbility=(values:Record<string,number>)=>[...eligible].sort((a,b)=>(values[`abilities.${b}.mod`]??-Infinity)-(values[`abilities.${a}.mod`]??-Infinity))[0]??null;
    const ability=bestAbility(context.bindings),preparedAbility=bestAbility((context.preparedFormulaInputs??context).bindings);
    const bindings: Record<string, number> = { ...context.bindings, ...(ability && context.bindings[`abilities.${ability}.mod`] !== undefined ? { mod: context.bindings[`abilities.${ability}.mod`] } : selected === 'none' ? { mod: 0 } : {}) };
    const magic = properties.includes('mgc') && (data.attunement !== 'required' || data.attuned === true) && !context.conditions?.statuses.has('antimagic');
    const rollLevel=itemRollLevel(context,item);
    if(item.type==='spell'&&rollLevel.level!==null)bindings['item.level']=rollLevel.level;
    if(rollLevel.increase!==null)Object.assign(bindings,scalingBindings(rollLevel.increase));
    Object.assign(bindings,preparedActivityResourceBindings(context,item,activity,bindings,preparedAbility));
    const weaponBonus = magic ? formula(data.magicalBonus ?? '', bindings) : 0,ammoBonus=ammunitionMagic(context,ammunition,bindings);
    const magicalBonus=weaponBonus===null||ammoBonus===null?null:weaponBonus+ammoBonus;
    const explicit = number(data.proficient), traits = record(record(system.traits).weaponProf).value;
    const trained = Array.isArray(traits) ? traits : [];
    const proficiency = item.type === 'weapon' ? explicit ?? Number(weaponType === 'natural' || weaponType === 'improv' && record(record(context.actor.flags).dnd5e).tavernBrawlerFeat === true
        || trained.includes(PROFICIENCIES[weaponType]) || trained.includes(record(data.type).baseItem))
        : item.type==='consumable' ? Number(record(record(context.actor.flags).dnd5e).tavernBrawlerFeat===true) : 1;
    return { ability, bindings, contextIssue:rollLevel.reason, magicalBonus, actionType, attackType, classification, proficiency, flat: attack.flat === true, selected };
}

/** Native6.1.2 AttackData/WeaponData, default attack mode; targets/ammunition remain explicit choices. */
export function attackCell(context: RulesContext, item: Record<string, unknown>, activity: Record<string, unknown>, key: string, spellAbility: string | null, modeChoice = ''): RuleCell {
    context = executionContext(context);
    const modes = weaponRollChoices(context,item),choice=modes.find(m=>m.value===modeChoice)||modes[0],modeValue=choice?.mode??'';
    const profile = attackProfile(context, item, activity, spellAbility,modeValue,choice?.ammunition), attack = record(activity.attack), system = record(context.actor.system);
    // Native threshold belongs to the item type (not the attack classification).
    const flags=record(record(context.actor.flags).dnd5e);
    const thresholds=[record(attack.critical).threshold,item.type==='weapon'?flags.weaponCriticalThreshold:item.type==='spell'?flags.spellCriticalThreshold:undefined].filter(v=>v!=null).map(number);
    const criticalThreshold=thresholds.some(v=>v===null||!Number.isInteger(v)||v<1||v>20)?null:Math.min(20,...thresholds as number[]);
    const paths = [`abilities.${profile.ability}.attack.roll`, 'rolls.attack', `rolls.attack.${profile.actionType}`];
    const bonuses = [rollBonus(attack.bonus,{...context,bindings:profile.bindings}), ...(profile.flat ? [] : paths.map(path => rollBonus(pathValue(system,`${path}.bonus`),{...context,bindings:profile.bindings})))];
    const modifier = profile.flat ? 0 : profile.bindings.mod;
    const rules=rollRules(context,'attack',{ability:profile.ability,proficient:profile.proficiency>=1,type:'attack',attack:{type:profile.attackType,classification:profile.classification,mode:modeValue||undefined}},profile.bindings,profile.flat,item);
    const total = profile.contextIssue || rules.reason || modifier === undefined || bonuses.some(value => value.flat === null) || !profile.flat && (profile.magicalBonus === null || context.proficiency === null)
        ? null : bonuses.reduce<number>((sum, value) => sum + value.flat!, 0) + modifier + (profile.flat ? 0 : rules.bonus)
            + (profile.flat ? 0 : Math.floor(context.proficiency! * profile.proficiency) + profile.magicalBonus! + (context.conditions?.rollReduction ?? 0));
    const statuses = context.conditions?.statuses ?? new Set();
    const disadvantage = statuses.has('poisoned') || statuses.has('heavilyEncumbered') && ['str', 'dex', 'con'].includes(profile.ability ?? '')
        || context.options.rulesVersion === 'legacy' && (context.conditions?.exhaustion ?? 0) >= 3;
    const mode = resolveModes(context, paths, [disadvantage ? -1 : 0],'roll',rules.mode);
    const reason = profile.contextIssue ?? rules.reason ?? (criticalThreshold===null?'Critical threshold needs interpretation.':choice?.ammunition&&context.itemIssues?.[String(choice.ammunition._id)]?.length ? 'Selected ammunition effects need interpretation.' : total === null ? 'An attack ability, training or bonus needs interpretation.' : mode === null ? 'Attack mode needs interpretation.'
        : undefined);
    const cell:RuleCell = { id: 'attack', label: 'Attack bonus', format: 'signed', value: total, state: total === null ? 'pending' : 'calculated', rollMode: mode,
        detail: `${profile.ability?.toUpperCase() ?? 'No ability'} · ${profile.actionType.toUpperCase()}${criticalThreshold!==null&&criticalThreshold<20?` · Critical ${criticalThreshold}–20`:''}`,
        note: reason ?? 'Default attack mode; select situational advantage/disadvantage in the dialog. Rolling does not spend resources or ammunition.',
        roll: { key: `attack:${String(item._id)}:${key}`, label: `${String(item.name ?? 'Item')} Attack${criticalThreshold!==null&&criticalThreshold<20?` (critical ${criticalThreshold}–20)`:''}`, check: {
            ...(criticalThreshold===null?{}:{criticalThreshold}),
            ...prepareCatalogD20(context,{ability: profile.ability ?? '',total,diceBonus:combineBonusDice([...bonuses.map(value=>value.dice),rules.diceBonus]),mode:mode ?? 0,coefficient:profile.flat ? 0 : profile.proficiency, attack:true,scopes:[...paths.map(path => ({path,value:pathValue(system,path)})),ruleScopes606(rules)]}),
            ...(reason ? { formula: null, unavailableReason: reason } : {}),
        } } };
    if(!modeChoice && modes.length>1)cell.roll!.choices={key:'attackMode',label:'Weapon setup',initialValue:modes[0].value,
        options:modes.map(choice=>({value:choice.value,label:choice.label,check:attackCell(context,item,activity,key,spellAbility,choice.value).roll!.check}))};
    return cell;
}
