import type { RuleTable } from '../model';

const table: RuleTable = {
    id: 'feats/shared', label: 'Feature', identifiers: [],
    evidence: ['dnd5e 6.1.2 source inventory; interpretation pending'],
    fields: [
        { id: 'edition', label: 'Rules edition', path: 'system.source.rules' },
        { id: 'origin', label: 'Granted by', operation: 'feature-origin' },
        { id: 'uses', label: 'Uses remaining (base)', operation: 'resource-uses' },
        { id: 'recovery', label: 'Recovery schedule', operation: 'resource-recovery' },
        { id: 'preview', label: 'Activity preview (base)', operation: 'activity-formulas' },
        { id: 'rules', label: 'Use feature', pending: 'Mapped rolls, resource costs and effects are available. Target selection and automatic feature effects remain manual.' },
    ],
};
export default table;
