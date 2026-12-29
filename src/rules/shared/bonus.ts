import {boundFormula,simpleRollFormula} from '../activities/formulas';
import {deterministicFormula606} from '../../logic/preparation/deterministic-formula';
import type {RulesContext} from './context';

/** Native simplifyBonus ignores a nondeterministic expression in static totals,
 * while the same expression remains part of the actual roll. Never erase unknown references. */
export function rollBonus(value:unknown,context:Pick<RulesContext,'bindings'|'expressions'>):{flat:number|null;dice?:string} {
    if(value===undefined||value===null||value==='')return {flat:0};
    if(typeof value!=='string'&&typeof value!=='number')return {flat:null};
    const expression=boundFormula(String(value),context.bindings,context.expressions);
    if(expression===null)return {flat:null};
    const constant=deterministicFormula606(expression,{});
    if(constant!==null)return {flat:constant};
    return simpleRollFormula(expression)?{flat:0,dice:expression}:{flat:null};
}
export const combineBonusDice=(values:(string|undefined)[])=>values.filter(Boolean).map(value=>`(${value})`).join('+')||undefined;
