import type { RuleTable } from '../model';

export function classTable(identifier: string, label: string): RuleTable {
    return {
        id: `classes/${identifier}`, label, identifiers: [identifier],
        evidence: ['dnd5e 6.1.2 module/data/item/class.mjs: ClassData.defineSchema',
            'dnd5e 6.1.2 module/documents/advancement/scale-value.mjs: valueForLevel'],
        fields: [
            { id: 'level', label: 'Class level (source)', path: 'system.levels', kind: 'number' },
            { id: 'edition', label: 'Rules edition', path: 'system.source.rules' },
            { id: 'hitDie', label: 'Hit die', path: 'system.hd.denomination' },
            { id: 'spent', label: 'Hit dice spent', path: 'system.hd.spent', kind: 'number' },
            { id: 'primary', label: 'Primary abilities', path: 'system.primaryAbility.value', kind: 'list' },
            { id: 'casting', label: 'Casting progression', path: 'system.spellcasting.progression' },
            { id: 'castingAbility', label: 'Casting ability (configured)', path: 'system.spellcasting.ability' },
            { id: 'grants', label: 'Feature contributions', pending: 'Advancement choices and owned feature contributions are not mapped yet.' },
            { id: 'resources', label: 'Class resources', pending: 'Resource formulas, consumption and recovery are not mapped yet.' },
        ],
    };
}
