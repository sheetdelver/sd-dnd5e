import type { RuleTable } from '../model';

const table: RuleTable = {
    id: 'spells/shared', label: 'Spell', identifiers: [],
    evidence: ['dnd5e 6.1.2 source inventory; interpretation pending'],
    fields: [
        { id: 'edition', label: 'Rules edition', path: 'system.source.rules' },
        { id: 'level', label: 'Spell level', path: 'system.level', kind: 'number' },
        { id: 'school', label: 'School', path: 'system.school' },
        { id: 'rules', label: 'Spell rules', pending: 'Spell calculations and casting are not mapped yet.' },
    ],
};
export default table;
