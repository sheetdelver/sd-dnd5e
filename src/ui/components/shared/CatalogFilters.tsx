'use client';
import React from 'react';
import type { SheetFilter } from '../../../rules/shared/section-filters';

export default function CatalogFilters({label, options, value, onChange}: {
    label: string; options: readonly SheetFilter[]; value: string; onChange: (value: string) => void;
}) {
    return <nav className="dnd-catalog-filters" aria-label={label}>
        {options.map(([id,title]) => <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>{title}</button>)}
    </nav>;
}
