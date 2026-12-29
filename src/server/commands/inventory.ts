import {SdkError} from '@sheet-delver/sdk';
import type {ModuleServerRequest} from '@sheet-delver/sdk/server';
import {planInventoryMove,type InventoryMovePlan} from '../../rules/shared/inventory';
import {record} from '../../rules/shared/source';
import {ownedCharacter,characterFingerprint,documentChangesDriver} from './document-changes';
import {CommandJournal,commandJournal,type CommandRecord,type Json} from './journal';
export class InventoryCommands {
    constructor(private journal:CommandJournal=commandJournal){}
    async move(req:ModuleServerRequest,actorId:string,operationId:string,itemId:string,destination:string){
        const existing=await this.journal.inspect(req,actorId,operationId);if(existing)return this.view(existing);
        const actor=await ownedCharacter(req,actorId),preview=planInventoryMove(actor,itemId,destination);
        if(preview.issues.length)throw new SdkError('validation',preview.issues.join(' '));
        const reviewed=await this.journal.review(req,actorId,operationId,{intent:{kind:'inventory-move',...preview} as unknown as Json,fingerprints:{source:characterFingerprint(actor)},steps:[{id:'move',kind:'item',summary:itemId}]});
        if(reviewed.phase!=='reviewed')return this.view(reviewed);
        return this.view(await this.journal.executeReviewed(req,actorId,operationId,plan=>{const driver=documentChangesDriver(req,actorId,plan,preview,()=>{});return preview.changes.length?driver:{...driver,dispatch:async()=>({ids:[`Actor.${actorId}.Item.${itemId}`],details:{matches:true}})};}));
    }
    async status(req:ModuleServerRequest,actorId:string,operationId:string){const row=await this.journal.inspect(req,actorId,operationId);if(!row)throw new SdkError('not_found','Inventory operation not found');return this.view(row);}
    private view(row:CommandRecord){
        if(record(row.plan.intent).kind!=='inventory-move')throw new SdkError('conflict','Not an inventory move');
        const plan=row.plan.intent as unknown as InventoryMovePlan;
        return {actorId:row.scope.actor,operationId:row.scope.operation,phase:row.phase,message:row.phase==='confirmed'?`${plan.label}: ${plan.destination}.`:row.reason??'Check inventory operation status.'};
    }
}
export const inventoryCommands=new InventoryCommands();
