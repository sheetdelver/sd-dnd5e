'use client';
import React, { useEffect, useRef, useState } from 'react';
import type { RuleConsumption } from '../../../rules/model';
import type { ConsumptionPlan } from '../../../rules/activities/consumption';
import { simpleSlotCast, simpleLimitedUse, simpleSpellConsumption } from '../../../rules/shared/quick-cast';
import BaseModal from '../shared/BaseModal';
import { useReviewedOperation } from '../shared/useReviewedOperation';

export default function CatalogConsumptionModal({ value, onClose, quickCast = false }: { value: RuleConsumption; onClose: (message?: string) => void; quickCast?: boolean }) {
    const [slot, setSlot] = useState(value.defaultSlot),[weaponChoice,setWeaponChoice]=useState(value.defaultWeaponChoice??'');
    const [scaling, setScaling] = useState(String(value.scaling?.initialValue ?? value.scaling?.values[0] ?? ''));
    const [cause,setCause]=useState('');
    const selectedCause=cause?value.causes?.find(option=>option.value===cause):undefined;
    const fixedCause=selectedCause?.fixed===true;
    const castLevels=selectedCause?selectedCause.castLevels:value.castLevels;
    const amountOptions=selectedCause?selectedCause.scaling:value.scaling;
    const [castLevel, setCastLevel] = useState(value.defaultCastLevel ?? '');
    const { actorId, operationId, outcome, setOutcome, busy, error, setError, submitted, connected, request, clear } = useReviewedOperation<ConsumptionPlan>(
        '/api/modules/dnd5e/consumption', 'dnd5e-consumption-v1', { itemId: value.itemId, activityId: value.activityId, slot,...(value.weaponChoices?{weaponChoice}:{}),...(castLevels||value.castLevels?{castLevel}:{}),...(amountOptions||value.scaling?{scaling}:{}),...(value.causes?{cause}:{}) });
    const started = useRef(false);
    useEffect(() => {
        if (!quickCast || started.current || !connected) return;
        started.current = true;
        if (!operationId) void request('review', simpleSpellConsumption);
    }, [quickCast, connected, operationId, request]);
    useEffect(() => {
        if (quickCast && !busy && !error && outcome?.phase === 'confirmed') {
            try { clear(); onClose(`${outcome.preview.label}: ${simpleSlotCast(outcome.preview) ? 'slot spent' : simpleLimitedUse(outcome.preview) ? 'use spent' : 'resources updated'}.`); } catch { setError('Unable to clear the operation reference'); }
        }
    }, [quickCast, busy, error, outcome, clear, onClose, setError, value.label]);
    // Ordinary casts run behind the row spinner. Mount a dialog only when
    // review/choices or recovery are actually needed, never for loading/success.
    if (quickCast && !error && (busy || outcome?.phase === 'confirmed' || !operationId && !outcome)) return null;
    return <BaseModal open onClose={() => onClose()} title={quickCast ? `${value.quick?.label ?? 'Cast'} spell` : "Review resources"} maxWidth={600}><div className="dnd5e-recovery-review">
        <h3>{outcome?.preview.label ?? value.label}</h3>
        <p>Review this activity’s resource costs and recovery. Roll separately; target effects and concentration are handled separately.</p>
        {!operationId && <>
            {value.causes && <label>Casting method <select aria-label="Casting method" value={cause} disabled={busy} onChange={e=>{const selected=e.target.value?value.causes?.find(option=>option.value===e.target.value):undefined;setCause(e.target.value);setCastLevel(selected?selected.defaultCastLevel??'':value.defaultCastLevel??'');setScaling(String((selected?selected.scaling:value.scaling)?.initialValue??(selected?selected.scaling:value.scaling)?.values[0]??''));setOutcome(undefined);}}>
                {value.causes.map(option=><option key={option.value} value={option.value}>{option.label}</option>)}
            </select></label>}
            {amountOptions && !fixedCause && <label>Amount <select aria-label="Amount" value={scaling} disabled={busy} onChange={e => {setScaling(e.target.value); setOutcome(undefined);}}>
                {amountOptions.values.map(amount => <option key={amount} value={String(amount)}>{amount}</option>)}
            </select>{amountOptions.note && <span>{amountOptions.note}</span>}</label>}
            {castLevels && !fixedCause && <label>Cast level <select aria-label="Cast level" value={castLevel} disabled={busy} onChange={e => {setCastLevel(e.target.value); setOutcome(undefined);}}>
                {castLevels.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select></label>}
            {value.requiresSlot && <label>Spell slot <select aria-label="Spell slot" value={slot} disabled={busy} onChange={e => { setSlot(e.target.value); setOutcome(undefined); }}>
                {!value.slots.length && <option value="">No suitable slot pool</option>}
                {value.slots.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select></label>}
            {value.weaponChoices&&<label>Weapon setup <select aria-label="Weapon setup" value={weaponChoice} disabled={busy} onChange={e=>{setWeaponChoice(e.target.value);setOutcome(undefined);}}>
                {value.weaponChoices.map(option=><option key={option.value} value={option.value}>{option.label}</option>)}
            </select></label>}
            <p><button type="button" disabled={!connected || busy} onClick={() => void request('review')}>Review changes</button></p>
        </>}
        {outcome && <>
            <h3>{outcome.phase === 'confirmed' ? 'Resources updated' : 'Resource changes'}</h3>
            {outcome.preview.scaling && <p>Activity amount: {outcome.preview.scaling}</p>}
            {outcome.preview.castLevel && Number(outcome.preview.castLevel)>0 && <p>Cast at level {outcome.preview.castLevel} using the granting item.</p>}
            {outcome.preview.rolls?.length>0&&<><p>Roll these costs once, then check all resources before spending. If the total is unaffordable, nothing is spent.</p><ul>{outcome.preview.rolls.map(roll=><li key={roll.key}>{roll.label}: {roll.formula}{roll.total===undefined?'':` = ${roll.total}`}</li>)}</ul></>}
            <ul>{outcome.preview.changes.map((change, i) => <li key={i}>{change.label}: {String(change.before ?? 'not recorded')} → {change.after}{outcome.completed.includes(change.itemId ?? actorId) ? ' (applied)' : ''}</li>)}
                {outcome.preview.deletions?.map(row => <li key={row.itemId}>{row.label}{outcome.completed.includes(row.itemId) ? ' (removed)' : ' — this item will be deleted from inventory'}</li>)}
            </ul>
            {outcome.phase === 'no-cost' && <p>No resource changes are needed.</p>}
            {outcome.preview.issues.length > 0 && <><p>No resources were changed. These requirements could not be resolved.</p><ul>{outcome.preview.issues.map(issue => <li key={issue}>{issue}</li>)}</ul></>}
            {outcome.reason && <p role="status">{outcome.reason}</p>}
            {['partial', 'uncertain', 'executing'].includes(outcome.phase) && <p role="status">Resource changes may be incomplete. Inspect the character before attempting another use. Confirmed document updates: {outcome.completed.length}.</p>}
            {outcome.phase === 'rejected-zero-write' && <p>No resources were changed. Start a fresh review.</p>}
        </>}
        {operationId && !submitted && outcome?.phase === 'reviewed' && <button type="button" disabled={!connected || busy} onClick={() => void request('execute')}>Apply listed changes</button>}
        {operationId && !submitted && outcome?.phase === 'reviewed' && <button type="button" disabled={busy} onClick={() => { try { clear(); onClose(); } catch { setError('Unable to clear the operation reference'); } }}>Cancel review</button>}
        {operationId && (submitted || !outcome) && <button type="button" disabled={!connected || busy} onClick={() => void request('status')}>Check status</button>}
        {operationId && outcome && !['reviewed', 'executing'].includes(outcome.phase) && <button type="button" disabled={busy} onClick={() => { try { clear(); onClose(); } catch { setError('Unable to clear the operation reference'); } }}>
            {['confirmed', 'rejected-zero-write'].includes(outcome.phase) ? 'Done' : 'I have inspected the character'}
        </button>}
        {error && <p role="alert">{error}</p>}
        {!connected && <p role="status">Connect as this character’s owner to change resources.</p>}
    </div></BaseModal>;
}
