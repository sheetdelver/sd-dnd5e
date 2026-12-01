import {rollRules} from '../effects/roll-rules';
import {rollBonus} from './bonus';
import type {RulesContext} from './context';
import {pathValue,record} from './source';

/** Native CommonTemplate.prepareAbilities: cached attack bonus/value and DC.
 * No item or attack-type context exists at this phase. Final registrations and
 * random bonuses belong to fresh attacks, never these static totals. */
export function preparedAbilityCombat(context:RulesContext,ability:string,bindings=context.bindings){
    const system=record(context.actor.system),modifier=bindings[`abilities.${ability}.mod`],prof=context.proficiency;
    const bonus=(path:string)=>rollBonus(pathValue(system,path),{bindings,expressions:context.expressions}).flat;
    const rules=rollRules(context,'attack',{ability,proficient:true,type:'attack'},bindings,false,undefined,'prepared');
    const terms=[bonus('rolls.attack.bonus'),bonus(`abilities.${ability}.attack.roll.bonus`),rules.reason?null:rules.bonus];
    const attackBonus=terms.some(value=>value===null)?null:terms.reduce<number>((sum,value)=>sum+value!,0);
    const dcBonus=bonus('bonuses.spell.dc');
    return {attackBonus,
        attack:modifier===undefined||prof===null||attackBonus===null?null:modifier+prof+attackBonus+(context.conditions?.rollReduction??0),
        dc:modifier===undefined||prof===null||dcBonus===null?null:8+modifier+prof+dcBonus};
}
