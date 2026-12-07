'use client';
import React,{useContext,useEffect,useRef,useState} from 'react';
import {SDKContext} from '@sheet-delver/sdk/react';
import type {UseFollowThrough as UsePlan} from '../../../rules/activities/use-follow-through';
import {formulaRoll} from '../../../rules/activities/formulas';
import {rollFormula,selectedRollCheck} from '../../../rules/shared/rolls';
import {useSheet} from './SheetContext';
import {ActivityEffectControl} from './ActivityEffectControl';
import RollModal from '../modals/RollModal';

/** Inline continuation, not another resource dialog. An ambiguous roll is never
 * repeated automatically; closing this panel never refunds a completed use. */
export default function UseFollowThrough({operationId,plan,onClose}:{operationId:string;plan:UsePlan;onClose:()=>void}){
    const sdk=useContext(SDKContext),{actor}=useSheet();
    const [active,setActive]=useState<UsePlan['rolls'][number]>(),[states,setStates]=useState<Record<string,string>>({}),[message,setMessage]=useState('');
    const attempted=useRef(new Set<string>()),live=useRef(true);
    useEffect(()=>{live.current=true;return()=>{live.current=false;};},[]);
    const submit=async(options:Record<string,unknown>)=>{
        if(!active||attempted.current.has(active.choiceGroup??active.key)||!sdk?.isConnected)return;
        const key=active.key,stateKey=active.choiceGroup??key;attempted.current.add(stateKey);setStates(rows=>({...rows,[key]:'Sending…'}));
        try{
            const response=await sdk.fetchWithAuth('/api/modules/dnd5e/consumption',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'roll-follow-through',actorId:actor!._id,operationId,key,...(active.repeatable?{invocationId:Array.from(crypto.getRandomValues(new Uint8Array(16)),byte=>byte.toString(16).padStart(2,'0')).join('')}:{}),options:{...options,...active.options}})});
            const data=await response.json();
            if(!response.ok||data.operation?.actorId!==actor!._id||data.operation?.phase!=='confirmed')throw Error('The roll could not be confirmed. It has not been repeated.');
            if(live.current){
                if(active.repeatable){attempted.current.delete(stateKey);setStates(rows=>{const next={...rows};delete next[key];return next;});}
                else setStates(rows=>({...rows,[key]:'Rolled'}));
            }
        }catch{
            if(live.current){setStates(rows=>({...rows,[key]:'Unconfirmed'}));setMessage('The roll could not be confirmed. It has not been repeated; any completed resource spending remains.');}
        }
    };
    const descriptor=active?.roll??active?.formula;
    const fields=descriptor?[...(descriptor.choices?[{...descriptor.choices,options:descriptor.choices.options.map(row=>({value:row.value,label:row.label}))}]:[]),...(descriptor.contexts?.fields??[])].filter(field=>!Object.hasOwn(active!.options,field.key)):[];
    return <section className="block-card dnd-use-follow-through" aria-label="Current activity">
        <h3 className="block-heading">{plan.label}{plan.level?` · Level ${plan.level}`:''}</h3>
        {plan.rolls.length>1&&<p>{plan.rolls.some(row=>row.choiceGroup)?'Choose one damage option.':'Choose a roll.'}</p>}
        {plan.condition&&<p>{plan.condition}</p>}
        {plan.notice&&<p>{plan.notice}</p>}
        <div className="dnd-inspector-controls">{plan.rolls.map(row=><button className="dnd-catalog-roll" type="button" key={row.key} disabled={attempted.current.has(row.choiceGroup??row.key)||!sdk?.isConnected} onClick={()=>setActive(row)}>{states[row.key]??`Roll ${row.label}`}</button>)}<button className="dnd-catalog-roll" type="button" onClick={onClose}>Done</button></div>
        {plan.application&&<ActivityEffectControl choice={plan.application} paidUse={operationId}/>}
        {message&&<p role="alert">{message}</p>}
        {active&&<RollModal manualAvailable={false} label={plan.label} rollType={active.roll?'catalog-check':'catalog-formula'} rollKey={active.key}
            subtitle={active.label} configFields={[...fields,...(active.formula&&Object.hasOwn(active.formula,'critical')?[{key:'damageMode',label:'Damage',initialValue:'normal',options:[{value:'normal',label:'Normal'},{value:'critical',label:'Critical hit'}]}]:[])]}
            preparedDefaultMode={active.roll?.check.sourceMode}
            resolveCheck={options=>active.roll?selectedRollCheck(active.roll,{...options,...active.options}):{fixed:true}}
            resolveFormula={options=>active.roll?rollFormula(active.roll,{...options,...active.options}):formulaRoll(active.formula!,{...options,...active.options})}
            onConfirm={submit} onClose={()=>setActive(undefined)}/>}
    </section>;
}
