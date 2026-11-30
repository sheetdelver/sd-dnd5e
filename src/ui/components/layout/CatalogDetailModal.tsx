'use client';
import React from 'react';
import { resolveImage } from '@sheet-delver/sdk';
import type { RuleSection } from '../../../rules/model';
import BaseModal from '../shared/BaseModal';

/** One inspection surface for inventory, spells, actions, features and character summaries. */
export default function CatalogDetailModal({ section, foundryUrl, onClose, renderSection }: {
    section: RuleSection; foundryUrl?: string; onClose: () => void; renderSection: (section: RuleSection) => React.ReactNode;
}) {
    return <BaseModal open title={section.title.replace(/ \(base\)/g, '')} onClose={onClose} maxWidth={620}>
        {section.img && <img className="dnd-inventory-detail-image" src={resolveImage(section.img, foundryUrl)} alt=""/>}
        {renderSection(section)}
        {!!section.related?.length && <section className="dnd-detail-activities" aria-label="Item actions">
            <h3>Actions</h3>{section.related.map(action => <div key={action.id}><h4>{action.title}</h4>{renderSection(action)}</div>)}
        </section>}
    </BaseModal>;
}
