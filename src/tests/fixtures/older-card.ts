import type { PreparedActorData } from '@sheet-delver/sdk';
import type { DnD5eAdapter } from '../../logic/adapter';

/** Retained preparation suites exercise the explicit older-layout fallback.
 * The active catalog card/HUD path is covered in rules-host-presentation.test.ts. */
export function olderCard(adapter: DnD5eAdapter, actor: PreparedActorData) {
    return adapter.getActorCardData({ ...actor, derived: { ...actor.derived, catalogCharacter: undefined } });
}
