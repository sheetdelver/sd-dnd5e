'use client';
import React, { useState } from 'react';
import type { RecoveryPlan } from '../../../rules/shared/recovery';
import BaseModal from '../shared/BaseModal';
import { useReviewedOperation } from '../shared/useReviewedOperation';

export default function CatalogRecoveryModal({ onClose, initialType, onHitDice }: { onClose: () => void; initialType: 'short' | 'long'; onHitDice?: () => void }) {
    const [type, setType] = useState<'short' | 'long'>(initialType), [newDay, setNewDay] = useState(initialType === 'long');
    const { actorId, operationId, outcome, setOutcome, busy, error, setError, submitted, connected, request, clear } = useReviewedOperation<RecoveryPlan>('/api/modules/dnd5e/recovery', 'dnd5e-rest-v1', {type, newDay});
    return <BaseModal open onClose={onClose} title="Rest" maxWidth={600}><div className="dnd5e-recovery-review">
        <p>Apply recovery after a completed rest. Hit-die healing and listed exclusions are handled separately.</p>
        {!operationId && <>
            {onHitDice && <p><button type="button" disabled={busy} onClick={onHitDice}>Hit dice</button></p>}
            <label>Rest type <select value={type} onChange={e => { const value = e.target.value as 'short' | 'long'; setType(value); setNewDay(value === 'long'); setOutcome(undefined); }} disabled={busy}>
                <option value="short">Short rest</option><option value="long">Long rest</option>
            </select></label>
            <p><label><input type="checkbox" checked={newDay} onChange={e => { setNewDay(e.target.checked); setOutcome(undefined); }} disabled={busy}/> A new day has passed</label></p>
            <button type="button" disabled={!connected || busy} onClick={() => void request('review')}>Review recovery</button>
        </>}
        {outcome && <>
            <h3>{outcome.phase === 'confirmed' ? 'Recovery applied' : 'Recovery changes'}</h3>
            {!!outcome.preview.rolls?.length && <><h3>Recovery rolls</h3><ul>{outcome.preview.rolls.map((roll, i) => <li key={i}>{roll.label}: {roll.formula}{roll.total === undefined ? ' — roll when applied' : ` — rolled ${roll.total}`}{roll.destroyOnDepletion?' — removes this item if depleted':''}</li>)}</ul></>}
            {!!outcome.preview.deletions?.length && <><h3>Items removed</h3><ul>{outcome.preview.deletions.map(row=><li key={row.itemId}>{row.label}</li>)}</ul></>}
            {!!outcome.preview.activityDeletions?.length && <><h3>Activities removed</h3><ul>{outcome.preview.activityDeletions.map(row=><li key={row.uuid}>{row.label}</li>)}</ul></>}
            {!!outcome.preview.effectDeletions?.length && <><h3>Effects expiring</h3><ul>{outcome.preview.effectDeletions.map(row=><li key={row.uuid}>{row.label}</li>)}</ul></>}
            {!!outcome.preview.effectChanges?.length && <ul>{outcome.preview.effectChanges.map(row=><li key={`${row.uuid}:${row.path}`}>{row.label}: {String(row.before ?? 'not recorded')} → {row.after}{outcome.completed.includes(row.uuid)?' (applied)':''}</li>)}</ul>}
            {outcome.preview.changes.length ? <ul>{outcome.preview.changes.map((change, i) => <li key={i}>{change.label}: {String(change.before ?? 'not recorded')} → {change.after}{outcome.completed.includes(change.itemId ?? actorId) ? ' (applied)' : ''}</li>)}</ul> : !outcome.preview.effectChanges?.length && !outcome.preview.rolls?.length && !outcome.preview.deletions?.length && !outcome.preview.effectDeletions?.length && !outcome.preview.activityDeletions?.length ? <p>Nothing needs recovery.</p> : null}
            {outcome.preview.exclusions.length > 0 && <><h3>Handle separately</h3><ul>{outcome.preview.exclusions.map(note => <li key={note}>{note}</li>)}</ul></>}
            {outcome.reason && <p role="status">{outcome.reason}</p>}
            {['partial', 'uncertain', 'executing'].includes(outcome.phase) && <p role="status">Recovery may be incomplete. Inspect the character in Foundry before starting another rest. Completed document updates: {outcome.completed.length}.</p>}
            {outcome.phase === 'rejected-zero-write' && <p>No recovery was applied. Start a new review.</p>}
        </>}
        {operationId && !submitted && outcome?.phase === 'reviewed' && <button type="button" disabled={!connected || busy} onClick={() => void request('execute')}>Apply listed recovery</button>}
        {operationId && !submitted && outcome?.phase === 'reviewed' && <button type="button" disabled={busy} onClick={() => { try { clear(); onClose(); } catch { setError('Unable to clear the rest reference'); } }}>Cancel review</button>}
        {operationId && (submitted || !outcome) && <button type="button" disabled={!connected || busy} onClick={() => void request('status')}>Check rest status</button>}
        {operationId && outcome && outcome.phase !== 'reviewed' && outcome.phase !== 'executing' && <button type="button" disabled={busy} onClick={() => {
            try { clear(); onClose(); } catch { setError('Unable to clear the rest reference'); }
        }}>{['confirmed', 'rejected-zero-write'].includes(outcome.phase) ? 'Done' : 'I have inspected the character'}</button>}
        {error && <p role="alert">{error}</p>}
        {!connected && <p role="status">Connect as this character’s owner to review recovery.</p>}
    </div></BaseModal>;
}
