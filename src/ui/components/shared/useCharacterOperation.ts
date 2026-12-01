'use client';
import {useContext,useEffect,useRef,useState} from 'react';
import {SDKContext} from '@sheet-delver/sdk/react';
import {useSheet} from './SheetContext';
import {healthRecoveryKey,rememberedHealthOperation} from './TemporaryHpControl';
/** A one-action command with a retained reference only for interrupted recovery. */
export function useCharacterOperation(endpoint:string,namespace:string){
    const sdk=useContext(SDKContext),{actor,isOwner}=useSheet();
    const key=healthRecoveryKey(actor,sdk?.currentUser?.id)?.replace('dnd5e-temp-hp-v1',namespace)??null;
    const [operation,setOperation]=useState(()=>rememberedHealthOperation(key)),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
    const inFlight=useRef(false),latest=useRef(key);latest.current=key;
    useEffect(()=>{setOperation(rememberedHealthOperation(key));setMessage('');},[key]);
    useEffect(()=>()=>{latest.current=null;},[]);
    const connected=!!key&&!!sdk?.isConnected&&isOwner;
    async function run(action:string,choices:Record<string,unknown>={},describe:(result:any)=>string=result=>String(result.message??'Completed.')){
        if(inFlight.current||!key||!connected||action!=='status'&&operation)return;
        inFlight.current=true;setBusy(true);setMessage('');
        try{
            const id=action==='status'?operation:Array.from(crypto.getRandomValues(new Uint32Array(4)),n=>n.toString(16).padStart(8,'0')).join('');if(!id)return;
            if(action!=='status'){localStorage.setItem(key,id);if(localStorage.getItem(key)!==id)throw Error('Unable to retain the operation reference');setOperation(id);}
            const response=await sdk!.fetchWithAuth(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...choices,action,actorId:actor!._id,operationId:id})});
            const payload=await response.json();if(!response.ok)throw Error(payload.error??'Operation unavailable');
            const result=payload.operation;if(result.operationId!==id||result.actorId!==actor!._id)throw Error('Operation identity changed');
            if(latest.current!==key)return;
            if(result.phase==='confirmed'||result.phase==='rejected-zero-write'){
                localStorage.removeItem(key);setOperation(null);
                setMessage(result.phase==='confirmed'?describe(result):String(result.message??'No changes applied; try again with current character data.'));
            }else setMessage(result.message??result.reason??'Check status before trying again.');
            const actors=new Set<string>([actor!._id,...(Array.isArray(result.actorIds)?result.actorIds.filter((id:unknown):id is string=>typeof id==='string'&&/^[\w-]{1,128}$/.test(id)):[])]);
            for(const id of actors){sdk!.documents.invalidate('Actor',id);await sdk!.documents.refresh('Actor',id);}
            return latest.current === key ? result : undefined;
        }catch(error){if(latest.current===key)setMessage(error instanceof Error?error.message:'Check operation status');}
        finally{inFlight.current=false;setBusy(false);}
    }
    function clear(){try{if(key)localStorage.removeItem(key);setOperation(null);setMessage('');}catch{setMessage('Unable to clear the operation reference');}}
    return {operation,busy,message,connected,run,clear};
}
