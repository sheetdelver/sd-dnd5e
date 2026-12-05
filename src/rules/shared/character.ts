import type { RuleTable } from '../model';

const table = (id: string, label: string, fields: RuleTable['fields']): RuleTable => ({
    id: `character/${id}`, label, identifiers: [], fields,
    evidence: ['dnd5e 6.1.2 Actor source; effective preparation pending'],
});

export const characterTables: RuleTable[] = [
    table('identity', 'Character', [
        { id: 'level', label: 'Character level', operation: 'class-level-total', note: 'Prepared from class levels and mapped effects; class advancement is unchanged.' },
        { id: 'creature-type', label: 'Creature type', path: 'system.details.type.value' },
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
    ]),
    table('health', 'Health', [
        { id: 'hp', label: 'Current HP (stored)', path: 'system.attributes.hp.value', kind: 'number' },
        { id: 'temp', label: 'Temporary HP (stored)', path: 'system.attributes.hp.temp', kind: 'number' },
        { id: 'baseMax', label: 'Maximum HP (base)', operation: 'base-hp-maximum' },
        { id: 'dice', label: 'Hit dice (base)', operation: 'base-hit-dice' },
        { id: 'max', label: 'Maximum HP (effective)', pending: 'HP effect and condition composition is not mapped yet.' },
    ]),
    table('defenses', 'Defenses and movement', [
    ]),
    table('checks', 'Checks and saves', [
        { id: 'baseProficiency', label: 'Proficiency (base)', operation: 'base-proficiency' },
    ]),
    table('casting', 'Spellcasting', [
        { id: 'cast', label: 'Cast a spell', pending: 'Roll spells and review slot/resource costs in Actions. Target selection and automatic spell effects remain manual.' },
    ]),
    table('currency', 'Currency', ['pp', 'gp', 'ep', 'sp', 'cp'].map(id => ({
        id, label: id.toUpperCase(), path: `system.currency.${id}`, kind: 'number' as const,
    }))),
];
