import type { RuleTable } from '../model';

const table: RuleTable = {
    id: 'activities/shared', label: 'Activities', identifiers: [],
    evidence: ['dnd5e 6.1.2 source inventory; interpretation pending'],
    fields: [
        { id: 'edition', label: 'Rules edition', path: 'system.source.rules' },
        { id: 'rules', label: 'Activities rules', pending: 'General activity rules and execution remain pending; supported base previews appear on features.' },
    ],
};
export default table;
