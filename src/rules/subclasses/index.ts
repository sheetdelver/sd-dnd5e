import type { RuleTable } from '../model';

const table: RuleTable = {
    id: 'subclasses/shared', label: 'Subclass', identifiers: [],
    evidence: ['dnd5e 6.1.2 SubclassData/AdvancementTemplate and Item5e.class'],
    fields: [
        { id: 'edition', label: 'Rules edition', path: 'system.source.rules' },
        { id: 'parent', label: 'Parent class', operation: 'class-parent' },
        { id: 'casting', label: 'Casting progression', path: 'system.spellcasting.progression' },
        { id: 'castingAbility', label: 'Casting ability (configured)', path: 'system.spellcasting.ability' },
        { id: 'grants', label: 'Granted features', operation: 'owned-grants' },
        { id: 'choices', label: 'Recorded choices', operation: 'recorded-choices' },
        { id: 'resources', label: 'Feature resources', operation: 'grant-resources' },
    ],
};
export default table;
