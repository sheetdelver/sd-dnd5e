import {SdkError} from '@sheet-delver/sdk';
import type {ModuleServerRequest} from '@sheet-delver/sdk/server';
import {inventoryChoices,inventoryCopy} from '../../rules/shared/inventory';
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
        const choice=inventoryChoices(actor).find(row=>row.id===itemId),source=Array.isArray(actor.items)?actor.items.map(record).find(item=>item._id===itemId):null;
        if(!source||!choice||!Number.isSafeInteger(quantity)||quantity<1||quantity>choice.quantity)throw new SdkError('validation','Choose an owned item and an available whole quantity.');
        if(items(actor).some(item=>record(item.system).container===itemId))throw new SdkError('validation','Move the container contents out before transferring it.');
        let copy:Record<string,unknown>;try{copy=inventoryCopy(source,quantity,text(record(source._stats).compendiumSource)??undefined);}catch(cause){throw new SdkError('validation',(cause as Error).message);}
        const reviewed=await this.journal.review(req,actorId,operationId,{intent:{kind:'inventory-transfer',recipientId,label:choice.label,quantity,recipientName:text(recipient.name)??'Character'},fingerprints:{source:characterFingerprint(actor),recipient:characterFingerprint(recipient)},steps:[{id:'copy',kind:'create-item',summary:recipientId},{id:'source',kind:'reduce-item',summary:itemId}]});
        if(reviewed.phase!=='reviewed')return this.view(req,reviewed);
        let expectedSource=characterFingerprint(actor),expectedRecipient=characterFingerprint(recipient);
        return this.view(req,await this.journal.executeReviewed(req,actorId,operationId,()=>({
            revalidate:async()=>characterFingerprint(await ownedCharacter(req,actorId))!==expectedSource||characterFingerprint(await ownedCharacter(req,recipientId))!==expectedRecipient?'A character changed; review the transfer again.':null,
            dispatch:async(step):Promise<CommandReceipt>=>{
                if(step.id==='copy'){
                    const row=await req.runtime.documents.items.create({type:'Actor',id:recipientId},copy),id=text(row._id);
                    if(!id||items(recipient).some(item=>item._id===id))throw new SdkError('not_ready','New inventory copy acknowledgement unavailable');
                    return {ids:[`Actor.${recipientId}.Item.${id}`],details:{itemId:id,matches:row.name===copy.name&&row.type===copy.type&&record(row.system).quantity===quantity}};
                }
                if(quantity===choice.quantity){await req.runtime.documents.items.delete({type:'Actor',id:actorId},itemId);return {ids:[`Actor.${actorId}.Item.${itemId}`],details:{removed:true}};}
                const row=await req.runtime.documents.items.update({type:'Actor',id:actorId},itemId,{'system.quantity':choice.quantity-quantity});
                return {ids:[`Actor.${actorId}.Item.${itemId}`],details:{matches:row._id===itemId&&record(row.system).quantity===choice.quantity-quantity}};
            },
            confirm:async(step,receipt)=>{
                if(step.id==='copy'){
                    if(record(receipt.details).matches!==true)return false;
                    const current=await ownedCharacter(req,recipientId),id=record(receipt.details).itemId;
                    const row=items(current).find(item=>item._id===id);
                    if(!row||row.name!==copy.name||row.type!==copy.type||record(row.system).quantity!==quantity)return false;
                    const other=structuredClone(current);other.items=items(other).filter(item=>item._id!==id);
                    if(characterFingerprint(other)!==expectedRecipient)return false;
                    expectedRecipient=characterFingerprint(current);return true;
                }
                const current=await ownedCharacter(req,actorId),expected=structuredClone(actor);
                if(quantity===choice.quantity){if(record(receipt.details).removed!==true)return false;expected.items=items(expected).filter(item=>item._id!==itemId);}
                else{if(record(receipt.details).matches!==true)return false;record(items(expected).find(item=>item._id===itemId)?.system).quantity=choice.quantity-quantity;}
                if(characterFingerprint(current)!==characterFingerprint(expected))return false;
                expectedSource=characterFingerprint(current);return true;
            },
        })));
    }
    async status(req:ModuleServerRequest,actorId:string,operationId:string){const row=await this.journal.inspect(req,actorId,operationId);if(!row)throw new SdkError('not_found','Transfer not found');return this.view(req,row);}
    private async view(req:ModuleServerRequest,row:CommandRecord){const intent=record(row.plan.intent);if(intent.kind!=='inventory-transfer')throw new SdkError('conflict','Not a transfer');await ownedCharacter(req,String(intent.recipientId));return {actorId:row.scope.actor,actorIds:[row.scope.actor,intent.recipientId],operationId:row.scope.operation,phase:row.phase,message:row.phase==='confirmed'?`${intent.quantity} × ${intent.label} transferred to ${intent.recipientName}.`:row.reason??'Check both inventories before another transfer.'};}
}
export const inventoryTransferCommands=new InventoryTransferCommands();
