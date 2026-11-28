'use client';
import React, { useId, useState } from 'react';
import type { RuleEdit } from '../../../rules/model';
import { editValue } from '../../../rules/shared/controls';
import BaseModal from '../shared/BaseModal';
import { inputStyle } from './RollModalFrame';

export default function CatalogEditModal({ edit, onSave, onClose }: { edit: RuleEdit; onSave: (edit: RuleEdit, value: string | number | boolean) => Promise<void>; onClose: () => void }) {
    const [value, setValue] = useState<string | boolean>(edit.kind === 'boolean' ? Boolean(edit.value) : String(edit.value));
    const [busy, setBusy] = useState(false), [error, setError] = useState('');
    const id = useId(), parsed = editValue(edit, value);
    return <BaseModal open labelledBy={id} onClose={() => { if (!busy) onClose(); }}>
        <form onSubmit={async event => {
            event.preventDefault(); if (parsed === null || busy) return;
            setBusy(true); setError('');
            try { await onSave(edit, parsed); onClose(); }
            catch (cause) { setError(cause instanceof Error ? cause.message : 'The change could not be saved.'); }
            finally { setBusy(false); }
        }}>
            <h2 id={id}>Edit {edit.label}</h2>
            <label>{edit.label}{edit.kind === 'boolean'
                ? <input type="checkbox" checked={Boolean(value)} disabled={busy} onChange={event => setValue(event.target.checked)}/>
                : <input autoFocus type={edit.kind === 'number' ? 'number' : 'text'} min={edit.min} max={edit.max} step={1} style={inputStyle} value={String(value)} disabled={busy} onChange={event => setValue(event.target.value)}/>}</label>
            {parsed === null && <p role="status">Enter {edit.kind === 'number' ? `a whole number from ${edit.min ?? 0}${edit.max === undefined ? ' upward' : ` to ${edit.max}`}` : 'a valid value'}.</p>}
            {error && <p role="alert">{error}</p>}
            <div className="dnd-catalog-edit-actions"><button type="button" disabled={busy} onClick={onClose}>Cancel</button><button type="submit" disabled={busy || parsed === null}>{busy ? 'Saving…' : 'Save'}</button></div>
        </form>
    </BaseModal>;
}
