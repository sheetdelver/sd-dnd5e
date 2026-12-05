'use client';
import React, { useState } from 'react';
import type { RuleCell, RuleConsumption, RuleGroup, RuleSection } from '../../../rules/model';
import CatalogSectionList from './CatalogSectionList';

const known = (cell?: RuleCell) => cell && !['missing', 'pending'].includes(cell.state);
const levelOf = (section: RuleSection) => {
    const cell = section.cells.find(cell => cell.id === 'level');
    return known(cell) && typeof cell!.value === 'number' ? cell!.value : undefined;
};

/** Filters and counters consume evaluated descriptors, never raw Actor data. */
export default function CatalogSpells({ group, slots, foundryUrl, renderCell, renderActions, onCast }: {
    group: RuleGroup; slots: RuleCell[]; foundryUrl?: string;
    renderCell: (cell: RuleCell) => React.ReactNode;
    renderActions: (section: RuleSection) => React.ReactNode;
    onCast?: (value: RuleConsumption) => void;
}) {
    const [filter, setFilter] = useState('all');
    const levels = [...new Set([...group.sections.map(levelOf), ...slots.filter(cell => (cell.slotPool?.maximum ?? 0) > 0).map(cell => cell.slotPool!.level)])]
        .filter((level): level is number => typeof level === 'number' && level > 0 && level <= 9).sort((a,b) => a-b);
    const filters = [['all','All'], ['0','Cantrips'], ...levels.map(level => [String(level), `Level ${level}`]), ['concentration','Concentration'], ['ritual','Ritual']];
    const sections = group.sections.filter(section => {
        if (filter === 'all') return true;
        if (filter === 'concentration' || filter === 'ritual') {
            const cell = section.cells.find(cell => cell.id === (filter === 'ritual' ? 'ritual' : 'concentrationRequired'));
            return known(cell) && cell!.value === true;
        }
        return levelOf(section) === Number(filter);
    });
    const counters = (level: number) => level === 0 ? <span className="dnd-slot-counter">At will</span> : slots.filter(cell => cell.slotPool?.level === level && (cell.id !== 'pact' || cell.slotPool.maximum !== 0)).map(cell => {
        const pool = cell.slotPool!;
        const consumed = pool.current !== null && pool.maximum !== null ? Math.max(0, pool.maximum - pool.current) : null;
        return <div className="dnd-slot-counter" key={cell.id} aria-label={cell.label}>
            <span>{cell.id === 'pact' ? 'Pact slots' : 'Slots'}</span>
            {renderCell(cell)}<span>{consumed === null ? 'Unavailable' : `${pool.current} available · ${consumed} consumed`}</span>
        </div>;
    });
    return <div className="dnd-spells">
        <nav className="dnd-spell-filters" aria-label="Spell filters">{filters.map(([id,label]) => <button type="button" key={id} aria-pressed={filter === id} onClick={() => setFilter(id)}>{label}</button>)}</nav>
        <CatalogSectionList group={{...group, sections}} foundryUrl={foundryUrl} renderCell={renderCell} renderActions={renderActions}
            groupHeader={(_, entries) => counters(levelOf(entries[0]) ?? -1)}
            leading={(section, inspect) => {
                const level = levelOf(section);
                if (level === 0) return <span className="dnd-spell-cast-label">At will</span>;
                const choices = (section.related ?? []).flatMap(action => action.consumption ? [action.consumption] : []);
                if (level === undefined || !choices.length) return null;
                return <button type="button" className="dnd-spell-cast" disabled={!onCast} aria-label={`Cast ${section.title}`} onClick={() => choices.length === 1 ? onCast?.(choices[0]) : inspect()}>Cast</button>;
            }}/>
        {levels.filter(level => !sections.some(section => levelOf(section) === level) && (filter === 'all' || filter === String(level))).map(level => <section key={level} className="dnd-list-group dnd-spell-group" aria-label={`Level ${level}`}>
            <div className="dnd-list-heading"><h2>Level {level}</h2>{counters(level)}</div><p className="dnd-list-empty">No spells at this level.</p>
        </section>)}
    </div>;
}
