import type { CharacterRulesModel, RuleFormula } from '../model';
import type { CatalogOptions } from '../model';
import type { DamageSource606 } from '../../logic/preparation/damage-source';
import { deterministicFormula606 as constant } from '../../logic/preparation/deterministic-formula';

/** Resolve known numeric/scale references without evaluating dice or scripts. */
export function boundFormula(source: string, bindings: Record<string, number>, expressions: Record<string, string> = {}): string | null {
    if (source.length > 4096) return null;
    let complete = true;
    const value = source.replace(/@([a-zA-Z][\w.-]*)/g, (_, key) => {
        if (Object.hasOwn(expressions, key)) return `(${expressions[key]})`;
        if (!Object.hasOwn(bindings, key)) { complete = false; return `@${key}`; }
        return `(${bindings[key]})`;
    });
    if (!complete) return null;
    const total = constant(value, bindings);
    return total === null ? value : String(total);
}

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
    if (Object.keys(options).some(key => !['rollMode', 'speaker', 'advantage', 'situationalBonus', ...(roll.choices ? [roll.choices.key] : []), ...(Object.hasOwn(roll, 'critical') ? ['damageMode'] : [])].includes(key))) return null;
    if (options.advantage !== undefined && options.advantage !== 'normal' || options.situationalBonus !== undefined) return null;
    if (options.damageMode !== undefined && !['normal', 'critical'].includes(String(options.damageMode))) return null;
    const variant = roll.choices ? roll.choices.options.find(option => option.value === String(options[roll.choices!.key] ?? roll.choices!.initialValue)) : roll;
    const selected = options.damageMode === 'critical' ? variant?.critical : variant?.formula;
    return selected && simpleRollFormula(selected) ? selected : null;
}
export function findFormulaRoll(model: CharacterRulesModel | undefined, key: string): RuleFormula | undefined {
    return model?.groups.flatMap(group => group.sections).flatMap(section => section.cells).find(cell => cell.formulaRoll?.key === key)?.formulaRoll;
}
/** Native DamageRoll additive-term criticals. Complex arithmetic stays manual. */
export function criticalDamageFormula(source: string, options: CatalogOptions, bonusDice: number | null = 0, bonusDamage = ''): string | null {
    if (options.criticalMultiplyNumeric === undefined || options.powerfulCritical === undefined || bonusDice === null || !Number.isSafeInteger(bonusDice) || bonusDice < 0 || bonusDice > 1000) return null;
    let flat = source;
    // Remove only parentheses around single literals/dice, never change precedence.
    for (let i = 0; i < 32; i++) {
        const next = flat.replace(/\(\s*([+-]?(?:\d*d\d+|\d+(?:\.\d+)?))\s*\)/gi, '$1');
        if (flat === next) break; flat = next;
    }
    flat = flat.replace(/\s+/g, '').replace(/\+\-/g, '-').replace(/--/g, '+');
    const terms = flat.match(/[+-]?(?:\d*d\d+|\d+(?:\.\d+)?)/gi);
    if (!terms || terms.join('') !== flat || terms.slice(1).some(term => !/^[+-]/.test(term))) return null;
    const transformed = terms.map((term, index) => {
        const sign = term.startsWith('-') ? '-' : index ? '+' : '', raw = term.replace(/^[+-]/, '');
        const dice = raw.match(/^(\d*)d(\d+)$/i);
        if (!dice) return sign + String(Number(raw) * (options.criticalMultiplyNumeric ? 2 : 1));
        const count = Number(dice[1] || 1), sides = Number(dice[2]), extra = index === 0 ? bonusDice : 0;
        return options.powerfulCritical ? `${sign}(${count}d${sides}+${count * sides * (1 + extra)})` : `${sign}${count * 2 + extra}d${sides}`;
    }).join('');
    const result = bonusDamage ? `${transformed}+(${bonusDamage})` : transformed;
    return simpleRollFormula(result) ? result : null;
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
