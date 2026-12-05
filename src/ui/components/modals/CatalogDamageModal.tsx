'use client';
import React,{useState} from 'react';
import {HEALTH_TYPES,HEALTH_PROPERTIES,type DamageInput} from '../../../rules/shared/damage';
import {useCharacterOperation} from '../shared/useCharacterOperation';
import BaseModal from '../shared/BaseModal';
export default function CatalogDamageModal({onClose,initialType='untyped'}:{onClose:()=>void;initialType?:'healing'|'untyped'}){
    const [rows,setRows]=useState<DamageInput[]>([{type:initialType,amount:0,properties:[]}]),[multiplier,setMultiplier]=useState(1);
    const command=useCharacterOperation('/api/modules/dnd5e/health/apply','dnd5e-health-application-v1');
    const change=(index:number,patch:Partial<DamageInput>)=>setRows(current=>current.map((row,i)=>i===index?{...row,...patch}:row));
    return <BaseModal open onClose={onClose} title="Damage & healing" maxWidth={600}><div className="dnd5e-recovery-review">
        <p>Enter the rolled amounts. Mapped defenses and temporary HP apply automatically.</p>
        {!command.operation&&<>
            {rows.map((row,index)=><fieldset key={index}><legend>Component {index+1}</legend>
                <label>Type <select aria-label={`Type ${index+1}`} value={row.type} disabled={command.busy} onChange={e=>change(index,{type:e.target.value,restoreMaximum:undefined})}>{Object.entries(HEALTH_TYPES).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
                {row.type==='maximum'&&<label><input type="checkbox" checked={row.restoreMaximum===true} disabled={command.busy} onChange={e=>change(index,{restoreMaximum:e.target.checked})}/>Restore maximum HP instead of reducing it</label>}
                <label>Amount <input type="number" min={0} max={1e9} step={1} aria-label={`Amount ${index+1}`} value={row.amount} disabled={command.busy} onChange={e=>change(index,{amount:Number(e.target.value)})}/></label>
                <details><summary>Damage properties</summary>{Object.entries(HEALTH_PROPERTIES).map(([value,label])=><label key={value}><input type="checkbox" checked={row.properties.includes(value)} disabled={command.busy} onChange={e=>change(index,{properties:e.target.checked?[...row.properties,value]:row.properties.filter(key=>key!==value)})}/>{label}</label>)}</details>
                {rows.length>1&&<button type="button" disabled={command.busy} onClick={()=>setRows(current=>current.filter((_,i)=>i!==index))}>Remove component {index+1}</button>}
            </fieldset>)}
            <button type="button" disabled={command.busy||rows.length>=32} onClick={()=>setRows(current=>[...current,{type:'untyped',amount:0,properties:[]}])}>Add component</button>
            <label>Amount multiplier <select aria-label="Amount multiplier" value={multiplier} disabled={command.busy} onChange={e=>setMultiplier(Number(e.target.value))}><option value={.5}>Half</option><option value={1}>Normal</option><option value={2}>Double</option></select></label>
            <p><button type="button" disabled={command.busy||!command.connected||!rows.some(row=>row.amount>0)} onClick={()=>void command.run('apply',{rows,multiplier})}>Apply to character</button></p>
        </>}
        {command.operation&&<button type="button" disabled={command.busy||!command.connected} onClick={()=>void command.run('status')}>Check health status</button>}
        {command.message&&<p role="status">{command.message}</p>}
        {command.operation&&!command.busy&&command.message&&<button type="button" onClick={command.clear}>I have checked the character</button>}
        <small>Concentration, downed conditions and special damage rules remain manual.</small>
    </div></BaseModal>;
}
