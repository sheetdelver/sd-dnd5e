import type { RuleCell, RuleSection } from '../model';
import { itemName, record, text } from '../shared/source';
import type { RulesContext } from '../shared/context';

/** An inspection of visible stored changes, not a native active/suppressed determination. */
export function sourceEffects(context: RulesContext): RuleSection[] {
    const groups = [{ source: context.actor, owner: 'Character' }, ...context.owned
        .filter(item => record(item.system).identified !== false).map(item => ({ source: item, owner: itemName(item) }))];
    const concealedItemIds = new Set(context.owned.filter(item => record(item.system).identified === false).map(item => text(item._id)));
    return groups.flatMap(({ source, owner }, ownerIndex) => {
        const effects = Array.isArray(source.effects) ? source.effects : [];
        return effects.flatMap((raw, index) => {
            const effect = record(raw), data = record(effect.system), flags = record(record(effect.flags).dnd5e);
            const origin = text(effect.origin)?.split('.');
            const itemPosition = origin?.indexOf('Item') ?? -1;
            if (data.isConcealed || flags.dependentOn || itemPosition >= 0 && concealedItemIds.has(origin?.[itemPosition + 1] ?? null)) return [];
            const cells: RuleCell[] = [
                { id: 'owner', label: 'Source', state: 'source', value: owner },
                { id: 'state', label: 'Stored state', state: 'source', value: effect.disabled === true ? 'Disabled' : 'Enabled' },
                { id: 'type', label: 'Effect type', state: 'source', value: text(effect.type) ?? 'Not recorded' },
            ];
            const modes: Record<number, string> = { 0: 'Custom', 1: 'Multiply', 2: 'Add', 3: 'Minimum', 4: 'Maximum', 5: 'Override' };
            for (const [changeIndex, rawChange] of (Array.isArray(effect.changes) ? effect.changes : []).entries()) {
                const change = record(rawChange), value = typeof change.value === 'string' || typeof change.value === 'number' ? String(change.value) : 'Unmapped value';
                cells.push({ id: `change-${changeIndex}`, label: text(change.key) ?? 'Unknown target', state: 'source', value: `${modes[Number(change.mode)] ?? 'Unknown operation'} ${value}` });
            }
            cells.push({ id: 'application', label: 'Effective application', state: 'pending', value: null,
                note: 'Eligibility, timing, stacking and target composition are not mapped yet. Enabled does not mean applied.' });
            return [{ id: `effect-${ownerIndex}-${String(effect._id ?? index)}`, title: text(effect.name) ?? 'Unnamed effect', ruleId: 'effects/source', cells }];
        });
    });
}
