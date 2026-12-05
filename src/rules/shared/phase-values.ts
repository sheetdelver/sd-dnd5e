import {executionLevel} from './level';
import { deterministicFormula606 } from '../../logic/preparation/deterministic-formula';
import type { RulesContext } from './context';
import type { RuleCell } from '../model';

/** Cached outputs are changed in place by native final effects, never rederived. */
export function finalCell(context: RulesContext, path: string, cell: RuleCell): RuleCell {
    const result = context.finalNumbers?.[path];
    return result && (result.value !== cell.value || result.reason) ? { ...cell, value: result.value, state: result.value === null ? 'pending' : 'calculated',
        note: result.reason ?? cell.note } : cell;
}

/** Mapping between shared check sections and native cached fields. Not roll inputs. */
export function cachedCheckPath(section: string, id: string): string | null {
    switch (section) {
        case 'character/ability-checks': return `system.abilities.${id}.check.value`;
        case 'character/saves': return `system.abilities.${id}.save.value`;
        case 'character/skills': return `system.skills.${id}.total`;
        case 'character/tools': return `system.tools.${id}.total`;
        case 'character/passive': return `system.skills.${id}.passive`;
        default: return null;
    }
}

/** Fresh roll/formula data sees final numbers; cached preparation keeps context.bindings.
 * An unresolved final reference is removed, never silently replaced by its old value.
 */
export function executionBindings(context: RulesContext, base = context.bindings, ability?: string | null): Record<string, number> {
    const bindings = { ...base };
    for (const [path, result] of Object.entries(context.finalNumbers ?? {})) {
        const key = path.slice(7);
        if (result.value === null) delete bindings[key];
        else bindings[key] = result.value;
        // Numeric ScaleValue.toString resolves to .value in native roll data.
        // Keep the root alias fresh without rebuilding cached preparation.
        if (/^scale\.[\w-]+\.[\w-]+\.value$/.test(key)) {
            const alias=key.slice(0,-6);
            if(result.value===null)delete bindings[alias];else bindings[alias]=result.value;
        }
        if(key==='details.level'){if(result.value===null)delete bindings.detailsLevel;else bindings.detailsLevel=result.value;}
        if (key === 'attributes.prof') {
            if (result.value === null) delete bindings.prof;
            else bindings.prof = result.value;
        }
    }
    if (ability) {
        delete bindings.mod;
        if (bindings[`abilities.${ability}.mod`] !== undefined) bindings.mod = bindings[`abilities.${ability}.mod`];
    }
    // Resolve only registered deterministic fields. A cycle or unknown reference
    // removes the binding instead of falling back to its previous prepared value.
    const formulas = context.finalCachedFormulas ?? {}, active = new Set<string>(), done = new Set<string>();
    const resolve = (key: string, depth = 0): number | null => {
        if (done.has(key)) return bindings[key] ?? null;
        if (active.has(key) || depth > 16) return null;
        const expression = formulas[key];
        active.add(key); delete bindings[key];
        let valid = expression !== null && expression.length <= 1024;
        if (valid) for (const match of expression!.matchAll(/@([a-zA-Z][\w.-]*)/g)) {
            if (Object.hasOwn(formulas, match[1]) && resolve(match[1], depth + 1) === null) valid = false;
        }
        const value = valid ? deterministicFormula606(expression, bindings) : null;
        if (value !== null) bindings[key] = value;
        active.delete(key); done.add(key); return value;
    };
    for (const key of Object.keys(formulas)) resolve(key);
    return bindings;
}

export function executionProficiency(context: RulesContext): number | null {
    const result = context.finalNumbers?.['system.attributes.prof'];
    return result ? result.value : context.proficiency;
}

/** Select final formula fields for fresh actions while retaining cached proficiency.
 * Prepared consumers continue using the original context and actor. */
export function executionPeriods(context:RulesContext):Record<string,string>{
    const periods={...context.periods};
    for(const [key,value]of Object.entries(context.finalScalePeriods??{})){
        if(value===null)delete periods[key];else periods[key]=value;
    }
    return periods;
}

export function executionExpressions(context:RulesContext):Record<string,string>{
    const expressions={...context.expressions};
    for(const [key,value]of Object.entries(context.finalScaleExpressions??{})){
        if(value===null)delete expressions[key];else expressions[key]=value;
    }
    return expressions;
}

export function executionContext(context: RulesContext): RulesContext {
    return { ...context, level:executionLevel(context), preparedFormulaInputs:context.preparedFormulaInputs??{bindings:{...context.bindings},expressions:{...context.expressions}},
        actor: context.executionActor ?? context.actor, modeStates: context.executionModeStates ?? context.modeStates, bindings: executionBindings(context), expressions:executionExpressions(context), periods:executionPeriods(context) };
}
