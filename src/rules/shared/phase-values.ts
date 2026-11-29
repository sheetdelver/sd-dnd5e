import type { RulesContext } from './context';
import type { RuleCell } from '../model';

/** Cached outputs are changed in place by native final effects, never rederived. */
export function finalCell(context: RulesContext, path: string, cell: RuleCell): RuleCell {
    const result = context.finalNumbers?.[path];
    return result ? { ...cell, value: result.value, state: result.value === null ? 'pending' : 'calculated',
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
        if (key === 'attributes.prof') {
            if (result.value === null) delete bindings.prof;
            else bindings.prof = result.value;
        }
    }
    if (ability) {
        delete bindings.mod;
        if (bindings[`abilities.${ability}.mod`] !== undefined) bindings.mod = bindings[`abilities.${ability}.mod`];
    }
    return bindings;
}

export function executionProficiency(context: RulesContext): number | null {
    const result = context.finalNumbers?.['system.attributes.prof'];
    return result ? result.value : context.proficiency;
}

/** Select final formula fields for fresh actions while retaining cached proficiency.
 * Prepared consumers continue using the original context and actor. */
export function executionContext(context: RulesContext): RulesContext {
    return { ...context, actor: context.executionActor ?? context.actor, modeStates: context.executionModeStates ?? context.modeStates, bindings: executionBindings(context) };
}
