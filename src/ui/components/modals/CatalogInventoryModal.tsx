'use client';
import React,{useState} from 'react';
import type {InventoryChoice} from '../../../rules/shared/inventory';
import {useCharacterOperation} from '../shared/useCharacterOperation';
import BaseModal from '../shared/BaseModal';
export default function CatalogInventoryModal({items,onClose}:{items:InventoryChoice[];onClose:()=>void}){
    const [itemId,setItem]=useState(items[0]?.id??''),[destination,setDestination]=useState(items[0]?.container??'');
    const item=items.find(row=>row.id===itemId),command=useCharacterOperation('/api/modules/dnd5e/inventory/move','dnd5e-inventory-move-v1');
    return <BaseModal open onClose={onClose} title="Move inventory item" maxWidth={600}><div className="dnd5e-recovery-review">
        {!command.operation&&<>
            <label>Item <select aria-label="Item to move" value={itemId} disabled={command.busy} onChange={e=>{setItem(e.target.value);setDestination(items.find(row=>row.id===e.target.value)?.container??'');}}>{items.map(row=><option key={row.id} value={row.id}>{row.label}</option>)}</select></label>
            <label>Container <select aria-label="Destination container" value={destination} disabled={command.busy} onChange={e=>setDestination(e.target.value)}>{item?.destinations.map(row=><option key={row.id} value={row.id}>{row.label}</option>)}</select></label>
            <p>Moving a container keeps its contents together. Capacity is shown on the inventory card.</p>
            <button type="button" disabled={command.busy||!command.connected||!item||destination===item.container||!item.destinations.some(row=>row.id===destination)} onClick={()=>void command.run('move',{itemId,destination})}>Move item</button>
        </>}
        {command.operation&&<button type="button" disabled={command.busy||!command.connected} onClick={()=>void command.run('status')}>Check move status</button>}
        {command.message&&<p role="status">{command.message}</p>}
        {command.operation&&!command.busy&&command.message&&<button type="button" onClick={command.clear}>I have checked the inventory</button>}
    </div></BaseModal>;
}
