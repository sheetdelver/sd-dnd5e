import {createSpellCache} from '../../rules/activities/spell-cache';
import type {RiderDocuments} from './enchantment-rider-documents';
import {randomBytes} from 'node:crypto';
import {SdkError} from '@sheet-delver/sdk';
import type {ModuleServerRequest} from '@sheet-delver/sdk/server';
import type {EnchantmentRiders} from '../../rules/activities/enchantment-riders';
import {record, text} from '../../rules/shared/source';
import {acknowledgedDocumentUpdate, characterFingerprint, ownedCharacter} from './document-changes';
import type {CommandDriver, CommandPlan, CommandStep} from './journal';

export function riderSteps(riders:EnchantmentRiders,label:string,documents?:RiderDocuments):CommandStep[]{
    return [{id:'stage',kind:'stage-enchantment',summary:label},
        ...riders.effects.map((row,index)=>({id:`effect-${index}`,kind:'create-rider-effect',summary:String(row.data.name??row.sourceId)})),
        ...(documents?documents.copies.map((copy,index)=>({id:`copy-${index}`,kind:'create-rider-document',summary:`Add ${copy.kind==='spell'?'linked spell':'granted item'}: ${copy.data.name}`})):[]),
        ...(documents?.copies.some(copy=>copy.kind==='spell')?[{id:'link-documents',kind:'link-rider-documents',summary:'Attach granted document cleanup references'}]:[]),
        ...(documents?documents.copies.flatMap((copy,index)=>copy.activities?[{id:`restore-${index}`,kind:'restore-granted-activities',summary:`Attach activities to ${copy.data.name}`}]:[]):[]),
        ...(riders.activities.length?[{id:'activities',kind:'create-rider-activities',summary:'Attach granted activities'}]:[]),
        {id:'enable',kind:'enable-enchantment',summary:'Enable the complete enchantment'}];
}
function contains(actual:unknown,expected:unknown):boolean{
    if(Array.isArray(expected))return Array.isArray(actual)&&actual.length===expected.length&&expected.every((value,index)=>contains(actual[index],value));
    if(expected&&typeof expected==='object')return !!actual&&typeof actual==='object'&&Object.entries(expected).every(([key,value])=>
        key==='_stats'?record(value).compendiumSource===undefined||record(record(actual)[key]).compendiumSource===record(value).compendiumSource:contains(record(actual)[key],value));
    return actual===expected;
}

/** SDK dispatch is a direct authorized document write, not the browser's
 * createDocuments pre-hook. Stage disabled so native _onCreateOperation cannot
 * also collect riders; enabling has no rider-creation hook in D&D6.1.2.
 * Every receipt must confirm before the next write; unknown outcomes never replay. */
