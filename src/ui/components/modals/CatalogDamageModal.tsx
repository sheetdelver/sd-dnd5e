'use client';
import React,{useState} from 'react';
import {HEALTH_TYPES,HEALTH_PROPERTIES,type DamageInput} from '../../../rules/shared/damage';
import {useCharacterOperation} from '../shared/useCharacterOperation';
import CharacterOperationFeedback from '../shared/CharacterOperationFeedback';
import BaseModal from '../shared/BaseModal';
export default function CatalogDamageModal({onClose,initialType='untyped'}:{onClose:()=>void;initialType?:'healing'|'untyped'}){
    const [rows,setRows]=useState<DamageInput[]>([{type:initialType,amount:0,properties:[]}]),[multiplier,setMultiplier]=useState(1),[advanced,setAdvanced]=useState(false);
    const command=useCharacterOperation('/api/modules/dnd5e/health/apply','dnd5e-health-application-v1',onClose);
    const change=(index:number,patch:Partial<DamageInput>)=>setRows(current=>current.map((row,i)=>i===index?{...row,...patch}:row));
    const healing=initialType==='healing',simple=rows.length===1&&rows[0].type===initialType&&multiplier===1;
    const valid=rows.every(row=>Number.isSafeInteger(row.amount)&&row.amount>=0&&row.amount<=1e9)&&rows.some(row=>row.amount>0);
    return <BaseModal open onClose={onClose} title={healing?'Heal':'Take damage'} maxWidth={600}><div className="dnd5e-recovery-review">
        <p>{healing?'Enter the hit points to restore.':'Enter the damage taken. Temporary HP and applicable defenses are handled automatically.'}</p>
        {rows.map((row,index)=><div key={index} className={advanced?'dnd-health-component':undefined}>
            {advanced&&<label>Type <select aria-label={`Type ${index+1}`} value={row.type} disabled={command.blocked} onChange={e=>change(index,{type:e.target.value,restoreMaximum:undefined})}>{Object.entries(HEALTH_TYPES).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>}
            {row.type==='maximum'&&<label><input type="checkbox" checked={row.restoreMaximum===true} disabled={command.blocked} onChange={e=>change(index,{restoreMaximum:e.target.checked})}/>Restore maximum HP instead of reducing it</label>}
            <label>{rows.length===1?'Amount':`Amount ${index+1}`} <input type="number" min={0} max={1e9} step={1} aria-label={`Amount ${index+1}`} value={row.amount} disabled={command.blocked} onChange={e=>change(index,{amount:Number(e.target.value)})}/></label>
            {advanced&&!['healing','temphp','maximum'].includes(row.type)&&<details><summary>Damage properties</summary>{Object.entries(HEALTH_PROPERTIES).map(([value,label])=><label key={value}><input type="checkbox" checked={row.properties.includes(value)} disabled={command.blocked} onChange={e=>change(index,{properties:e.target.checked?[...row.properties,value]:row.properties.filter(key=>key!==value)})}/>{label}</label>)}</details>}
            {rows.length>1&&<button type="button" disabled={command.blocked} onClick={()=>setRows(current=>current.filter((_,i)=>i!==index))}>Remove amount {index+1}</button>}
        </div>)}
        {!advanced?<button type="button" disabled={command.blocked} onClick={()=>setAdvanced(true)}>{healing?'Other HP options':'Damage types & other options'}</button>:<>
            <button type="button" disabled={command.blocked||rows.length>=32} onClick={()=>setRows(current=>[...current,{type:initialType,amount:0,properties:[]}])}>Add another amount</button>
            <label>Amount multiplier <select aria-label="Amount multiplier" value={multiplier} disabled={command.blocked} onChange={e=>setMultiplier(Number(e.target.value))}><option value={.5}>Half</option><option value={1}>Normal</option><option value={2}>Double</option></select></label>
        </>}
        <p><button type="button" disabled={command.blocked||!command.connected||!valid} onClick={()=>void command.run('apply',{rows,multiplier})}>{command.busy?'Applying…':simple?healing?'Heal':'Apply damage':'Apply changes'}</button> <button type="button" onClick={onClose}>Cancel</button></p>
        <CharacterOperationFeedback command={command}/>
        {!healing&&<small>Concentration, downed conditions and special damage rules remain manual.</small>}
    </div></BaseModal>;
}
