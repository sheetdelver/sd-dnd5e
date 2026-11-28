/** Serializable presentation contract. Source facts never masquerade as effective totals. */
export type CellState = 'source' | 'base' | 'calculated' | 'pending' | 'missing';
export interface RuleCell {
    id: string;
    label: string;
    state: CellState;
    value: string | number | boolean | null;
    note?: string;
    format?: 'signed';
    detail?: string;
    rollMode?: -1 | 0 | 1 | null;
}
export interface RuleSection {
    id: string;
    title: string;
    ruleId: string;
    cells: RuleCell[];
}
export interface RuleGroup { id: string; title: string; sections: RuleSection[] }
export interface CharacterRulesModel {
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
    operation?: 'class-level-total' | 'base-proficiency' | 'owned-grants' | 'recorded-choices'
        | 'resource-uses' | 'resource-recovery' | 'feature-origin' | 'activity-formulas' | 'grant-resources'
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
export interface CatalogOptions { rulesVersion?: 'modern' | 'legacy'; disableExhaustion?: boolean }
