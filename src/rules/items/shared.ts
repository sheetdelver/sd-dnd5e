import type { RuleTable } from '../model';

export function itemTable(id: string, label: string): RuleTable {
    return { id: `items/${id}`, label, identifiers: [id],
        evidence: ['dnd5e 6.1.2 owned Item source; effective Item preparation pending'],
        fields: [
            { id: 'quantity', label: 'Quantity', path: 'system.quantity', kind: 'number' },
            { id: 'equipped', label: 'Equipped', path: 'system.equipped', kind: 'boolean' },
            { id: 'uses', label: 'Uses remaining', operation: 'resource-uses' },
            { id: 'recovery', label: 'Recovery schedule', operation: 'resource-recovery' },
            { id: 'properties', label: 'Properties', path: 'system.properties', kind: 'list' },
            { id: 'attunement', label: 'Attunement requirement', path: 'system.attunement' },
            { id: 'attuned', label: 'Attuned', path: 'system.attuned', kind: 'boolean' },
            { id: 'rarity', label: 'Rarity', path: 'system.rarities', kind: 'list' },
            { id: 'value', label: 'Value per item', path: 'system.price.value', kind: 'number' },
            { id: 'denomination', label: 'Value denomination', path: 'system.price.denomination' },
            { id: 'actions', label: 'Use item', pending: 'Rolls and reviewed resource costs are available in Actions. Target selection and automatic use effects remain manual.' },
        ] };
}
