import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { createMockSdkContext, MockSDKProvider } from '@sheet-delver/sdk/testing';
import type { PreparedActorData } from '@sheet-delver/sdk';
import Sheet from '../../src/ui/Sheet';
import { healthRecoveryKey } from '../../src/ui/components/shared/TemporaryHpControl';
import { DnD5eAdapter } from '../../src/logic/adapter';

const root = createRoot(document.getElementById('root')!);
const adapter = new DnD5eAdapter();
const fixture = {
    restOperations: [] as Array<Record<string, any>>,
    restMode: 'normal',
    restChanged: false,
    restSpent: 0,
    restHP: 5,
    restResettable: false,
    restDaily: false,
    restStored: null as any,
    restKey: () => healthRecoveryKey(fixture.actor, sdk.currentUser?.id)?.replace('dnd5e-temp-hp-v1','dnd5e-rest-v1') ?? '',
    failAppearance: false,
    failSlot: false,
    holdCast: false,
    holdRefresh: false,
    failRefresh: false,
    releaseRefresh: null as (() => void) | null,
    releaseCast: null as (() => void) | null,
    consumptionMode: 'simple',
    failFollowRoll: false,
    effectOperations: [] as Array<Record<string, any>>,
    effectLost: false,
    formDepleted: false,
    applicationOperations: [] as Array<Record<string, any>>,
    operations: [] as Array<Record<string, any>>,
    consumptionPreview: null as any,
    consumptionExecuted:false,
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
        if (url === '/api/modules/dnd5e/recovery') {
            const body = JSON.parse(String(init?.body)); fixture.restOperations.push(body);
            if (body.action === 'preview' || body.action === 'review') {
                if (body.action === 'review' && fixture.restMode === 'changed') fixture.restChanged = true;
                const selected=body.options?.hitDice?.reduce((sum:number,row:any)=>sum+row.count,0)??0;
                const preview = {type:body.type,newDay:body.newDay,changes:body.options?.onlyHitDice?[]:[{itemId:null,path:'system.attributes.hp.value',
                    before:5,after:fixture.restChanged?11:10,label:body.type==='short'?'Second Wind':'Hit points'}],exclusions:[],rolls:[],deletions:[],
                    rest:{choices:body.options,canResetMaximum:fixture.restResettable,maximumAdjustment:fixture.restResettable?5:0,canRecoverDaily:fixture.restDaily,
                        pools:[{classId:'fixture-sorcerer',label:'Sorcerer',formula:'1d6+2',total:3,spent:fixture.restSpent,available:3-fixture.restSpent,
                            ...(fixture.restSpent===3?{unavailable:'No available mapped hit die in this class.'}:{})}],
                        rolls:Array.from({length:selected},()=>({classId:'fixture-sorcerer',formula:'max(1,1d6+(2))',spent:fixture.restSpent,hp:fixture.restHP,maximum:20}))}};
                const operation={operationId:body.action==='preview'?null:'rest-fixture',actorId:body.actorId,
                    phase:body.action==='preview'?'preview':'reviewed',preview,completed:[]};
                if(body.action==='review')fixture.restStored=operation;
                return new Response(JSON.stringify({operation}),{status:200});
            }
            if (!fixture.restStored) return new Response(JSON.stringify({error:'Rest review not found'}),{status:404});
            if(body.action==='execute') {
                const rest=fixture.restStored.preview.rest,selected=rest?.choices?.hitDice.reduce((sum:number,row:any)=>sum+row.count,0)??0;
                fixture.restSpent=fixture.restStored.preview.type==='long'?0:fixture.restSpent+selected;
                if(rest?.choices.applyHealing)fixture.restHP=Math.min(20,fixture.restHP+selected*4);
                if(rest)rest.results=Array.from({length:selected},()=>({total:4,healed:rest.choices.applyHealing?4:0}));
                fixture.restStored={...fixture.restStored,phase:'confirmed',completed:[body.actorId]};
                if(fixture.restMode==='lost')throw Error('Lost acknowledgement');
            }
            return new Response(JSON.stringify({operation:fixture.restStored}),{status:200});
        }
        if(url==='/api/modules/dnd5e/forms'||url==='/api/modules/dnd5e/enchantment'){
            const body=JSON.parse(String(init?.body));fixture.applicationOperations.push({endpoint:url,...body});
            const cost={resources:{slots:[],requiresSlot:false},use:body.use,payment:{changes:[{label:'Uses',before:2,after:1}],deletions:[],rolls:[],issues:url.endsWith('/forms')&&fixture.formDepleted?['No uses left']:[]}};
            if(body.action==='preview'){
                const choice={itemId:body.itemId,activityId:body.activityId,label:url.endsWith('/forms')?'Change stance':'Enduring enchantment',profiles:[{id:'profile',label:'Strength',changes:['Strength +1']}],
                    ...(url.endsWith('/forms')?{formless:true,current:fixture.formDepleted?[{profileId:'profile',label:'Strength',disabled:false}]:[]}:{targets:[{id:'staff',label:'Quarterstaff',eligible:true,type:'weapon',profiles:[{id:'profile',label:'Strength',changes:['Strength +1']}],applied:[]}],selectedLevel:body.level})};
                return new Response(JSON.stringify(url.endsWith('/forms')?{preview:{choice,...cost,token:'form-token'}}:{choice:{...choice,...cost,useToken:'enchantment-token'}}));
            }
            return new Response(JSON.stringify({operation:{actorId:body.actorId,operationId:body.operationId,phase:'confirmed',message:url.endsWith('/forms')?'Form changed.':'Enchantment applied.'}}));
        }
        if(url === '/api/modules/dnd5e/inventory/recipients')return new Response(JSON.stringify({actors:[{id:fixture.actor!._id,name:'Fixture character'}]}));
        if(url === '/api/modules/dnd5e/activity/effects'){
            const body=JSON.parse(String(init?.body));fixture.effectOperations.push(body);
            if(body.action==='preview')return new Response(JSON.stringify({preview:{token:'effect-token',choice:{label:'Enduring gift',profiles:[{id:'gift-profile',label:'Enduring gift',changes:['Strength +1']}],levels:[],selectedLevel:''},
                ...(body.paidUse?{commandIds:{'gift-profile':'paid-effect-child'}}:{use:body.use,resources:{slots:[],requiresSlot:false},payment:{changes:[{label:'Uses',before:2,after:1}],deletions:[],rolls:[],issues:[]}})}}));
            if(body.action==='apply'&&fixture.effectLost)throw Error('Lost application reply');
            return new Response(JSON.stringify({operation:{actorId:body.actorId,operationId:body.operationId,phase:'confirmed',message:'Enduring gift applied.'}}));
        }
        if (url !== '/api/modules/dnd5e/consumption') throw Error('Unexpected server request');
        const body = JSON.parse(String(init?.body)); fixture.operations.push(body);
        const limited=fixture.consumptionMode==='limited'||body.itemId==='smite'&&body.activityId?.startsWith('free');
        if(body.action==='roll-follow-through'&&fixture.failFollowRoll)throw Error('Lost roll reply');
        if(body.action==='roll-follow-through') return new Response(JSON.stringify({operation:{actorId:body.actorId,operationId:'cast-fixture-roll-0',phase:'confirmed'}}),{status:200});
        if (body.action === 'review' && fixture.holdCast) await new Promise<void>(resolve => {fixture.releaseCast = () => {fixture.holdCast=false;resolve();};});
        if (body.action === 'review') fixture.consumptionExecuted=false;
        if (body.action === 'review'||body.action==='preview') fixture.consumptionPreview = {
            label: limited ? 'Granted healing' : 'Context spell', slot: body.slot, itemId: body.itemId, activityId: body.activityId,
            changes: [limited ? {itemId:body.itemId,path:'system.uses.spent',before:0,after:1,label:'Uses'} : {itemId:null,path:`system.spells.${body.slot}.value`,before:3,after:2,label:'Slots'},
                ...(fixture.consumptionMode === 'complex' ? [{itemId:body.itemId,path:'system.uses.spent',before:0,after:1,label:'Uses'}] : [])],
            deletions:[],rolls:[],issues:[],targets:[null],weaponChoice:'',
            ...(fixture.consumptionMode==='follow'?{followThrough:{label:'Context spell',level:'2',rolls:[{key:'activity:fixture:cast:damage-0',label:'Damage',options:{castLevel:'2'},formula:{key:'activity:fixture:cast:damage-0',label:'Damage',formula:'2d8',critical:'4d8',choices:{key:'castLevel',label:'Cast level',initialValue:'1',options:[{value:'1',label:'Level 1',formula:'2d8',critical:'4d8'},{value:'2',label:'Level 2',formula:'3d8',critical:'6d8'}]}}}]}}:{})
        };
        if((body.action==='review'||body.action==='preview')&&fixture.consumptionMode==='alternatives')fixture.consumptionPreview.followThrough={label:'Divine Smite',level:'2',notice:'For the attack that just hit: choose one damage option. Select Critical hit if that attack was critical.',rolls:[{key:'smite-normal',label:'Additional damage',choiceGroup:'additional-damage',options:{},formula:{key:'smite-normal',label:'Additional damage',formula:'3d8',critical:'6d8'}},{key:'smite-unholy',label:'Fiend or Undead damage',choiceGroup:'additional-damage',options:{},formula:{key:'smite-unholy',label:'Fiend or Undead damage',formula:'4d8',critical:'8d8'}}]};
        if((body.action==='review'||body.action==='preview')&&fixture.consumptionMode==='repeat')fixture.consumptionPreview.followThrough={label:'Hex',level:'1',notice:'Roll bonus damage on a qualifying hit while the spell is active.',rolls:[{key:'hex-bonus',label:'Bonus damage',repeatable:true,options:{},formula:{key:'hex-bonus',label:'Bonus damage',formula:'1d6',critical:'2d6'}}]};
        if((body.action==='review'||body.action==='preview')&&fixture.consumptionMode==='effect')fixture.consumptionPreview.followThrough={label:'Context spell',level:'1',rolls:[],application:{itemId:body.itemId,activityId:body.activityId,label:'Enduring gift'}};
        if (body.action === 'execute')fixture.consumptionExecuted=true;
        if (body.action === 'execute' && fixture.consumptionMode === 'lost') throw Error('Lost acknowledgement');
        if (body.action === 'execute' && fixture.consumptionPreview.changes[0]?.itemId) {
            const actor=fixture.actor! as any;
            const spell=actor.derived.catalogCharacter.groups.find((g:any)=>g.id==='spells').sections.find((s:any)=>s.itemId===fixture.consumptionPreview.itemId);
            for(const action of spell.related??[])if(action.consumption?.quick?.label==='Use')action.consumption.quick.available=false;
            fixture.render({...actor});
        }
        return new Response(JSON.stringify({operation:{operationId:body.action==='preview'?null:'cast-fixture',actorId:body.actorId,
            phase:body.action==='preview'?'preview':body.action === 'review' ? 'reviewed' : body.action==='status'&&!fixture.consumptionExecuted?'rejected-zero-write':'confirmed',preview:fixture.consumptionPreview,completed:body.action === 'review' ? [] : [body.actorId]}}),{status:200});
    },
}});
const originalRefresh = sdk.documents.refresh.bind(sdk.documents);
sdk.documents.refresh = async (...args) => {
    if(fixture.holdRefresh)await new Promise<void>(resolve=>{fixture.releaseRefresh=()=>{fixture.holdRefresh=false;resolve();};});
    if(fixture.failRefresh)throw Error("Fixture refresh failed");
    return originalRefresh(...args);
};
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
