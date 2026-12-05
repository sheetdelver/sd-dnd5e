'use client';
import React, { useState } from 'react';
import {useDiagnosticText} from '../shared/DeveloperDiagnostics';
import CatalogFilters from '../shared/CatalogFilters';
import {matchesSectionFilter, type SheetFilter} from '../../../rules/shared/section-filters';
import { resolveImage } from '@sheet-delver/sdk';
import type { RuleCell, RuleGroup, RuleSection } from '../../../rules/model';
import { primaryActionPresentation } from '../../../rules/shared/presentation';
import CatalogDetailModal from './CatalogDetailModal';

type Props = {
    filters?: readonly SheetFilter[];
    group: RuleGroup; foundryUrl?: string; searchable?: boolean; grouped?: boolean;
    groupHeader?: (label: string, sections: RuleSection[]) => React.ReactNode;
    leading?: (section: RuleSection, inspect: () => void) => React.ReactNode;
    renderCell: (cell: RuleCell) => React.ReactNode;
    renderActions: (section: RuleSection) => React.ReactNode;
};
const conciseLabel = (label: string) => label.replace(/ \((?:base|source|stored|configured)\)/g, '').replace('Preparation state (0 unprepared, 1 prepared, 2 always)', 'Preparation');

/** All sheet lists consume the same model summaries and open the same detail surface. */
export default function CatalogSectionList({ group, foundryUrl, renderCell, renderActions, searchable = true, grouped = true, groupHeader, leading, filters }: Props) {
    const diagnosticText=useDiagnosticText();
    const [filter, setFilter] = useState('all');
    const [query, setQuery] = useState(''), [selected, setSelected] = useState<string>();
    const detail = group.sections.find(section => section.id === selected);
    const visible = group.sections.filter(section => (!filters || matchesSectionFilter(section, filter)) && `${section.title} ${section.list?.group ?? ''} ${section.list?.context?.join(' ') ?? ''}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
    const groups = [...new Set(visible.map(section => grouped ? section.list?.group ?? group.title : group.title))];
    groups.sort((a,b) => (visible.find(section => section.list?.group === a)?.list?.order ?? 0) - (visible.find(section => section.list?.group === b)?.list?.order ?? 0));
    return <div className="dnd-section-list" aria-label={group.title}>
        {filters && <CatalogFilters label={`${group.title} filters`} options={filters} value={filter} onChange={setFilter}/>}
        {searchable && group.sections.length > 0 && <input type="search" aria-label={`Search ${group.title.toLocaleLowerCase()}`} placeholder={`Search ${group.title.toLocaleLowerCase()}…`} value={query} onChange={event => setQuery(event.target.value)}/>}
        {!visible.length && <p className="dnd-list-empty" role="status">{group.sections.length ? 'No matches.' : `No ${group.title.toLocaleLowerCase()} recorded.`}</p>}
        {groups.map(label => <section className={`dnd-list-group ${group.id === 'spells' ? 'dnd-spell-group' : ''}`} key={label} aria-label={label}>
            <div className="dnd-list-heading"><h2>{label}</h2>{groupHeader?.(label, visible.filter(section => section.list?.group === label))}</div>{group.id === 'spells' && <div className="dnd-spell-head" aria-hidden="true">{['Spell','Preparation','Time','Range','Target','Uses','Rolls'].map(title => <span key={title}>{title}</span>)}</div>}<ul>{visible.filter(section => (grouped ? section.list?.group ?? group.title : group.title) === label).map(section => {
                const cells = section.list ? section.list.cells.flatMap(id => section.cells.filter(cell => cell.id === id)) : section.cells.filter(cell => cell.summary || cell.edit || cell.roll || cell.formulaRoll).slice(0, 4);
                const primary = primaryActionPresentation(section);
                const quickRolls = primary.entries;
                const pending = section.cells.some(cell => cell.state === 'pending' && (section.list?.cells.includes(cell.id) || cell.id === 'availability'));
                return <li key={section.id}>
                    <div className={`dnd-list-row ${section.list?.kind === 'spell' ? 'dnd-spell-row' : ''}`}>
                        <div className="dnd-list-identity">{leading?.(section, () => setSelected(section.id))}<button type="button" className="dnd-list-name" aria-label={`View ${section.title}`} onClick={() => setSelected(section.id)}>
                            {section.img && <img src={resolveImage(section.img, foundryUrl)} alt=""/>}<span><strong>{section.title}</strong>{!!section.list?.context?.length && <small>{section.list.context.join(' · ')}</small>}{pending && <small>Some actions unavailable</small>}</span>
                        </button></div>
                        <dl>{cells.map(cell => <div key={cell.id} title={[cell.label,diagnosticText(cell.note)].filter(Boolean).join(' · ')}><dt>{conciseLabel(cell.label)}</dt><dd>{cell.state === 'missing' || cell.value === 'No configured limit' ? <span title="Not recorded or not applicable">—</span> : renderCell(cell)}</dd></div>)}
                            {(quickRolls.length > 0 || section.list?.kind === 'spell') && <div className="dnd-row-shortcuts"><dt>{primary.name ?? 'Rolls'}</dt><dd>
                                {quickRolls.map(({action,cell,label,shortLabel}) => <span key={`${action.id}:${cell.id}`} title={label}><small>{shortLabel}</small>{renderCell(cell)}</span>)}
                                {!quickRolls.length && '—'}
                                {primary.more && <button type="button" className="dnd-catalog-roll" onClick={() => setSelected(section.id)}>More actions</button>}
                            </dd></div>}
                        </dl>
                    </div>
                    <div className="dnd-list-actions">{renderActions(section)}</div>
                </li>;
            })}</ul>
        </section>)}
        {detail && <CatalogDetailModal section={detail} foundryUrl={foundryUrl} onClose={() => setSelected(undefined)} renderCell={renderCell} renderActions={renderActions}/>}
    </div>;
}
