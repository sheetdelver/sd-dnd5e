import type { CharacterRulesModel, RuleFormula } from '../model';
import type { DamageSource606 } from '../../logic/preparation/damage-source';
import { deterministicFormula606 as constant } from '../../logic/preparation/deterministic-formula';

/** Narrow ordinary dice grammar; unsupported native modifiers remain readable previews. */
export function simpleRollFormula(source: string): boolean {
    if (!source || source.length > 4096 || !/^[\d\s.d()+*/-]+$/i.test(source)) return false;
    let dice = 0, valid = true;
    const numeric = source.replace(/(\d*)d(\d+)/gi, (_, count, sides) => {
        const n = count ? Number(count) : 1, d = Number(sides);
        dice += n;
        if (!Number.isInteger(n) || n < 1 || d < 1 || d > 1_000_000) valid = false;
        return '1';
    });
    return valid && dice <= 1000 && constant(numeric, {}) !== null;
}
export function formulaRoll(roll: RuleFormula, options: Record<string, unknown> = {}): string | null {
    if (Object.keys(options).some(key => !['rollMode', 'speaker', 'advantage', 'situationalBonus', ...(roll.choices ? [roll.choices.key] : [])].includes(key))) return null;
    if (options.advantage !== undefined && options.advantage !== 'normal' || options.situationalBonus !== undefined) return null;
    const selected = roll.choices ? roll.choices.options.find(option => option.value === String(options[roll.choices!.key] ?? roll.choices!.initialValue))?.formula : roll.formula;
    return selected && simpleRollFormula(selected) ? selected : null;
}
export function findFormulaRoll(model: CharacterRulesModel | undefined, key: string): RuleFormula | undefined {
    return model?.groups.flatMap(group => group.sections).flatMap(section => section.cells).find(cell => cell.formulaRoll?.key === key)?.formulaRoll;
}
/** Native DamageField scaling: mapped die-count increases, with explicit custom-scaling gaps. */
export function scaledDamageFormula(source: DamageSource606 | null | undefined, increase: number | null): string | undefined {
    if (!source) return;
    const mode = source.scaling.mode;
    if (!mode || !increase) return increase === null && mode ? undefined : source.formula;
    const steps = mode === 'half' ? Math.floor(increase / 2) : mode === 'whole' ? increase : 0;
    if (!steps) return source.formula;
    const extra = (source.scaling.number ?? 0) * steps;
    let result = extra ? source.formula.replace(/^(\d+)d/, (_, count) => `${Number(count) + extra}d`) : source.formula;
    if (extra && !source.custom.enabled && !source.number && source.denomination) result = `${extra}d${source.denomination}${source.modifiers.join('')}${source.bonus ? ` + ${source.bonus}` : ''}`;
    if (source.scaling.formula) {
        if (!simpleRollFormula(source.scaling.formula)) return;
        // Native Roll.alter with multiplyNumeric changes each dice/numeric term.
        const additional = source.scaling.formula.replace(/(\d*)d(\d+)|(\d+(?:\.\d+)?|\.\d+)/gi, (_, count, sides, numeric) => sides ? `${Number(count || 1) * steps}d${sides}` : String(Number(numeric) * steps));
        result = result ? `${result} + (${additional})` : additional;
    }
    return result;
}
