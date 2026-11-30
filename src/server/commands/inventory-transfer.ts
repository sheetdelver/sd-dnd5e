import {SdkError} from '@sheet-delver/sdk';
import type {ModuleServerRequest} from '@sheet-delver/sdk/server';
import {planInventoryTransfer} from '../../rules/shared/inventory';
import {record,text} from '../../rules/shared/source';
import {ownedCharacter,characterFingerprint} from './document-changes';
import {CommandJournal,commandJournal,type CommandRecord,type CommandReceipt} from './journal';
const items=(actor:unknown):Record<string,unknown>[]=>Array.isArray(record(actor).items)?(record(actor).items as unknown[]).map(record):[];
/** Transfers require ownership of both actors. Copy is acknowledged before the
 * source stack changes; an uncertain/partial operation never retries either side. */
export class InventoryTransferCommands {
    constructor(private journal:CommandJournal=commandJournal){}
    async transfer(req:ModuleServerRequest,actorId:string,operationId:string,itemId:string,recipientId:string,quantity:number){
        const prior=await this.journal.inspect(req,actorId,operationId);if(prior)return this.view(req,prior);
        if(actorId===recipientId)throw new SdkError('validation','Choose a different character.');
        const actor=await ownedCharacter(req,actorId),recipient=await ownedCharacter(req,recipientId);
        let transfer:ReturnType<typeof planInventoryTransfer>;
        try{transfer=planInventoryTransfer(actor,itemId,quantity);}catch(cause){throw new SdkError('validation',(cause as Error).message);}
        const entries=transfer.entries;
        const steps=[...entries.map((entry,index)=>({id:`copy-${index}`,kind:'create-item',summary:entry.id})),
            ...entries.map((entry,index)=>({id:`source-${index}`,kind:'reduce-item',summary:entry.id})).reverse()];
        const reviewed=await this.journal.review(req,actorId,operationId,{intent:{kind:'inventory-transfer',recipientId,label:transfer.label,quantity,contained:entries.length-1,recipientName:text(recipient.name)??'Character'},fingerprints:{source:characterFingerprint(actor),recipient:characterFingerprint(recipient)},steps});
        if(reviewed.phase!=='reviewed')return this.view(req,reviewed);
        const expectedSource=structuredClone(actor),expectedRecipient=structuredClone(recipient),copiedIds=new Map<string,string>();
        const payload=(id:string)=>{
            const entry=entries.find(entry=>entry.id===id)!;
            const copy=structuredClone(entry.copy),parent=entry.parent?copiedIds.get(entry.parent):null;
            if(entry.parent&&!parent)throw new SdkError('not_ready','Container copy must be confirmed before its contents.');
            record(copy.system).container=parent;
            return copy;
        };
        const matches=(row:Record<string,unknown>,copy:Record<string,unknown>)=>row.name===copy.name&&row.type===copy.type
            &&record(row.system).quantity===record(copy.system).quantity&&record(row.system).container===record(copy.system).container;
        return this.view(req,await this.journal.executeReviewed(req,actorId,operationId,()=>({
            revalidate:async()=>characterFingerprint(await ownedCharacter(req,actorId))!==characterFingerprint(expectedSource)||characterFingerprint(await ownedCharacter(req,recipientId))!==characterFingerprint(expectedRecipient)?'A character changed; review the transfer again.':null,
            dispatch:async(step):Promise<CommandReceipt>=>{
                const entry=entries.find(entry=>entry.id===step.summary)!;
                if(step.kind==='create-item'){
                    const copy=payload(entry.id),row=await req.runtime.documents.items.create({type:'Actor',id:recipientId},copy),id=text(row._id);
                    if(!id||items(expectedRecipient).some(item=>item._id===id))throw new SdkError('not_ready','New inventory copy acknowledgement unavailable');
                    return {ids:[`Actor.${recipientId}.Item.${id}`],details:{itemId:id,matches:matches(row,copy)}};
                }
                if(entry.remaining===0){await req.runtime.documents.items.delete({type:'Actor',id:actorId},entry.id);return {ids:[`Actor.${actorId}.Item.${entry.id}`],details:{removed:true}};}
                const row=await req.runtime.documents.items.update({type:'Actor',id:actorId},entry.id,{'system.quantity':entry.remaining});
                return {ids:[`Actor.${actorId}.Item.${entry.id}`],details:{matches:row._id===entry.id&&record(row.system).quantity===entry.remaining}};
            },
            confirm:async(step,receipt)=>{
                const entry=entries.find(entry=>entry.id===step.summary)!;
                if(step.kind==='create-item'){
                    if(record(receipt.details).matches!==true)return false;
                    const current=await ownedCharacter(req,recipientId),id=text(record(receipt.details).itemId);
                    const row=items(current).find(item=>item._id===id);
                    if(!id||!row||!matches(row,payload(entry.id)))return false;
                    const other=structuredClone(current);other.items=items(other).filter(item=>item._id!==id);
                    if(characterFingerprint(other)!==characterFingerprint(expectedRecipient))return false;
                    expectedRecipient.items=structuredClone(current.items);copiedIds.set(entry.id,id);return true;
                }
                const current=await ownedCharacter(req,actorId),expected=structuredClone(expectedSource);
                if(entry.remaining===0){if(record(receipt.details).removed!==true)return false;expected.items=items(expected).filter(item=>item._id!==entry.id);}
                else{if(record(receipt.details).matches!==true)return false;record(items(expected).find(item=>item._id===entry.id)?.system).quantity=entry.remaining;}
                if(characterFingerprint(current)!==characterFingerprint(expected))return false;
                expectedSource.items=structuredClone(current.items);return true;
            },
        })));
    }
    async status(req:ModuleServerRequest,actorId:string,operationId:string){const row=await this.journal.inspect(req,actorId,operationId);if(!row)throw new SdkError('not_found','Transfer not found');return this.view(req,row);}
    private async view(req:ModuleServerRequest,row:CommandRecord){const intent=record(row.plan.intent);if(intent.kind!=='inventory-transfer')throw new SdkError('conflict','Not a transfer');await ownedCharacter(req,String(intent.recipientId));return {actorId:row.scope.actor,actorIds:[row.scope.actor,intent.recipientId],operationId:row.scope.operation,phase:row.phase,message:row.phase==='confirmed'?`${intent.quantity} × ${intent.label}${Number(intent.contained)>0?` with ${intent.contained} contained items`:""} transferred to ${intent.recipientName}.`:row.reason??'Check both inventories before another transfer.'};}
}
export const inventoryTransferCommands=new InventoryTransferCommands();
