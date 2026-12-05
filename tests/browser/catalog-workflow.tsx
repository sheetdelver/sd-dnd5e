import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { createMockSdkContext, MockSDKProvider } from '@sheet-delver/sdk/testing';
import type { PreparedActorData } from '@sheet-delver/sdk';
import Sheet from '../../src/ui/Sheet';
import { DnD5eAdapter } from '../../src/logic/adapter';

const root = createRoot(document.getElementById('root')!);
const adapter = new DnD5eAdapter();
const fixture = {
    failAppearance: false,
    failSlot: false,
    holdCast: false,
    releaseCast: null as (() => void) | null,
    consumptionMode: 'simple',
    operations: [] as Array<Record<string, any>>,
    consumptionPreview: null as any,
    actor: null as PreparedActorData | null,
    worldId: 'appearance-world',
    writes: [] as string[],
    calls: [] as Array<{type: string; key: string; formula: string | null; options:unknown}>,
    render(actor: PreparedActorData, isOwner = true) {
        fixture.actor = actor;
        flushSync(() => root.render(<MockSDKProvider context={{...sdk, worldId: fixture.worldId}}>
            <Sheet actor={actor} isOwner={isOwner} onUpdate={async path => { fixture.writes.push(path); throw Error('Unexpected source write'); }}
                onRoll={async (type, key, options) => {
                    fixture.calls.push({type, key, formula: adapter.getRollData(actor, type, key, options)?.formula ?? null, options});
                }}/>
        </MockSDKProvider>));
    },
};
const sdk = createMockSdkContext({moduleId: 'dnd5e', overrides: {
    fetchWithAuth: async (url, init) => {
        if (url !== '/api/modules/dnd5e/consumption') throw Error('Unexpected server request');
        const body = JSON.parse(String(init?.body)); fixture.operations.push(body);
        if (body.action === 'review' && fixture.holdCast) await new Promise<void>(resolve => {fixture.releaseCast = () => {fixture.holdCast=false;resolve();};});
        if (body.action === 'review') fixture.consumptionPreview = {
            label: fixture.consumptionMode === 'limited' ? 'Granted healing' : 'Context spell', slot: body.slot, itemId: body.itemId, activityId: body.activityId,
            changes: [fixture.consumptionMode === 'limited' ? {itemId:body.itemId,path:'system.uses.spent',before:0,after:1,label:'Uses'} : {itemId:null,path:`system.spells.${body.slot}.value`,before:3,after:2,label:'Slots'},
                ...(fixture.consumptionMode === 'complex' ? [{itemId:body.itemId,path:'system.uses.spent',before:0,after:1,label:'Uses'}] : [])],
            deletions:[],rolls:[],issues:[],targets:[null],weaponChoice:''
        };
        if (body.action === 'execute' && fixture.consumptionMode === 'lost') throw Error('Lost acknowledgement');
        if (body.action === 'execute' && fixture.consumptionMode === 'limited') {
            const actor=fixture.actor! as any;
            const spell=actor.derived.catalogCharacter.groups.find((g:any)=>g.id==='spells').sections.find((s:any)=>s.itemId===fixture.consumptionPreview.itemId);
            for(const action of spell.related??[])if(action.consumption?.quick)action.consumption.quick.available=false;
            fixture.render({...actor});
        }
        return new Response(JSON.stringify({operation:{operationId:'cast-fixture',actorId:body.actorId,
            phase:body.action === 'review' ? 'reviewed' : 'confirmed',preview:fixture.consumptionPreview,completed:body.action === 'review' ? [] : [body.actorId]}}),{status:200});
    },
}});
const originalMutate = sdk.documents.mutate.bind(sdk.documents);
sdk.documents.mutate = type => ({ ...originalMutate(type), patch: async (id, updates) => {
    if (type !== 'Actor' || id !== (fixture.actor?.id ?? fixture.actor?._id)) throw Error('Unexpected character write');
    if (fixture.failAppearance) throw Error('Appearance save failed');
    for (const [path, value] of Object.entries(updates)) {
        if (/^system.spells.(spell[1-9]|pact).value$/.test(path)) {
            if (fixture.failSlot) throw Error('Slot save failed');
            fixture.writes.push(`${id}:${path}:${value}`);
            const actor=fixture.actor! as any, key=path.split('.')[2];
            const cell=actor.derived.catalogCharacter.groups.find((g:any)=>g.id==='overview').sections.find((s:any)=>s.ruleId==='character/casting-slots').cells.find((c:any)=>c.id===key);
            cell.slotPool.current=value;cell.edit.value=value;cell.value=`${value} / ${cell.slotPool.maximum}`;
            for(const spell of actor.derived.catalogCharacter.groups.find((g:any)=>g.id==='spells').sections){
                for(const action of spell.related??[])if(action.consumption?.quick?.slot===key)action.consumption.quick.available=Number(value)>0;
            }
            fixture.render({...actor});
            continue;
        }
        if (!['flags._sheet_delver.theme', 'flags._sheet_delver.appearance'].includes(path)) throw Error('Unexpected source write');
        fixture.writes.push(`${id}:${path}`);
        const actor = fixture.actor!;
        actor.flags ??= {};
        const flags = actor.flags as Record<string, any>;
        flags._sheet_delver = { ...flags._sheet_delver, [path.split('.').at(-1)!]: value };
    }
    return fixture.actor!;
} });
declare global { interface Window { catalogFixture: typeof fixture } }
window.catalogFixture = fixture;
