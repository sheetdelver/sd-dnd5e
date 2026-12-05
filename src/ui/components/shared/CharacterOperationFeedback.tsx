'use client';
import React from 'react';
import type {useCharacterOperation} from './useCharacterOperation';

/** Action progress/errors, never journal or inspection controls. */
export default function CharacterOperationFeedback({command}:{command:ReturnType<typeof useCharacterOperation>}){
    return <span className="dnd-command-feedback" aria-live="polite">
        {command.busy?<span role="status">Working…</span>:command.message?<span role={command.retryNeeded?'alert':'status'}>{command.message}</span>:null}
        {command.retryNeeded&&<button type="button" disabled={command.busy||!command.connected} onClick={()=>void command.retry()}>Try again</button>}
    </span>;
}
