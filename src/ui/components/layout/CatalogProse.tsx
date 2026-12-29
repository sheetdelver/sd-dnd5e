'use client';
import React, { useEffect, useState } from 'react';
import { processHtmlContent } from '@sheet-delver/sdk';
import { useSheet } from '../shared/SheetContext';

/** Sanitize through the SDK. Match native unrevealed-secret display for readers. */
export default function CatalogProse({html,foundryUrl}:{html:string;foundryUrl?:string}) {
    const {isOwner}=useSheet();
    const [content,setContent]=useState({html:'',owner:false,source:'',url:undefined as string | undefined});
    useEffect(()=>{
        const safe=processHtmlContent(html,foundryUrl);
        const document=new DOMParser().parseFromString(safe,'text/html');
        if(!isOwner)document.querySelectorAll('section.secret:not(.revealed)').forEach(node=>node.remove());
        setContent({html:processHtmlContent(document.body.innerHTML,foundryUrl),owner:isOwner,source:html,url:foundryUrl});
    },[html,foundryUrl,isOwner]);
    return <div className="dnd-inspector-prose" dangerouslySetInnerHTML={{__html:content.source === html && content.owner === isOwner && content.url === foundryUrl ? content.html : ''}}/>;
}
