/** Native 6.1.2 CONFIG.armorClasses. Selection comes from source, never class names. */
export interface ArmorFormula { id?:string; type?:string; label?:string; formula: string; armored?: boolean; shielded?: boolean }
/** Native ACFormulasField add/override. Retain eligibility on the formula itself;
 * AC preparation, not the feature's name, decides whether equipment permits it. */
export function composeArmorFormulas(previous:unknown,value:unknown,operation:string,label:string):unknown[]|null {
    if(!['add','override'].includes(operation)||previous!==undefined&&!Array.isArray(previous))return null;
    const initial=previous??[];
    if(operation==='add'&&['string','number'].includes(typeof value))value={formula:String(value)};
    const incoming=Array.isArray(value)?value:[value];
    const valid=(entry:unknown)=>{
        if(!entry||typeof entry!=='object'||Array.isArray(entry))return false;
        const data=entry as Record<string,unknown>;
        return typeof data.formula==='string'&&data.formula.length<=4096
            &&['armored','shielded'].every(key=>data[key]==null||typeof data[key]==='boolean')
            &&(data.label==null||typeof data.label==='string');
    };
    if(!(initial as unknown[]).every(valid)||!incoming.every(valid)||incoming.length>128)return null;
    const entries=incoming.map(entry=>({...entry as Record<string,unknown>,label:(entry as Record<string,unknown>).label||label}));
    return operation==='add'?[...initial as unknown[],...entries]:entries;
}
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
