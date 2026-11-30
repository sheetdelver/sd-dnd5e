import {simpleRollFormula} from '../activities/formulas';
import type { PreparedNumericD20 } from '../../logic/preparation/d20-configuration';
import { d20SourceRange, numericD20Roll } from '../../logic/preparation/d20-configuration';
import type { RulesContext } from './context';
import { record } from './source';

export interface CatalogD20 extends PreparedNumericD20 { label?: string; criticalThreshold?:number; bonusFormula?:string; catalogDice?: { lucky: boolean; accuracy: boolean } }
export const proficiencyRollTerm = (base: number, coefficient: number, roundUp: boolean) => base===0||coefficient===0?'0':coefficient === .5
    ? `${roundUp ? 'ceil' : 'floor'}(1d${base * 2} / 2)` : `${Math.ceil(coefficient)}d${base * 2}`;
// Foundry14's grammar accepts fractional counts; DiceTerm rolls while n < count.
// Emit that equivalent integer count: the SDK grammar rejects fractional counts.
const validTerm = (term: string) => {
    if(term==='0')return true;
    const fraction=/^(\d+(?:\.\d+)?)d([1-9]\d*)$/.exec(term);
    if(fraction)return Number.isInteger(Number(fraction[1]))&&Number(fraction[1])<=100&&simpleRollFormula(`${Math.ceil(Number(fraction[1]))}d${fraction[2]}`);
    return /^(?:floor|ceil)\(1d[1-9]\d* \/ 2\)$/.test(term)&&simpleRollFormula(term);
};

/** Native6.1.2 Proficiency + D20Roll/D20Die: flat display totals stay separate from rolled dice. */
export function prepareCatalogD20(context: RulesContext, input: {
    diceBonus?:string; ability: string; total: number | null; mode: -1 | 0 | 1; scopes: {path: string; value: unknown}[];
    proficiencyBase?: number | null; coefficient?: number | null; roundUp?: boolean; flatProficiency?: number; fixed?: boolean; trailingBonus?: number; attack?: boolean;
}): CatalogD20 {
    const { range, reason } = d20SourceRange(input.scopes), flags = record(record((context.executionActor??context.actor).flags).dnd5e);
    const coefficient = input.coefficient ?? 0, base = (input.proficiencyBase === undefined ? context.proficiency : input.proficiencyBase) ?? 0, roundUp = input.roundUp === true;
    const flat = input.flatProficiency ?? (roundUp ? Math.ceil : Math.floor)(base * coefficient);
    const dice = !input.fixed && context.options.proficiencyMode === 'dice' && coefficient !== 0;
    const term = dice ? proficiencyRollTerm(base, coefficient, roundUp) : undefined;
    const check: CatalogD20 = { ability: input.ability, total: input.total === null ? null : input.total - (dice ? flat : 0),
        bonusFormula:input.diceBonus, sourceMode: input.mode, fixed: input.fixed, trailingBonus: input.trailingBonus,
        ...(Object.keys(range).length ? {range} : {}), ...(term ? {proficiencyTerm:term} : {}),
        catalogDice: {lucky: flags.halflingLucky === true, accuracy: input.attack === true && flags.elvenAccuracy === true && ['dex','int','wis','cha'].includes(input.ability)}, formula: null };
    const unavailable = reason ?? (!context.options.proficiencyMode ? 'Proficiency setting is unavailable.' : term && !validTerm(term) ? 'This proficiency die count is not supported.' : undefined);
    if (unavailable) check.unavailableReason = unavailable;
    check.formula = catalogD20Roll(check);
    return check;
}

export function catalogD20Roll(check: CatalogD20, options: Record<string, unknown> = {}): string | null {
    if (!check.catalogDice) return numericD20Roll(check, options);
    // Reuse the shared option/bounds checks, then assemble native modifier order.
    const plain = numericD20Roll({...check, formula:check.fixed ? String(check.total) : '1d20', range:undefined, proficiencyTerm:undefined, defaultUnavailableReason:undefined},options);
    if (!plain || check.fixed) return plain;
    if(check.bonusFormula&&!simpleRollFormula(check.bonusFormula))return null;
    if (check.proficiencyTerm && !validTerm(check.proficiencyTerm)) return null;
    const mode = options.advantage ?? (check.sourceMode === 1 ? 'adv' : check.sourceMode === -1 ? 'dis' : 'normal');
    const count = mode === 'adv' ? check.catalogDice.accuracy ? 3 : 2 : mode === 'dis' ? 2 : 1;
    const range = check.range ?? {};
    if (Object.values(range).some(v=>typeof v !== 'number'||!Number.isInteger(v)||v<1||v>20)) return null;
    const die = `${count}d20${check.catalogDice.lucky ? 'r1=1' : ''}${mode === 'adv' ? 'kh1' : mode === 'dis' ? 'kl1' : ''}${range.minimum === undefined ? '' : `min${range.minimum}`}${range.maximum === undefined ? '' : `max${range.maximum}`}`;
    const result=plain.replace(/^\d+d20(?:kh1|kl1)?/,die)+(check.proficiencyTerm ? '+'+check.proficiencyTerm : '')+(check.bonusFormula?`+(${check.bonusFormula})`:'');
    return simpleRollFormula(result)?result:null;
}
