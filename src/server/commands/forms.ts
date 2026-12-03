import {SdkError} from '@sheet-delver/sdk';
import type {ModuleServerRequest} from '@sheet-delver/sdk/server';
import {resolveRulesContext} from '../../logic/rules-context';
import {prepareCharacterContext} from '../../rules/evaluate';
import {catalogOptions} from '../../rules/shared/options';
import {formPlan} from '../../rules/activities/forms';
import {record,text} from '../../rules/shared/source';
import {ownedCharacter,characterFingerprint,containsDocumentFields} from './document-changes';
import {CommandJournal,commandJournal,type CommandRecord,type CommandReceipt} from './journal';

export class FormCommands {
    constructor(private journal:CommandJournal=commandJournal){}
    async apply(req:ModuleServerRequest,actorId:string,operationId:string,itemId:string,activityId:string,profileId:string){
        const actor=await ownedCharacter(req,actorId),old=await this.journal.inspect(req,actorId,operationId);
        if(old)return this.view(old);
        const rules=resolveRulesContext(req.runtime.world?.snapshot());
        if(rules.status!=='supported')throw new SdkError('not_ready','World rules are unavailable');
        let change:ReturnType<typeof formPlan>;
        try{change=formPlan(prepareCharacterContext(actor,catalogOptions(rules)).context,itemId,activityId,profileId);}
        catch(error){return {actorId,operationId,phase:'rejected-zero-write' as const,message:(error as Error).message};}
        const steps=[...(change.create?[{id:'create',kind:'create',summary:change.label}]:[]),
            ...(change.enableId?[{id:'enable',kind:'enable',summary:change.enableId}]:[]),
            ...(change.riders??[]).map((rider,index)=>({id:`rider-${index}`,kind:'rider',summary:`Apply ${rider.name}`})),
            ...change.removeIds.map(id=>({id:`remove-${id}`,kind:'remove',summary:id}))];
        if(!steps.length)steps.push({id:'unchanged',kind:'unchanged',summary:'Already in No form'});
        const reviewed=await this.journal.review(req,actorId,operationId,{intent:{kind:'form',message:`${change.label}. Resources are unchanged.`},fingerprints:{source:characterFingerprint(actor)},steps});
        if(reviewed.phase!=='reviewed')return this.view(reviewed);
        const expected=structuredClone(actor),acknowledged=new Map<string,Record<string,unknown>>();
        const parent={type:'Actor',id:actorId};
        return this.view(await this.journal.executeReviewed(req,actorId,operationId,()=>({
            revalidate:async()=>{req.runtime.world!.assertRevision(rules.identity!.contextRevision);return characterFingerprint(await ownedCharacter(req,actorId))===characterFingerprint(expected)?null:'Character changed; review the forms again.';},
            dispatch:async (step):Promise<CommandReceipt>=>{
                if(step.kind==='create'||step.kind==='rider'){
                    const rider=step.kind==='rider'?change.riders![Number(step.id.slice(6))]:undefined,data=rider??change.create!;
                    const result=await req.runtime.documents.effects.create(parent,data,rider?{keepId:true}:undefined),id=text(result._id);
                    if(!id)throw new SdkError('not_ready','Form acknowledgement unavailable');
                    acknowledged.set(step.id,structuredClone(result));
                    return {ids:[`Actor.${actorId}.ActiveEffect.${id}`],details:{effectId:id,matches:(!rider||id===rider._id)&&containsDocumentFields(result,data)}};
                }
                if(step.kind==='enable'){
                    const previous=(Array.isArray(expected.effects)?expected.effects:[]).map(record).find(row=>row._id===step.summary);
                    if(!previous)throw new SdkError('conflict','The reviewed form disappeared');
                    const required:Record<string,unknown>={...previous,disabled:false,duration:{...record(previous.duration),expired:false}};delete required._stats;
                    const result=await req.runtime.documents.effects.update(parent,step.summary,{disabled:false,'duration.expired':false});
                    acknowledged.set(step.id,structuredClone(result));
                    return {ids:[`Actor.${actorId}.ActiveEffect.${step.summary}`],details:{effectId:step.summary,matches:containsDocumentFields(result,required)}};
                }
                if(step.kind==='remove')await req.runtime.documents.effects.delete(parent,step.summary);
                return {ids:step.kind==='remove'?[`Actor.${actorId}.ActiveEffect.${step.summary}`]:[`Actor.${actorId}`],details:{matches:true}};
            },
            confirm:async(step,receipt)=>{
                const details=record(receipt.details);if(details.matches!==true)return false;
                const rows=(Array.isArray(expected.effects)?expected.effects:[]).map(record);
                if(step.kind==='create'||step.kind==='rider'){
                    const effect=acknowledged.get(step.id);if(!effect||effect._id!==details.effectId)return false;if(rows.some(row=>row._id===effect._id))return false;
                    expected.effects=[...rows,effect];
                }else if(step.kind==='enable'){
                    const effect=acknowledged.get(step.id);if(!effect||!rows.some(row=>row._id===step.summary))return false;
                    expected.effects=rows.map(row=>row._id===step.summary?effect:row);
                }else if(step.kind==='remove')expected.effects=rows.filter(row=>row._id!==step.summary);
                return characterFingerprint(await ownedCharacter(req,actorId))===characterFingerprint(expected);
            }
        })));
    }
    async status(req:ModuleServerRequest,actorId:string,operationId:string){
        await ownedCharacter(req,actorId);const row=await this.journal.inspect(req,actorId,operationId);
        if(!row)throw new SdkError('not_found','Form operation not found');return this.view(row);
    }
    private view(row:CommandRecord){
        const intent=record(row.plan.intent);if(intent.kind!=='form')throw new SdkError('conflict','Not a form operation');
        return {actorId:row.scope.actor,operationId:row.scope.operation,phase:row.phase,message:row.phase==='confirmed'?intent.message:row.reason??'Check form operation status.'};
    }
}
export const formCommands=new FormCommands();
