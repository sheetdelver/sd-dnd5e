'use client';

import {playerMessage} from '../../preparationIssues';
import React, { useMemo, useRef, useState } from 'react';
import RollModalFrame, { ConfigRow, AdvantageButton, inputStyle, selectStyle } from './RollModalFrame';
import { ABILITY_FULL_NAME } from '../shared/abilityNames';

/**
 * RollModal — pre-flight dialog for any roll, modeled on the Foundry dnd5e
 * `RollConfigurationDialog`.
 *
 * Layout:
 *   Title           ×
 *   Subtitle (character or item)
 *   1d20 + 2 + @bonus              Formula     ← live-updates with bonus + config
 *   [Situational Bonus? input]
 *   ── CONFIGURATION ──
 *   ┌────────────────────────────┐
 *   │ <configFields rows>        │  e.g. Abilities | Attack Mode | Roll Mode
 *   │ Roll Mode  [Public ▾]      │
 *   └────────────────────────────┘
 *   [ADVANTAGE] [NORMAL] [DISADVANTAGE]
 *
 * The three buttons each *submit* the roll with their corresponding mode.
 * Shift-click at the trigger site bypasses this modal entirely (quick-roll).
 */

type Advantage = 'normal' | 'adv' | 'dis';
type RollMode = 'publicroll' | 'gmroll' | 'blindroll' | 'selfroll';

const ROLL_MODE_OPTIONS: { value: RollMode; label: string }[] = [
    { value: 'publicroll', label: 'Public Roll' },
    { value: 'gmroll',     label: 'Private GM Roll' },
    { value: 'blindroll',  label: 'Blind GM Roll' },
    { value: 'selfroll',   label: 'Self Roll' },
];

/** A single configurable dropdown row inside the CONFIGURATION section. */
export interface ConfigField {
    key: string;
    label: string;
    initialValue: string;
    options: { value: string; label: string; disabled?:boolean }[];
}

/**
 * Live formula context — passed to `computeFormula` whenever the user changes
 * a configField or types in the situational bonus input. Includes every
 * configField's current value plus the situational bonus string.
 */
export interface FormulaContext extends Record<string, string> {
    situationalBonus: string;
}

export interface RollModalProps {
    rollType: string;
    rollKey: string;
    /** Primary heading (e.g. "Dexterity (Acrobatics) Check", "Attack Roll"). */
    label?: string;
    /** Smaller line under the title (character name, item name). */
    subtitle?: string;
    /**
     * Initial formula to display. When `computeFormula` is omitted, the modal
     * just appends ` + <situationalBonus>` to this string. When provided,
     * `computeFormula` takes over and replaces the displayed formula on every
     * state change.
     */
    formula?: string;
    /**
     * Optional reactive formula function. Receives the live config values +
     * situational bonus and returns the formula string to display. Use this
     * for cases where the formula depends on a config dropdown (e.g. skill
     * checks where switching the ability re-derives the total).
     */
    computeFormula?: (ctx: FormulaContext) => string;
    /** Shared prepared-rule compiler; null disables unsupported choices. */
    preparedDefaultMode?: -1 | 0 | 1;
    resolveFormula?: (options: Record<string, unknown>) => string | null;
    resolveCheck?: (options:Record<string,unknown>)=>{sourceMode?:-1|0|1;fixed?:boolean;unavailableReason?:string;defaultUnavailableReason?:string;ability?:string;label?:string}|undefined;
    /** Placeholder text for the situational bonus input. */
    bonusPlaceholder?: string;
    /** Roll-type-specific dropdowns (e.g. Abilities, Attack Mode). */
    configFields?: ConfigField[];
    /** Ordinary reported totals only; outcome-changing commands opt out. */
    manualAvailable?: boolean;
    /**
     * Called when a roll or manual result is submitted. Options carry
     * advantage, rollMode, situationalBonus, and any custom configField values.
     */
    onConfirm: (options: Record<string, unknown>) => void | Promise<void>;
    onClose: () => void;
}

