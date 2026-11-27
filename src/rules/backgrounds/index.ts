import type { RuleTable } from '../model';

const table: RuleTable = {
    id: 'backgrounds/shared', label: 'Background', identifiers: [],
    evidence: ['dnd5e 6.1.2 source inventory; interpretation pending'],
    fields: [
        { id: 'edition', label: 'Rules edition', path: 'system.source.rules' },
        { id: 'rules', label: 'Background rules', pending: 'Background choices and contributions are not mapped yet.' },
    ],
};
export default table;
