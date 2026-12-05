'use client';

import React from 'react';
import BaseModal from '../shared/BaseModal';
import { THEMES, useAppearancePreference, type Appearance } from '../../settings/appearance';

export interface ThemeModalProps {
    current: string;
    onClose: () => void;
}

/** Edits only this character’s saved appearance through the sheet update contract. */
export default function ThemeModal({ current, onClose }: ThemeModalProps) {
    const preference = useAppearancePreference();
    return <BaseModal open className="dnd-appearance-modal" onClose={onClose} title="Sheet appearance" maxWidth={580}>
        <p className="dnd-appearance-note">Saved to this character. Other character sheets keep their own appearance.</p>
        <div className="dnd-appearance-controls">
            <label>Surface <select aria-label="Surface" disabled={preference.pending || !preference.editable} value={preference.appearance}
                onChange={event => { void preference.setAppearance(event.target.value as Appearance); }}>
                <option value="theme">System default</option><option value="light">Light</option><option value="dark">Dark</option>
            </select></label>
        </div>
        <p className="dnd-appearance-note">Current theme: {current}.</p>
        <div className="dnd-theme-gallery" aria-label="Class themes">
            {THEMES.map(theme => <button key={theme} type="button" data-theme={theme} data-appearance={preference.appearance}
                className="dnd-theme-choice" aria-label={`${theme[0].toUpperCase() + theme.slice(1)} theme`}
                aria-pressed={preference.theme === theme} disabled={preference.pending || !preference.editable} onClick={() => { void preference.setTheme(theme); }}>
                <span className="dnd-theme-preview" aria-hidden="true"><span>Ability</span><strong>+3</strong><i>16</i></span>
                <span>{theme[0].toUpperCase() + theme.slice(1)}</span>
                {preference.theme === theme && <span className="dnd-theme-selected" aria-hidden="true">✓</span>}
            </button>)}
        </div>
        {preference.pending && <p role="status">Saving appearance…</p>}
        {!preference.editable && <p>Only a character owner can change its appearance.</p>}
        {preference.error && <p role="alert">{preference.error}</p>}
        <div className="dnd-catalog-edit-actions"><button type="button" onClick={onClose}>Done</button></div>
    </BaseModal>;
}
