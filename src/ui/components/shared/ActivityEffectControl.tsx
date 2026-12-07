'use client';
import {preferredProfileId} from '../../../rules/shared/presentation';
import {playerMessage} from '../../preparationIssues';
import React,{useContext,useEffect,useState} from 'react';
import {SDKContext} from '@sheet-delver/sdk/react';
import type {ConsumptionPlan,EffectUseChoices} from '../../../rules/activities/consumption';
import type {RuleConsumption} from '../../../rules/model';
import type {RuleResponse} from '../../../rules/model';
import type {ActivityEffectChoice} from '../../../rules/activities/effect-application';
import {useSheet} from './SheetContext';
import {useCharacterOperation} from './useCharacterOperation';
import CharacterOperationFeedback from './CharacterOperationFeedback';
import BaseModal from './BaseModal';
export const PaidActivityContext=React.createContext<{operationId:string;application?:RuleResponse}|undefined>(undefined);
export function EffectDialog({choice,onClose,paidUse}:{choice:RuleResponse;onClose:()=>void;paidUse?:string}){
    const sdk=useContext(SDKContext),{actor}=useSheet(),command=useCharacterOperation('/api/modules/dnd5e/activity/effects','dnd5e-activity-effects-v1');
    const [targets,setTargets]=useState<{id:string;name:string}[]>([]),[targetId,setTarget]=useState(''),[level,setLevel]=useState(''),[profileId,setProfile]=useState('');
    const [use,setUse]=useState<EffectUseChoices>({slot:'',castLevel:'',scaling:'',cause:'',weaponChoice:''});
    const useKey=JSON.stringify(use);
    const [preview,setPreview]=useState<{choice:ActivityEffectChoice;token:string;payment?:ConsumptionPlan;resources?:RuleConsumption;use?:EffectUseChoices;commandIds?:Record<string,string>}|null>(null),[loading,setLoading]=useState(false),[error,setError]=useState(''),[refresh,setRefresh]=useState(0);
    useEffect(()=>{
        let valid=true;setTargets([]);setTarget('');setPreview(null);
        if(!command.connected)return;
        setLoading(true);setError('');
        void sdk!.fetchWithAuth('/api/modules/dnd5e/inventory/recipients').then(async response=>{
            const payload=await response.json();if(!response.ok)throw Error(payload.error??'Characters unavailable');
            if(valid){setTargets(payload.actors??[]);setTarget((payload.actors??[]).some((row:{id:string})=>row.id===actor?._id)?String(actor?._id):'');}
        }).catch(cause=>{if(valid)setError(cause instanceof Error?cause.message:'Characters unavailable');}).finally(()=>{if(valid)setLoading(false);});
        return ()=>{valid=false;};
    },[sdk,sdk?.currentUser?.id,command.connected,actor?._id,refresh]);
    useEffect(()=>{
        let valid=true;setPreview(null);
        if(!command.connected||!targetId)return;
        setLoading(true);setError('');
        void sdk!.fetchWithAuth('/api/modules/dnd5e/activity/effects',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'preview',actorId:actor!._id,itemId:choice.itemId,activityId:choice.activityId,targetId,level,...(paidUse?{paidUse}:{use})})}).then(async response=>{
            const payload=await response.json();if(!response.ok)throw Error(payload.error??'Effect preview unavailable');
            if(valid){setPreview(payload.preview);setProfile(current=>payload.preview.choice.profiles.some((row:{id:string;unavailable?:string})=>row.id===current&&!row.unavailable)?current:preferredProfileId(payload.preview.choice.profiles));}
        }).catch(cause=>{if(valid)setError(cause instanceof Error?cause.message:'Effect preview unavailable');}).finally(()=>{if(valid)setLoading(false);});
        return ()=>{valid=false;};
    },[sdk,sdk?.currentUser?.id,command.connected,actor,choice.itemId,choice.activityId,targetId,level,useKey,paidUse,refresh]);
    const profile=preview?.choice.profiles.find(row=>row.id===profileId),blocked=preview?.choice.unavailable??profile?.unavailable;
    const resources=preview?.resources,method=resources?.causes?.find(row=>row.value===use.cause),levels=method?.value?method.castLevels:resources?.castLevels,amount=method?.value?method.scaling:resources?.scaling;
    const choose=(patch:Partial<EffectUseChoices>)=>{setPreview(null);setUse(current=>({...current,...patch}));};
    return <BaseModal open title="Apply activity effect" onClose={onClose} maxWidth={580}><div className="dnd5e-recovery-review">
        <p>{choice.label}</p><p>{paidUse?'Choose a character you own. Casting costs are already paid.':'Choose a character you own. Listed costs are paid once when you apply the effect.'}</p>
        {<>
            <label>Character <select value={targetId} disabled={!command.connected||command.blocked} onChange={event=>{setPreview(null);setTarget(event.target.value);}}><option value="">Choose character</option>{targets.map(target=><option key={target.id} value={target.id}>{target.name}</option>)}</select></label>
            {!!preview&&!paidUse&&!resources&&preview.choice.levels.length>1&&<label>Casting level <select value={level||preview.choice.selectedLevel} disabled={command.blocked||loading} onChange={event=>{setPreview(null);setLevel(event.target.value);}}>{preview.choice.levels.map(row=><option key={row.value} value={row.value}>{row.label}</option>)}</select></label>}
            {resources?.causes&&<label>Casting method <select value={use.cause} disabled={command.blocked||loading} onChange={event=>choose({cause:event.target.value,castLevel:'',scaling:''})}>{resources.causes.map(row=><option key={row.value} value={row.value}>{row.label}</option>)}</select></label>}
            {resources?.requiresSlot&&<label>Spell slot <select value={use.slot||preview?.use?.slot} disabled={command.blocked||loading} onChange={event=>choose({slot:event.target.value})}>{resources.slots.map(row=><option key={row.value} value={row.value}>{row.label}</option>)}</select></label>}
            {!!levels?.length&&<label>Cast level <select value={use.castLevel||preview?.use?.castLevel} disabled={command.blocked||loading} onChange={event=>choose({castLevel:event.target.value})}>{levels.map(row=><option key={row.value} value={row.value}>{row.label}</option>)}</select></label>}
            {!!amount?.values.length&&<label>Amount <select value={use.scaling||preview?.payment?.scaling} disabled={command.blocked||loading} onChange={event=>choose({scaling:event.target.value})}>{amount.values.map(value=><option key={value} value={value}>{value}</option>)}</select></label>}
            {resources?.weaponChoices&&<label>Weapon setup <select value={use.weaponChoice||preview?.use?.weaponChoice} disabled={command.blocked||loading} onChange={event=>choose({weaponChoice:event.target.value})}>{resources.weaponChoices.map(row=><option key={row.value} value={row.value}>{row.label}</option>)}</select></label>}
            {preview?.payment&&!!(preview.payment.changes.length||preview.payment.deletions?.length||preview.payment.rolls.length)&&<section><h3>Cost</h3><ul>{preview.payment.changes.map((row,index)=><li key={index}>{row.label}: {String(row.before??'—')} → {row.after}</li>)}{preview.payment.deletions?.map(row=><li key={row.itemId}>{row.label}</li>)}{preview.payment.rolls.map(row=><li key={row.key}>{row.label}: {row.formula}</li>)}</ul></section>}
            {preview&&<label>Effect <select value={profileId} disabled={command.blocked||loading} onChange={event=>setProfile(event.target.value)}><option value="">Choose effect</option>{preview.choice.profiles.map(row=><option key={row.id} value={row.id}>{row.label}{row.unavailable?' (unavailable)':''}</option>)}</select></label>}
            {!!profile?.changes.length&&<ul>{profile.changes.map((change,index)=><li key={index}>{change}</li>)}</ul>}
            {profile?.existingId&&<p>This effect is already on the character. Applying it re-enables its existing changes.</p>}
            {preview&&!preview.choice.profiles.length&&<p>No effect profiles are available for these choices.</p>}
            {blocked&&<p role="alert">{playerMessage(blocked)}</p>}
            {error&&<button type="button" disabled={!command.connected||command.blocked||loading} onClick={()=>setRefresh(value=>value+1)}>Try again</button>}
            <button type="button" disabled={!preview||!profile||!!blocked||loading||command.blocked||!command.connected} onClick={()=>void command.run('apply',{itemId:choice.itemId,activityId:choice.activityId,targetId,level,...(paidUse?{paidUse}:{use}),profileId,token:preview!.token},undefined,preview?.commandIds?.[profileId])}>{command.busy?'Applying…':profile?.existingId?'Re-enable effect':'Apply effect'}</button>
        </>}
        {loading&&<p role="status">Preparing effect…</p>}{error&&<p role="alert">{playerMessage(error)}</p>}
        <CharacterOperationFeedback command={command}/>
    </div></BaseModal>;
}
export function ActivityEffectControl({choice,paidUse}:{choice:RuleResponse;paidUse?:string}){
    const sdk=useContext(SDKContext),current=useContext(PaidActivityContext),{actor,isOwner}=useSheet(),[open,setOpen]=useState(false);
    paidUse??=current?.application?.itemId===choice.itemId&&current.application.activityId===choice.activityId?current.operationId:undefined;
    useEffect(()=>{setOpen(false);},[actor?._id,sdk?.currentUser?.id,sdk?.isConnected]);
    return <><button type="button" className="dnd-catalog-roll" disabled={!isOwner||!sdk?.isConnected} onClick={()=>setOpen(true)}>Apply effect</button>{open&&<EffectDialog choice={choice} paidUse={paidUse} onClose={()=>setOpen(false)}/>}</>;
}
