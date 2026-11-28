import type { RuleTable } from '../model';

const table = (id: string, label: string, fields: RuleTable['fields']): RuleTable => ({
    id: `character/${id}`, label, identifiers: [], fields,
    evidence: ['dnd5e 6.1.2 Actor source; effective preparation pending'],
});

export const characterTables: RuleTable[] = [
    table('identity', 'Character', [
        { id: 'level', label: 'Total class levels (base)', operation: 'class-level-total', note: 'Sum of stored class levels; no feature or effect grants reapplied.' },
        { id: 'alignment', label: 'Alignment', path: 'system.details.alignment' },
        { id: 'xp', label: 'Experience', path: 'system.details.xp.value', kind: 'number' },
        { id: 'inspiration', label: 'Inspiration', path: 'system.attributes.inspiration', kind: 'boolean' },
    ]),
    table('abilities', 'Abilities', [
        ...['str', 'dex', 'con', 'int', 'wis', 'cha'].map(id => ({
            id, label: `${id.toUpperCase()} (base score)`, path: `system.abilities.${id}.value`, kind: 'number' as const,
        })),
        ...['str', 'dex', 'con', 'int', 'wis', 'cha'].map(id => ({
            id: `${id}-mod`, label: `${id.toUpperCase()} modifier (base)`, operation: 'base-ability-modifier' as const, input: `abilities.${id}.mod`,
        })),
        { id: 'effective', label: 'Effective scores and modifiers', pending: 'Ability bonuses and effects are not mapped yet.' },
    ]),
    table('health', 'Health', [
        { id: 'hp', label: 'Current HP (stored)', path: 'system.attributes.hp.value', kind: 'number' },
        { id: 'temp', label: 'Temporary HP (stored)', path: 'system.attributes.hp.temp', kind: 'number' },
        { id: 'baseMax', label: 'Maximum HP (base)', operation: 'base-hp-maximum' },
        { id: 'dice', label: 'Hit dice (base)', operation: 'base-hit-dice' },
        { id: 'max', label: 'Maximum HP (effective)', pending: 'HP effect and condition composition is not mapped yet.' },
        { id: 'rest', label: 'Rest and recovery', pending: 'Spending hit dice and applying rest recovery are not mapped yet.' },
    ]),
    table('defenses', 'Defenses and movement', [
        { id: 'ac', label: 'Armor class (effective)', pending: 'Defense effects, conditions and cover are not composed yet.' },
        { id: 'initiative', label: 'Initiative (effective)', pending: 'Initiative modifiers are not mapped yet.' },
        { id: 'movement', label: 'Effective movement and senses', pending: 'Species, equipment and effect contributions are not composed yet.' },
        { id: 'traits', label: 'Resistances and immunities', pending: 'Defensive traits are not mapped yet.' },
    ]),
    table('checks', 'Checks and saves', [
        { id: 'baseProficiency', label: 'Proficiency (base)', operation: 'base-proficiency' },
        { id: 'proficiency', label: 'Effective proficiency', pending: 'Proficiency and effect composition are not mapped yet.' },
        { id: 'skills', label: 'Effective skills and tools', pending: 'Training, ability and bonus contributions are not mapped yet.' },
        { id: 'saves', label: 'Effective saving throws', pending: 'Save proficiency and bonuses are not mapped yet.' },
    ]),
    table('casting', 'Spellcasting', [
        { id: 'attack', label: 'Effective spell attack and save DC', pending: 'Effects and spell-specific casting contributions are not composed yet.' },
        { id: 'slots', label: 'Effective slots and preparation', pending: 'Base class progression is mapped; effects and prepared-spell ownership counts remain.' },
        { id: 'cast', label: 'Cast a spell', pending: 'Casting, upcasting and resource consumption are not mapped yet.' },
    ]),
    table('currency', 'Currency', ['pp', 'gp', 'ep', 'sp', 'cp'].map(id => ({
        id, label: id.toUpperCase(), path: `system.currency.${id}`, kind: 'number' as const,
    }))),
];
