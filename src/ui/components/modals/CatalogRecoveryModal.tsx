'use client';
import React, { useContext, useEffect, useRef, useState } from 'react';
import { SDKContext } from '@sheet-delver/sdk/react';
import type { RecoveryPlan } from '../../../rules/shared/recovery';
import BaseModal from '../shared/BaseModal';
import { useSheet } from '../shared/SheetContext';
import { healthRecoveryKey, rememberedHealthOperation } from '../shared/TemporaryHpControl';

interface Outcome { operationId: string | null; actorId: string; phase: string; preview: RecoveryPlan; completed: string[]; reason?: string }
export default function CatalogRecoveryModal({ onClose, initialType }: { onClose: () => void; initialType: 'short' | 'long' }) {
    const sdk = useContext(SDKContext), { actor, isOwner } = useSheet();
    const key = healthRecoveryKey(actor, sdk?.currentUser?.id)?.replace('dnd5e-temp-hp-v1', 'dnd5e-rest-v1') ?? null;
    const actorId = String(actor?._id ?? '');
    const [type, setType] = useState<'short' | 'long'>(initialType), [newDay, setNewDay] = useState(initialType === 'long');
    const [operationId, setOperationId] = useState(() => rememberedHealthOperation(key));
    const [outcome, setOutcome] = useState<Outcome>(), [busy, setBusy] = useState(false), [error, setError] = useState('');
    const [submitted, setSubmitted] = useState(Boolean(operationId));
    const inFlight = useRef(false), latest = useRef(key); latest.current = key;
    useEffect(() => {
        const remembered = rememberedHealthOperation(key);
        setOperationId(remembered); setSubmitted(Boolean(remembered)); setOutcome(undefined); setError('');
    }, [key]);
    useEffect(() => () => { latest.current = null; }, []);
    async function request(action: 'review' | 'execute' | 'status') {
        if (inFlight.current || !key || !sdk?.isConnected || !isOwner || action === 'execute' && (submitted || outcome?.phase !== 'reviewed')) return;
        inFlight.current = true; setBusy(true); setError(''); if (action === 'execute') setSubmitted(true);
        try {
            const response = await sdk.fetchWithAuth('/api/modules/dnd5e/recovery', { method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action, actorId, ...(action === 'review' ? { type, newDay } : { operationId }) }) });
            const payload = await response.json();
            if (!response.ok) throw new Error(payload.error ?? 'Rest request failed');
            const next = payload.operation as Outcome;
            if (next.actorId !== actorId || action !== 'review' && next.operationId !== operationId) throw new Error('Rest identity changed');
            if (latest.current !== key) return;
            if (action === 'review' && next.operationId) {
                localStorage.setItem(key, next.operationId);
                if (localStorage.getItem(key) !== next.operationId) throw new Error('Could not retain the rest reference; nothing was applied');
            }
            setOutcome(next); setOperationId(next.operationId);
            if (action !== 'review') { sdk.documents.invalidate('Actor', actorId); await sdk.documents.refresh('Actor', actorId); }
        } catch (cause) { if (latest.current === key) setError(`${action === 'execute' ? 'Check status before attempting another rest. ' : ''}${cause instanceof Error ? cause.message : 'Rest unavailable'}`); }
        finally { inFlight.current = false; setBusy(false); }
    }
    const connected = Boolean(key && sdk?.isConnected && isOwner);
    return <BaseModal open onClose={onClose} title="Rest" maxWidth={600}><div className="dnd5e-recovery-review">
        <p>Apply recovery after a completed rest. Hit-die healing and listed exclusions are handled separately.</p>
        {!operationId && <>
            <label>Rest type <select value={type} onChange={e => { const value = e.target.value as 'short' | 'long'; setType(value); setNewDay(value === 'long'); setOutcome(undefined); }} disabled={busy}>
                <option value="short">Short rest</option><option value="long">Long rest</option>
            </select></label>
            <p><label><input type="checkbox" checked={newDay} onChange={e => { setNewDay(e.target.checked); setOutcome(undefined); }} disabled={busy}/> A new day has passed</label></p>
            <button type="button" disabled={!connected || busy} onClick={() => void request('review')}>Review recovery</button>
        </>}
        {outcome && <>
            <h3>{outcome.phase === 'confirmed' ? 'Recovery applied' : 'Recovery changes'}</h3>
            {outcome.preview.changes.length ? <ul>{outcome.preview.changes.map((change, i) => <li key={i}>{change.label}: {String(change.before ?? 'not recorded')} → {change.after}{outcome.completed.includes(change.itemId ?? actorId) ? ' (applied)' : ''}</li>)}</ul> : <p>Nothing needs recovery.</p>}
            {outcome.preview.exclusions.length > 0 && <><h3>Handle separately</h3><ul>{outcome.preview.exclusions.map(note => <li key={note}>{note}</li>)}</ul></>}
            {outcome.reason && <p role="status">{outcome.reason}</p>}
            {['partial', 'uncertain', 'executing'].includes(outcome.phase) && <p role="status">Recovery may be incomplete. Inspect the character in Foundry before starting another rest. Completed document updates: {outcome.completed.length}.</p>}
            {outcome.phase === 'rejected-zero-write' && <p>No recovery was applied. Start a new review.</p>}
        </>}
        {operationId && !submitted && outcome?.phase === 'reviewed' && <button type="button" disabled={!connected || busy} onClick={() => void request('execute')}>Apply listed recovery</button>}
        {operationId && (submitted || !outcome) && <button type="button" disabled={!connected || busy} onClick={() => void request('status')}>Check rest status</button>}
        {operationId && outcome && outcome.phase !== 'reviewed' && outcome.phase !== 'executing' && <button type="button" disabled={busy} onClick={() => {
            try { if (key) localStorage.removeItem(key); onClose(); } catch { setError('Unable to clear the rest reference'); }
        }}>{['confirmed', 'rejected-zero-write'].includes(outcome.phase) ? 'Done' : 'I have inspected the character'}</button>}
        {error && <p role="alert">{error}</p>}
        {!connected && <p role="status">Connect as this character’s owner to review recovery.</p>}
    </div></BaseModal>;
}
