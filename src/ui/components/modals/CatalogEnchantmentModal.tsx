'use client';
import ApplicationCostControls,{emptyApplicationUse,type ApplicationCostPreview} from '../shared/ApplicationCostControls';
import type {EffectUseChoices} from '../../../rules/activities/consumption';
import {preferredProfileId} from '../../../rules/shared/presentation';
import {playerMessage} from '../../preparationIssues';
import React, {useContext,useEffect,useRef,useState} from 'react';
import {SDKContext} from '@sheet-delver/sdk/react';
import {useSheet} from '../shared/SheetContext';
import {enchantmentTargetChoices,type EnchantmentChoice} from '../../../rules/activities/enchantment';
import CharacterOperationFeedback from '../shared/CharacterOperationFeedback';
import BaseModal from '../shared/BaseModal';
import {useCharacterOperation} from '../shared/useCharacterOperation';

export default function CatalogEnchantmentModal({choice:initialChoice, onClose}: {choice: EnchantmentChoice; onClose: () => void}) {
    const sdk=useContext(SDKContext),{actor}=useSheet();
    const [choice,setChoice]=useState(initialChoice),[previewing,setPreviewing]=useState(false),[previewError,setPreviewError]=useState('');
    const previewId=useRef(0);
    const [use,setUse]=useState(emptyApplicationUse),[cost,setCost]=useState<(ApplicationCostPreview&{useToken:string})>();
    const useKey=JSON.stringify(use);
    const command = useCharacterOperation('/api/modules/dnd5e/enchantment', 'dnd5e-enchantment-v1');
    const [profileId, setProfileId] = useState(preferredProfileId(choice.profiles));
    const [targetId, setTargetId] = useState((enchantmentTargetChoices(choice).find(target => target.applied.length || !target.unavailable)??enchantmentTargetChoices(choice)[0])?.id ?? '');
    useEffect(()=>{
        previewId.current++;setChoice(initialChoice);setPreviewing(false);setPreviewError('');
        setProfileId(preferredProfileId(initialChoice.profiles));
        setTargetId((enchantmentTargetChoices(initialChoice).find(target=>target.applied.length||!target.unavailable)??enchantmentTargetChoices(initialChoice)[0])?.id??'');
        if(sdk?.isConnected&&actor)void changeLevel(initialChoice.selectedLevel??'',initialChoice);
        return ()=>{previewId.current++;};
    },[initialChoice,actor,sdk?.currentUser?.id,sdk?.isConnected,command.blocked,useKey]);
    async function changeLevel(level:string,base=choice){
        if(command.blocked||command.operation||!command.connected||!sdk||!actor)return;
        const request=++previewId.current;setPreviewing(true);setPreviewError('');setCost(undefined);
        try{
            const response=await sdk.fetchWithAuth('/api/modules/dnd5e/enchantment',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'preview',actorId:actor._id,itemId:base.itemId,activityId:base.activityId,level,use})});
            const payload=await response.json();if(!response.ok)throw Error(payload.error??'Enchantment preview unavailable');
            const next=payload.choice as EnchantmentChoice;
            if(next?.itemId!==base.itemId||next?.activityId!==base.activityId||!Array.isArray(next.targets)||!Array.isArray(next.profiles))throw Error('Enchantment preview changed; refresh the character.');
            if(request!==previewId.current)return;
            setChoice(next);setCost(payload.choice);setProfileId(current=>next.profiles.some(profile=>profile.id===current&&!profile.unavailable)?current:preferredProfileId(next.profiles));
        }catch(error){if(request===previewId.current)setPreviewError(error instanceof Error?error.message:'Enchantment preview unavailable');}
        finally{if(request===previewId.current)setPreviewing(false);}
    }
    const targets=enchantmentTargetChoices(choice);
    const targetLabel=({weapon:'Weapon',spell:'Spell',feat:'Feature',equipment:'Equipment',tool:'Tool',consumable:'Consumable',container:'Container',loot:'Item'} as Record<string,string>)[choice.targetType??'']??'Target item';
    const target = targets.find(target => target.id === targetId), profile = choice.profiles.find(profile => profile.id === profileId);
    const application = target?.profiles?.find(profile => profile.id === profileId);
    const blocked = choice.unavailable ?? target?.unavailable ?? profile?.unavailable ?? application?.unavailable;
    const changes = application?.changes ?? profile?.changes ?? [];
    const run = (action: 'apply' | 'remove', selectedProfile = profileId) => command.run(action, {itemId: choice.itemId, activityId: choice.activityId, targetId, profileId: selectedProfile,...(action==='apply'?{use,useToken:cost!.useToken}:{}),...(action==='apply'&&choice.selectedLevel?{level:choice.selectedLevel}:{}),...(action==='apply'&&choice.sourceToken?{sourceToken:choice.sourceToken}:{})});
    return <BaseModal open title="Item enchantment" onClose={onClose} maxWidth={580}><div className="dnd5e-recovery-review">
        <p><strong>{choice.label}</strong> · Choose a target for this effect. Its restrictions and duration determine whether it can be applied here. Listed costs are paid once when you apply it.</p>
        {<>
            {cost&&<ApplicationCostControls preview={cost} use={use} onChange={(next:EffectUseChoices)=>{setCost(undefined);setUse(next);}} disabled={previewing||command.blocked}/> }
            {!cost?.resources&&choice.levels&&<label>Casting level <select value={choice.selectedLevel} disabled={previewing||command.blocked||!command.connected} onChange={event=>void changeLevel(event.target.value)}>{choice.levels.map(level=><option key={level.value} value={level.value}>{level.label}</option>)}</select></label>}
            {previewing&&<p role="status">Updating enchantment preview…</p>}
            {previewError&&<p role="alert">{playerMessage(previewError)}</p>}
            {previewError&&<button type="button" disabled={previewing||command.blocked||!command.connected} onClick={()=>void changeLevel(choice.selectedLevel??'')}>Try again</button>}
            <label>{targetLabel} <select aria-label={targetLabel} value={targetId} disabled={command.blocked} onChange={event => setTargetId(event.target.value)}><option value="">Choose {targetLabel.toLowerCase()}</option>{targets.map(target => <option key={target.id} value={target.id}>{target.label}</option>)}</select></label>
            {!targets.length&&<p>No matching owned targets are available.</p>}
            {target?.applied.map(effect => <div key={effect.id}><p>{effect.label} is applied.</p>{effect.unavailable && <p>{playerMessage(effect.unavailable)}</p>}
                {effect.removalSummary && <p>{effect.removalSummary}</p>}
                <button type="button" disabled={previewing || !!previewError || command.blocked || !command.connected || !!effect.unavailable} onClick={() => void run('remove', effect.profileId)}>Remove {effect.label}</button></div>)}
            {!target?.applied.length && <>
                <label>Enchantment <select aria-label="Enchantment" value={profileId} disabled={command.blocked} onChange={event => setProfileId(event.target.value)}><option value="">Choose enchantment</option>{choice.profiles.map(profile => <option key={profile.id} value={profile.id}>{profile.label}{profile.unavailable?' (unavailable)':''}</option>)}</select></label>
                {changes.length ? <ul>{changes.map((change, index) => <li key={index}>{change}</li>)}</ul> : null}
                {blocked && <p role="alert">{playerMessage(blocked)}</p>}
                {!choice.profiles.length && <p>No enchantment profiles are available at the selected level.</p>}
                <button type="button" disabled={!cost || !!cost.payment.issues.length || previewing || !!previewError || command.blocked || !command.connected || !!blocked || !!choice.sourcePreview&&!choice.sourceToken || !target || !profile} onClick={() => void run('apply')}>Apply enchantment</button>
            </>}
        </>}
        <CharacterOperationFeedback command={command}/>
    </div></BaseModal>;
}
