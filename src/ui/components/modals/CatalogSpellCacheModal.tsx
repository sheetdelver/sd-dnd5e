'use client';
import React from 'react';
import type {SpellCacheChoice} from '../../../rules/activities/spell-cache';
import BaseModal from '../shared/BaseModal';
import {useCharacterOperation} from '../shared/useCharacterOperation';
export default function CatalogSpellCacheModal({choice, onClose, onReady}: {choice: SpellCacheChoice; onClose: () => void; onReady: () => void}) {
    const command = useCharacterOperation('/api/modules/dnd5e/spell-cache', 'dnd5e-spell-cache-v1');
    const run = async (action: 'load' | 'status') => {
        const result = await command.run(action, action === 'load' ? {itemId: choice.itemId, activityId: choice.activityId} : {});
        if (result?.phase === 'confirmed') onReady();
    };
    return <BaseModal open title="Load linked spell" onClose={onClose} maxWidth={520}><div className="dnd5e-recovery-review">
        <p>Add the spell granted by <strong>{choice.label}</strong> to this character’s Spells tab. This does not cast it or spend resources.</p>
        {choice.unavailable && <p role="alert">{choice.unavailable}</p>}
        {!command.operation && <button type="button" disabled={command.busy || !command.connected || !!choice.unavailable} onClick={() => void run('load')}>Load spell</button>}
        {command.operation && <button type="button" disabled={command.busy || !command.connected} onClick={() => void run('status')}>Check linked spell status</button>}
        {command.message && <p role="status">{command.message}</p>}
        {command.operation && !command.busy && command.message && <button type="button" onClick={command.clear}>I have checked the Spells tab</button>}
    </div></BaseModal>;
}
