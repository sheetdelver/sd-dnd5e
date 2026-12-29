'use client';

import { useState } from 'react';
import { useSheet } from '../components/shared/SheetContext';

export const THEMES = ['barbarian', 'bard', 'cleric', 'druid', 'fighter', 'monk',
    'paladin', 'ranger', 'rogue', 'sorcerer', 'warlock', 'wizard'] as const;
export type Theme = typeof THEMES[number];
export type Appearance = 'theme' | 'light' | 'dark';

/** Appearance belongs to the character, never the module-wide settings tab. */
export function useAppearancePreference() {
    const { settings, saveAppearance, isOwner } = useSheet();
    const [error, setError] = useState('');
    const [pending, setPending] = useState(false);
    const save = async (key: 'theme' | 'appearance', value: string) => {
        setPending(true);
        setError('');
        try { await saveAppearance(key, value); }
        catch (cause) { setError(cause instanceof Error ? cause.message : 'Appearance could not be saved.'); }
        finally { setPending(false); }
    };
    return {
        theme: String(settings.theme ?? 'paladin'),
        appearance: (['theme', 'light', 'dark'].includes(String(settings.appearance)) ? settings.appearance : 'theme') as Appearance,
        error, pending, editable: isOwner,
        setTheme: (theme: string) => save('theme', theme),
        setAppearance: (appearance: Appearance) => save('appearance', appearance),
    };
}
