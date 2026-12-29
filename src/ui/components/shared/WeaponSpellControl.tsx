'use client';
import React,{useEffect,useState} from 'react';
import type {RuleCell} from '../../../rules/model';
import type {WeaponSpellChoice} from '../../../rules/activities/weapon-spell';
import BaseModal from './BaseModal';
import {useSheet} from './SheetContext';

export default function WeaponSpellControl({choice,renderCell}:{choice:WeaponSpellChoice;renderCell:(cell:RuleCell)=>React.ReactNode}) {
    const {actor}=useSheet(),[open,setOpen]=useState(false),[selected,setSelected]=useState('');
    const scope=JSON.stringify([actor?._id,actor?.derived?.lifecycle?.identity]);
    useEffect(()=>{setOpen(false);setSelected('');},[scope]);
    const target=choice.targets.find(row=>row.id===selected)??choice.targets.find(row=>!row.unavailable)??choice.targets[0];
    return <>
        <button type="button" className="dnd-catalog-roll" onClick={()=>setOpen(true)}>Attack with weapon</button>
        {open&&<BaseModal open title={choice.label} onClose={()=>setOpen(false)} maxWidth={640}>
            <div className="dnd5e-recovery-review">
                {choice.unavailable?<p role="status">{choice.unavailable}</p>:<>
                    <label>Weapon and damage type <select aria-label="Weapon and damage type" value={target?.id??''} onChange={event=>setSelected(event.target.value)}>
                        {choice.targets.map(row=><option key={row.id} value={row.id}>{row.label}{row.unavailable?' · Unavailable':''}</option>)}
                    </select></label>
                    {target?.unavailable?<p role="status">{target.unavailable}</p>:<>
                        <p>Make one attack. Roll damage if it hits.</p>
                        <div className="dnd-inspector-controls">{target?.cells.map(cell=><div key={cell.id}><small>{cell.label.replace(/ \(base\)/g,'')}{cell.detail?` · ${cell.detail}`:''}</small><div>{renderCell(cell)}</div></div>)}</div>
                    </>}
                </>}
                <div className="dnd-inspector-controls"><button type="button" className="dnd-catalog-roll" onClick={()=>setOpen(false)}>Done</button></div>
            </div>
        </BaseModal>}
    </>;
}
