import type { CatalogD20 } from './shared/d20';
/** Serializable presentation contract. Source facts never masquerade as effective totals. */
export type CellState = 'source' | 'base' | 'calculated' | 'pending' | 'missing';
export interface RuleFormula {
    key: string; label: string; formula: string; critical?: string | null;
    choices?: { key: string; label: string; initialValue: string; options: { value: string; label: string; formula: string | null; critical?: string | null }[] };
    /** Shared, bounded combinations; UI only selects keys, never calculates rules. */
    contexts?: {fields: {key:string;label:string;initialValue:string;options:{value:string;label:string}[]}[];
        profiles: Record<string,{formula:string|null;critical?:string|null}>};
}
export interface RuleRoll { contexts?: { fields: {key:string;label:string;initialValue:string;options:{value:string;label:string}[]}[]; profiles: Record<string,CatalogD20> };  operation?:'death-save'; key: string; label: string; check: CatalogD20; choices?: {key:string;label:string;initialValue:string;options:{value:string;label:string;check:CatalogD20}[]} }
export interface RuleEdit { label: string; path: string; itemId?: string; kind: 'number' | 'boolean' | 'text'; value: string | number | boolean; min?: number; max?: number; reverseMax?: number }
export interface RuleCell {
    /** Developer inspection only; not a player action or effect-state claim. */
    technical?: boolean;
    slotPool?: { level: number; current: number | null; maximum: number | null };
    hitDie?: {classId:string;label:string;unavailable?:string};
    summary?: boolean;
    displayValue?: string;
    edit?: RuleEdit;
    formulaRoll?: RuleFormula;
    roll?: RuleRoll;
    checkContext?: { diceBonus?:string; ability: string; training: number | null; roundUp?: boolean; flatProficiency?: number };
    id: string;
    label: string;
    state: CellState;
    value: string | number | boolean | null;
    note?: string;
    format?: 'signed';
    detail?: string;
    rollMode?: -1 | 0 | 1 | null;
}
export interface RuleConsumption { application?:RuleResponse; quick?: {group?:string; label: "Cast" | "Use"; slot: string; available: boolean; reason?: string}; causes?:{value:string;label:string;fixed:boolean;scaling?:{values:number[];initialValue?:number;note?:string};castLevels?:{value:string;label:string}[];defaultCastLevel?:string}[]; scaling?:{values:number[];initialValue?:number;note?:string}; castLevels?:{value:string;label:string}[]; defaultCastLevel?:string; weaponChoices?:{value:string;label:string}[]; defaultWeaponChoice?:string; itemId: string; activityId: string; label: string; slots: {value:string;label:string}[]; defaultSlot: string; requiresSlot: boolean }
export interface RuleResponse { itemId:string; activityId:string; label:string }
export interface RuleSection {
    weaponSpell?: import('./activities/weapon-spell').WeaponSpellChoice;
    response?: RuleResponse;
    /** Exact authorized owning Item; never inferred from its display name. */
    itemId?: string;
    activityId?: string;
    activityPresentation?: {role: 'template' | 'action' | 'inactive' | 'unresolved'; reason?: string; source: 'spell' | 'item'; type: string};
    effects?: RuleSection[];
    list?: { group: string; order: number; cells: string[]; kind?: 'spell'; context?: string[] };
    related?: RuleSection[];
    /** Presentation facets supplied by shared evaluators; never resource authority. */
    filterTags?: string[];
    inventoryCategory?: string;
    containerLabel?: string;
    effectApplication?: RuleResponse;
    form?: import('./activities/forms').FormChoice;
    enchantment?: import('./activities/enchantment').EnchantmentChoice;
    spellCache?: import('./activities/spell-cache').SpellCacheChoice;
    consumption?: RuleConsumption;
    presentation?: 'compact';
    img?: string;
    description?: string;
    descriptionNotice?: string;
    id: string;
    title: string;
    ruleId: string;
    cells: RuleCell[];
}
export interface RuleGroup { id: string; title: string; sections: RuleSection[] }
export interface RuleNarrative { id: string; title: string; path: string; group: 'background' | 'characteristics' | 'notes'; value: string; richText: boolean }
export interface CharacterRulesModel {
    /** Qualified prepared conditions only; absence is not a healthy-state claim. */
    statusIds?: string[];
    /** Qualified active condition levels, independent of automated penalties. */
    statusLevels?: Record<string, number>;
    narrative?: RuleNarrative[];
    combatStats?: { hp: { value: number; max: number } | null; hitDice: { value: number; max: number } | null };
    inventory?: import('./shared/inventory').InventoryChoice[];
    schema: 1;
    name: string;
    img: string;
    groups: RuleGroup[];
    calculation?: { appliedEffects: number; appliedConditions?: number; issues: string[] };
}
export interface FieldMap {
    id: string;
    label: string;
    path?: string;
    kind?: 'number' | 'text' | 'boolean' | 'list';
    pending?: string;
    operation?: 'class-parent' | 'class-level-total' | 'base-proficiency' | 'owned-grants' | 'recorded-choices'
        | 'resource-uses' | 'resource-recovery' | 'feature-origin' | 'activity-summary' | 'grant-resources'
        | 'base-ability-modifier' | 'base-hp-maximum' | 'base-hit-dice';
    input?: string;
    note?: string;
}
export interface RuleTable {
    id: string;
    label: string;
    /** Matching only identifies a rule entry; it never applies a named grant. */
    identifiers: readonly string[];
    evidence: readonly string[];
    fields: readonly FieldMap[];
}

/** World settings supplied by Core; absence is explicit, never guessed from item names. */
export interface CatalogOptions { levelingMode?:'noxp'|'xp'|'xpBoons'; disableConcentration?: boolean; criticalMultiplyNumeric?: boolean; powerfulCritical?: boolean; manualDailyRecovery?: boolean; restVariant?: 'normal' | 'gritty' | 'epic'; rulesVersion?: 'modern' | 'legacy'; disableExhaustion?: boolean; proficiencyMode?: 'bonus' | 'dice'; distanceUnit?: 'ft' | 'm'; metricWeight?: boolean; currencyWeight?: boolean; encumbrance?: 'none' | 'normal' | 'variant'; initiativeScore?: 'none' | 'npcs' | 'all'; initiativeTiebreaker?: boolean }
