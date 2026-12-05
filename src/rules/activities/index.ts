import type { RuleTable } from '../model';

const table: RuleTable = {
    id: 'activities/shared', label: 'Activities', identifiers: [],
    evidence: ['dnd5e 6.1.2 activity definitions and resource fields; execution pending'],
    fields: [
        { id: 'edition', label: 'Rules edition', path: 'system.source.rules' },
        { id: 'rules', label: 'Activities rules', pending: 'Shared default attacks and formula rolls are available. Automatic use, advanced choices and target application remain pending.' },
    ],
};
export default table;
