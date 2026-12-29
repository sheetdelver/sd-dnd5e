'use client';
import React, { useState } from 'react';
import CatalogProse from './CatalogProse';
import type { RuleEdit, RuleNarrative } from '../../../rules/model';
import RichTextModal from '../modals/RichTextModal';
import CatalogFilters from '../shared/CatalogFilters';
import {BACKGROUND_FILTERS, NOTE_FILTERS, narrativeFilterTag} from '../../../rules/shared/section-filters';

export default function CatalogNarrative({ entries, foundryUrl, onEdit, kind, background }: {
    entries: RuleNarrative[]; foundryUrl?: string;
    kind?: 'background' | 'notes'; background?: React.ReactNode;
    onEdit?: (edit: RuleEdit, value: string | number | boolean) => Promise<void>;
}) {
    const [editing, setEditing] = useState<RuleNarrative>();
    const [filter, setFilter] = useState('all');
    const visible = entries.filter(entry => filter === 'all' || narrativeFilterTag(entry) === filter);
    return <>
        {kind && <CatalogFilters label={`${kind === 'notes' ? 'Notes' : 'Background'} filters`} options={kind === 'notes' ? NOTE_FILTERS : BACKGROUND_FILTERS} value={filter} onChange={setFilter}/>}
        {(filter === 'all' || filter === 'background') && background}
        <div className="dnd-narrative">
        {!visible.length && <p role="status">No matching details.</p>}
        {visible.map(entry => <section className={`block-card ${entry.richText ? 'dnd-narrative-prose' : 'dnd-narrative-fact'}`} key={entry.id}>
            <header><h2 className="block-heading">{entry.title}</h2>{onEdit && <button type="button" className="dnd-sheet-action" aria-label={`Edit ${entry.title.toLowerCase()}`} onClick={() => setEditing(entry)}>Edit</button>}</header>
            {entry.value ? entry.richText ? <CatalogProse html={entry.value} foundryUrl={foundryUrl}/> : <p>{entry.value}</p> : <p className="dnd-narrative-empty">Nothing recorded.</p>}
        </section>)}
        {editing && <RichTextModal key={editing.id} title={`Edit ${editing.title.toLowerCase()}`} initialContent={editing.value}
            subtitle="Saved with this character; visible to people who can read these character details."
            onClose={() => setEditing(undefined)} onApply={async value => {
                if (value.length > 100_000) throw new Error('Please keep this entry below 100,000 characters.');
                if (!onEdit) throw new Error('Owner permission is required.');
                await onEdit({label:editing.title,path:editing.path,kind:'text',value:editing.value},value);
            }} plainText={!editing.richText}/>}
    </div></>;
}