export default function RollModal({
    label,
    subtitle,
    formula,
    computeFormula,
    resolveFormula,
    resolveCheck,
    preparedDefaultMode: initialDefaultMode = 0,
    bonusPlaceholder = 'Situational Bonus?',
    configFields = [],
    manualAvailable = false,
    onConfirm,
    onClose,
}: RollModalProps) {
    // Same browser preference used by Core's SDK RollDialog, DiceTray and
    // useActorSheet. The SDK currently exposes no separate preference hook.
    const [rollMode, setRollMode] = useState<RollMode>(() => {
        try {
            const saved = window.localStorage.getItem('sheetdelver_roll_mode');
            if (ROLL_MODE_OPTIONS.some(option => option.value === saved)) return saved as RollMode;
        } catch { /* Storage may be unavailable during rendering. */ }
        return 'publicroll';
    });
    const updateRollMode = (mode: RollMode) => {
        setRollMode(mode);
        try { window.localStorage.setItem('sheetdelver_roll_mode', mode); } catch { /* Session-only selection. */ }
    };
    const [manual, setManual] = useState(false);
    const [manualValue, setManualValue] = useState('');
    const [busy, setBusy] = useState(false);
    const submitting = useRef(false);
    const [error, setError] = useState('');
    const manualValid = manualValue.trim() !== '' && Number.isFinite(Number(manualValue))
        && Math.abs(Number(manualValue)) <= Number.MAX_SAFE_INTEGER;
    const [hoverMode, setHoverMode] = useState<Advantage>();
    const [focusMode, setFocusMode] = useState<Advantage>();
    // Keyboard activation follows focus; hover previews only in its absence.
    const previewMode = focusMode ?? hoverMode;
    const [bonus, setBonus] = useState<string>('');
    const [configValues, setConfigValues] = useState<Record<string, string>>(() =>
        Object.fromEntries(configFields.map(f => [f.key, f.initialValue]))
    );
    const configured=resolveCheck?.(configValues);
    const preparedDefaultMode=configured?.sourceMode??initialDefaultMode;

    // Live formula recompute. If the call site passed `computeFormula`, use it
    // (skill ability swap, attack-mode-aware formulas, etc.). Otherwise, just
    // append the situational bonus to the static base formula so the user can
    // see what they typed flowing into the roll.
    const displayedFormula = useMemo(() => {
        const ctx: FormulaContext = { ...configValues, situationalBonus: bonus };
        if (resolveFormula) return resolveFormula({ ...configValues, ...(previewMode ? {advantage:previewMode} : {}), ...(bonus.trim() ? { situationalBonus: bonus.trim() } : {}) });
        if (computeFormula) return computeFormula(ctx);
        const base = formula ?? '1d20';
        const trimmed = bonus.trim();
        return trimmed ? `${base} + ${trimmed}` : base;
    }, [formula, computeFormula, resolveFormula, configValues, bonus, previewMode]);

    const modeAvailable = (advantage: Advantage) => !resolveFormula || resolveFormula({...configValues, advantage, ...(!manual && bonus.trim() ? {situationalBonus:bonus.trim()} : {})}) !== null;

    const submit = async (advantage: Advantage) => {
        if (submitting.current || manual && !manualValid) return;
        const trimmed = bonus.trim();
        const options: Record<string, unknown> = {
            rollMode,
            advantage,
            ...configValues,
        };
        if (trimmed && !manual) options.situationalBonus = trimmed;
        if (resolveFormula && !resolveFormula(options)) return;
        if (manual) options.manualValue = Number(manualValue);
        submitting.current = true;
        setBusy(true);
        setError('');
        try { await onConfirm(options); onClose(); }
        catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to submit roll'); }
        finally { submitting.current = false; setBusy(false); }
    };

    return (
        <RollModalFrame title={configured?.label && configured.ability ? `${ABILITY_FULL_NAME[configured.ability]??configured.ability} (${configured.label}) Check` : label ?? 'Roll'} subtitle={subtitle} onClose={onClose}>
            {/* Formula row — live updates with bonus + config */}
            {!manual && <div style={{
                display: 'flex',
                alignItems: 'baseline',
                justifyContent: 'space-between',
                gap: 'var(--space-sm)',
                marginTop: 'var(--space-md)',
                marginBottom: 'var(--space-sm)',
            }}>
                <span style={{
                    fontSize: '15px',
                    fontFamily: 'var(--font-mono)',
                    fontWeight: 600,
                    color: 'var(--text-primary)',
                    fontVariantNumeric: 'tabular-nums',
                }}>
                    {displayedFormula ?? `Unavailable: ${playerMessage(configured?.unavailableReason??configured?.defaultUnavailableReason)??'Enter a supported bonus or choose another roll mode.'}`}
                </span>
                <span style={{
                    fontSize: '11px',
                    fontStyle: 'italic',
                    color: 'var(--text-muted)',
                    flexShrink: 0,
                }}>
                    Formula
                </span>
            </div>}

            {!manual && resolveFormula && !configured?.fixed && <small>Default: {preparedDefaultMode === 1 ? 'Advantage' : preparedDefaultMode === -1 ? 'Disadvantage' : 'Normal'}. Buttons select this roll’s mode.</small>}
            {/* Situational bonus input */}
            {!manual && <input
                type="text"
                disabled={busy || configured?.fixed}
                value={bonus}
                onChange={e => setBonus(e.target.value)}
                placeholder={bonusPlaceholder}
                aria-label="Situational bonus"
                aria-invalid={!(['normal','adv','dis'] as Advantage[]).some(modeAvailable)}
                style={inputStyle}
            />}

            {/* CONFIGURATION header */}
            <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-sm)',
                margin: 'var(--space-md) 0 var(--space-xs)',
            }}>
                <span style={{
                    fontSize: '9px',
                    fontWeight: 700,
                    color: 'var(--text-muted)',
                    textTransform: 'uppercase' as const,
                    letterSpacing: '0.1em',
                    flexShrink: 0,
                }}>
                    Configuration
                </span>
                <div style={{ flex: 1, height: '1px', background: 'var(--theme-border)', opacity: 0.5 }} />
            </div>

            <div style={{
                padding: 'var(--space-sm) var(--space-md)',
                border: '1px solid var(--theme-border)',
                borderRadius: 'var(--block-radius)',
                background: 'var(--surface-elevated)',
                marginBottom: 'var(--space-md)',
            }}>
                {configFields.map(field => (
                    <ConfigRow key={field.key} label={field.label}>
                        <select
                            value={configValues[field.key]}
                            disabled={busy}
                            aria-label={field.label}
                            onChange={e => setConfigValues(prev => ({ ...prev, [field.key]: e.target.value }))}
                            style={selectStyle}
                        >
                            {field.options.map(opt => (
                                <option key={opt.value} value={opt.value} disabled={opt.disabled}>{opt.label}</option>
                            ))}
                        </select>
                    </ConfigRow>
                ))}
                <ConfigRow label="Roll Mode">
                    <select
                        value={rollMode}
                        aria-label="Roll Mode"
                        disabled={busy}
                        onChange={e => updateRollMode(e.target.value as RollMode)}
                        style={selectStyle}
                    >
                        {ROLL_MODE_OPTIONS.map(opt => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                    </select>
                </ConfigRow>
            </div>

            {!manual && resolveFormula && displayedFormula !== null && !modeAvailable('adv') && <p>{configured?.fixed?'Advantage, disadvantage and situational bonuses do not apply to this roll.':'Advantage/disadvantage unavailable for this roll profile.'}</p>}
            {manualAvailable && <div style={{ marginBottom: 'var(--space-md)' }}>
                <button type="button" disabled={busy} aria-pressed={manual} onClick={() => {
                    setManual(value => !value); setHoverMode(undefined); setFocusMode(undefined);
                }}>{manual ? 'Revert to Roll' : 'Manual Input'}</button>
                {manual && <label style={{ display: 'block', marginTop: 'var(--space-sm)' }}>
                    Final total
                    <input type="number" step="any" aria-label="Final total" value={manualValue} disabled={busy}
                        onChange={event => setManualValue(event.target.value)} style={inputStyle}/>
                    <small>Include all modifiers. No dice are rolled or bonuses added.</small>
                </label>}
            </div>}
            {error && <p role="alert">{playerMessage(error)}</p>}
            {manual ? <AdvantageButton primary disabled={busy || !manualValid || !modeAvailable('normal')}
                onClick={() => submit('normal')}>{busy ? 'Sending…' : 'Send Result'}</AdvantageButton> : <>
            {/* Advantage / Normal / Disadvantage — each submits the roll */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 'var(--space-sm)' }}>
                <AdvantageButton primary={preparedDefaultMode === 1} disabled={busy || !modeAvailable('adv')} onPreview={() => setHoverMode('adv')} onPreviewEnd={() => setHoverMode(undefined)} onPreviewFocus={() => setFocusMode('adv')} onPreviewBlur={() => setFocusMode(undefined)} onClick={() => submit('adv')}>Advantage</AdvantageButton>
                <AdvantageButton disabled={busy || !modeAvailable('normal')} onPreview={() => setHoverMode('normal')} onPreviewEnd={() => setHoverMode(undefined)} onPreviewFocus={() => setFocusMode('normal')} onPreviewBlur={() => setFocusMode(undefined)} onClick={() => submit('normal')} primary={preparedDefaultMode === 0}>Normal</AdvantageButton>
                <AdvantageButton primary={preparedDefaultMode === -1} disabled={busy || !modeAvailable('dis')} onPreview={() => setHoverMode('dis')} onPreviewEnd={() => setHoverMode(undefined)} onPreviewFocus={() => setFocusMode('dis')} onPreviewBlur={() => setFocusMode(undefined)} onClick={() => submit('dis')}>Disadvantage</AdvantageButton>
            </div>
            </>}
        </RollModalFrame>
    );
}
