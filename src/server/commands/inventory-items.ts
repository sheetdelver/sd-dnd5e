import {SdkError} from '@sheet-delver/sdk';
import type {ModuleServerRequest} from '@sheet-delver/sdk/server';
import {callerItemSource} from '../content/catalog';
import {inventoryCopy,inventoryDetailIssue,inventoryChoices,planInventoryEdit,planInventoryRemove,type InventoryDetails} from '../../rules/shared/inventory';
import {record,text} from '../../rules/shared/source';
import {ownedCharacter,characterFingerprint,documentChangesDriver} from './document-changes';
import {CommandJournal,commandJournal,type CommandRecord,type Json} from './journal';
export type InventoryItemInput = {action:'add';uuid:string;quantity:number}|{action:'create';name:string;quantity:number}|{action:'edit';itemId:string;name:string;quantity:number}|{action:'remove';itemId:string};
/** Catalog reads and mutations use the request's caller-bound SDK runtime. */
export class InventoryItemCommands {
    constructor(private journal:CommandJournal=commandJournal){}
    async apply(req:ModuleServerRequest,actorId:string,operationId:string,input:InventoryItemInput){
        const old=await this.journal.inspect(req,actorId,operationId);if(old)return this.view(old);
        const actor=await ownedCharacter(req,actorId);
        if(input.action==='edit'||input.action==='remove'){
            let changes;
            try{changes=input.action==='edit'?planInventoryEdit(actor,input.itemId,input as InventoryDetails):planInventoryRemove(actor,input.itemId);}catch(cause){throw new SdkError('validation',(cause as Error).message);}
            const ids=[...new Set(changes.changes.map(row=>row.itemId!))],label=inventoryChoices(actor).find(row=>row.id===input.itemId)!.label;
            const steps=[...ids.map((id,i)=>({id:`edit-${i}`,kind:'item',summary:id})),...(changes.deletions??[]).map((row,i)=>({id:`remove-${i}`,kind:'delete-item',summary:row.itemId}))];
            if(!steps.length)steps.push({id:'unchanged',kind:'noop',summary:input.itemId});
            const reviewed=await this.journal.review(req,actorId,operationId,{intent:{kind:'inventory-item',message:input.action==='remove'?`${label} removed; any contents remain in inventory.`:`${input.name.trim()} updated.`} as Json,fingerprints:{source:characterFingerprint(actor)},steps});
            if(reviewed.phase!=='reviewed')return this.view(reviewed);
            return this.view(await this.journal.executeReviewed(req,actorId,operationId,plan=>{
                const driver=documentChangesDriver(req,actorId,plan,changes,()=>{});
                return steps[0].kind==='noop'?{...driver,dispatch:async()=>({ids:[`Actor.${actorId}.Item.${input.itemId}`]}),confirm:async()=>true}:driver;
            }));
        }
        let payload:Record<string,unknown>,sourceFingerprint:string|null=null;
        if(input.action==='add'){
            const source=await callerItemSource(req.runtime,input.uuid);sourceFingerprint=characterFingerprint(source.source);
            try{payload=inventoryCopy(source.source,input.quantity,input.uuid);}catch(cause){throw new SdkError('validation',(cause as Error).message);}
        }else{
            const issue=inventoryDetailIssue(input);if(issue)throw new SdkError('validation',issue);
            payload={name:input.name.trim(),type:'loot',img:'icons/svg/item-bag.svg',system:{quantity:input.quantity,container:null,identified:true}};
        }
        const reviewed=await this.journal.review(req,actorId,operationId,{intent:{kind:'inventory-item',message:`${String(payload.name)} added to inventory.`},fingerprints:{source:characterFingerprint(actor)},steps:[{id:'add',kind:'create-item',summary:String(payload.name)}]});
        if(reviewed.phase!=='reviewed')return this.view(reviewed);
        return this.view(await this.journal.executeReviewed(req,actorId,operationId,plan=>({
            revalidate:async()=>{
                if(characterFingerprint(await ownedCharacter(req,actorId))!==plan.fingerprints.source)return 'Inventory changed; try again.';
                if(input.action==='add'&&characterFingerprint((await callerItemSource(req.runtime,input.uuid)).source)!==sourceFingerprint)return 'Source item changed; select it again.';
                return null;
            },
            dispatch:async()=>{
                const row=await req.runtime.documents.items.create({type:'Actor',id:actorId},payload),id=text(row._id);
                if(!id||Array.isArray(actor.items)&&actor.items.some(item=>record(item)._id===id))throw new SdkError('not_ready','New item acknowledgement unavailable');
                return {ids:[`Actor.${actorId}.Item.${id}`],details:{itemId:id,matches:row.name===payload.name&&row.type===payload.type&&record(row.system).quantity===input.quantity}};
            },
            confirm:async(_step,receipt)=>{
                if(record(receipt.details).matches!==true)return false;
                const current=await ownedCharacter(req,actorId),id=record(receipt.details).itemId;
                const row=Array.isArray(current.items)?current.items.map(record).find(item=>item._id===id):null;
                return !!row&&row.name===payload.name&&row.type===payload.type&&record(row.system).quantity===input.quantity;
            },
        })));
    }
    async status(req:ModuleServerRequest,actorId:string,operationId:string){const row=await this.journal.inspect(req,actorId,operationId);if(!row)throw new SdkError('not_found','Inventory operation not found');return this.view(row);}
    private view(row:CommandRecord){const intent=record(row.plan.intent);if(intent.kind!=='inventory-item')throw new SdkError('conflict','Not an inventory item operation');return {actorId:row.scope.actor,operationId:row.scope.operation,phase:row.phase,message:row.phase==='confirmed'?intent.message:row.reason??'Check inventory operation status.'};}
}
export const inventoryItemCommands=new InventoryItemCommands();
