import type { RuleTable } from '../model';

const table: RuleTable = {
    id: 'effects/shared', label: 'Effects', identifiers: [],
    evidence: ['dnd5e 6.1.2 and Foundry14 effect schemas; shared source eligibility plan'],
    fields: [
        { id: 'edition', label: 'Rules edition', path: 'system.source.rules' },
        { id: 'rules', label: 'Effects rules', pending: 'Base eligibility and initial numeric previews are mapped; derived/final composition, dynamic predicates and effective totals remain pending.' },
    ],
};
export default table;
