import type { RuleTable } from '../model';

export function itemTable(id: string, label: string): RuleTable {
    return { id: `items/${id}`, label, identifiers: [id],
        evidence: ['dnd5e 6.1.2 owned Item source; effective Item preparation pending'],
        fields: [
            { id: 'quantity', label: 'Quantity', path: 'system.quantity', kind: 'number' },
            { id: 'equipped', label: 'Equipped', path: 'system.equipped', kind: 'boolean' },
            { id: 'uses', label: 'Uses remaining', operation: 'resource-uses' },
            { id: 'recovery', label: 'Recovery schedule', operation: 'resource-recovery' },
            { id: 'effective', label: 'Effective properties', pending: `${label} bonuses, properties and effects are not mapped yet.` },
            { id: 'actions', label: 'Use item', pending: 'Item actions and resource consumption are not mapped yet.' },
        ] };
}
