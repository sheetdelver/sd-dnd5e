'use client';
import { useContext, useEffect, useRef, useState } from 'react';
import { SDKContext } from '@sheet-delver/sdk/react';
import type { DocumentChanges } from '../../../rules/shared/changes';
import { useSheet } from './SheetContext';
import { healthRecoveryKey, rememberedHealthOperation } from './TemporaryHpControl';
export interface ReviewedOutcome<T> { operationId: string | null; actorId: string; phase: string; preview: T; completed: string[]; reason?: string }
/** Shared caller/world/actor lifecycle for reviewed resource operations. */
export function useReviewedOperation<T extends DocumentChanges>(endpoint: string, scope: string, choices: Record<string, unknown>) {
    const sdk = useContext(SDKContext), { actor, isOwner } = useSheet();
    const key = healthRecoveryKey(actor, sdk?.currentUser?.id)?.replace('dnd5e-temp-hp-v1', scope) ?? null;
    const actorId = String(actor?._id ?? '');
    const [operationId, setOperationId] = useState(() => rememberedHealthOperation(key));
    const [outcome, setOutcome] = useState<ReviewedOutcome<T>>(), [busy, setBusy] = useState(false), [error, setError] = useState('');
    const [submitted, setSubmitted] = useState(Boolean(operationId));
    const inFlight = useRef(false), latest = useRef(key); latest.current = key;
    useEffect(() => {
        const remembered = rememberedHealthOperation(key);
        setOperationId(remembered); setSubmitted(Boolean(remembered)); setOutcome(undefined); setError('');
    }, [key]);
    useEffect(() => () => { latest.current = null; }, []);
    async function request(action: 'preview' | 'review' | 'execute' | 'status', executeIf?: (preview: T) => boolean, requestChoices:Record<string,unknown>=choices) {
        if (inFlight.current || !key || !sdk?.isConnected || !isOwner || action === 'execute' && (submitted || outcome?.phase !== 'reviewed')) return;
        if (executeIf && operationId) return; // Never replace or replay a remembered operation.
        inFlight.current = true; setBusy(true); setError(''); if (action === 'execute') setSubmitted(true);
        let executing = action === 'execute';
        try {
            const response = await sdk.fetchWithAuth(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action, actorId, ...(['preview', 'review'].includes(action) ? requestChoices : { operationId }) }) });
            const payload = await response.json();
            if (latest.current !== key) return;
            if (action === 'status' && response.status === 404) { setError(payload.error ?? 'Operation not found'); return null; } // No retained server operation.
            if (!response.ok) throw new Error(payload.error ?? 'Operation failed');
            const next = payload.operation as ReviewedOutcome<T>;
            if (next.actorId !== actorId || !['preview', 'review'].includes(action) && next.operationId !== operationId) throw new Error('Operation identity changed');
            if (latest.current !== key) return;
            if (action === 'review' && next.operationId) {
                localStorage.setItem(key, next.operationId);
                if (localStorage.getItem(key) !== next.operationId) throw new Error('Could not retain the operation reference; nothing was applied');
            }
            let result = next;
            setOutcome(next); setOperationId(next.operationId);
            // One user gesture may confirm the caller-approved plan after
            // server review. Keep the same journal receipt and in-flight lock.
            if (action === 'review' && next.phase === 'reviewed' && next.operationId && executeIf?.(next.preview)) {
                executing = true; setSubmitted(true);
                const applied = await sdk.fetchWithAuth(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'execute', actorId, operationId: next.operationId }) });
                const appliedPayload = await applied.json();
                if (!applied.ok) throw new Error(appliedPayload.error ?? 'Operation failed');
                const confirmed = appliedPayload.operation as ReviewedOutcome<T>;
                if (confirmed.actorId !== actorId || confirmed.operationId !== next.operationId) throw new Error('Operation identity changed');
                if (latest.current !== key) return;
                result = confirmed;
                setOutcome(confirmed);
                sdk.documents.invalidate('Actor', actorId); await sdk.documents.refresh('Actor', actorId);
            }
            // A persisted review is initially status-only. Server confirmation
            // that execution never started makes it safe to confirm or cancel it.
            if (action === 'status' && next.phase === 'reviewed') setSubmitted(false);
            if (!['preview', 'review'].includes(action)) { sdk.documents.invalidate('Actor', actorId); await sdk.documents.refresh('Actor', actorId); }
            return latest.current === key ? result : undefined;
        } catch (cause) { if (latest.current === key) setError(`${executing ? 'Check status before attempting another operation. ' : ''}${cause instanceof Error ? cause.message : 'Operation unavailable'}`); }
        finally { inFlight.current = false; setBusy(false); }
    }
    const connected = Boolean(key && sdk?.isConnected && isOwner);
    const clear = () => { if (key) localStorage.removeItem(key); setOperationId(null); setSubmitted(false); setOutcome(undefined); setError(''); };
    return { actorId, operationId, outcome, setOutcome, busy, error, setError, submitted, connected, request, clear };
}
