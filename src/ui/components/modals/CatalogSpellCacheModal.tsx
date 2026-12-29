'use client';
import {playerMessage} from '../../preparationIssues';
import React,{useEffect,useRef} from 'react';
import CharacterOperationFeedback from '../shared/CharacterOperationFeedback';
import type {SpellCacheChoice} from '../../../rules/activities/spell-cache';
import BaseModal from '../shared/BaseModal';
import {useCharacterOperation} from '../shared/useCharacterOperation';
export default function CatalogSpellCacheModal({choice, onClose, onReady}: {choice: SpellCacheChoice; onClose: () => void; onReady: () => void}) {
    const command = useCharacterOperation('/api/modules/dnd5e/spell-cache', 'dnd5e-spell-cache-v1',onReady);
    const started=useRef(false);
    useEffect(()=>{
        if(choice.replacement||started.current||!command.connected||choice.unavailable)return;
        started.current=true;
        void command.run(choice.needsRefresh?'refresh':'load',{itemId:choice.itemId,activityId:choice.activityId});
    },[command.connected,choice]);
    const label = choice.replacement ? 'Replace spell' : choice.needsRefresh ? 'Refresh spell' : choice.cached ? 'View spell' : 'Add to spells';
    return <BaseModal open title={label} onClose={onClose} maxWidth={520}><div className="dnd5e-recovery-review">
        {choice.replacement ? <p>The source spell for <strong>{choice.label}</strong> changed. Replace <strong>{choice.replacement.label}</strong> with a fresh copy of the configured spell. The old spell copy, including its edits and resources, will be removed after the new copy is confirmed. This does not cast it or spend the granting item’s resources.</p>
            : choice.needsRefresh ? <p>Update the casting settings for <strong>{choice.label}</strong>. The existing spell, its uses, your edits and other effects are retained. This does not cast it or spend resources.</p>
            : <p>{choice.cached ? 'Open' : 'Add'} the spell granted by <strong>{choice.label}</strong> in this character’s Spells tab. This does not cast it or spend resources.</p>}
        {choice.unavailable && <p role="alert">{playerMessage(choice.unavailable)}</p>}
        {(choice.replacement||command.message&&!command.operation)&&<button type="button" disabled={command.blocked || !command.connected || !!choice.unavailable} onClick={() => void command.run(choice.replacement ? 'replace' : choice.needsRefresh ? 'refresh' : 'load', {itemId:choice.itemId,activityId:choice.activityId})}>{choice.replacement?label:'Try again'}</button>}
        <CharacterOperationFeedback command={command}/>
    </div></BaseModal>;
}
