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
