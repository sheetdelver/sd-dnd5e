'use client';
import React,{useContext,useEffect,useRef,useState} from 'react';
import {SDKContext} from '@sheet-delver/sdk/react';
import type {UseFollowThrough as UsePlan} from '../../../rules/activities/use-follow-through';
import {formulaRoll} from '../../../rules/activities/formulas';
import {rollFormula,selectedRollCheck} from '../../../rules/shared/rolls';
import {useSheet} from './SheetContext';
import {ActivityEffectControl} from './ActivityEffectControl';
import RollModal from '../modals/RollModal';
import {submitUseRoll} from './activityRollRequest';
import {additionalDamageUse} from '../../../rules/shared/quick-cast';

/** Inline continuation, not another resource dialog. An ambiguous roll is never
 * repeated automatically; closing this panel never refunds a completed use. */
export default function UseFollowThrough({operationId,plan,onClose}:{operationId:string;plan:UsePlan;onClose:()=>void}){
    const sdk=useContext(SDKContext),{actor}=useSheet();
    const [active,setActive]=useState<UsePlan['rolls'][number]>(),[states,setStates]=useState<Record<string,string>>({}),[message,setMessage]=useState('');
    const attempted=useRef(new Set<string>()),live=useRef(true);
    useEffect(()=>{live.current=true;return()=>{live.current=false;};},[]);
    const [critical,setCritical]=useState(false);
    const compact=!!additionalDamageUse({followThrough:plan});
    const submit=async(options:Record<string,unknown>,selected=active)=>{
        if(!selected||attempted.current.has(selected.choiceGroup??selected.key)||!sdk?.isConnected)return;
        const key=selected.key,stateKey=selected.choiceGroup??key;attempted.current.add(stateKey);setStates(rows=>({...rows,[key]:'Sending…'}));
        try{
            await submitUseRoll((url,init)=>sdk.fetchWithAuth(url,init),actor!._id,operationId,selected,options);
            if(live.current){
                if(selected.repeatable){attempted.current.delete(stateKey);setStates(rows=>{const next={...rows};delete next[key];return next;});}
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
        {!compact&&plan.rolls.length>1&&<p>{plan.rolls.some(row=>row.choiceGroup)?'Choose one damage option.':'Choose a roll.'}</p>}
        {!compact&&plan.condition&&<p>{plan.condition}</p>}
        {!compact&&plan.notice&&<p>{plan.notice}</p>}
        {compact&&<label><input type="checkbox" checked={critical} disabled={attempted.current.size>0} onChange={event=>setCritical(event.target.checked)}/> Critical hit</label>}
        <div className="dnd-inspector-controls">{plan.rolls.map(row=><button className="dnd-catalog-roll" type="button" key={row.key} disabled={attempted.current.has(row.choiceGroup??row.key)||!sdk?.isConnected} onClick={()=>{
            if(!compact){setActive(row);return;}
            let rollMode='publicroll';
            try{const mode=localStorage.getItem('sheetdelver_roll_mode');if(mode&&['publicroll','gmroll','blindroll','selfroll'].includes(mode))rollMode=mode;}catch{/* Use the default audience. */}
            void submit({rollMode,...(Object.hasOwn(row.formula!,'critical')?{damageMode:critical?'critical':'normal'}:{})},row);
        }}>{states[row.key]??`Roll ${row.label}`}</button>)}<button className="dnd-catalog-roll" type="button" onClick={onClose}>Done</button></div>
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
