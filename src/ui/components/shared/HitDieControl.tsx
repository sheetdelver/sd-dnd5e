'use client';
import React,{useContext,useEffect,useRef,useState} from 'react';
import { SDKContext } from '@sheet-delver/sdk/react';
import { useSheet } from './SheetContext';
import { healthRecoveryKey,rememberedHealthOperation } from './TemporaryHpControl';
/** One click is one die. Only interrupted operations expose a status/recovery action. */
export default function HitDieControl({value}:{value:{classId:string;label:string;unavailable?:string}}){
    const sdk=useContext(SDKContext),{actor,isOwner}=useSheet();
    const key=healthRecoveryKey(actor,sdk?.currentUser?.id)?.replace('dnd5e-temp-hp-v1',`dnd5e-hit-die-v1:${value.classId}`)??null;
    const [operation,setOperation]=useState(()=>rememberedHealthOperation(key)),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
    const inFlight=useRef(false),latest=useRef(key);latest.current=key;
    useEffect(()=>{setOperation(rememberedHealthOperation(key));setMessage('');},[key]);
    useEffect(()=>()=>{latest.current=null;},[]);
    async function run(action:'spend'|'status'){
        if(inFlight.current||!key||!sdk?.isConnected||!isOwner||action==='spend'&&(operation||value.unavailable))return;
        inFlight.current=true;setBusy(true);setMessage('');
        try{
            // getRandomValues also works on local-network HTTP deployments.
            const id=action==='spend'?Array.from(crypto.getRandomValues(new Uint32Array(4)),n=>n.toString(16).padStart(8,'0')).join(''):operation;if(!id)return;
            if(action==='spend'){localStorage.setItem(key,id);if(localStorage.getItem(key)!==id)throw Error('Unable to retain the operation reference');setOperation(id);}
            const response=await sdk.fetchWithAuth('/api/modules/dnd5e/health/hit-die',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,actorId:actor!._id,operationId:id,...(action==='spend'?{classId:value.classId}:{})})});
            const payload=await response.json();if(!response.ok)throw Error(payload.error??'Hit-die operation unavailable');
            const result=payload.operation;if(result.operationId!==id||result.actorId!==actor!._id)throw Error('Operation identity changed');
            if(latest.current!==key)return;
            if(result.phase==='confirmed'||result.phase==='rejected-zero-write'){
                localStorage.removeItem(key);setOperation(null);
                setMessage(result.phase==='confirmed'?`Rolled ${result.total}; recovered ${result.healed} HP.`:'No die spent; try again with current character data.');
            }else setMessage(result.reason??'Check status before spending another die.');
            sdk.documents.invalidate('Actor',actor!._id);await sdk.documents.refresh('Actor',actor!._id);
        }catch(error){if(latest.current===key)setMessage(error instanceof Error?error.message:'Check hit-die status');}
        finally{inFlight.current=false;setBusy(false);}
    }
    return <span><button type="button" className="dnd-catalog-roll" title={operation?undefined:value.unavailable} disabled={busy||!key||!sdk?.isConnected||!isOwner||!operation&&!!value.unavailable} onClick={()=>void run(operation?'status':'spend')}>{busy?'Spending…':operation?'Check hit-die status':value.label}</button>
        {message&&<small role="status">{message}</small>}
        {operation&&!busy&&message&&<button type="button" onClick={()=>{if(key)localStorage.removeItem(key);setOperation(null);setMessage('');}}>I have checked the character</button>}
    </span>;
}
