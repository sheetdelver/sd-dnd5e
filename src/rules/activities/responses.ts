import type {RuleCell} from '../model';
import type {RulesContext} from '../shared/context';
import {record,text,itemName} from '../shared/source';
import {baseCheck,SKILL_ABILITIES} from '../shared/checks';
import {buildCheckRoll} from '../shared/rolls';
import {catalogD20Roll} from '../shared/d20';
import {rollBonus,combineBonusDice} from '../shared/bonus';
import {executionContext,executionBindings,executionExpressions} from '../shared/phase-values';
import {rollFormulaContext} from '../shared/roll-context';
import {evaluateCasting} from '../shared/casting';
import {TOOL_ABILITIES} from '../items/tools/abilities';
import {SKILL_LABELS,TOOL_LABELS_606} from '../../logic/preparation/check-identities';

const ABILITIES:Readonly<Record<string,string>>={str:'Strength',dex:'Dexterity',con:'Constitution',int:'Intelligence',wis:'Wisdom',cha:'Charisma'};

/** Native CheckActivity/SaveActivity button responses, explicitly selecting the
 * current character. An optional prepared responder keeps origin bonuses separate. No scene targets, messages to other players, outcomes or
 * resource writes. Shared checks retain training, predicates, modes and bounds. */
export function activityResponseCells(context:RulesContext,item:Record<string,unknown>,activity:Record<string,unknown>,id:string,
    bindings:Record<string,number>,castingAbility:string|null,dc:number|null,responder?:RulesContext):RuleCell[]{
    const origin=context;context=responder??context;
    const recipient=responder?text(context.actor.name)??'Selected character':'this character';
    const responseCasting=responder?evaluateCasting(context).defaultAbility:castingAbility;
    const save=activity.type==='save',data=record(activity[save?'save':'check']),itemData=record(item.system);
    const selected:Array<{key:string;kind:'save'|'ability'|'skill'|'tool';ability:string|null;label:string}>=[];
    const pending=(note:string):RuleCell=>({id:'response-unavailable',label:`Roll for ${recipient}`,state:'pending',value:null,note});
    if(save){
        if(!Array.isArray(data.ability)||data.ability.some(v=>typeof v!=='string'||!Object.hasOwn(ABILITIES,v)))return [pending('The saving-throw abilities need valid system identifiers.')];
        for(const key of [...new Set(data.ability as string[])])selected.push({key,kind:'save',ability:key,label:`${ABILITIES[key]} save`});
    }else{
        if(data.associated!==undefined&&(!Array.isArray(data.associated)||data.associated.some(v=>typeof v!=='string')))return [pending('Associated skills or tools are malformed.')];
        const associated=[...new Set((data.associated??[]) as string[])];
        const baseItem=text(record(itemData.type).baseItem);
        if(!associated.length&&item.type==='tool'&&baseItem)associated.push(baseItem);
        const explicit=text(data.ability),ability=explicit==='spellcasting'?responseCasting:explicit;
        if(!associated.length&&explicit)selected.push({key:explicit,kind:'ability',ability,label:`${ability?ABILITIES[ability]??ability:'Spellcasting'} check`});
        for(const key of associated){
            const kind=Object.hasOwn(SKILL_ABILITIES,key)?'skill':Object.hasOwn(TOOL_ABILITIES,key)?'tool':null;
            if(!kind)return [pending('An associated skill or tool is not mapped.')];
            selected.push({key,kind,ability:explicit?ability:kind==='skill'?SKILL_ABILITIES[key]:item.type==='tool'?text(itemData.ability)??TOOL_ABILITIES[key]:TOOL_ABILITIES[key],
                label:`${(kind==='skill'?SKILL_LABELS:TOOL_LABELS_606)[key]} check`});
        }
    }
    if(selected.length>64)return [pending('This activity exceeds the supported response choices.')];
    const system=record(context.actor.system),execution=executionContext(context);
    const activityBonus=rollBonus(data.bonus,{bindings:executionBindings(origin,bindings),expressions:executionExpressions(origin)});
    return selected.map(({key,kind,ability,label}):RuleCell=>{
        if(!ability||!Object.hasOwn(ABILITIES,ability))return {...pending('The response ability is unavailable.'),id:`response-${key}`};
        const source=record(system[kind==='skill'?'skills':kind==='tool'?'tools':'abilities'])[kind==='skill'||kind==='tool'?key:ability];
        const calculated=baseCheck(context,kind==='ability'?'check':kind,ability,source,kind==='skill'||kind==='tool'?key:undefined);
        const cell:RuleCell={id:key,label,value:calculated.total,state:calculated.total===null?'pending':'calculated',
            checkContext:{ability,training:calculated.coefficient}};
        const roll=buildCheckRoll(context,cell,kind,ability);
        const toolItem=kind==='tool'&&item.type==='tool'&&(!text(record(itemData.type).baseItem)||record(itemData.type).baseItem===key);
        const toolBonus=toolItem?rollBonus(itemData.bonus,rollFormulaContext(execution,{modifier:execution.bindings[`abilities.${ability}.mod`],
            proficiencyBase:calculated.proficiencyBase??null,coefficient:calculated.rollCoefficient??calculated.coefficient??0,roundUp:calculated.roundUp})):{flat:0};
        const reason=roll.check.unavailableReason??(activityBonus.flat===null||toolBonus.flat===null?'The activity bonus needs an unmapped formula.':undefined);
        roll.check.total=roll.check.total===null||activityBonus.flat===null||toolBonus.flat===null?null:roll.check.total+activityBonus.flat+toolBonus.flat;
        roll.check.bonusFormula=combineBonusDice([roll.check.bonusFormula,activityBonus.dice,toolBonus.dice]);
        delete roll.check.label; // Keep activity identity and explicit recipient in chat labels.
        if(reason)roll.check.unavailableReason=reason;
        roll.check.formula=catalogD20Roll(roll.check);
        roll.key=`response:${item._id}:${id}:${kind}:${key}`;
        roll.label=`${itemName(item)} · ${text(activity.name)??activity.type} · ${label} · ${recipient}${dc===null?'':` · DC ${dc}`}`;
        return {...cell,id:`response-${kind}-${key}`,label:`${label} · ${recipient}`,value:calculated.total===null||reason?null:calculated.total+activityBonus.flat!+toolBonus.flat!,
            state:roll.check.formula?'calculated':'pending',format:'signed',roll,summary:true,
            note:reason??`${dc===null?'Compare the result manually.':`Compare against DC ${dc}.`} Only this character is rolled; resources and effects are unchanged.`};
    });
}
