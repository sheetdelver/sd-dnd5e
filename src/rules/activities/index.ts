import type { RuleTable } from '../model';

const table: RuleTable = {
    id: 'activities/shared', label: 'Activities', identifiers: [],
    evidence: ['dnd5e 6.1.2 activity definitions and resource fields; execution pending'],
    fields: [
        { id: 'edition', label: 'Rules edition', path: 'system.source.rules' },
        { id: 'rules', label: 'Activities rules', pending: 'Activity previews map resources, save/check DCs and base formulas; execution, scaling and availability remain pending.' },
    ],
};
export default table;
