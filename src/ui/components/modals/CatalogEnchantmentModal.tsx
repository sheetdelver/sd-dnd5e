'use client';
import React, {useState} from 'react';
import type {EnchantmentChoice} from '../../../rules/activities/enchantment';
import BaseModal from '../shared/BaseModal';
import {useCharacterOperation} from '../shared/useCharacterOperation';

export default function CatalogEnchantmentModal({choice, onClose}: {choice: EnchantmentChoice; onClose: () => void}) {
    const command = useCharacterOperation('/api/modules/dnd5e/enchantment', 'dnd5e-enchantment-v1');
    const [profileId, setProfileId] = useState(choice.profiles.find(profile => !profile.unavailable)?.id ?? '');
    const [targetId, setTargetId] = useState(choice.targets.find(target => target.applied.length || !target.unavailable)?.id ?? '');
    const target = choice.targets.find(target => target.id === targetId), profile = choice.profiles.find(profile => profile.id === profileId);
    const application = target?.profiles?.find(profile => profile.id === profileId);
    const blocked = choice.unavailable ?? target?.unavailable ?? profile?.unavailable ?? application?.unavailable;
    const changes = application?.changes ?? profile?.changes ?? [];
    const run = (action: 'apply' | 'remove', selectedProfile = profileId) => command.run(action, {itemId: choice.itemId, activityId: choice.activityId, targetId, profileId: selectedProfile});
    return <BaseModal open title="Item enchantment" onClose={onClose} maxWidth={580}><div className="dnd5e-recovery-review">
        <p><strong>{choice.label}</strong> · Apply or remove a permanent enchantment on an owned item or spell. Spend any required resources separately.</p>
        {!command.operation && <>
            <label>Item or spell <select value={targetId} onChange={event => setTargetId(event.target.value)}><option value="">Choose item or spell</option>{choice.targets.map(target => <option key={target.id} value={target.id}>{target.label}</option>)}</select></label>
            {target?.applied.map(effect => <div key={effect.id}><p>{effect.label} is applied.</p>{effect.unavailable && <p>{effect.unavailable}</p>}
                {effect.removalSummary && <p>{effect.removalSummary}</p>}
                <button type="button" disabled={command.busy || !command.connected || !!effect.unavailable} onClick={() => void run('remove', effect.profileId)}>Remove {effect.label}</button></div>)}
            {!target?.applied.length && <>
                <label>Enchantment <select value={profileId} onChange={event => setProfileId(event.target.value)}><option value="">Choose enchantment</option>{choice.profiles.map(profile => <option key={profile.id} value={profile.id}>{profile.label}</option>)}</select></label>
                {changes.length ? <ul>{changes.map((change, index) => <li key={index}>{change}</li>)}</ul> : null}
                {blocked && <p role="alert">{blocked}</p>}
                {!choice.profiles.length && <p>No enchantment profiles are available at this character’s level.</p>}
                <button type="button" disabled={command.busy || !command.connected || !!blocked || !target || !profile} onClick={() => void run('apply')}>Apply enchantment</button>
            </>}
        </>}
        {command.operation && <button type="button" disabled={command.busy || !command.connected} onClick={() => void command.run('status')}>Check enchantment status</button>}
        {command.message && <p role="status">{command.message}</p>}
        {command.operation && !command.busy && command.message && <button type="button" onClick={onClose}>Close</button>}
    </div></BaseModal>;
}
