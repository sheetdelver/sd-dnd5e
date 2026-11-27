import type { RuleTable } from '../model';

const table: RuleTable = {
    id: 'activities/shared', label: 'Activities', identifiers: [],
    evidence: ['dnd5e 6.1.2 source inventory; interpretation pending'],
    fields: [
        { id: 'edition', label: 'Rules edition', path: 'system.source.rules' },
        { id: 'rules', label: 'Activities rules', pending: 'Activity formulas and execution are not mapped yet.' },
    ],
};
export default table;
