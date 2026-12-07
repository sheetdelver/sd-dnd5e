'use client';
import {useContext,useEffect,useRef,useState} from 'react';
import {SDKContext} from '@sheet-delver/sdk/react';
import {playerMessage} from '../../preparationIssues';
import {useSheet} from './SheetContext';
import {healthRecoveryKey,rememberedHealthOperation} from './TemporaryHpControl';

// A reopened dialog waits for the original request, rather than querying a
// receipt before that request has reached the server. No mutation is replayed.
const active = new Map<string, Promise<void>>();
type Result = {actorId:string;operationId:string|null;phase:string;message?:string;actorIds?:string[];[key:string]:any};
const terminal = new Set(['confirmed','rejected-zero-write','partial','uncertain','no-cost','unavailable','unaffordable']);

/** One player action; persisted references and read-only reconciliation are internal. */
export function useCharacterOperation(endpoint:string,namespace:string,onConfirmed?:(result:Result)=>void,review?: (result:Result)=>boolean){
    const sdk=useContext(SDKContext),{actor,isOwner}=useSheet();
    const key=healthRecoveryKey(actor,sdk?.currentUser?.id)?.replace('dnd5e-temp-hp-v1',namespace)??null;
    const connected=!!key&&!!sdk?.isConnected&&isOwner;
    const [operation,setOperation]=useState(()=>rememberedHealthOperation(key));
    const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),[retryNeeded,setRetryNeeded]=useState(false);
    const [result,setResult]=useState<Result>();
    const initiated=useRef<string|null>(null);
    const latest=useRef({key,connected,epoch:0}),mounted=useRef(true),inFlight=useRef(false);
    const callback=useRef(onConfirmed),describe=useRef<(result:Result)=>string>(result=>String(result.message??'Completed.'));
    if(latest.current.key!==key||latest.current.connected!==connected)latest.current={key,connected,epoch:latest.current.epoch+1};
    const epoch=latest.current.epoch;
    callback.current=onConfirmed;
    useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
    useEffect(()=>{setOperation(rememberedHealthOperation(key));setMessage('');setRetryNeeded(false);setResult(undefined);},[key]);
    const current=()=>mounted.current&&latest.current.epoch===epoch&&latest.current.connected;

    async function refresh(result?:Result){
        const ids=new Set([actor!._id,...(Array.isArray(result?.actorIds)?result.actorIds.filter(id=>typeof id==='string'&&/^[\w-]{1,128}$/.test(id)):[])]);
        for(const id of ids){if(!current())return; sdk!.documents.invalidate('Actor',id);await sdk!.documents.refresh('Actor',id);}
    }
    function retire(id:string){
        if(localStorage.getItem(key!)===id)localStorage.removeItem(key!);
        if(current())setOperation(null);
    }
    async function receive(id:string,action:string,choices:Record<string,unknown>={}){
        const response=await sdk!.fetchWithAuth(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},
            body:JSON.stringify({...choices,action,actorId:actor!._id,...(action==='review'?{}:{operationId:id})})});
        const payload=await response.json().catch(()=>null);
        if(action==='status'&&response.status===404)return null;
        if(!response.ok||!payload?.operation)throw Error('Action response unavailable');
        const result=payload.operation as Result;
        if(result.actorId!==actor!._id||(action==='review'
            ?result.operationId!==null&&(typeof result.operationId!=='string'||!result.operationId.length)
            :result.operationId!==id))throw Error('Action identity changed');
        return result;
    }
    async function finish(id:string,result:Result|null){
        if(!current())return;
        if(result && !terminal.has(result.phase))throw Error('Action still in progress');
        // Partial/uncertain records stay fenced on the server. Retire only the
        // UI reference: a subsequent deliberate click is new intent, never replay.
        retire(id);
        setResult(result??undefined);
        setMessage(result?.phase==='confirmed'?describe.current(result)
            :result?.phase==='no-cost'?'No resource changes are needed.'
            :result?.phase==='unavailable'||result?.phase==='unaffordable'?'The required resources are unavailable. Nothing was spent.'
            :result?.phase==='rejected-zero-write'?String(playerMessage(result.message)??'Nothing changed. Please try again with your current character.')
            :'The action could not be fully confirmed. Your character is being refreshed; it has not been repeated.');
        let refreshed=true;
        try{await refresh(result??undefined);}catch{refreshed=false;if(current())setMessage(result?.phase==='confirmed'
            ?'Action completed, but the character could not refresh. Reopen the sheet to see the changes.'
            :'The action could not be confirmed and the character could not refresh. Reopen the sheet before trying again.');}
        // A result retained from an earlier dialog must not close or redirect a
        // newly opened form. Only this form's submitted action owns completion.
        if(refreshed&&current()&&initiated.current===id&&result&&['confirmed','no-cost'].includes(result.phase))callback.current?.(result);
        return result??undefined;
    }
    async function reconcile(id:string){
        // Bounded read-only polling; reconnect or Try again can resume it. Never
        // keep an endless timer or retry a mutation after an ambiguous response.
        for(let attempt=0;attempt<3&&current();attempt++){
            if(attempt)await new Promise(resolve=>setTimeout(resolve,750));
            if(!current())return;
            try{
                const result=await receive(id,'status');
                if(!current())return;
                if(!result||terminal.has(result.phase))return await finish(id,result);
            }catch{/* Retry only status, including non-JSON proxy failures. */}
        }
        if(current()){setRetryNeeded(true);setMessage('Unable to confirm this action yet. Reconnect or try again; the action will not be repeated.');}
    }
    async function perform(action:string,choices:Record<string,unknown>={},description?:(result:Result)=>string,commandId?:string){
        if(inFlight.current||!key||!connected)return;
        inFlight.current=true;setBusy(true);setRetryNeeded(false);setMessage('');setResult(undefined);
        let release:undefined|(()=>void),pending:Promise<void>|undefined;
        try{
            // Another mounted control can share this actor/command scope.
            const prior=active.get(key);
            if(prior)await prior;
            if(!current())return;
            let id=rememberedHealthOperation(key);
            const retained=!!id;
            if(prior||action==='status'||id){
                if(!id){setOperation(null);return;}
            }else{
                if(commandId!==undefined&&!/^[A-Za-z0-9_-]{1,128}$/.test(commandId))throw Error('Invalid action identity');
                id=commandId??Array.from(crypto.getRandomValues(new Uint32Array(4)),n=>n.toString(16).padStart(8,'0')).join('');
                localStorage.setItem(key,id);
                if(localStorage.getItem(key)!==id)throw Error('Unable to retain action');
            }
            pending=new Promise<void>(resolve=>{release=resolve;});active.set(key,pending);
            setOperation(id);
            if(description)describe.current=description;
            if(prior||action==='status'||retained)return await reconcile(id);
            initiated.current=id;
            if(review){
                // Review creates no game changes. Keep the server-issued identity
                // before execution, then use the same recovery path as direct actions.
                let prepared:Result|null;
                try{prepared=await receive(id,'review',choices);}
                catch{if(current()){retire(id);setMessage('Unable to prepare this action. Nothing was applied. Please try again.');}return;}
                if(!current())return;
                if(!prepared)throw Error('Action preparation unavailable');
                if(prepared.operationId){
                    localStorage.setItem(key,prepared.operationId);
                    if(localStorage.getItem(key)!==prepared.operationId)throw Error('Unable to retain action');
                    id=prepared.operationId;initiated.current=id;setOperation(id);
                }
                if(terminal.has(prepared.phase))return await finish(id,prepared);
                if(prepared.phase!=='reviewed'||!prepared.operationId)throw Error('Action preparation unavailable');
                if(!review(prepared)){
                    setResult(prepared);
                    // Retire the unused capability without making the player do it.
                    const retired=await receive(id,'status');
                    if(!current())return;
                    if(retired?.phase!=='rejected-zero-write')return await finish(id,retired);
                    retire(id);setMessage('The available choices have changed. Review them below before continuing.');
                    return prepared;
                }
                action='execute';choices={};
            }
            let result:Result|null;
            try{result=await receive(id,action,choices);}catch{return await reconcile(id);}
            if(!current())return;
            return result&&terminal.has(result.phase)?await finish(id,result):await reconcile(id);
        }catch{if(current()){setRetryNeeded(!!rememberedHealthOperation(key));setMessage('Unable to complete this action. Please try again.');}}
        finally{
            if(release){if(active.get(key)===pending)active.delete(key);release();}
            inFlight.current=false;
            if(mounted.current)setBusy(false);
        }
    }
    const checked=useRef<string|null>(null);
    useEffect(()=>{
        if(!connected){checked.current=null;return;}
        if(inFlight.current)return;
        const id=rememberedHealthOperation(key);
        if(!id||checked.current===`${key}:${id}`)return;
        checked.current=`${key}:${id}`;
        void perform('status');
    },[key,connected,busy]);
    const run=(action:string,choices:Record<string,unknown>={},description?:(result:Result)=>string,commandId?:string)=>perform(action,choices,description,commandId);
    return {operation,busy,blocked:busy||!!operation,message,result,retryNeeded,connected,run,retry:()=>perform('status')};
}
