'use client';

import React, { useState } from 'react';
import { resolveImage } from '@sheet-delver/sdk';
import type { CharacterRulesModel, RuleGroup } from '../../../rules/model';
import { useSheetSetting } from '../shared/useSheetSetting';

/** Pure model renderer: adding a field or completing a catalog rule needs no UI branch. */
export function CatalogGroup({ group }: { group: RuleGroup }) {
    return <div className="dnd-rules-grid">
        {!group.sections.length && <p className="dnd-rules-empty">No {group.title.toLowerCase()} recorded.</p>}
        {group.sections.map(section => <section key={section.id} className="dnd-rules-card" data-rule={section.ruleId}>
            <h2>{section.title}</h2>
            <dl>{section.cells.map(cell => <div key={cell.id} className={`dnd-rules-cell dnd-rules-${cell.state}`}>
                <dt>{cell.label}</dt>
                <dd>{cell.state === 'pending' ? <span className="dnd-rules-stub">Not mapped yet</span>
                    : cell.state === 'missing' ? <span className="dnd-rules-muted">Not recorded</span>
                    : typeof cell.value === 'boolean' ? (cell.value ? 'Yes' : 'No') : cell.value}</dd>
                {cell.note && <small>{cell.note}</small>}
            </div>)}</dl>
            <details className="dnd-rules-reference"><summary>Mapping reference</summary><code>{section.ruleId}</code></details>
        </section>)}
    </div>;
}

export default function CatalogView({ model, foundryUrl }: { model: CharacterRulesModel; foundryUrl?: string }) {
    const [selected, setSelected] = useState('overview');
    const [theme] = useSheetSetting<string>('theme', 'paladin');
    const group = model.groups.find(entry => entry.id === selected) ?? model.groups[0];
    return <div className="dnd-rules-sheet" data-theme={theme}>
        <header className="dnd-rules-header">
            {model.img && <img src={resolveImage(model.img, foundryUrl)} alt="" />}
            <div><h1>{model.name}</h1><p>Character sheet</p></div>
        </header>
        <p className="dnd-rules-notice">Mapping in progress. Stored and base values are labeled; unfinished calculations appear below.</p>
        <nav className="dnd-rules-tabs" aria-label="Character sections">
            {model.groups.map(entry => <button key={entry.id} type="button" aria-pressed={entry.id === group?.id}
                onClick={() => setSelected(entry.id)}>{entry.title}</button>)}
        </nav>
        {group && <CatalogGroup group={group} />}
    </div>;
}
