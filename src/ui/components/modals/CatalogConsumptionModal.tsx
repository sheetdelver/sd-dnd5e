'use client';
import React,{useContext,useEffect,useRef,useState} from 'react';
import {SDKContext} from '@sheet-delver/sdk/react';
import type {RuleConsumption} from '../../../rules/model';
import type {ConsumptionPlan} from '../../../rules/activities/consumption';
import {simpleSlotCast,simpleLimitedUse,simpleSpellConsumption,additionalDamageUse} from '../../../rules/shared/quick-cast';
import BaseModal from '../shared/BaseModal';
import {formulaRoll} from '../../../rules/activities/formulas';
import {submitUseRoll} from '../shared/activityRollRequest';
import {useSheet} from '../shared/SheetContext';
import {useCharacterOperation} from '../shared/useCharacterOperation';
import CharacterOperationFeedback from '../shared/CharacterOperationFeedback';

const signature=(plan:ConsumptionPlan)=>JSON.stringify({changes:plan.changes,deletions:plan.deletions??[],rolls:plan.rolls,issues:plan.issues,
    slot:plan.slot,weaponChoice:plan.weaponChoice,castLevel:plan.castLevel,scaling:plan.scaling,cause:plan.cause,followThrough:plan.followThrough},
    (_key,value)=>value&&typeof value==='object'&&!Array.isArray(value)?Object.fromEntries(Object.keys(value).sort().map(key=>[key,value[key]])):value);

