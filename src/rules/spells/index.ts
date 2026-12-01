import type { RuleTable } from '../model';

const table: RuleTable = {
    id: 'spells/shared', label: 'Spell', identifiers: [],
    evidence: ['dnd5e 6.1.2 SpellData, shared casting and component/material preparation'],
    fields: [
        { id: 'edition', label: 'Rules edition', path: 'system.source.rules' },
        { id: 'level', label: 'Spell level', path: 'system.level', kind: 'number' },
        { id: 'school', label: 'School', path: 'system.school' },
        { id: 'method', label: 'Casting method (source)', path: 'system.method' },
        { id: 'sourceItem', label: 'Source feature/class identifier', path: 'system.sourceItem' },
        { id: 'prepared', label: 'Preparation state (0 unprepared, 1 prepared, 2 always)', path: 'system.prepared', kind: 'number' },
        { id: 'rules', label: 'Spell rules', pending: 'Spell rolls, cast-level choices and reviewed slot/resource costs are available in Actions. Target selection and automatic spell effects remain manual.' },
    ],
};
export default table;
