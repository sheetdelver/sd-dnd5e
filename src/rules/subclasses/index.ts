import type { RuleTable } from '../model';

const table: RuleTable = {
    id: 'subclasses/shared', label: 'Subclass', identifiers: [],
    evidence: ['dnd5e 6.1.2 source inventory; interpretation pending'],
    fields: [
        { id: 'edition', label: 'Rules edition', path: 'system.source.rules' },
        { id: 'rules', label: 'Subclass rules', pending: 'Subclass parent and feature contributions are not mapped yet.' },
    ],
};
export default table;
