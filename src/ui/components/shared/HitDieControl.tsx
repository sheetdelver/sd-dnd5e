'use client';
import {playerMessage} from '../../preparationIssues';
import React from 'react';
import CharacterOperationFeedback from './CharacterOperationFeedback';
import {useCharacterOperation} from './useCharacterOperation';
/** One click is one die. Interrupted replies reconcile internally. */
export default function HitDieControl({value}:{value:{classId:string;label:string;unavailable?:string}}){
    const command=useCharacterOperation('/api/modules/dnd5e/health/hit-die',`dnd5e-hit-die-v1:${value.classId}`);
    return <span><button type="button" className="dnd-catalog-roll" title={playerMessage(value.unavailable)} disabled={command.blocked||!command.connected||!!value.unavailable}
        onClick={()=>void command.run('spend',{classId:value.classId},result=>`Rolled ${result.total}; recovered ${result.healed} HP.`)}>{command.busy?'Spending…':value.label}</button>
        <CharacterOperationFeedback command={command}/>
    </span>;
}
