import type { RuleTable } from '../model';

const table: RuleTable = {
    id: 'effects/shared', label: 'Effects', identifiers: [],
    evidence: ['dnd5e 6.1.2 source inventory; interpretation pending'],
    fields: [
        { id: 'edition', label: 'Rules edition', path: 'system.source.rules' },
        { id: 'rules', label: 'Effects rules', pending: 'Effect targets, ordering, stacking and suppression are not mapped yet.' },
    ],
};
export default table;