export function enchantmentRiderDriver(req:ModuleServerRequest,actorId:string,targetId:string,payload:Record<string,unknown>,riders:EnchantmentRiders,
    plan:Readonly<CommandPlan>,validate:()=>void|string|null|Promise<void|string|null>,documents?:RiderDocuments):CommandDriver{
    let expected:Record<string,unknown>|undefined,rootId:string|undefined,pending:Record<string,unknown>|undefined;
    const effectIds=new Map<string,string>(),activityIds=new Map<string,string>(documents?.activityIds);
    const cacheIds:string[]=[],copyIds=new Map<number,string>();
    const parent={type:`Actor.${actorId}.Item`,id:targetId};
    const target=(actor:Record<string,unknown>)=>(Array.isArray(actor.items)?actor.items:[]).map(record).find(item=>item._id===targetId);
    const effectRows=(item:Record<string,unknown>)=>(Array.isArray(item.effects)?item.effects:[]).map(record);
    const attach=(data:Record<string,unknown>):Record<string,unknown>=>({...data,flags:{...record(data.flags),dnd5e:{...record(record(data.flags).dnd5e),dependentOn:rootId}}});
    const reject=()=>{throw new SdkError('not_ready','Exact rider acknowledgement unavailable; inspect the disabled enchantment.');};
    return {
        revalidate:async()=>{
            const issue=await validate();if(issue)return issue;const current=await ownedCharacter(req,actorId);
            if(characterFingerprint(current)!==(expected?characterFingerprint(expected):plan.fingerprints.source))return 'Character changed; inspect the enchantment before continuing.';
            expected??=structuredClone(current);return null;
        },
        dispatch:async step=>{
            if(!expected) return reject();
            const item=target(expected);if(!item)return reject();
            pending=structuredClone(expected);const next=target(pending)!;
            if(step.id==='stage'||step.kind==='create-rider-effect'){
                let data:Record<string,unknown>;
                const row=step.id==='stage'?undefined:riders.effects[Number(step.id.slice(7))];
                if(step.id==='stage')data={...structuredClone(payload),disabled:true};
                else {
                    if(!rootId||!row)return reject();
                    data=attach(structuredClone(row.data));
                    if(!row.template)data.system={...record(data.system),origin:structuredClone(record(payload.system).origin)};
                }
                const result=await req.runtime.documents.effects.create(parent,data),id=text(result._id);
                if(!id||effectRows(item).some(effect=>effect._id===id)||!contains(result,data))return reject();
                next.effects=[...effectRows(next),structuredClone(result)];
                if(row)effectIds.set(row.sourceId,id);else rootId=id;
                return {ids:[`Actor.${actorId}.Item.${targetId}.ActiveEffect.${id}`]};
            }
            if(!rootId)return reject();
            if(step.kind==='create-rider-document'){
                const copy=documents?.copies[Number(step.id.slice(5))];if(!copy)return reject();
                let data=structuredClone(copy.data);
                if(copy.ownerCopy!==undefined){
                    const ownerId=copyIds.get(copy.ownerCopy),owner=(Array.isArray(expected.items)?expected.items:[]).map(record).find(row=>row._id===ownerId);
                    const activities=documents?.copies[copy.ownerCopy].activities;
                    if(!owner||!activities||!copy.activityId)return reject();
                    data=createSpellCache(actorId,{...owner,system:{...record(owner.system),activities}},copy.activityId,data);
                }
                if(copy.containerCopy!==undefined){
                    const container=copyIds.get(copy.containerCopy);
                    if(!container)return reject();
                    data.system={...record(data.system),container};
                }
                // Reverse links also make an acknowledged-or-lost cache
                // discoverable before its activities/forward links are attached.
                {
                    const origin=`Actor.${actorId}.Item.${targetId}.ActiveEffect.${rootId}`;
                    data.flags={...record(data.flags),dnd5e:{...record(record(data.flags).dnd5e),dependentOn:origin,...(copy.kind==='item'?{enchantment:{...record(record(record(data.flags).dnd5e).enchantment),origin}}:{})}};
                }
                const result=await req.runtime.documents.items.create({type:'Actor',id:actorId},data),id=text(result._id);
                if(!id||(Array.isArray(expected.items)&&expected.items.some(row=>record(row)._id===id))||!contains(result,data))return reject();
                pending.items=[...(Array.isArray(pending.items)?pending.items:[]),structuredClone(result)];copyIds.set(Number(step.id.slice(5)),id);if(copy.kind==='spell')cacheIds.push(id);
                return {ids:[`Actor.${actorId}.Item.${id}`]};
            }
            if(step.id==='link-documents'){
                const root=effectRows(item).find(effect=>effect._id===rootId);
                if(!root||root.disabled!==true||cacheIds.length!==documents?.copies.filter(copy=>copy.kind==='spell').length)return reject();
                const dependents=cacheIds.map(id=>({uuid:`Actor.${actorId}.Item.${id}`}));
                const result=await req.runtime.documents.effects.update(parent,rootId,{'flags.dnd5e.dependents':dependents});
                const data=acknowledgedDocumentUpdate(root,result,{'flags.dnd5e.dependents':dependents});
                if(!data)return reject();
                next.effects=effectRows(next).map(effect=>effect._id===rootId?data:effect);
                return {ids:[`Actor.${actorId}.Item.${targetId}.ActiveEffect.${rootId}`]};
            }
            if(step.kind==='restore-granted-activities'){
                const index=Number(step.id.slice(8)),copy=documents?.copies[index],id=copyIds.get(index);
                const owner=(Array.isArray(expected.items)?expected.items:[]).map(record).find(row=>row._id===id);
                if(!id||!owner||!copy?.activities||Object.keys(record(record(owner.system).activities)).length)return reject();
                const patch=Object.fromEntries(Object.entries(copy.activities).map(([key,data])=>[`system.activities.${key}`,data]));
                const result=await req.runtime.documents.items.update({type:'Actor',id:actorId},id,patch);
                const updated=acknowledgedDocumentUpdate(owner,result,patch);
                if(!updated)return reject();
                pending.items=(Array.isArray(pending.items)?pending.items:[]).map(row=>record(row)._id===id?updated:row);
                return {ids:[`Actor.${actorId}.Item.${id}`]};
            }
            if(step.id==='activities'){
                const existing=record(record(item.system).activities),used=new Set(Object.keys(existing));
                for(const row of riders.activities){if(activityIds.has(row.sourceId))continue;let id:string;do{id=randomBytes(8).toString('hex');}while(used.has(id));used.add(id);activityIds.set(row.sourceId,id);}
                const additions=Object.fromEntries(riders.activities.map(row=>{
                    const id=activityIds.get(row.sourceId)!,data=attach(structuredClone(row.data));data._id=id;
                    if(Array.isArray(data.effects))data.effects=data.effects.map(raw=>{const ref=record(raw),mapped=effectIds.get(String(ref._id));if(!mapped)return reject();return {...ref,_id:mapped};});
                    if(data.type==='forward')data.activity={...record(data.activity),id:activityIds.get(String(record(data.activity).id))};
                    return [id,data];
                }));
                const patch=Object.fromEntries(Object.entries(additions).map(([id,data])=>[`system.activities.${id}`,data]));
                const result=await req.runtime.documents.items.update({type:'Actor',id:actorId},targetId,patch);
                const received=record(record(result.system).activities);
                if(result._id!==targetId||!contains(received,additions))return reject();
                next.system={...record(next.system),activities:{...existing,...Object.fromEntries(Object.keys(additions).map(id=>[id,structuredClone(received[id])]))}};
                return {ids:Object.keys(additions).map(id=>`Actor.${actorId}.Item.${targetId}.Activity.${id}`)};
            }
            if(step.id!=='enable')return reject();
            const root=effectRows(item).find(effect=>effect._id===rootId);if(!root||root.disabled!==true)return reject();
            const result=await req.runtime.documents.effects.update(parent,rootId,{disabled:false});
            const enabled=acknowledgedDocumentUpdate(root,result,{disabled:false});
            if(!enabled)return reject();
            next.effects=effectRows(next).map(effect=>effect._id===rootId?enabled:effect);
            return {ids:[`Actor.${actorId}.Item.${targetId}.ActiveEffect.${rootId}`]};
        },
        confirm:async()=>{
            if(!pending||characterFingerprint(await ownedCharacter(req,actorId))!==characterFingerprint(pending))return false;
            expected=pending;pending=undefined;return true;
        },
    };
}
