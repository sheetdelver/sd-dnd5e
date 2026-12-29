import type { RuleTable } from '../model';

const table: RuleTable = {
    id: 'backgrounds/shared', label: 'Background', identifiers: [],
    evidence: ['dnd5e 6.1.2 BackgroundData/AdvancementTemplate'],
    fields: [
        { id: 'edition', label: 'Rules edition', path: 'system.source.rules' },
        { id: 'grants', label: 'Granted features', operation: 'owned-grants' },
        { id: 'choices', label: 'Recorded choices', operation: 'recorded-choices' },
        { id: 'resources', label: 'Feature resources', operation: 'grant-resources' },
    ],
};
export default table;
