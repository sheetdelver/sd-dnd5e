'use client';
import {playerMessage} from '../../preparationIssues';
import React,{useState} from 'react';
import CharacterOperationFeedback from './CharacterOperationFeedback';
import type {RuleRoll} from '../../../rules/model';
import {rollFormula} from '../../../rules/shared/rolls';
import RollModal from '../modals/RollModal';
import {useCharacterOperation} from './useCharacterOperation';
export default function DeathSaveControl({roll,children}:{roll:RuleRoll;children:React.ReactNode}){
    const [open,setOpen]=useState(false),command=useCharacterOperation('/api/modules/dnd5e/health/death-save','dnd5e-death-save-v1');
    const available=['normal','adv','dis'].some(advantage=>rollFormula(roll,{advantage}));
    return <span><button type="button" className="dnd-catalog-roll" title={playerMessage(roll.check.unavailableReason)??'Roll and apply death save'} aria-label={`Roll ${roll.label}`} aria-busy={command.busy}
        disabled={command.blocked||!command.connected||!available} onClick={()=>setOpen(true)}>{children}</button>
        <CharacterOperationFeedback command={command}/>
        {open&&<RollModal rollType="catalog-check" rollKey={roll.key} label={roll.label} subtitle="Roll and apply the result" preparedDefaultMode={roll.check.sourceMode} resolveFormula={options=>rollFormula(roll,options)} resolveCheck={()=>roll.check}
            onConfirm={async options=>{await command.run('roll',{options});}} onClose={()=>setOpen(false)}/>}
    </span>;
}
