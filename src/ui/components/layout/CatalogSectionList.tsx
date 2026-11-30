'use client';
import React, { useState } from 'react';
import { resolveImage } from '@sheet-delver/sdk';
import type { RuleCell, RuleGroup, RuleSection } from '../../../rules/model';
import CatalogDetailModal from './CatalogDetailModal';

type Props = {
    group: RuleGroup; foundryUrl?: string; searchable?: boolean; grouped?: boolean;
    renderCell: (cell: RuleCell) => React.ReactNode;
    renderActions: (section: RuleSection) => React.ReactNode;
    renderDetails: (section: RuleSection) => React.ReactNode;
};
const conciseLabel = (label: string) => label.replace(/ \((?:base|source|stored|configured)\)/g, '').replace('Preparation state (0 unprepared, 1 prepared, 2 always)', 'Prepared');

/** All sheet lists consume the same model summaries and open the same detail surface. */
export default function CatalogSectionList({ group, foundryUrl, renderCell, renderActions, renderDetails, searchable = true, grouped = true }: Props) {
    const [query, setQuery] = useState(''), [selected, setSelected] = useState<string>();
    const detail = group.sections.find(section => section.id === selected);
    const visible = group.sections.filter(section => `${section.title} ${section.list?.group ?? ''}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
    const groups = [...new Set(visible.map(section => grouped ? section.list?.group ?? group.title : group.title))];
    groups.sort((a,b) => (visible.find(section => section.list?.group === a)?.list?.order ?? 0) - (visible.find(section => section.list?.group === b)?.list?.order ?? 0));
    return <div className="dnd-section-list" aria-label={group.title}>
        {searchable && group.sections.length > 0 && <input type="search" aria-label={`Search ${group.title.toLocaleLowerCase()}`} placeholder={`Search ${group.title.toLocaleLowerCase()}…`} value={query} onChange={event => setQuery(event.target.value)}/>}
        {!visible.length && <p className="dnd-list-empty" role="status">{group.sections.length ? 'No matches.' : `No ${group.title.toLocaleLowerCase()} recorded.`}</p>}
        {groups.map(label => <section className="dnd-list-group" key={label} aria-label={label}>
            <h2>{label}</h2><ul>{visible.filter(section => (grouped ? section.list?.group ?? group.title : group.title) === label).map(section => {
                const cells = section.list ? section.cells.filter(cell => section.list!.cells.includes(cell.id)) : section.cells.filter(cell => cell.summary || cell.edit || cell.roll || cell.formulaRoll).slice(0, 4);
                const quickRolls = (section.related ?? []).flatMap(action => action.cells.filter(cell => cell.roll || cell.formulaRoll).map(cell => ({action,cell})));
                const pending = section.cells.some(cell => cell.state === 'pending');
                return <li key={section.id}>
                    <div className="dnd-list-row">
                        <button type="button" className="dnd-list-name" aria-label={`View ${section.title}`} onClick={() => setSelected(section.id)}>
                            {section.img && <img src={resolveImage(section.img, foundryUrl)} alt=""/>}<span><strong>{section.title}</strong>{pending && <small>Details & limitations</small>}</span>
                        </button>
                        <dl>{cells.map(cell => <div key={cell.id} title={[cell.label,cell.note].filter(Boolean).join(' · ')}><dt>{conciseLabel(cell.label)}</dt><dd>{renderCell(cell)}</dd></div>)}{quickRolls.slice(0,2).map(({action,cell}) => <div key={`${action.id}:${cell.id}`} title={action.title}><dt>{conciseLabel(cell.label)}</dt><dd>{renderCell(cell)}</dd></div>)}
                            {quickRolls.length > 2 && <div><dt>Actions</dt><dd><button type="button" className="dnd-catalog-roll" onClick={() => setSelected(section.id)}>More actions</button></dd></div>}</dl>
                    </div>
                    <div className="dnd-list-actions">{renderActions(section)}</div>
                </li>;
            })}</ul>
        </section>)}
        {detail && <CatalogDetailModal section={detail} foundryUrl={foundryUrl} onClose={() => setSelected(undefined)} renderSection={renderDetails}/>}
    </div>;
}
