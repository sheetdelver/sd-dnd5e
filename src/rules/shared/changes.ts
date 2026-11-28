/** Server-recomputed document changes; presentation is never write authority. */
export interface DocumentFieldChange { itemId: string | null; path: string; before: unknown; after: number; label: string }
export interface DocumentDeletion { itemId: string; label: string }
export interface DocumentChanges { changes: DocumentFieldChange[]; deletions?: DocumentDeletion[] }
