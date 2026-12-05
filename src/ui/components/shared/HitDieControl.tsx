'use client';
import React from 'react';
import {useCharacterOperation} from './useCharacterOperation';
/** One click is one die. Only interrupted operations expose recovery controls. */
export default function HitDieControl({value}:{value:{classId:string;label:string;unavailable?:string}}){
    const command=useCharacterOperation('/api/modules/dnd5e/health/hit-die',`dnd5e-hit-die-v1:${value.classId}`);
    return <span><button type="button" className="dnd-catalog-roll" title={command.operation?undefined:value.unavailable} disabled={command.busy||!command.connected||!command.operation&&!!value.unavailable}
        onClick={()=>void command.run(command.operation?'status':'spend',command.operation?{}:{classId:value.classId},result=>`Rolled ${result.total}; recovered ${result.healed} HP.`)}>{command.busy?'Spending…':command.operation?'Check hit-die status':value.label}</button>
        {command.message&&<small role="status">{command.message}</small>}
        {command.operation&&!command.busy&&command.message&&<button type="button" onClick={command.clear}>I have checked the character</button>}
    </span>;
}
