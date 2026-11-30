/** Server-recomputed document changes; presentation is never write authority. */
export interface DocumentFieldChange<T = number> { itemId: string | null; path: string; before: unknown; after: T; label: string }
export interface DocumentDeletion { itemId: string; label: string }
export interface DocumentEffectDeletion {itemId:string|null;effectId:string;uuid:string;label:string}
export interface DocumentActivityDeletion {itemId:string;activityId:string;uuid:string;label:string}
export interface DocumentChanges<T = number> { changes: DocumentFieldChange<T>[]; deletions?: DocumentDeletion[]; effectDeletions?:DocumentEffectDeletion[];activityDeletions?:DocumentActivityDeletion[] }
