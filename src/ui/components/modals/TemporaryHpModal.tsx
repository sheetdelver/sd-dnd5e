'use client';
import React,{useState} from 'react';
import BaseModal from '../shared/BaseModal';
import {useSheet} from '../shared/SheetContext';
import {useCharacterOperation} from '../shared/useCharacterOperation';
import CharacterOperationFeedback from '../shared/CharacterOperationFeedback';
// Retained optional fields keep older modal callers compatible; state is always
// read from the current sheet and scoped by the shared command hook.
export interface TemporaryHpModalProps{signature?:string;recoveryKey?:string;operationId?:string|null;onClose:()=>void}
export default function TemporaryHpModal({onClose}:TemporaryHpModalProps){
    const {actor}=useSheet(),edit=actor?.derived?.hp?.temporaryEdit;
    const [amount,setAmount]=useState(String(edit?.value??''));
    const command=useCharacterOperation('/api/modules/dnd5e/health/temporary','dnd5e-temp-hp-v1',onClose,
        result=>result.before===edit?.value&&result.after===Number(amount));
    const valid=/^\d+$/.test(amount)&&Number.isSafeInteger(Number(amount))&&Number(amount)<=1e9;
    return <BaseModal open onClose={onClose} title="Temporary hit points"><div className="dnd5e-health-edit">
        <p>Replace temporary HP with the amount below. Temporary HP does not stack.</p>
        <p>Current temporary HP: {actor?.derived?.hp?.temp??'—'}.</p>
        <label>New temporary HP <input aria-label="New temporary HP" inputMode="numeric" value={amount} onChange={event=>setAmount(event.target.value)} disabled={command.blocked}/></label>
        <CharacterOperationFeedback command={command}/>
        <div className="dnd-list-actions"><button type="button" disabled={command.blocked||!command.connected||edit?.status!=='ready'||!valid||Number(amount)===edit?.value}
            onClick={()=>void command.run('save',{amount:Number(amount)})}>{command.busy?'Saving…':'Save'}</button>
            <button type="button" onClick={onClose}>Cancel</button></div>
    </div></BaseModal>;
}
