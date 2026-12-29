'use client';
import React, { useContext, useEffect, useId, useRef, useState } from 'react';
import { resolveImage } from '@sheet-delver/sdk';
import type { RuleCell, RuleSection } from '../../../rules/model';
import { inspectorSummary,isPlayableActivity } from '../../../rules/shared/presentation';
import {playerMessage} from '../../preparationIssues';
import CatalogProse from './CatalogProse';
import {DeveloperOnly,useDiagnosticText,useDeveloperDiagnostics} from '../shared/DeveloperDiagnostics';
import BaseModal from '../shared/BaseModal';
import {PaidActivityContext} from '../shared/ActivityEffectControl';

export type DetailRenderer = {
    renderCell: (cell: RuleCell) => React.ReactNode;
    renderActions: (section: RuleSection) => React.ReactNode;
};
const cleanLabel = (value: string) => value.replace(/ \((?:base|source|stored|configured)\)/g, '').replace('Preparation state (0 unprepared, 1 prepared, 2 always)', 'Prepared');

/** One inspector over evaluated sections. No document preparation or new commands. */
export default function CatalogDetailModal({ section, foundryUrl, onClose, renderCell, renderActions }: DetailRenderer & {
    section: RuleSection; foundryUrl?: string; onClose: () => void;
}) {
    const id = useId(),diagnosticText=useDiagnosticText(),diagnostics=useDeveloperDiagnostics();
    const paidUseId = useContext(PaidActivityContext)?.operationId;
    const initialPaidUseId = useRef(paidUseId);
    useEffect(() => {
        // Only a newly confirmed use moves the player to its inline follow-through.
        // Cancellation/failed refresh retain this inspector; reopening it after a
        // completed use must remain possible without dismissing it again.
        if (paidUseId && paidUseId !== initialPaidUseId.current) onClose();
    }, [paidUseId, onClose]);
    const hasOwnActions = section.ruleId.startsWith('activities/') || !!(section.enchantment || section.spellCache || section.consumption);
    const entries = [...(hasOwnActions ? [section] : []), ...(section.related ?? [])];
    const actions = entries.filter(isPlayableActivity);
    const inactive = entries.filter(entry=>['inactive','unresolved'].includes(entry.activityPresentation?.role??''));
    const templates = entries.filter(entry=>entry.activityPresentation?.role==='template');
    const tabs = [
        ...(section.description ? [['description', 'Description']] : []),
        ...(actions.length ? [['actions', 'Actions']] : []),
        ...(section.effects?.length ? [['effects', 'Effects']] : []),
        ['details', 'Details'],
    ];
    const [selected, setSelected] = useState(tabs[0][0]);
    const active = tabs.some(([key]) => key === selected) ? selected : tabs[0][0];
    const summary = inspectorSummary(section);
    const fields = (cells: RuleCell[]) => <dl className="dnd-inspector-fields">{cells.filter(cell=>!cell.technical||diagnostics).map(cell => <div key={cell.id} className={cell.state === 'pending' ? 'dnd-inspector-unavailable' : undefined}>
        <dt>{cleanLabel(cell.label)}{cell.detail && <small>{cell.detail}</small>}</dt><dd>{renderCell(cell)}</dd>
        {cell.note && <small>{diagnosticText(cell.note)}</small>}
    </div>)}</dl>;
    const activity = (entry: RuleSection, index: number) => {
        const primary = entry.cells.filter(cell => cell.summary || cell.roll || cell.formulaRoll || cell.edit || cell.hitDie);
        const remaining = entry.cells.filter(cell => !primary.includes(cell));
        return <details className="dnd-inspector-action" key={entry.id} open={actions.length === 1 || index === 0}>
            <summary>{entry.title}</summary>
            {fields(primary)}<div className="dnd-inspector-controls">{renderActions(entry)}</div>
            {!!remaining.length && <details className="dnd-inspector-reference"><summary>Details</summary>{fields(remaining)}</details>}
        </details>;
    };
    return <BaseModal open title={section.title.replace(/ \(base\)/g, '')} onClose={onClose} maxWidth={720}>
        <div className="dnd-inspector">
            <div className="dnd-inspector-summary">
                {section.img && <img src={resolveImage(section.img, foundryUrl)} alt=""/>}
                <div>{section.list?.group && <p className="dnd-inspector-kind">{section.list.group}{section.list.context?.length ? ` · ${section.list.context.join(' · ')}` : ''}</p>}
                    {!!summary.length && <dl>{summary.map(({key,label,cell}) => <div key={key}><dt>{cleanLabel(label)}</dt><dd>{renderCell(cell)}</dd></div>)}</dl>}
                </div>
            </div>
            <nav className="dnd-inspector-tabs" aria-label="Detail sections">
                {tabs.map(([key, name]) => <button type="button" key={key} aria-pressed={active === key} aria-controls={id} onClick={() => setSelected(key)}>{name}{key === 'effects' ? ` (${section.effects!.length})` : key === 'actions' ? ` (${actions.length})` : ''}</button>)}
            </nav>
            <section id={id} className="dnd-inspector-panel" aria-label={tabs.find(([key]) => key === active)?.[1]}>
                {active === 'description' && <><CatalogProse html={section.description ?? ''} foundryUrl={foundryUrl}/>{section.descriptionNotice && <p className="dnd-sheet-footnote">{section.descriptionNotice}</p>}</>}
                {active === 'actions' && actions.map(activity)}
                {active === 'effects' && section.effects?.map(effect => <details className="dnd-inspector-action" key={effect.id} open>
                    <summary>{effect.title}</summary>{fields(effect.cells)}
                </details>)}
                {active === 'details' && <>{fields(section.cells)}{templates.length>0&&<details className="dnd-inspector-reference"><summary>Attached activity templates ({templates.length})</summary><p>These definitions are used on the receiving item or form after their granting effect is applied. They are not separate actions on this source.</p>{templates.map(entry=><div key={entry.id}><h3>{entry.title}</h3>{fields(entry.cells.map(({roll,formulaRoll,edit,hitDie,...cell})=>cell))}</div>)}</details>}{inactive.length>0&&<details className="dnd-inspector-reference"><summary>Inactive or unresolved activities ({inactive.length})</summary>{inactive.map(entry=><div key={entry.id}><h3>{entry.title}</h3><p>{entry.activityPresentation?.role==='inactive'?'Inactive':'Status unresolved'} · {playerMessage(entry.activityPresentation?.reason)}</p>{fields(entry.cells.map(({roll,formulaRoll,edit,hitDie,...cell})=>cell))}</div>)}</details>}<DeveloperOnly><details className="dnd-inspector-reference"><summary>Calculation reference</summary><code>{section.ruleId}</code></details></DeveloperOnly></>}
            </section>
        </div>
    </BaseModal>;
}