export default function CatalogConsumptionModal({value,onClose,quickCast=false,onUsed}:{onUsed?:(operationId:string,plan:NonNullable<ConsumptionPlan['followThrough']>)=>void;value:RuleConsumption;onClose:(message?:string)=>void;quickCast?:boolean}){
    const sdk=useContext(SDKContext),{actor}=useSheet();
    const [slot,setSlot]=useState(value.defaultSlot),[weaponChoice,setWeaponChoice]=useState(value.defaultWeaponChoice??'');
    const [scaling,setScaling]=useState(String(value.scaling?.initialValue??value.scaling?.values[0]??'')),[cause,setCause]=useState('');
    const [castLevel,setCastLevel]=useState(value.defaultCastLevel??'');
    const selectedCause=cause?value.causes?.find(option=>option.value===cause):undefined,fixedCause=selectedCause?.fixed===true;
    const castLevels=selectedCause?selectedCause.castLevels:value.castLevels,amountOptions=selectedCause?selectedCause.scaling:value.scaling;
    const choices={itemId:value.itemId,activityId:value.activityId,slot,...(value.weaponChoices?{weaponChoice}:{}),
        ...(castLevels||value.castLevels?{castLevel}:{}),...(amountOptions||value.scaling?{scaling}:{}),...(value.causes?{cause}:{})};
    const choicesKey=JSON.stringify(choices);
    const [loaded,setLoaded]=useState<{key:string;preview:ConsumptionPlan}>(),[loading,setLoading]=useState(false),[error,setError]=useState(''),[retry,setRetry]=useState(0);
    const [manual,setManual]=useState(!quickCast),started=useRef(false);
    const preview=loaded?.key===choicesKey?loaded.preview:undefined;
    const damage=additionalDamageUse(preview),[damageKey,setDamageKey]=useState(''),[critical,setCritical]=useState(false);
    const selectedDamage=damage?.find(row=>row.key===damageKey)??damage?.[0];
    const [rolling,setRolling]=useState(false),[rollError,setRollError]=useState('');
    const pendingDamage=useRef<{key:string;options:Record<string,unknown>}|undefined>(undefined);
    const live=useRef(true),sent=useRef(false);
    useEffect(()=>{live.current=true;return()=>{live.current=false;};},[]);
    const command=useCharacterOperation('/api/modules/dnd5e/consumption','dnd5e-consumption-v1',result=>{
        const plan=result.preview as ConsumptionPlan;
        if(result.phase==='confirmed'&&pendingDamage.current){
            if(sent.current)return;
            sent.current=true;setRolling(true);
            const selected=additionalDamageUse(plan)?.find(row=>row.key===pendingDamage.current!.key);
            void (async()=>{
                try{
                    if(!selected||!sdk?.isConnected)throw Error('Damage unavailable');
                    await submitUseRoll((url,init)=>sdk.fetchWithAuth(url,init),actor!._id,result.operationId!,selected,pendingDamage.current!.options);
                    if(live.current)onClose(`${plan.followThrough!.label}: damage rolled.`);
                }catch{if(live.current)setRollError('Resources spent, but damage could not be confirmed. Check chat before rolling damage again.');}
                finally{if(live.current)setRolling(false);}
            })();
            return;
        }
        if(result.phase==='confirmed'&&typeof result.operationId==='string'&&plan.followThrough)onUsed?.(result.operationId,plan.followThrough);
        onClose(result.phase==='no-cost'?'No resource changes needed.':`${plan.label}: ${simpleSlotCast(plan)?'slot spent':simpleLimitedUse(plan)?'use spent':'resources updated'}.`);
    },result=>manual?!!preview&&signature(result.preview)===signature(preview):!additionalDamageUse(result.preview)&&simpleSpellConsumption(result.preview));
    useEffect(()=>{
        if(!quickCast||started.current||!command.connected)return;
        started.current=true;void command.run('use',choices).then(result=>{
            if(result?.phase==='reviewed'){setLoaded({key:choicesKey,preview:result.preview});setManual(true);}
        });
    },[quickCast,command.connected]);
    useEffect(()=>{
        if(quickCast&&command.result?.preview&&!['confirmed','no-cost'].includes(command.result.phase)){
            setLoaded({key:choicesKey,preview:command.result.preview});setManual(true);
        }
    },[command.result,quickCast]);
    useEffect(()=>{
        if(quickCast&&!command.blocked&&command.message)setManual(true);
    },[quickCast,command.blocked,command.message]);
    useEffect(()=>{
        if(!manual||!command.connected||command.blocked||sent.current)return;
        let active=true;setLoading(true);setError('');
        void sdk!.fetchWithAuth('/api/modules/dnd5e/consumption',{method:'POST',headers:{'Content-Type':'application/json'},
            body:JSON.stringify({action:'preview',actorId:actor!._id,...choices})}).then(async response=>{
            const payload=await response.json().catch(()=>null);
            if(!response.ok||payload?.operation?.actorId!==actor!._id||!payload.operation.preview)throw Error('Unable to load resource costs.');
            if(active)setLoaded({key:choicesKey,preview:payload.operation.preview});
        }).catch(()=>{if(active)setError('Unable to load resource costs.');}).finally(()=>{if(active)setLoading(false);});
        return()=>{active=false;};
    },[sdk,actor,command.connected,command.blocked,manual,choicesKey,retry]);
    const start=async()=>{
        if(selectedDamage){
            let rollMode='publicroll';
            try{const saved=localStorage.getItem('sheetdelver_roll_mode');if(saved&&['publicroll','gmroll','blindroll','selfroll'].includes(saved))rollMode=saved;}catch{/* Use public visibility when no preference is available. */}
            pendingDamage.current={key:selectedDamage.key,options:{rollMode,...(Object.hasOwn(selectedDamage.formula!,'critical')?{damageMode:critical?'critical':'normal'}:{})}};
        }else pendingDamage.current=undefined;
        const result=await command.run('use',choices);
        if(result?.preview)setLoaded({key:choicesKey,preview:result.preview});
    };
    const label=value.quick?.label??(value.requiresSlot?'Cast':'Use');
    // Ordinary shortcuts keep progress in their row, including lost-reply checks.
    if(quickCast&&!manual&&(command.busy||!command.retryNeeded&&!command.message))return null;
    const locked=command.blocked||rolling||sent.current||!!pendingDamage.current&&command.result?.phase==='confirmed'||!command.connected;
    return <BaseModal open onClose={()=>onClose()} title={damage?preview!.followThrough!.label:`${label} ${value.label.split(' · ')[0]}`} maxWidth={600}><div className="dnd5e-recovery-review">
        {damage?<p>Add damage to an attack that hit.</p>:preview&&<p>Choose how to use this activity. Attack rolls and target effects are separate actions.</p>}
        {value.causes&&<label>Casting method <select aria-label="Casting method" value={cause} disabled={locked} onChange={event=>{
            const selected=event.target.value?value.causes?.find(row=>row.value===event.target.value):undefined;
            setCause(event.target.value);setCastLevel(selected?selected.defaultCastLevel??'':value.defaultCastLevel??'');
            setScaling(String((selected?selected.scaling:value.scaling)?.initialValue??(selected?selected.scaling:value.scaling)?.values[0]??''));
        }}>{value.causes.map(option=><option key={option.value} value={option.value}>{option.label}</option>)}</select></label>}
        {amountOptions&&!fixedCause&&<label>Amount <select aria-label="Amount" value={scaling} disabled={locked} onChange={event=>setScaling(event.target.value)}>
            {amountOptions.values.map(amount=><option key={amount} value={String(amount)}>{amount}</option>)}
        </select>{amountOptions.note&&<span>{amountOptions.note}</span>}</label>}
        {castLevels&&!fixedCause&&<label>Cast level <select aria-label="Cast level" value={castLevel} disabled={locked} onChange={event=>setCastLevel(event.target.value)}>
            {castLevels.map(option=><option key={option.value} value={option.value}>{option.label}</option>)}
        </select></label>}
        {value.requiresSlot&&<label>Spell slot <select aria-label="Spell slot" value={slot} disabled={locked} onChange={event=>setSlot(event.target.value)}>
            {!value.slots.length&&<option value="">No suitable slot pool</option>}{value.slots.map(option=><option key={option.value} value={option.value}>{option.label}</option>)}
        </select></label>}
        {value.weaponChoices&&<label>Weapon setup <select aria-label="Weapon setup" value={weaponChoice} disabled={locked} onChange={event=>setWeaponChoice(event.target.value)}>
            {value.weaponChoices.map(option=><option key={option.value} value={option.value}>{option.label}</option>)}
        </select></label>}
        {preview&&(!damage||!simpleSpellConsumption(preview))&&<section><h3>Resource costs</h3>
            <ul>{preview.changes.map((change,index)=><li key={index}>{change.label}: {String(change.before??'—')} → {change.after}</li>)}
                {preview.deletions?.map(row=><li key={row.itemId}>{row.label} will be removed from inventory.</li>)}
                {preview.rolls?.map(roll=><li key={roll.key}>{roll.label}: {roll.formula}{roll.total===undefined?'':` = ${roll.total}`}</li>)}
            </ul>
            {!!preview.rolls?.length&&<p>Random costs are rolled once. Resources are spent only if you can afford the result.</p>}
            {!preview.changes.length&&!preview.deletions?.length&&!preview.rolls?.length&&!preview.issues.length&&<p>No resource changes needed.</p>}
            {!!preview.issues.length&&<p role="alert">This activity’s resource requirements are unavailable for the current choices.</p>}
        </section>}
        {damage&&<>
            {!value.requiresSlot&&simpleLimitedUse(preview!)&&<p>Uses one available use.</p>}
            <label>Damage <select aria-label="Damage option" value={selectedDamage!.key} disabled={locked||loading} onChange={event=>setDamageKey(event.target.value)}>
                {damage.map(row=><option key={row.key} value={row.key}>{row.label}</option>)}
            </select></label>
            {Object.hasOwn(selectedDamage!.formula!,'critical')&&<label><input type="checkbox" checked={critical} disabled={locked||loading} onChange={event=>setCritical(event.target.checked)}/> Critical hit</label>}
            <p aria-label="Damage formula">{formulaRoll(selectedDamage!.formula!,{...selectedDamage!.options,...(Object.hasOwn(selectedDamage!.formula!,'critical')?{damageMode:critical?'critical':'normal'}:{})})}</p>
        </>}
        {loading&&<p role="status">Loading costs…</p>}
        {error&&<p role="alert">{error} <button type="button" disabled={locked} onClick={()=>setRetry(n=>n+1)}>Try again</button></p>}
        {rollError?<p role="alert">{rollError}</p>:rolling?<p role="status">Rolling damage…</p>:(!damage||command.busy||command.result?.phase!=='reviewed')&&<CharacterOperationFeedback command={command}/>}
        <div className="dnd-list-actions"><button type="button" disabled={locked||loading||!!error||!preview||!!preview.issues.length} onClick={()=>void start()}>{command.busy||rolling?'Working…':damage?'Use and roll damage':label}</button>
            <button type="button" onClick={()=>onClose()}>{sent.current?'Done':'Cancel'}</button></div>
    </div></BaseModal>;
}
