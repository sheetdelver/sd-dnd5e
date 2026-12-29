'use client';
import React, { useContext, useEffect, useRef, useState } from 'react';
import { SDKContext } from '@sheet-delver/sdk/react';
import type { RestChoices } from '../../../rules/shared/rest-hit-dice';
import type { RecoveryPlan } from '../../../rules/shared/recovery';
import BaseModal from '../shared/BaseModal';
import { useSheet } from '../shared/SheetContext';
import { useReviewedOperation } from '../shared/useReviewedOperation';

// Journal serialization can reorder keys and attach internal metadata. Compare
// the displayed recovery, not its transport representation.
const planSignature = (plan: RecoveryPlan) => JSON.stringify({type:plan.type,newDay:plan.newDay,
    changes:plan.changes,exclusions:plan.exclusions,rolls:plan.rolls??[],deletions:plan.deletions??[],
    effectChanges:plan.effectChanges??[],effectDeletions:plan.effectDeletions??[],activityDeletions:plan.activityDeletions??[],expiryOrder:plan.expiryOrder??[],rest:plan.rest},
    (_key,value) => value && typeof value === 'object' && !Array.isArray(value)
        ? Object.fromEntries(Object.keys(value).sort().map(key => [key,value[key]])) : value);

/** Player choices and recovery summary; journal reconciliation stays internal. */
export default function CatalogRecoveryModal({ onClose, initialType }: {
    onClose: () => void; initialType: 'short' | 'long';
}) {
    const sdk = useContext(SDKContext), { actor } = useSheet();
    const type = initialType, title = type === 'short' ? 'Short Rest' : 'Long Rest';
    const [newDay, setNewDay] = useState(false);
    const [selected,setSelected]=useState<Record<string,number>>({});
    const [applyHealing,setApplyHealing]=useState(true),[resetMaximum,setResetMaximum]=useState(false);
    const resetDefaultLoaded=useRef(false);
    const options:RestChoices={hitDice:Object.entries(selected).filter(([,count])=>count>0).map(([classId,count])=>({classId,count})).sort((a,b)=>a.classId.localeCompare(b.classId)),applyHealing,resetMaximum,onlyHitDice:false};
    const choicesKey=JSON.stringify(options);
    const [notice, setNotice] = useState(''), [retry, setRetry] = useState(0);
    const { operationId, outcome, busy, error, connected, request, clear } = useReviewedOperation<RecoveryPlan>(
        '/api/modules/dnd5e/recovery', 'dnd5e-rest-v1', { type, newDay, options });
    const loaded = useRef<{actor: unknown; newDay: boolean; retry: number; choicesKey:string} | undefined>(undefined);
    const checked = useRef<string | undefined>(undefined);
    const takingRest = useRef(false), submittedHere = useRef(false), mounted = useRef(true);
    useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
    useEffect(() => {
        if (!connected || busy || takingRest.current) return;
        if (operationId) {
            if (checked.current === operationId) return;
            checked.current = operationId;
            void request('status').then(result => {
                if (!mounted.current || result === undefined) return;
                if (result?.phase === 'executing') {
                    // Poll only while the server is still working; never replay execution.
                    setTimeout(() => { if (mounted.current) { checked.current = undefined; setRetry(value => value + 1); } }, 1000);
                    return;
                }
                if (result?.phase === 'confirmed' && submittedHere.current) {
                    finish(result.preview); return;
                }
                if (result && ['partial', 'uncertain'].includes(result.phase))
                    setNotice('The previous rest may not have completed. Recovery below uses your current character values.');
                // Confirmed results and abandoned reviews are not new rest sessions.
                // Partial results are not replayed; another rest requires a new click.
                try { clear(); loaded.current = undefined; }
                catch { setNotice('Unable to prepare a new rest. Please try again.'); }
            });
            return;
        }
        if (loaded.current?.actor === actor && loaded.current.newDay === newDay && loaded.current.retry === retry && loaded.current.choicesKey===choicesKey) return;
        loaded.current = { actor, newDay, retry, choicesKey };
        void request('preview');
    }, [actor, connected, busy, operationId, newDay, retry, choicesKey]);

    const preview = !operationId && outcome?.preview.type === type && outcome.preview.newDay === newDay && JSON.stringify(outcome.preview.rest?.choices)===choicesKey ? outcome.preview : undefined;
    const finish = (plan:RecoveryPlan) => {
        clear(); loaded.current=undefined; setSelected({});
        if(plan.rest?.choices.onlyHitDice){
            const healed=plan.rest.results?.reduce((sum,row)=>sum+row.healed,0)??0;
            setNotice(plan.rest.choices.applyHealing?`Hit Dice spent; recovered ${healed} HP. You can select more dice or finish your rest.`:'Hit Dice spent. Use the roll results to update HP manually, then finish your rest.');
        } else { sdk?.addNotification(`${title} complete.`, 'success'); onClose(); }
    };
    const start = async (onlyHitDice=false) => {
        if (!preview || busy || takingRest.current) return;
        takingRest.current = true; submittedHere.current = true; setNotice('');
        try {
            // A fresh server review and execution are one player gesture. If the
            // displayed plan changed, show the new choices before applying them.
            const result = await request('review', current => onlyHitDice
                ? !!current.rest && !!preview.rest && current.rest.choices.onlyHitDice
                    && planSignature({...preview,rest:{...current.rest,
                        choices:{...current.rest.choices,onlyHitDice:false},canRecoverDaily:preview.rest.canRecoverDaily}})===planSignature(preview)
                : planSignature(current) === planSignature(preview), {type,newDay,options:{...options,onlyHitDice}});
            if (!mounted.current || !result) return;
            if (result.phase === 'confirmed' || result.phase === 'nothing-to-recover') {
                finish(result.preview);
            } else if (result.phase === 'reviewed' || result.phase === 'rejected-zero-write') {
                clear(); loaded.current = undefined; setSelected({});
                setNotice('Your character changed. Recovery has been updated; take the rest when ready.');
            }
            // Other results are reconciled by the effect, without user status controls.
        } finally { takingRest.current = false; }
    };
    const resetLoading = () => { checked.current = undefined; loaded.current = undefined; setRetry(value => value + 1); };
    const controls=outcome?.preview.rest;
    useEffect(()=>{
        if(!controls || resetDefaultLoaded.current)return;
        resetDefaultLoaded.current=true;
        if(type==='long' && controls.canResetMaximum)setResetMaximum(true);
    },[controls,type]);
    const locked=busy || !!operationId || !connected;
    const unavailable = [...new Set(preview?.exclusions.map(note => note.split(':')[0]) ?? [])];
    return <BaseModal open onClose={onClose} title={title} maxWidth={520}><div className="dnd5e-recovery-review">
        <p>{type === 'short' ? 'Select available Hit Dice to spend and recover eligible resources.'
            : 'Recover hit points, Hit Dice and eligible resources using this character’s rules.'}</p>
        <section><h3>Recover</h3>
            {controls?.canResetMaximum && <label className="dnd-rest-option"><input type="checkbox" checked={resetMaximum} disabled={locked}
                onChange={event=>setResetMaximum(event.target.checked)}/> Reset maximum HP adjustment ({controls.maximumAdjustment!>0?'+':''}{controls.maximumAdjustment})</label>}
            {controls?.canResetMaximum && <small>Clears the manual maximum-HP adjustment, not ongoing effects.</small>}
            {type==='short' && <label className="dnd-rest-option"><input type="checkbox" checked={applyHealing} disabled={locked}
                onChange={event=>setApplyHealing(event.target.checked)}/> Automatically apply healing with dice result</label>}
            {controls?.canRecoverDaily && <label className="dnd-rest-option"><input type="checkbox" checked={newDay} disabled={locked}
                onChange={event=>setNewDay(event.target.checked)}/> Recover daily uses (their daily recovery time has passed)</label>}
        </section>
        {type==='short' && controls && <section aria-label="Hit Dice">
            {controls.pools.map(pool=><div key={pool.classId} className="dnd-rest-dice-pool">
                <h3>{pool.label} <small>(Hit Die: {pool.formula} · Total: {pool.total})</small></h3>
                <div className="dnd-rest-dice-boxes">{Array.from({length:Math.min(pool.total,100)},(_,index)=>{
                    const spent=index<pool.spent,chosen=!spent && index<pool.spent+(selected[pool.classId]??0);
                    return <button type="button" key={index} className="dnd-rest-die" data-spent={spent} data-selected={chosen}
                        aria-pressed={spent||chosen} aria-label={`${spent?'Spent':'Select'} ${pool.label} Hit Die ${index+1}`}
                        disabled={locked||spent||!!pool.unavailable} onClick={()=>setSelected(current=>({...current,[pool.classId]:chosen?index-pool.spent:index-pool.spent+1}))}>{chosen?'✓':''}</button>;
                })}</div>
                {pool.available===0?<small>No Hit Dice remaining.</small>:pool.unavailable?<small>{pool.unavailable}</small>:null}
            </div>)}
            {!controls.pools.length && <p>No Hit Dice available.</p>}
            <p><small>Filled boxes are spent. Select empty boxes to spend dice; each die adds its modifier.</small></p>
            {options.hitDice.length>0 && <button type="button" disabled={locked||!preview} onClick={()=>void start(true)}>Roll selected Hit Dice</button>}
        </section>}
        {preview && <section><h3>On completion</h3>
            {preview.changes.length > 0 && <ul>{preview.changes.filter(row=>row.path!=='system.hd.spent'||type==='long').map((row, index) => {
                const pool=row.path==='system.hd.spent'?controls?.pools.find(pool=>pool.classId===row.itemId):undefined;
                return <li key={index}>{pool?`${pool.label} Hit Dice`:row.label}: {pool?pool.available:String(row.before ?? '—')} → {pool?Math.max(0,pool.total-row.after):row.after}</li>;
            })}</ul>}
            {!!preview.rolls?.length && <ul>{preview.rolls.map((row, index) => <li key={index}>{row.label}: {row.formula}{row.destroyOnDepletion ? ' (item removed if depleted)' : ''}</li>)}</ul>}
            {!!preview.effectChanges?.length && <ul>{preview.effectChanges.map(row => <li key={row.uuid}>{row.label}: {String(row.before ?? '—')} → {row.after}</li>)}</ul>}
            {!!preview.deletions?.length && <><h3>Items removed</h3><ul>{preview.deletions.map(row => <li key={row.itemId}>{row.label}</li>)}</ul></>}
            {!!preview.effectDeletions?.length && <><h3>Effects ending</h3><ul>{preview.effectDeletions.map(row => <li key={row.uuid}>{row.label}</li>)}</ul></>}
            {!!preview.activityDeletions?.length && <><h3>Activities removed</h3><ul>{preview.activityDeletions.map(row => <li key={row.uuid}>{row.label}</li>)}</ul></>}
            {!preview.changes.length && !preview.rolls?.length && !preview.effectChanges?.length && !preview.deletions?.length && !preview.effectDeletions?.length && !preview.activityDeletions?.length && <p>No resources need recovery.</p>}
            {unavailable.length > 0 && <p>Not restored automatically: {unavailable.join(', ')}.</p>}
        </section>}
        {notice && <p role="status">{notice}</p>}
        {error && <p role="alert">Unable to finish loading or applying this rest. <button type="button" disabled={busy} onClick={resetLoading}>Try again</button></p>}
        {!connected && <p role="status">Connect as this character’s owner to rest.</p>}
        {connected && !preview && !error && <p role="status">{takingRest.current ? 'Resting…' : 'Loading recovery…'}</p>}
        <div className="dnd-list-actions">
            <button type="button" disabled={!connected || busy || !preview || !!operationId} onClick={() => void start(false)}>{busy && takingRest.current ? 'Resting…' : `Take ${title}`}</button>
            <button type="button" onClick={onClose}>Cancel</button>
        </div>
    </div></BaseModal>;
}
