import type { RuleTable } from '../model';

const table: RuleTable = {
    id: 'resources/shared', label: 'Resources', identifiers: [],
    evidence: ['dnd5e 6.1.2 source inventory; interpretation pending'],
    fields: [
        { id: 'edition', label: 'Rules edition', path: 'system.source.rules' },
        { id: 'rules', label: 'Resources rules', pending: 'Activity costs and rest recovery are available. Multi-day recovery, automatic item destruction and timed resets remain manual.' },
    ],
};
export default table;
