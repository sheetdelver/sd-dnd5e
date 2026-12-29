'use client';

import React, { useState } from 'react';
import { useSDKComponents } from '@sheet-delver/sdk/react';
import BaseModal from '../shared/BaseModal';

/**
 * RichTextModal — wraps the SDK's `RichTextEditor` for editable narrative
 * fields (Background, Characteristics, Notes). Falls back to a plain
 * `<textarea>` if the SDK component isn't available at runtime.
 *
 * The modal stays decoupled from the actor — caller passes initial content
 * and an onApply callback that does the actual `onUpdate` write.
 */

const EDITOR_THEME = {
    container:'dnd-richtext', editor:'dnd-richtext-prose', editButton:'dnd-sheet-action',
    toolbar:{container:'dnd-richtext-toolbar',button:'dnd-richtext-button',buttonActive:'dnd-richtext-button is-active',separator:'dnd-richtext-separator',actionButton:'dnd-richtext-button',saveButton:'dnd-richtext-button is-save'},
};

export interface RichTextModalProps {
    title?: string;
    subtitle?: string;
    initialContent?: string;
    placeholder?: string;
    plainText?: boolean;
    onApply: (content: string) => void | Promise<void>;
    onClose: () => void;
}

export default function RichTextModal({
    title = 'Edit',
    subtitle,
    initialContent = '',
    placeholder,
    plainText = false,
    onApply,
    onClose,
}: RichTextModalProps) {
    const { RichTextEditor } = useSDKComponents();
    const [content, setContent] = useState<string>(initialContent);

    const [busy, setBusy] = useState(false), [error, setError] = useState('');
    const handleSave = async (next = content) => {
        if (busy) return;
        setBusy(true); setError('');
        try { await onApply(next); onClose(); }
        catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not save. Your changes are still here.'); throw cause; }
        finally { setBusy(false); }
    };

    return (
        <BaseModal open title={title} onClose={() => { if (!busy) onClose(); }} maxWidth={640}>
            {subtitle && <div style={subtitleStyle}>{subtitle}</div>}

            <div style={{
                marginTop: 'var(--space-md)',
                marginBottom: 'var(--space-md)',
                background: 'var(--surface-elevated)',
                border: '1px solid var(--theme-border)',
                borderRadius: 'var(--block-radius)',
                overflow: 'hidden',
                pointerEvents: busy ? 'none' : undefined,
            }}>
                {RichTextEditor && !plainText ? (
                    <RichTextEditor
                        theme={EDITOR_THEME}
                        content={content}
                        initialEditing
                        onCancel={onClose}
                        onSave={handleSave}
                    />
                ) : (
                    <textarea
                        value={content}
                        onChange={e => setContent(e.target.value)}
                        placeholder={placeholder}
                        style={textareaStyle}
                    />
                )}
            </div>

            {(!RichTextEditor || plainText) && <>
            {error && <p role="alert">{error}</p>}
            <div style={{ display: 'flex', gap: 'var(--space-sm)', justifyContent: 'flex-end' }}>
                <button type="button" disabled={busy} onClick={onClose} style={cancelButtonStyle}>Cancel</button>
                <button type="button" disabled={busy} onClick={() => { void handleSave().catch(() => undefined); }} style={confirmButtonStyle}>{busy ? 'Saving…' : 'Save'}</button>
            </div>
            </>}
        </BaseModal>
    );
}

const subtitleStyle: React.CSSProperties = {
    fontSize: '13px',
    color: 'var(--text-secondary)',
    textAlign: 'center',
};

const textareaStyle: React.CSSProperties = {
    width: '100%',
    minHeight: '240px',
    padding: 'var(--space-md)',
    background: 'transparent',
    border: 'none',
    color: 'var(--text-primary)',
    fontFamily: 'var(--font-body)',
    fontSize: '13px',
    lineHeight: 1.5,
    resize: 'vertical',
    outline: 'none',
    boxSizing: 'border-box',
};

const cancelButtonStyle: React.CSSProperties = {
    padding: '8px 16px',
    fontSize: '11px',
    fontWeight: 600,
    textTransform: 'uppercase' as const,
    letterSpacing: '0.05em',
    background: 'transparent',
    color: 'var(--text-secondary)',
    border: '1px solid var(--theme-border)',
    borderRadius: 'var(--block-radius)',
    cursor: 'pointer',
};

const confirmButtonStyle: React.CSSProperties = {
    padding: '8px 16px',
    fontSize: '11px',
    fontWeight: 700,
    textTransform: 'uppercase' as const,
    letterSpacing: '0.05em',
    background: 'var(--theme-primary)',
    color: 'var(--text-on-accent)',
    border: '1px solid var(--theme-primary)',
    borderRadius: 'var(--block-radius)',
    cursor: 'pointer',
};
