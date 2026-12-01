'use client';
import React,{useEffect,useState} from 'react';
import type {FormChoice} from '../../../rules/activities/forms';
import BaseModal from './BaseModal';
import {useCharacterOperation} from './useCharacterOperation';

/** Presentation only: the server rebuilds the selected form and its changes. */
function FormDialog({choice,onClose}:{choice:FormChoice;onClose:()=>void}){
    const initial=()=>choice.current[0]?.profileId??(choice.formless?'':choice.profiles.find(row=>!row.unavailable)?.id??'');
    const [selected,setSelected]=useState(initial),command=useCharacterOperation('/api/modules/dnd5e/forms','dnd5e-forms-v1');
    useEffect(()=>{setSelected(initial());},[choice]);
    const profile=choice.profiles.find(row=>row.id===selected),blocked=choice.unavailable??profile?.unavailable;
    return <BaseModal open title="Change form" onClose={onClose} maxWidth={580}><div className="dnd5e-recovery-review">
        <p><strong>{choice.label}</strong> · Applies to this character. Spend any required resources separately.</p>
        <p>Current form: {choice.current.length?choice.current.map(row=>`${row.label}${row.disabled?' (disabled)':''}`).join(', '):'None'}</p>
        {!command.operation&&<>
            <label>Form <select value={selected} disabled={command.busy} onChange={event=>setSelected(event.target.value)}>
                {choice.formless?<option value="">No form</option>:<option value="" disabled>Choose form</option>}
                {choice.profiles.map(row=><option key={row.id} value={row.id}>{row.label}</option>)}
            </select></label>
            {!!profile?.changes.length&&<ul>{profile.changes.map((change,index)=><li key={index}>{change}</li>)}</ul>}
            {blocked&&<p role="alert">{blocked}</p>}
            <button type="button" disabled={command.busy||!command.connected||!!blocked||(!profile&&!choice.formless)} onClick={()=>void command.run('apply',{itemId:choice.itemId,activityId:choice.activityId,profileId:selected})}>Apply form</button>
        </>}
        {command.operation&&<button type="button" disabled={command.busy||!command.connected} onClick={()=>void command.run('status')}>Check form status</button>}
        {command.message&&<p role="status">{command.message}</p>}
    </div></BaseModal>;
}
export function FormControl({choice}:{choice:FormChoice}){
    const [open,setOpen]=useState(false);
    return <><button type="button" className="dnd-catalog-roll" onClick={()=>setOpen(true)}>Change form</button>{open&&<FormDialog choice={choice} onClose={()=>setOpen(false)}/>}</>;
}
