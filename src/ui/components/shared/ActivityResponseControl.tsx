'use client';
import React,{useContext,useEffect,useState} from 'react';
import {SDKContext} from '@sheet-delver/sdk/react';
import type {RuleResponse,RuleRoll} from '../../../rules/model';
import {rollFormula} from '../../../rules/shared/rolls';
import {useSheet} from './SheetContext';
import {useCharacterOperation} from './useCharacterOperation';
import BaseModal from './BaseModal';
import RollModal from '../modals/RollModal';

function ResponseDialog({choice,onClose}:{choice:RuleResponse;onClose:()=>void}){
    const sdk=useContext(SDKContext),{actor}=useSheet();
    const command=useCharacterOperation('/api/modules/dnd5e/activity/response','dnd5e-activity-response-v1');
    const [targets,setTargets]=useState<{id:string;name:string}[]>([]),[targetId,setTarget]=useState('');
    const [refresh,setRefresh]=useState(0),[level,setLevel]=useState('');
    const [preview,setPreview]=useState<{token:string;rolls:RuleRoll[];levels:{value:string;label:string}[];selectedLevel:string}|null>(null),[error,setError]=useState(''),[loading,setLoading]=useState(true),[active,setActive]=useState<RuleRoll>();
    useEffect(()=>{
        let valid=true;setTargets([]);setTarget('');setLevel('');setPreview(null);setActive(undefined);
        if(!command.connected){setLoading(false);return;}
        setLoading(true);setError('');
        void sdk!.fetchWithAuth('/api/modules/dnd5e/inventory/recipients').then(async response=>{
            const payload=await response.json();if(!response.ok)throw Error(payload.error??'Characters unavailable');
            if(valid){setTargets(payload.actors??[]);setTarget((payload.actors??[]).some((row:{id:string})=>row.id===actor?._id)?String(actor?._id):'');}
        }).catch(cause=>{if(valid)setError(cause instanceof Error?cause.message:'Characters unavailable');}).finally(()=>{if(valid)setLoading(false);});
        return ()=>{valid=false;};
    },[sdk,sdk?.currentUser?.id,command.connected,actor?._id]);
    useEffect(()=>{
        let valid=true;setPreview(null);setActive(undefined);
        if(!command.connected||!targetId)return;
        setLoading(true);setError('');
        void sdk!.fetchWithAuth('/api/modules/dnd5e/activity/response',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'preview',actorId:actor!._id,itemId:choice.itemId,activityId:choice.activityId,targetId,level})}).then(async response=>{
            const payload=await response.json();if(!response.ok)throw Error(payload.error??'Response unavailable');
            if(valid)setPreview(payload.preview);
        }).catch(cause=>{if(valid)setError(cause instanceof Error?cause.message:'Response unavailable');}).finally(()=>{if(valid)setLoading(false);});
        return ()=>{valid=false;};
    },[sdk,sdk?.currentUser?.id,command.connected,actor,choice.itemId,choice.activityId,targetId,level,refresh]);
    if(active&&preview&&!command.operation)return <RollModal rollType="activity-response" rollKey={active.key} label={active.label} preparedDefaultMode={active.check.sourceMode}
        resolveFormula={options=>command.connected&&!command.busy?rollFormula(active,options):null} resolveCheck={()=>active.check}
        onConfirm={async options=>{await command.run('roll',{itemId:choice.itemId,activityId:choice.activityId,targetId,level,token:preview.token,key:active.key,options});}}
        onClose={()=>setActive(undefined)}/>;
    return <BaseModal open title="Respond to activity" onClose={onClose} maxWidth={580}><div className="dnd5e-recovery-review">
        <p>{choice.label}</p>
        <p>Choose a character you own. Resources and effects are unchanged.</p>
        {!command.operation&&<><label>Character <select aria-label="Responding character" value={targetId} disabled={!command.connected||command.busy} onChange={event=>{setPreview(null);setTarget(event.target.value);}}><option value="">Choose character</option>{targets.map(target=><option key={target.id} value={target.id}>{target.name}</option>)}</select></label>
            {preview&&preview.levels.length>1&&<label>Cast level <select aria-label="Response cast level" value={preview.selectedLevel} disabled={!command.connected||command.busy||loading} onChange={event=>{setPreview(null);setLevel(event.target.value);}}>{preview.levels.map(option=><option key={option.value} value={option.value}>{option.label}</option>)}</select></label>}
            <button type="button" disabled={!targetId||!command.connected||command.busy||loading} onClick={()=>setRefresh(value=>value+1)}>Refresh preview</button>
            {loading&&<p role="status">Preparing response…</p>}
            {preview?.rolls.map(roll=><button type="button" className="dnd-catalog-roll" key={roll.key} disabled={loading||command.busy||!command.connected||!rollFormula(roll)} title={roll.check.unavailableReason} onClick={()=>setActive(roll)}>{roll.label}</button>)}
        </>}
        {error&&<p role="alert">{error}</p>}
        {command.operation&&<button type="button" disabled={command.busy||!command.connected} onClick={()=>void command.run('status')}>Check response status</button>}
        {command.message&&<p role="status">{command.message}</p>}
    </div></BaseModal>;
}

export default function ActivityResponseControl({choice}:{choice:RuleResponse}){
    const {actor,isOwner}=useSheet(),sdk=useContext(SDKContext),[open,setOpen]=useState(false);
    useEffect(()=>{setOpen(false);},[actor?._id,sdk?.currentUser?.id,sdk?.isConnected]);
    return <><button type="button" className="dnd-catalog-roll" disabled={!isOwner||!sdk?.isConnected} onClick={()=>setOpen(true)}>Roll for character</button>
        {open&&<ResponseDialog choice={choice} onClose={()=>setOpen(false)}/>}</>;
}
