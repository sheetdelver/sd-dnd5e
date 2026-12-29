'use client';
import {preferredProfileId} from '../../../rules/shared/presentation';
import {playerMessage} from '../../preparationIssues';
import React,{useContext,useEffect,useState} from 'react';
import {SDKContext} from '@sheet-delver/sdk/react';
import {useSheet} from './SheetContext';
import ApplicationCostControls,{emptyApplicationUse,type ApplicationCostPreview} from './ApplicationCostControls';
import type {FormChoice} from '../../../rules/activities/forms';
import CharacterOperationFeedback from './CharacterOperationFeedback';
import BaseModal from './BaseModal';
import {useCharacterOperation} from './useCharacterOperation';

/** Presentation only: the server rebuilds the selected form and its changes. */
export function FormDialog({choice:initialChoice,onClose}:{choice:FormChoice;onClose:()=>void}){
    const sdk=useContext(SDKContext),{actor}=useSheet();
    const [use,setUse]=useState(emptyApplicationUse),[preview,setPreview]=useState<(ApplicationCostPreview&{choice:FormChoice;token:string})>(),[error,setError]=useState(''),[retry,setRetry]=useState(0);
    const key=JSON.stringify(use),choice=preview?.choice??initialChoice;
    const initial=()=>choice.current[0]?.profileId??(choice.formless?'':preferredProfileId(choice.profiles));
    const [selected,setSelected]=useState(initial),command=useCharacterOperation('/api/modules/dnd5e/forms','dnd5e-forms-v1');
    useEffect(()=>{setSelected(initial());},[initialChoice]);
    useEffect(()=>{
        let current=true;setPreview(undefined);setError('');
        if(!command.connected||!actor)return;
        void sdk!.fetchWithAuth('/api/modules/dnd5e/forms',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'preview',actorId:actor._id,itemId:choice.itemId,activityId:choice.activityId,use})}).then(async response=>{
            const payload=await response.json();if(!response.ok)throw Error(payload.error??'Form unavailable');if(current)setPreview(payload.preview);
        }).catch(()=>{if(current)setError('Unable to load this form.');});
        return()=>{current=false;};
    },[sdk,actor,command.connected,choice.itemId,choice.activityId,key,retry]);
    const profile=choice.profiles.find(row=>row.id===selected),blocked=choice.unavailable??profile?.unavailable;
    const removing=choice.formless&&selected==='';
    return <BaseModal open title="Change form" onClose={onClose} maxWidth={580}><div className="dnd5e-recovery-review">
        <p><strong>{choice.label}</strong> · Applies to this character. {removing?'Removing a form does not spend resources.':'Listed costs are paid once when you enter a form.'}</p>
        <p>Current form: {choice.current.length?choice.current.map(row=>`${row.label}${row.disabled?' (disabled)':''}`).join(', '):'None'}</p>
        {<>
            <label>Form <select value={selected} disabled={command.blocked} onChange={event=>setSelected(event.target.value)}>
                {choice.formless?<option value="">No form</option>:<option value="" disabled>Choose form</option>}
                {choice.profiles.map(row=><option key={row.id} value={row.id}>{row.label}</option>)}
            </select></label>
            {preview&&!removing&&<ApplicationCostControls preview={preview} use={use} onChange={next=>{setPreview(undefined);setUse(next);}} disabled={command.blocked}/>}
            {!preview&&!error&&<p role="status">Preparing form…</p>}
            {error&&<p role="alert">{error} <button type="button" onClick={()=>setRetry(n=>n+1)}>Try again</button></p>}
            {!!profile?.changes.length&&<ul>{profile.changes.map((change,index)=><li key={index}>{change}</li>)}</ul>}
            {blocked&&<p role="alert">{playerMessage(blocked)}</p>}
            <button type="button" disabled={!preview||(!removing&&!!preview.payment.issues.length)||(removing&&!choice.current.length)||command.blocked||!command.connected||!!blocked||(!profile&&!choice.formless)} onClick={()=>void command.run('apply',{itemId:choice.itemId,activityId:choice.activityId,profileId:selected,use,token:preview!.token})}>{removing?'Remove form':'Apply form'}</button>
        </>}
        <CharacterOperationFeedback command={command}/>
    </div></BaseModal>;
}
export function FormControl({choice}:{choice:FormChoice}){
    const [open,setOpen]=useState(false);
    return <><button type="button" className="dnd-catalog-roll" onClick={()=>setOpen(true)}>Change form</button>{open&&<FormDialog choice={choice} onClose={()=>setOpen(false)}/>}</>;
}
