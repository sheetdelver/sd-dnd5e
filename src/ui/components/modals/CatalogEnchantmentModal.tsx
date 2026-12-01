'use client';
import React, {useContext,useEffect,useRef,useState} from 'react';
import {SDKContext} from '@sheet-delver/sdk/react';
import {useSheet} from '../shared/SheetContext';
import type {EnchantmentChoice} from '../../../rules/activities/enchantment';
import BaseModal from '../shared/BaseModal';
import {useCharacterOperation} from '../shared/useCharacterOperation';

export default function CatalogEnchantmentModal({choice:initialChoice, onClose}: {choice: EnchantmentChoice; onClose: () => void}) {
    const sdk=useContext(SDKContext),{actor}=useSheet();
    const [choice,setChoice]=useState(initialChoice),[previewing,setPreviewing]=useState(false),[previewError,setPreviewError]=useState('');
    const previewId=useRef(0);
    const command = useCharacterOperation('/api/modules/dnd5e/enchantment', 'dnd5e-enchantment-v1');
    const [profileId, setProfileId] = useState(choice.profiles.find(profile => !profile.unavailable)?.id ?? '');
    const [targetId, setTargetId] = useState(choice.targets.find(target => target.applied.length || !target.unavailable)?.id ?? '');
    useEffect(()=>{
        previewId.current++;setChoice(initialChoice);setPreviewing(false);setPreviewError('');
        setProfileId(initialChoice.profiles.find(profile=>!profile.unavailable)?.id??'');
        setTargetId(initialChoice.targets.find(target=>target.applied.length||!target.unavailable)?.id??'');
        if(initialChoice.sourcePreview&&sdk?.isConnected&&actor)void changeLevel(initialChoice.selectedLevel??'',initialChoice);
        return ()=>{previewId.current++;};
    },[initialChoice,actor,sdk?.currentUser?.id,sdk?.isConnected]);
    async function changeLevel(level:string,base=choice){
        if(command.busy||command.operation||!command.connected||!sdk||!actor)return;
        const request=++previewId.current;setPreviewing(true);setPreviewError('');
        try{
            const response=await sdk.fetchWithAuth('/api/modules/dnd5e/enchantment',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'preview',actorId:actor._id,itemId:base.itemId,activityId:base.activityId,level})});
            const payload=await response.json();if(!response.ok)throw Error(payload.error??'Enchantment preview unavailable');
            const next=payload.choice as EnchantmentChoice;
            if(next?.itemId!==base.itemId||next?.activityId!==base.activityId||(next?.selectedLevel??'')!==level||!Array.isArray(next.targets)||!Array.isArray(next.profiles))throw Error('Enchantment preview changed; refresh the character.');
            if(request!==previewId.current)return;
            setChoice(next);setProfileId(current=>next.profiles.some(profile=>profile.id===current&&!profile.unavailable)?current:next.profiles.find(profile=>!profile.unavailable)?.id??'');
        }catch(error){if(request===previewId.current)setPreviewError(error instanceof Error?error.message:'Enchantment preview unavailable');}
        finally{if(request===previewId.current)setPreviewing(false);}
    }
    const target = choice.targets.find(target => target.id === targetId), profile = choice.profiles.find(profile => profile.id === profileId);
    const application = target?.profiles?.find(profile => profile.id === profileId);
    const blocked = choice.unavailable ?? target?.unavailable ?? profile?.unavailable ?? application?.unavailable;
    const changes = application?.changes ?? profile?.changes ?? [];
    const run = (action: 'apply' | 'remove', selectedProfile = profileId) => command.run(action, {itemId: choice.itemId, activityId: choice.activityId, targetId, profileId: selectedProfile,...(action==='apply'&&choice.selectedLevel?{level:choice.selectedLevel}:{}),...(action==='apply'&&choice.sourceToken?{sourceToken:choice.sourceToken}:{})});
    return <BaseModal open title="Item enchantment" onClose={onClose} maxWidth={580}><div className="dnd5e-recovery-review">
        <p><strong>{choice.label}</strong> · Apply or remove a permanent enchantment on an owned item or spell. Spend any required resources separately.</p>
        {!command.operation && <>
            {choice.levels&&<label>Casting level <select value={choice.selectedLevel} disabled={previewing||command.busy||!command.connected} onChange={event=>void changeLevel(event.target.value)}>{choice.levels.map(level=><option key={level.value} value={level.value}>{level.label}</option>)}</select></label>}
            {previewing&&<p role="status">Updating enchantment preview…</p>}
            {previewError&&<p role="alert">{previewError}</p>}
            {choice.sourcePreview&&<button type="button" disabled={previewing||command.busy||!command.connected} onClick={()=>void changeLevel(choice.selectedLevel??'')}>Refresh linked profiles</button>}
            <label>Item or spell <select value={targetId} onChange={event => setTargetId(event.target.value)}><option value="">Choose item or spell</option>{choice.targets.map(target => <option key={target.id} value={target.id}>{target.label}</option>)}</select></label>
            {target?.applied.map(effect => <div key={effect.id}><p>{effect.label} is applied.</p>{effect.unavailable && <p>{effect.unavailable}</p>}
                {effect.removalSummary && <p>{effect.removalSummary}</p>}
                <button type="button" disabled={previewing || !!previewError || command.busy || !command.connected || !!effect.unavailable} onClick={() => void run('remove', effect.profileId)}>Remove {effect.label}</button></div>)}
            {!target?.applied.length && <>
                <label>Enchantment <select value={profileId} onChange={event => setProfileId(event.target.value)}><option value="">Choose enchantment</option>{choice.profiles.map(profile => <option key={profile.id} value={profile.id}>{profile.label}</option>)}</select></label>
                {changes.length ? <ul>{changes.map((change, index) => <li key={index}>{change}</li>)}</ul> : null}
                {blocked && <p role="alert">{blocked}</p>}
                {!choice.profiles.length && <p>No enchantment profiles are available at the selected level.</p>}
                <button type="button" disabled={previewing || !!previewError || command.busy || !command.connected || !!blocked || !!choice.sourcePreview&&!choice.sourceToken || !target || !profile} onClick={() => void run('apply')}>Apply enchantment</button>
            </>}
        </>}
        {command.operation && <button type="button" disabled={previewing || !!previewError || command.busy || !command.connected} onClick={() => void command.run('status')}>Check enchantment status</button>}
        {command.message && <p role="status">{command.message}</p>}
        {command.operation && !command.busy && command.message && <button type="button" onClick={onClose}>Close</button>}
    </div></BaseModal>;
}
