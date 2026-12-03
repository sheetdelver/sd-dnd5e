import {CONDITION_LABELS_606} from './defense-identities';
/** Literal IDs recognized by pinned conditionEffects. These labels present stored
 * IDs; they do not construct presets or resolve content/grants. */
export const FAMILY_CONDITION_IDS_606=['restrained','grappled','paralyzed','incapacitated','invisible','surprised','prone','dodging'] as const;
export type FamilyCondition606=typeof FAMILY_CONDITION_IDS_606[number];
export const INCAPACITY_CONDITION_IDS_606=['stunned','unconscious'] as const;
export type QualifiedCondition606='poisoned'|'exhaustion'|'petrified'|FamilyCondition606|typeof INCAPACITY_CONDITION_IDS_606[number];
export const CONDITION_STATUS_LABELS_606:Readonly<Record<string,string>>={...CONDITION_LABELS_606,dodging:'Dodging',dead:'Dead'};

/** Native D&D conditionTypes/statusEffects assets (verified installed 6.1.2).
 * Explicit supported IDs only; no runtime client or guessed custom-condition path. */
export const CONDITION_STATUS_IMAGES:Readonly<Record<string,string>>=Object.fromEntries([
    'blinded','charmed','deafened','exhaustion','frightened','grappled','incapacitated',
    'invisible','paralyzed','petrified','poisoned','prone','restrained','stunned',
    'unconscious','surprised','dodging','dead',
].map(id=>[id,`systems/dnd5e/icons/svg/statuses/${id}.svg`]));

/** Native utils.staticID used by condition configuration (verified6.1.2).
 * Call only with registered status IDs; names are never document identities. */
export const conditionEffectId=(status:string):string=>`dnd5e${status}`.padEnd(16,'0').slice(0,16);
