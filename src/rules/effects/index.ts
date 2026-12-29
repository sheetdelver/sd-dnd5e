import type { RuleTable } from '../model';

const table: RuleTable = {
    id: 'effects/shared', label: 'Effects', identifiers: [],
    evidence: ['dnd5e 6.1.2 and Foundry14 effect schemas; shared source eligibility plan'],
    fields: [
        { id: 'edition', label: 'Rules edition', path: 'system.source.rules' },
        { id: 'rules', label: 'Effects rules', pending: 'Mapped initial effects and conditions feed totals; later phases, advanced predicates and timed context remain incomplete.' },
    ],
};
export default table;
