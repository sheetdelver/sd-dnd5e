'use client';
import React,{useContext,useEffect,useState} from 'react';
import {SDKContext} from '@sheet-delver/sdk/react';
import type {InventoryChoice} from '../../../rules/shared/inventory';
import {INVENTORY_TYPES} from '../../../rules/shared/inventory';
import {useCharacterOperation} from '../shared/useCharacterOperation';
import CharacterOperationFeedback from '../shared/CharacterOperationFeedback';
import BaseModal from '../shared/BaseModal';
import {useSheet} from '../shared/SheetContext';
type Mode='move'|'add'|'create'|'edit'|'remove'|'transfer';
type Source={uuid:string;name:string;type:string;identified:boolean};
async function readSources(response:Response){
    // Proxy/network recovery responses may be plain text, not module JSON.
    const data=await response.json().catch(()=>null);
    if(!response.ok||!data)throw Error(typeof data?.error==='string'?data.error:'Items are unavailable. Try again when the world reconnects.');
    return data;
}
export default function CatalogInventoryModal({items,onClose}:{items:InventoryChoice[];onClose:()=>void}){
    const {actor}=useSheet();
    const [recipients,setRecipients]=useState<{id:string;name:string}[]>([]),[recipientId,setRecipient]=useState('');
    const sdk=useContext(SDKContext),[mode,setMode]=useState<Mode>(items.length?'move':'add');
    const [itemId,setItem]=useState(items[0]?.id??''),[destination,setDestination]=useState(items[0]?.container??'');
    const [name,setName]=useState(items[0]?.label??''),[quantity,setQuantity]=useState(items[0]?.quantity??1);
    const [page,setPage]=useState(1),[sources,setSources]=useState<Source[]>([]),[more,setMore]=useState(false),[loading,setLoading]=useState(false),[error,setError]=useState(''),[uuid,setUuid]=useState('');
    const [search,setSearch]=useState(''),[source,setSource]=useState('all'),[packs,setPacks]=useState<{id:string;label:string}[]>([]),[retry,setRetry]=useState(0);
    const item=items.find(row=>row.id===itemId),move=useCharacterOperation('/api/modules/dnd5e/inventory/move','dnd5e-inventory-move-v1');
    const edit=useCharacterOperation('/api/modules/dnd5e/inventory/items','dnd5e-inventory-items-v1');
    const transfer=useCharacterOperation('/api/modules/dnd5e/inventory/transfer','dnd5e-inventory-transfer-v1');
    const command=move.operation?move:edit.operation?edit:transfer.operation?transfer:mode==='move'?move:mode==='transfer'?transfer:edit;
    useEffect(()=>{
        if(mode!=='transfer'||!sdk?.isConnected)return;let active=true;setError('');setRecipients([]);setRecipient('');
        void sdk.fetchWithAuth('/api/modules/dnd5e/inventory/recipients').then(async response=>{const data=await readSources(response);if(active)setRecipients((data.actors??[]).filter((row:{id:string})=>row.id!==actor?._id));}).catch(cause=>{if(active)setError(cause instanceof Error?cause.message:'Characters unavailable');});
        return ()=>{active=false;};
    },[sdk,mode,actor?._id]);
    useEffect(()=>{
        if(mode!=='add'||!sdk?.isConnected)return;
        let active=true;setLoading(true);setError('');setSources([]);setUuid('');
        const params=new URLSearchParams({page:String(page),pageSize:'100',inventoryOnly:'true',search});
        if(source==='world')params.set('worldOnly','true');
        else if(source!=='all')params.set('packId',source);
        const timer=setTimeout(()=>{void sdk.fetchWithAuth(`/api/modules/dnd5e/content?${params}`).then(async response=>{
            const data=await readSources(response);
            if(!active)return;
            const rows=[...(data.catalog?.rows??[]),...(data.world?.rows??[])].filter((row:Source)=>row.identified&&INVENTORY_TYPES.has(row.type));
            setPacks((data.packs??[]).filter((pack:{availability:string})=>pack.availability==='declared'));
            setSources(rows);setUuid(rows[0]?.uuid??'');setMore(Math.max(data.catalog?.total??0,data.world?.total??0)>page*100);
        }).catch(cause=>{if(active)setError(cause instanceof Error?cause.message:'Sources unavailable');}).finally(()=>{if(active)setLoading(false);});},200);
        return ()=>{active=false;clearTimeout(timer);};
    },[sdk,mode,page,search,source,retry]);
    const select=(id:string)=>{const row=items.find(item=>item.id===id);setItem(id);setDestination(row?.container??'');setName(row?.label??'');setQuantity(row?.quantity??1);};
    const valid=Number.isSafeInteger(quantity)&&quantity>=1&&quantity<=1e6;
    const canSubmit=mode==='transfer'?!!item&&!!recipientId&&valid&&quantity<=item.quantity:mode==='remove'?!!item:valid&&(mode==='add'?!loading&&!error&&sources.some(row=>row.uuid===uuid):!!name.trim()&&(mode!=='edit'||!!item));
    return <BaseModal open onClose={onClose} title="Inventory" maxWidth={650}><div className="dnd5e-recovery-review">
        {<>
            <label>Action <select aria-label="Action" value={mode} disabled={command.blocked} onChange={e=>{setMode(e.target.value as Mode);if(e.target.value==='create'){setName('');setQuantity(1);}else if(e.target.value==='add')setQuantity(1);else select(itemId);}}>
                <option value="add">Add existing item</option><option value="create">Create simple gear</option><option value="move">Move item</option><option value="edit">Edit name / quantity</option><option value="remove">Remove item</option><option value="transfer">Transfer to owned character</option>
            </select></label>
            {['move','edit','remove','transfer'].includes(mode)&&<label>Item <select aria-label="Inventory item" value={itemId} disabled={command.blocked} onChange={e=>select(e.target.value)}><option value="">Choose item</option>{items.map(row=><option key={row.id} value={row.id}>{row.label}</option>)}</select></label>}
            {mode==='move'&&<>
                <label>Container <select aria-label="Destination container" value={destination} disabled={command.blocked} onChange={e=>setDestination(e.target.value)}>{item?.destinations.map(row=><option key={row.id} value={row.id}>{row.label}</option>)}</select></label>
                <p>Moving a container keeps its contents together. Capacity is shown on its inventory card.</p>
                <button type="button" disabled={command.blocked||!command.connected||!item||destination===item.container||!item.destinations.some(row=>row.id===destination)} onClick={()=>void move.run('move',{itemId,destination})}>Move item</button>
            </>}
            {mode==='add'&&<>
                <label>Search items <input type="search" aria-label="Search items" placeholder="Search available items…" maxLength={200} value={search} disabled={command.blocked} onChange={e=>{setSearch(e.target.value);setPage(1);setUuid('');}}/></label>
                <label>Source <select aria-label="Item source" value={source} disabled={command.blocked} onChange={e=>{setSource(e.target.value);setPage(1);setUuid('');}}><option value="all">All available sources</option><option value="world">World items</option>{packs.map(pack=><option key={pack.id} value={pack.id}>{pack.label} ({pack.id})</option>)}</select></label>
                <label>Source item <select aria-label="Source item" value={uuid} disabled={loading||command.blocked} onChange={e=>setUuid(e.target.value)}><option value="">Choose item</option>{sources.map(row=><option key={row.uuid} value={row.uuid}>{row.name} · {row.type} · {row.uuid.startsWith('Item.')?'World':row.uuid.split('.').slice(1,3).join('.')}</option>)}</select></label>
                <p><button type="button" disabled={loading||page===1||command.blocked} onClick={()=>{setUuid('');setPage(n=>n-1);}}>Previous</button> Page {page} <button type="button" disabled={loading||!more||command.blocked} onClick={()=>{setUuid('');setPage(n=>n+1);}}>Next</button></p>
                {loading&&<p role="status">Loading available items…</p>}{error&&<p role="alert">{error} <button type="button" disabled={command.blocked} onClick={()=>setRetry(n=>n+1)}>Try again</button></p>}
                {!loading&&!error&&!sources.length&&<p>{search?'No matching items. Try another name or source.':'No identified physical items in this source.'}</p>}
                <p>Adds a separate, unequipped copy with its existing mechanics and artwork.</p>
            </>}
            {(mode==='create'||mode==='edit')&&<label>Name <input aria-label="Item name" maxLength={200} value={name} disabled={command.blocked} onChange={e=>setName(e.target.value)}/></label>}
            {['add','create','edit','transfer'].includes(mode)&&<label>Quantity <input aria-label="Item quantity" type="number" min={1} max={1e6} step={1} value={quantity} disabled={command.blocked} onChange={e=>setQuantity(Number(e.target.value))}/></label>}
            {mode==='transfer'&&<><label>Recipient <select aria-label="Recipient" value={recipientId} disabled={command.blocked} onChange={e=>setRecipient(e.target.value)}><option value="">Choose character</option>{recipients.map(row=><option key={row.id} value={row.id}>{row.name}</option>)}</select></label><p>You must own both characters. Container transfers include their contents.</p>{error&&<p role="alert">{error}</p>}</>}
            {mode==='create'&&<p>Creates ordinary gear without magical effects. Use an existing item for weapons, armor or other rules-bearing equipment.</p>}
            {mode==='remove'&&<p>Remove {item?.label??'the selected item'} from this character? A container’s contents will stay in inventory.</p>}
            {mode!=='move'&&<button type="button" disabled={command.blocked||!command.connected||!canSubmit} onClick={()=>{
                if(mode==='add')void edit.run('add',{uuid,quantity});
                else if(mode==='create')void edit.run('create',{name,quantity});
                else if(mode==='edit')void edit.run('edit',{itemId,name,quantity});
                else if(mode==='transfer')void transfer.run('transfer',{itemId,recipientId,quantity});
                else void edit.run('remove',{itemId});
            }}>{mode==='add'?'Add to inventory':mode==='create'?'Create gear':mode==='edit'?'Save changes':mode==='transfer'?'Transfer item':'Remove item'}</button>}
        </>}
        <CharacterOperationFeedback command={command}/>
    </div></BaseModal>;
}
