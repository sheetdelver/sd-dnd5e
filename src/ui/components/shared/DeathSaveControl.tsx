'use client';
import React,{useState} from 'react';
import type {RuleRoll} from '../../../rules/model';
import {rollFormula} from '../../../rules/shared/rolls';
import RollModal from '../modals/RollModal';
import {useCharacterOperation} from './useCharacterOperation';
export default function DeathSaveControl({roll,children}:{roll:RuleRoll;children:React.ReactNode}){
    const [open,setOpen]=useState(false),command=useCharacterOperation('/api/modules/dnd5e/health/death-save','dnd5e-death-save-v1');
    const available=['normal','adv','dis'].some(advantage=>rollFormula(roll,{advantage}));
    return <span><button type="button" className="dnd-catalog-roll" title={roll.check.unavailableReason??'Roll and apply death save'} aria-label={command.operation?'Check death save status':`Roll ${roll.label}`}
        disabled={command.busy||!command.connected||!command.operation&&!available} onClick={()=>command.operation?void command.run('status'):setOpen(true)}>{command.operation?'Check death save status':children}</button>
        {command.message&&<small role="status">{command.message}</small>}
        {command.operation&&!command.busy&&command.message&&<button type="button" onClick={command.clear}>I have checked the character</button>}
        {open&&<RollModal rollType="catalog-check" rollKey={roll.key} label={roll.label} subtitle="Roll and apply the result" preparedDefaultMode={roll.check.sourceMode} resolveFormula={options=>rollFormula(roll,options)} resolveCheck={()=>roll.check}
            onConfirm={options=>command.run('roll',{options})} onClose={()=>setOpen(false)}/>}
    </span>;
}
