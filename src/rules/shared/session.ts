import { rollFormulaContext } from './roll-context';
import { executionContext, executionProficiency } from './phase-values';
import {rollBonus,combineBonusDice} from './bonus';
import {rollRules} from '../effects/roll-rules';
import {ruleScopes606} from '../../logic/preparation/applied-rules';
import { hitDiePlan } from './hit-die';
import type { RuleCell, RuleSection } from '../model';
import type { RulesContext } from './context';
import { number, pathValue, record, text } from './source';
import { baseCheck } from './checks';
import { conditionCheckModes } from './conditions';
import { resolveModes } from './modes';
import { deterministicFormula606 as formula } from '../../logic/preparation/deterministic-formula';
import { prepareCatalogD20 } from './d20';

/** Native6.1.2 save composition; death outcomes use the journaled command. */
function sessionSaveCell(context: RulesContext, type: 'death' | 'concentration', overrideAbility?:string):RuleCell {
    const execution = executionContext(context);
    const system = record(execution.actor.system), attrs = record(system.attributes), flags = record(record((context.executionActor??context.actor).flags).dnd5e);
    const data = record(attrs[type]), concentration = type === 'concentration';
    const selectedAbility=overrideAbility??text(data.ability);
    const ability = concentration ? selectedAbility && ['str','dex','con','int','wis','cha'].includes(selectedAbility) ? selectedAbility : 'con' : '';
    const scopes = concentration ? [`abilities.${ability}.save.roll`, 'rolls.ability.save', 'attributes.concentration.roll'] : ['rolls.ability.save', 'attributes.death.roll'];
    const save = concentration ? baseCheck(context, 'save', ability, record(system.abilities)[ability],undefined,'concentration') : null;
    const base = concentration ? save!.total
        : flags.diamondSoul === true ? executionProficiency(context) : 0;
    const formulaContext=rollFormulaContext(execution,{modifier:concentration?execution.bindings[`abilities.${ability}.mod`]:undefined,
        proficiencyBase:concentration?save?.proficiencyBase??null:executionProficiency(context),
        coefficient:concentration?save?.rollCoefficient??save?.coefficient??0:flags.diamondSoul===true?1:0});
    const ownBonus = rollBonus(pathValue(data,'roll.bonus'),formulaContext);
    const global = concentration ? {flat:0} : rollBonus(pathValue(system,'rolls.ability.save.bonus'),formulaContext);
    const rules=rollRules(context,'save',{ability:concentration?ability:null,proficient:concentration?(save!.coefficient??0)>=1:false,type},undefined,false,undefined,'execution',formulaContext);
    const total = rules.reason || base === null || ownBonus.flat === null || global.flat === null ? null : base + ownBonus.flat! + global.flat! + (concentration ? 0 : rules.bonus) + (concentration ? 0 : context.conditions?.rollReduction ?? 0);
    const mode = resolveModes(execution, scopes, conditionCheckModes(context, 'save', ability),'roll',rules.mode);
    const hp = number(record(attrs.hp).value), success = number(record(attrs.death).success) ?? 0, failure = number(record(attrs.death).failure) ?? 0;
    const reason = rules.reason ?? (total === null ? 'Save bonus needs mapped source inputs.' : mode === null ? 'Save mode needs interpretation.'
                    : !concentration && (hp === null || hp > 0 || success >= 3 || failure >= 3) ? 'Death saves apply at 0 HP before three successes or failures.' : undefined);
    const label = concentration ? 'Concentration save' : 'Death saving throw';
    return { id: type, label, value: total, format: 'signed', state: total === null ? 'pending' : 'calculated', summary: true,
        note: concentration ? 'Compare against the required DC. This roll does not remove concentration effects.' : 'DC 10. Rolling applies success/failure counters and recovery. Automatic downed conditions remain manual.',
        roll: { ...(concentration?{}:{operation:'death-save' as const}),key: `session:${type}`, label, check: { ...prepareCatalogD20(context,{ability,total,proficiencyBase:concentration ? save?.proficiencyBase : executionProficiency(context),flatProficiency:concentration ? save?.flatProficiency : undefined,diceBonus:combineBonusDice([ownBonus.dice,global.dice,concentration?save?.diceBonus:rules.diceBonus]),mode:mode ?? 0,scopes:[...scopes.map(path=>({path,value:pathValue(system,path)})),ruleScopes606(rules)],coefficient:concentration ? save!.rollCoefficient ?? save!.coefficient : flags.diamondSoul === true ? 1 : 0}),
            ...(reason ? { formula: null, unavailableReason: reason } : {}) } } };
}

export function sessionSections(context: RulesContext): RuleSection[] {
    const attrs=record(record(executionContext(context).actor.system).attributes);
    const cells:RuleCell[]=['death','concentration'].map(type=>sessionSaveCell(context,type as 'death'|'concentration'));
    const concentration=cells[1].roll!;
    concentration.choices={key:'ability',label:'Ability',initialValue:concentration.check.ability,options:
        Object.entries({str:'Strength',dex:'Dexterity',con:'Constitution',int:'Intelligence',wis:'Wisdom',cha:'Charisma'})
            .map(([value,label])=>({value,label,check:sessionSaveCell(context,'concentration',value).roll!.check}))};
    for (const [key, label] of [['success', 'Death successes'], ['failure', 'Death failures']]) {
        const raw = record(attrs.death)[key], value = raw === undefined ? 0 : number(raw);
        cells.push({ id: key, label, value, state: value === null ? 'pending' : 'source', summary: true,
            ...(value === null ? {} : { edit: { label, path: `system.attributes.death.${key}`, kind: 'number', value, min: 0, max: 3 } }) });
    }
    const dice: RuleCell[] = context.owned.filter(item => item.type === 'class' && record(item.system).identified !== false).map(item => {
        const data = record(item.system), hd = record(data.hd), level = number(data.levels), spent = number(hd.spent ?? 0), additional = formula(hd.additional ?? '', context.bindings);
        const max = level === null || additional === null ? null : Math.max(0, level + additional), remaining = max === null || spent === null ? null : Math.max(0, max - spent);
        const label = `${String(item.name ?? 'Class')} ${text(hd.denomination) ?? 'hit dice'}`;
        const healing=hitDiePlan(context,String(item._id));
        return { id: String(item._id), label, value: remaining, state: remaining === null ? 'pending' : 'calculated', detail: max === null ? undefined : `${max} maximum`,
            note: healing.reason ?? 'Spend rolls one die and applies healing. Editing the counter does not heal.',
            ...(text(item._id)?{hitDie:{classId:String(item._id),label:`Spend ${text(hd.denomination)??'hit die'}`,unavailable:healing.reason}}:{}),
            ...(remaining === null || !text(item._id) ? {} : { edit: { label, itemId: String(item._id), path: 'system.hd.spent', kind: 'number', value: remaining, min: 0, max: max!, reverseMax: max! } }) };
    });
    return [{ id: 'character-session', title: 'Health saves', ruleId: 'character/session', cells },
        { id: 'character-hit-dice', title: 'Hit dice remaining', ruleId: 'character/hit-dice', cells: dice }];
}
