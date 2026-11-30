'use client';

import React, { useState } from 'react';
import { resolveImage } from '@sheet-delver/sdk';
import type { RuleCell, RuleSection } from '../../../rules/model';
import BaseModal from '../shared/BaseModal';

type Props = {
    items: RuleSection[];
    currency?: RuleSection;
    carrying?: RuleSection;
    foundryUrl?: string;
    renderCell: (cell: RuleCell) => React.ReactNode;
    renderDetails: (section: RuleSection) => React.ReactNode;
    onManage?: () => void;
};
const CATEGORIES = ['Weapons', 'Equipment', 'Consumables', 'Tools', 'Containers', 'Loot', 'Other items'];
const find = (section: RuleSection | undefined, id: string) => section?.cells.find(cell => cell.id === id);

/** Presentation only: grouping metadata, calculated weights and edit descriptors come from the shared model. */
export default function CatalogInventory({ items, currency, carrying, foundryUrl, renderCell, renderDetails, onManage }: Props) {
    const [query, setQuery] = useState('');
    const [selected, setSelected] = useState<string>();
    const detail = [...items, ...(carrying ? [carrying] : [])].find(item => item.id === selected);
    const visible = items.filter(item => `${item.title} ${item.inventoryCategory ?? ''} ${item.containerLabel ?? ''}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
    const value = (cell?: RuleCell) => cell ? renderCell(cell) : <span aria-label="Not applicable">—</span>;
    const optional = (cell?: RuleCell) => cell && cell.state !== 'missing' && cell.value !== 'No configured limit' ? value(cell) : <span aria-label="Not applicable">—</span>;
    return <div className="dnd-inventory">
        <div className="dnd-inventory-wallet block-card" aria-label="Currency">
            {currency?.cells.map(cell => <label key={cell.id}><span>{cell.label}</span>{value(cell)}</label>)}
        </div>
        {carrying && <button type="button" className="dnd-inventory-carry" onClick={() => setSelected(carrying.id)} aria-label="View carrying capacity details">
            <span>Carried <strong>{value(find(carrying, 'weight'))}</strong></span><span>Capacity <strong>{value(find(carrying, 'capacity'))}</strong></span><span aria-hidden="true">ⓘ</span>
        </button>}
        <div className="dnd-inventory-toolbar">
            <input type="search" aria-label="Search inventory" placeholder="Search inventory…" value={query} onChange={event => setQuery(event.target.value)}/>
            {onManage && <button type="button" className="dnd-sheet-action" onClick={onManage}>Manage inventory</button>}
        </div>
        {!visible.length && <p role="status">{items.length ? 'No items match your search.' : 'No inventory items.'}</p>}
        {CATEGORIES.map(category => {
            const entries = visible.filter(item => (item.inventoryCategory ?? 'Other items') === category);
            if (!entries.length) return null;
            return <section className="dnd-inventory-group" key={category} aria-label={category}>
                <h2>{category} <span>{entries.length}</span></h2>
                <table><thead><tr><th scope="col">Item</th><th scope="col">Value each</th><th scope="col">Weight</th><th scope="col">Qty</th><th scope="col">Uses</th></tr></thead>
                    <tbody>{entries.map(item => <tr key={item.id}>
                        <td className="dnd-inventory-name"><button type="button" onClick={() => setSelected(item.id)} aria-label={`View ${item.title}`}>
                            {item.img && <img src={resolveImage(item.img, foundryUrl)} alt=""/>}<span><strong>{item.title}</strong>
                                <small>{[item.containerLabel ? `In ${item.containerLabel}` : '', find(item, 'equipped')?.value === true ? 'Equipped' : '', find(item, 'attuned')?.value === true ? 'Attuned' : '', find(item, 'identified')?.value === 'Unidentified' ? 'Unidentified' : ''].filter(Boolean).join(' · ')}</small></span>
                        </button></td>
                        <td data-label="Value each">{optional(find(item, 'value'))}{find(item, 'value')?.value != null && find(item, 'denomination')?.value != null && <> {value(find(item, 'denomination'))}</>}</td>
                        <td data-label="Weight">{optional(find(item, 'weight'))}</td>
                        <td data-label="Qty">{optional(find(item, 'quantity'))}</td>
                        <td data-label="Uses">{optional(find(item, 'uses'))}</td>
                    </tr>)}</tbody>
                </table>
            </section>;
        })}
        {detail && <BaseModal open title={detail.title} onClose={() => setSelected(undefined)} maxWidth={620}>
            {detail.img && <img className="dnd-inventory-detail-image" src={resolveImage(detail.img, foundryUrl)} alt=""/>}
            {renderDetails(detail)}
        </BaseModal>}
    </div>;
}
