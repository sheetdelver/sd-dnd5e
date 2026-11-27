import type { RuleTable } from '../model';

const table: RuleTable = {
    id: 'feats/shared', label: 'Feature', identifiers: [],
    evidence: ['dnd5e 6.1.2 source inventory; interpretation pending'],
    fields: [
        { id: 'edition', label: 'Rules edition', path: 'system.source.rules' },
        { id: 'rules', label: 'Feature rules', pending: 'Feature contributions and actions are not mapped yet.' },
    ],
};
export default table;
