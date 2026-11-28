/** Native 6.1.2 CONFIG.armorClasses. Selection comes from source, never class names. */
export interface ArmorFormula { formula: string; armored?: boolean; shielded?: boolean }
export const armorFormulas: Readonly<Record<string, ArmorFormula>> = {
    natural: { formula: '@attributes.ac.flat' },
    armored: { formula: '@attributes.ac.armor + @attributes.ac.clamped.dex', armored: true },
    unarmored: { formula: '10 + @abilities.dex.mod', armored: false },
    mage: { formula: '13 + @abilities.dex.mod', armored: false },
    draconic: { formula: '13 + @abilities.dex.mod', armored: false },
    unarmoredMonk: { formula: '10 + @abilities.dex.mod + @abilities.wis.mod', armored: false, shielded: false },
    unarmoredBarb: { formula: '10 + @abilities.dex.mod + @abilities.con.mod', armored: false },
    unarmoredBard: { formula: '10 + @abilities.dex.mod + @abilities.cha.mod', armored: false, shielded: false },
};
