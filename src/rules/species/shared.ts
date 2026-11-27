import type { RuleTable } from '../model';

export function speciesTable(identifier: string, label: string): RuleTable {
    return {
        id: `species/${identifier}`, label, identifiers: [identifier],
        evidence: ['dnd5e 6.1.2 module/data/item/race.mjs: RaceData.defineSchema'],
        fields: [
            { id: 'edition', label: 'Rules edition', path: 'system.source.rules' },
            { id: 'type', label: 'Creature type (source)', path: 'system.type.value' },
            ...['walk', 'fly', 'swim', 'climb', 'burrow'].map(id => ({ id, label: `${id} speed (species source)`, path: `system.movement.speeds.${id}`, note: 'Configured expression; not the character’s effective speed.' })),
            { id: 'movementUnits', label: 'Movement units (configured)', path: 'system.movement.units', note: 'An unset unit inherits native settings; no unit is guessed here.' },
            ...['darkvision', 'blindsight', 'tremorsense', 'truesight'].map(id => ({ id, label: `${id} (species source)`, path: `system.senses.ranges.${id}`, kind: 'number' as const })),
            { id: 'senseUnits', label: 'Sense units (configured)', path: 'system.senses.units' },
            { id: 'traits', label: 'Granted traits', operation: 'owned-grants' },
            { id: 'choices', label: 'Recorded choices', operation: 'recorded-choices' },
            { id: 'resources', label: 'Trait resources (base)', operation: 'grant-resources' },
            { id: 'effectiveTraits', label: 'Effective trait contributions', pending: 'Trait and effect composition is not mapped yet.' },
        ],
    };
}
