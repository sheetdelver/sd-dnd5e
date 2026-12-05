'use client';
import React, { useContext, useEffect, useRef, useState } from 'react';
import { SDKContext } from '@sheet-delver/sdk/react';
import type { RecoveryPlan } from '../../../rules/shared/recovery';
import BaseModal from '../shared/BaseModal';
import { useSheet } from '../shared/SheetContext';
import { useReviewedOperation } from '../shared/useReviewedOperation';

// Journal serialization can reorder keys and attach internal metadata. Compare
// the displayed recovery, not its transport representation.
const planSignature = (plan: RecoveryPlan) => JSON.stringify({type:plan.type,newDay:plan.newDay,
    changes:plan.changes,exclusions:plan.exclusions,rolls:plan.rolls??[],deletions:plan.deletions??[],
    effectChanges:plan.effectChanges??[],effectDeletions:plan.effectDeletions??[],activityDeletions:plan.activityDeletions??[],expiryOrder:plan.expiryOrder??[]},
    (_key,value) => value && typeof value === 'object' && !Array.isArray(value)
        ? Object.fromEntries(Object.keys(value).sort().map(key => [key,value[key]])) : value);

/** Player choices and recovery summary; journal reconciliation stays internal. */
export default function CatalogRecoveryModal({ onClose, initialType, hitDice }: {
    onClose: () => void; initialType: 'short' | 'long'; hitDice?: React.ReactNode;
}) {
    const sdk = useContext(SDKContext), { actor } = useSheet();
    const type = initialType, title = type === 'short' ? 'Short Rest' : 'Long Rest';
    const [newDay, setNewDay] = useState(type === 'long');
    const [notice, setNotice] = useState(''), [retry, setRetry] = useState(0);
    const { operationId, outcome, busy, error, connected, request, clear } = useReviewedOperation<RecoveryPlan>(
        '/api/modules/dnd5e/recovery', 'dnd5e-rest-v1', { type, newDay });
    const loaded = useRef<{actor: unknown; newDay: boolean; retry: number} | undefined>(undefined);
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
                    clear(); sdk?.addNotification(`${title} complete.`, 'success'); onClose(); return;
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
        if (loaded.current?.actor === actor && loaded.current.newDay === newDay && loaded.current.retry === retry) return;
        loaded.current = { actor, newDay, retry };
        void request('preview');
    }, [actor, connected, busy, operationId, newDay, retry]);

    const preview = !operationId && outcome?.preview.type === type && outcome.preview.newDay === newDay ? outcome.preview : undefined;
    const start = async () => {
        if (!preview || busy || takingRest.current) return;
        takingRest.current = true; submittedHere.current = true; setNotice('');
        try {
            // A fresh server review and execution are one player gesture. If the
            // displayed plan changed, show the new choices before applying them.
            const result = await request('review', current => planSignature(current) === planSignature(preview));
            if (!mounted.current || !result) return;
            if (result.phase === 'confirmed' || result.phase === 'nothing-to-recover') {
                clear(); sdk?.addNotification(`${title} complete.`, 'success'); onClose();
            } else if (result.phase === 'reviewed' || result.phase === 'rejected-zero-write') {
                clear(); loaded.current = undefined;
                setNotice('Your character changed. Recovery has been updated; take the rest when ready.');
            }
            // Other results are reconciled by the effect, without user status controls.
        } finally { takingRest.current = false; }
    };
    const resetLoading = () => { checked.current = undefined; loaded.current = undefined; setRetry(value => value + 1); };
    const unavailable = [...new Set(preview?.exclusions.map(note => note.split(':')[0]) ?? [])];
    return <BaseModal open onClose={onClose} title={title} maxWidth={520}><div className="dnd5e-recovery-review">
        <p>{type === 'short' ? 'Spend available Hit Dice to heal, then finish your rest to recover eligible resources.'
            : 'Recover hit points, Hit Dice and eligible resources using this character’s rules.'}</p>
        {type === 'short' && hitDice && <section><h3>Hit Dice</h3>{hitDice}</section>}
        <label><input type="checkbox" checked={newDay} disabled={busy || !!operationId}
            onChange={event => setNewDay(event.target.checked)}/> A new day has passed</label>
        {preview && <section><h3>Recover</h3>
            {preview.changes.length > 0 && <ul>{preview.changes.map((row, index) => <li key={index}>{row.label}: {String(row.before ?? '—')} → {row.after}</li>)}</ul>}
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
            <button type="button" disabled={!connected || busy || !preview || !!operationId} onClick={() => void start()}>{busy && takingRest.current ? 'Resting…' : `Take ${title}`}</button>
            <button type="button" onClick={onClose}>Cancel</button>
        </div>
    </div></BaseModal>;
}
