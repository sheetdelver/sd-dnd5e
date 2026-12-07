'use client';
import {preferredProfileId} from '../../../rules/shared/presentation';
import {playerMessage} from '../../preparationIssues';
import React,{useEffect,useState} from 'react';
import type {FormChoice} from '../../../rules/activities/forms';
import CharacterOperationFeedback from './CharacterOperationFeedback';
import BaseModal from './BaseModal';
import {useCharacterOperation} from './useCharacterOperation';

/** Presentation only: the server rebuilds the selected form and its changes. */
function FormDialog({choice,onClose}:{choice:FormChoice;onClose:()=>void}){
    const initial=()=>choice.current[0]?.profileId??(choice.formless?'':preferredProfileId(choice.profiles));
    const [selected,setSelected]=useState(initial),command=useCharacterOperation('/api/modules/dnd5e/forms','dnd5e-forms-v1');
    useEffect(()=>{setSelected(initial());},[choice]);
    const profile=choice.profiles.find(row=>row.id===selected),blocked=choice.unavailable??profile?.unavailable;
    return <BaseModal open title="Change form" onClose={onClose} maxWidth={580}><div className="dnd5e-recovery-review">
        <p><strong>{choice.label}</strong> · Applies to this character. Spend any required resources separately.</p>
        <p>Current form: {choice.current.length?choice.current.map(row=>`${row.label}${row.disabled?' (disabled)':''}`).join(', '):'None'}</p>
        {<>
            <label>Form <select value={selected} disabled={command.blocked} onChange={event=>setSelected(event.target.value)}>
                {choice.formless?<option value="">No form</option>:<option value="" disabled>Choose form</option>}
                {choice.profiles.map(row=><option key={row.id} value={row.id}>{row.label}</option>)}
            </select></label>
            {!!profile?.changes.length&&<ul>{profile.changes.map((change,index)=><li key={index}>{change}</li>)}</ul>}
            {blocked&&<p role="alert">{playerMessage(blocked)}</p>}
            <button type="button" disabled={command.blocked||!command.connected||!!blocked||(!profile&&!choice.formless)} onClick={()=>void command.run('apply',{itemId:choice.itemId,activityId:choice.activityId,profileId:selected})}>Apply form</button>
        </>}
        <CharacterOperationFeedback command={command}/>
    </div></BaseModal>;
}
export function FormControl({choice}:{choice:FormChoice}){
    const [open,setOpen]=useState(false);
    return <><button type="button" className="dnd-catalog-roll" onClick={()=>setOpen(true)}>Change form</button>{open&&<FormDialog choice={choice} onClose={()=>setOpen(false)}/>}</>;
}
