'use client';
import React, { useState } from 'react';
import type { RuleCell, RuleConsumption, RuleEdit, RuleGroup, RuleSection } from '../../../rules/model';
import { useSDK } from '@sheet-delver/sdk/react';
import { useSheet } from '../shared/SheetContext';
import SpellSlotCounter from '../shared/SpellSlotCounter';
import CatalogSectionList from './CatalogSectionList';
import CatalogFilters from '../shared/CatalogFilters';
import type {SheetFilter} from '../../../rules/shared/section-filters';

const known = (cell?: RuleCell) => cell && !['missing', 'pending'].includes(cell.state);
const levelOf = (section: RuleSection) => {
    const cell = section.cells.find(cell => cell.id === 'level');
    return known(cell) && typeof cell!.value === 'number' ? cell!.value : undefined;
};

/** Filters and counters consume evaluated descriptors, never raw Actor data. */
export default function CatalogSpells({ group, slots, foundryUrl, renderCell, renderActions, onCast, onSlotEdit, casting }: {
    group: RuleGroup; slots: RuleCell[]; foundryUrl?: string;
    renderCell: (cell: RuleCell) => React.ReactNode;
    renderActions: (section: RuleSection) => React.ReactNode;
    onSlotEdit?: (edit: RuleEdit, value: string | number | boolean) => Promise<void>;
    casting?: RuleConsumption;
    onCast?: (value: RuleConsumption) => void;
}) {
    const [filter, setFilter] = useState('all');
    const { actor } = useSheet(), { worldId, isConnected } = useSDK();
    const scope = JSON.stringify([worldId, actor?._id ?? actor?.id]);
    const levels = [...new Set([...group.sections.map(levelOf), ...slots.filter(cell => (cell.slotPool?.maximum ?? 0) > 0).map(cell => cell.slotPool!.level)])]
        .filter((level): level is number => typeof level === 'number' && level > 0 && level <= 9).sort((a,b) => a-b);
    const filters: SheetFilter[] = [['all','All'], ['0','Cantrips'], ...levels.map((level): SheetFilter => [String(level), `Level ${level}`]), ['concentration','Concentration'], ['ritual','Ritual']];
    const sections = group.sections.filter(section => {
        if (filter === 'all') return true;
        if (filter === 'concentration' || filter === 'ritual') {
            const cell = section.cells.find(cell => cell.id === (filter === 'ritual' ? 'ritual' : 'concentrationRequired'));
            return known(cell) && cell!.value === true;
        }
        return levelOf(section) === Number(filter);
    });
    const counters = (level: number) => level === 0 ? <span className="dnd-slot-counter">At will</span> : slots.filter(cell => cell.slotPool?.level === level && (cell.id !== 'pact' || cell.slotPool.maximum !== 0)).map(cell => {
        return <SpellSlotCounter key={`${scope}:${cell.id}`} cell={cell} onEdit={isConnected ? onSlotEdit : undefined} locked={!!casting}/>;
    });
    return <div className="dnd-spells">
        <CatalogFilters label="Spell filters" options={filters} value={filter} onChange={setFilter}/>
        <CatalogSectionList group={{...group, sections}} foundryUrl={foundryUrl} renderCell={renderCell} renderActions={renderActions}
            groupHeader={(_, entries) => counters(levelOf(entries[0]) ?? -1)}
            leading={(section, inspect) => {
                const level = levelOf(section);
                if (level === 0) return <span className="dnd-spell-cast-label">At will</span>;
                const choices = (section.related ?? []).flatMap(action => action.consumption ? [action.consumption] : []);
                if (level === undefined || !choices.length) return null;
                // Costs determine Use/Cast. Qualified damage alternatives share a
                // payment; arbitrary activities still open their existing inspector.
                return <span className="dnd-spell-methods">{(['Use','Cast'] as const).map(label=>{
                    const methods=choices.filter(choice=>choice.quick?.label===label);
                    const unique=[...new Map(methods.map(choice=>[choice.quick?.group??choice.activityId,choice])).values()];
                    if(!unique.length)return null;
                    const active=methods.some(choice=>choice.itemId===casting?.itemId&&choice.activityId===casting?.activityId);
                    const available=unique.some(choice=>choice.quick?.available);
                    return <button key={label} type="button" className="dnd-spell-cast" disabled={!onCast||!isConnected||!!casting||!available} aria-busy={active} aria-label={`${label} ${section.title}`}
                        title={!available?unique.map(choice=>choice.quick?.reason).filter(Boolean).join(' '):label==='Use'?'Use the configured limited use':'Spend a spell slot'}
                        onClick={()=>unique.length===1?onCast?.({...unique[0],defaultSlot:unique[0].quick!.slot}):inspect()}>
                        {active?<><span className="dnd-cast-spinner" aria-hidden="true"/><span className="dnd-sr-only">{label==='Use'?'Using':'Casting'}</span></>:label}
                    </button>;
                })}</span>;
            }}/>
        {levels.filter(level => !sections.some(section => levelOf(section) === level) && (filter === 'all' || filter === String(level))).map(level => <section key={level} className="dnd-list-group dnd-spell-group" aria-label={`Level ${level}`}>
            <div className="dnd-list-heading"><h2>Level {level}</h2>{counters(level)}</div><p className="dnd-list-empty">No spells at this level.</p>
        </section>)}
    </div>;
}
