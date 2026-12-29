/** Native D&D 6.1.2 CONFIG spell-slot progression. Rows are effective caster levels 1–20. */
export const SPELL_SLOTS: readonly (readonly number[])[] = [
    [2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 2],
    [4, 3, 3, 3, 1], [4, 3, 3, 3, 2], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1],
    [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1],
    [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1, 1], [4, 3, 3, 3, 3, 1, 1, 1, 1],
    [4, 3, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 3, 2, 2, 1, 1],
];
export const PACT_SLOTS = [
    { level: 1, slots: 1, tier: 1 }, { level: 2, slots: 2, tier: 1 },
    { level: 3, slots: 2, tier: 2 }, { level: 5, slots: 2, tier: 3 },
    { level: 7, slots: 2, tier: 4 }, { level: 9, slots: 2, tier: 5 },
    { level: 11, slots: 3, tier: 5 }, { level: 17, slots: 4, tier: 5 },
] as const;
export const CASTING_PROGRESSIONS: Readonly<Record<string, { pool: 'spell' | 'pact'; divisor: number; rounding: 'down' | 'up' | 'edition' }>> = {
    full: { pool: 'spell', divisor: 1, rounding: 'down' },
    half: { pool: 'spell', divisor: 2, rounding: 'edition' },
    third: { pool: 'spell', divisor: 3, rounding: 'down' },
    artificer: { pool: 'spell', divisor: 2, rounding: 'up' },
    pact: { pool: 'pact', divisor: 1, rounding: 'down' },
};
