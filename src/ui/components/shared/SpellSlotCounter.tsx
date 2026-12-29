'use client';
import React, { useRef, useState } from 'react';
import type { RuleCell, RuleEdit } from '../../../rules/model';
import { editValue } from '../../../rules/shared/controls';

/** Slots are interchangeable counters; each gesture spends or restores one. */
export default function SpellSlotCounter({ cell, onEdit, locked = false }: {
    cell: RuleCell; locked?: boolean;
    onEdit?: (edit: RuleEdit, value: string | number | boolean) => Promise<void>;
}) {
    const [busy, setBusy] = useState(false), [error, setError] = useState('');
    const inFlight = useRef(false);
    const pool = cell.slotPool;
    const valid = pool && Number.isSafeInteger(pool.current) && Number.isSafeInteger(pool.maximum)
        && pool.current! >= 0 && pool.maximum! >= 0 && !['missing','pending'].includes(cell.state);
    const current = valid ? pool.current! : 0, maximum = valid ? pool.maximum! : 0;
    const count = Math.max(current, maximum);
    const consumed = count - current;
    async function toggle(spent: boolean) {
        if (inFlight.current || locked || !valid || !onEdit || !cell.edit) return;
        const value = editValue(cell.edit, current + (spent ? 1 : -1));
        if (value === null) return;
        inFlight.current = true; setBusy(true); setError('');
        try { await onEdit(cell.edit, value); }
        catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not update slots.'); }
        finally { inFlight.current = false; setBusy(false); }
    }
    return <div className="dnd-slot-counter" role="group" aria-label={cell.label} aria-busy={busy}>
        <span>{cell.id === 'pact' ? 'Pact slots:' : 'Slots:'}</span>
        {!valid ? <span>Unavailable</span> : count === 0 ? <span>—</span> : <>
            {Array.from({length:Math.min(count,128)}, (_, index) => <button type="button" key={index} className="dnd-slot-box"
                aria-label={`${cell.label}, slot ${index + 1}: ${index < consumed ? 'consumed' : 'available'}`}
                title={index < consumed ? 'Restore one slot' : 'Spend one slot'} aria-pressed={index < consumed}
                disabled={!onEdit || !cell.edit || busy || locked} onClick={() => void toggle(index < consumed)}/>)}
            {count > 128 && <span>+{count - 128}</span>}
        </>}
        {error && <span role="alert">{error}</span>}
    </div>;
}
