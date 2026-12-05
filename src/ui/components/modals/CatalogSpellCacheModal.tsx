'use client';
import React from 'react';
import type {SpellCacheChoice} from '../../../rules/activities/spell-cache';
import BaseModal from '../shared/BaseModal';
import {useCharacterOperation} from '../shared/useCharacterOperation';
export default function CatalogSpellCacheModal({choice, onClose, onReady}: {choice: SpellCacheChoice; onClose: () => void; onReady: () => void}) {
    const command = useCharacterOperation('/api/modules/dnd5e/spell-cache', 'dnd5e-spell-cache-v1');
    const label = choice.replacement ? 'Replace spell' : choice.needsRefresh ? 'Refresh spell' : choice.cached ? 'View spell' : 'Add to spells';
    const run = async (action: 'load' | 'refresh' | 'replace' | 'status') => {
        const result = await command.run(action, action !== 'status' ? {itemId: choice.itemId, activityId: choice.activityId} : {});
        if (result?.phase === 'confirmed') onReady();
    };
    return <BaseModal open title={label} onClose={onClose} maxWidth={520}><div className="dnd5e-recovery-review">
        {choice.replacement ? <p>The source spell for <strong>{choice.label}</strong> changed. Replace <strong>{choice.replacement.label}</strong> with a fresh copy of the configured spell. The old spell copy, including its edits and resources, will be removed after the new copy is confirmed. This does not cast it or spend the granting item’s resources.</p>
            : choice.needsRefresh ? <p>Update the casting settings for <strong>{choice.label}</strong>. The existing spell, its uses, your edits and other effects are retained. This does not cast it or spend resources.</p>
            : <p>{choice.cached ? 'Open' : 'Add'} the spell granted by <strong>{choice.label}</strong> in this character’s Spells tab. This does not cast it or spend resources.</p>}
        {choice.unavailable && <p role="alert">{choice.unavailable}</p>}
        {!command.operation && <button type="button" disabled={command.busy || !command.connected || !!choice.unavailable} onClick={() => void run(choice.replacement ? 'replace' : choice.needsRefresh ? 'refresh' : 'load')}>{label}</button>}
        {command.operation && <button type="button" disabled={command.busy || !command.connected} onClick={() => void run('status')}>Check status</button>}
        {command.message && <p role="status">{command.message}</p>}
        {command.operation && !command.busy && command.message && <button type="button" onClick={command.clear}>I have checked the Spells tab</button>}
    </div></BaseModal>;
}
