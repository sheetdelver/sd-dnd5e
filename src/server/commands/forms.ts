import {applicationLevelContext,applicationCost,applicationCostSteps,withApplicationCost,applicationCostFailed} from './application-cost';
import type {EffectUseChoices} from '../../rules/activities/consumption';
import {potentialStatusRiders,statusRiderPlan} from '../../rules/effects/status-riders';
import {SdkError} from '@sheet-delver/sdk';
import type {ModuleServerRequest} from '@sheet-delver/sdk/server';
import {resolveRulesContext} from '../../logic/rules-context';
import {prepareCharacterContext} from '../../rules/evaluate';
import {catalogOptions} from '../../rules/shared/options';
import {formChoice,formPlan} from '../../rules/activities/forms';
import {record,text} from '../../rules/shared/source';
import {acknowledgedDocumentUpdate,ownedCharacter,characterFingerprint,containsDocumentFields} from './document-changes';
import {CommandJournal,commandJournal,type CommandRecord,type CommandReceipt,type Json} from './journal';

export class FormCommands {
    constructor(private journal:CommandJournal=commandJournal){}
    async preview(req:ModuleServerRequest,actorId:string,itemId:string,activityId:string,use:EffectUseChoices){
        const actor=await ownedCharacter(req,actorId),rules=resolveRulesContext(req.runtime.world?.snapshot());
        if(rules.status!=='supported')throw new SdkError('not_ready','World rules are unavailable');
        const cost=applicationCost(actor,rules,itemId,activityId,use);
        const context=applicationLevelContext(prepareCharacterContext(actor,catalogOptions(rules)).context,cost.payment),item=context.owned.find(row=>row._id===itemId);
        const choice=item&&formChoice(context,item,activityId);
        if(!choice)throw new SdkError('validation','Choose an owned form activity.');
        return {choice,...cost,token:characterFingerprint({actor,world:rules.identity,use})};
    }
    async apply(req:ModuleServerRequest,actorId:string,operationId:string,itemId:string,activityId:string,profileId:string,use?:EffectUseChoices,token=''){
        const actor=await ownedCharacter(req,actorId),old=await this.journal.inspect(req,actorId,operationId);
        if(old)return this.view(old);
        const rules=resolveRulesContext(req.runtime.world?.snapshot());
        if(rules.status!=='supported')throw new SdkError('not_ready','World rules are unavailable');
        const preview=use?await this.preview(req,actorId,itemId,activityId,use):undefined;
        // Leaving a form is not another activation. Retain the source/world token
        // check, but neither require nor spend activation resources for removal.
        const cost=profileId?preview:undefined;
        if(preview&&(preview.token!==token||cost?.payment.issues.length))return {actorId,operationId,phase:'rejected-zero-write' as const,message:cost?.payment.issues[0]??'The form choices changed; reopen the form.'};
        let change:ReturnType<typeof formPlan>;
        try{change=formPlan(applicationLevelContext(prepareCharacterContext(actor,catalogOptions(rules)).context,cost?.payment),itemId,activityId,profileId);}
        catch(error){return {actorId,operationId,phase:'rejected-zero-write' as const,message:(error as Error).message};}
        const riderIds=cost&&change.create?potentialStatusRiders(change.create):(change.riders??[]).map(row=>String(row._id));
        const steps=[...applicationCostSteps(cost?.payment),...(change.create?[{id:'create',kind:'create',summary:change.label}]:[]),
            ...(change.enableId?[{id:'enable',kind:'enable',summary:change.enableId}]:[]),
            ...riderIds.map((id,index)=>({id:`rider-${index}`,kind:'rider',summary:id})),
            ...change.removeIds.map(id=>({id:`remove-${id}`,kind:'remove',summary:id}))];
        if(!steps.length)steps.push({id:'unchanged',kind:'unchanged',summary:'Already in No form'});
        const reviewed=await this.journal.review(req,actorId,operationId,{intent:{kind:'form',message:`${change.label}.${cost?'':' Resources are unchanged.'}`,...(cost?{payment:cost.payment as unknown as Json}:{})},fingerprints:{source:characterFingerprint(actor)},steps});
        if(reviewed.phase!=='reviewed')return this.view(reviewed);
        const acknowledged=new Map<string,Record<string,unknown>>();
        const parent={type:'Actor',id:actorId};
        return this.view(await this.journal.executeReviewed(req,actorId,operationId,plan=>withApplicationCost(req,actorId,plan,cost?.payment,async(_plan,current)=>{
            const expected=structuredClone(current);
            if(cost&&change.create){const context=prepareCharacterContext(current,catalogOptions(rules)).context;change.riders=statusRiderPlan(change.create,context.actor,context.conditions?.concentration,context.effectApplicationState);if(change.riders.some(row=>!riderIds.includes(String(row._id))))throw new SdkError('conflict','Form conditions changed during payment.');}
            return {
            revalidate:async()=>{req.runtime.world!.assertRevision(rules.identity!.contextRevision);return characterFingerprint(await ownedCharacter(req,actorId))===characterFingerprint(expected)?null:'Character changed; review the forms again.';},
            dispatch:async (step):Promise<CommandReceipt>=>{
                if(step.kind==='create'||step.kind==='rider'){
                    const rider=step.kind==='rider'?change.riders?.find(row=>row._id===step.summary):undefined,data=rider??change.create!;
                    if(step.kind==='rider'&&!rider)return {ids:[`Actor.${actorId}`],details:{skipped:true}};
                    const result=await req.runtime.documents.effects.create(parent,data,rider?{keepId:true}:undefined),id=text(result._id);
                    if(!id)throw new SdkError('not_ready','Form acknowledgement unavailable');
                    acknowledged.set(step.id,structuredClone(result));
                    return {ids:[`Actor.${actorId}.ActiveEffect.${id}`],details:{effectId:id,matches:(!rider||id===rider._id)&&containsDocumentFields(result,data)}};
                }
                if(step.kind==='enable'){
                    const previous=(Array.isArray(expected.effects)?expected.effects:[]).map(record).find(row=>row._id===step.summary);
                    if(!previous)throw new SdkError('conflict','The reviewed form disappeared');
                    const patch={disabled:false,'duration.expired':false};
                    const result=await req.runtime.documents.effects.update(parent,step.summary,patch);
                    const enabled=acknowledgedDocumentUpdate(previous,result,patch);
                    if(enabled)acknowledged.set(step.id,enabled);
                    return {ids:[`Actor.${actorId}.ActiveEffect.${step.summary}`],details:{effectId:step.summary,matches:!!enabled}};
                }
                if(step.kind==='remove')await req.runtime.documents.effects.delete(parent,step.summary);
                return {ids:step.kind==='remove'?[`Actor.${actorId}.ActiveEffect.${step.summary}`]:[`Actor.${actorId}`],details:{matches:true}};
            },
            confirm:async(step,receipt)=>{
                const details=record(receipt.details);if(details.skipped===true)return true;if(details.matches!==true)return false;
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
            };
        },async()=>{req.runtime.world!.assertRevision(rules.identity!.contextRevision);return null;})));
    }
    async status(req:ModuleServerRequest,actorId:string,operationId:string){
        await ownedCharacter(req,actorId);const row=await this.journal.inspect(req,actorId,operationId);
        if(!row)throw new SdkError('not_found','Form operation not found');return this.view(row);
    }
    private view(row:CommandRecord){
        const intent=record(row.plan.intent);if(intent.kind!=='form')throw new SdkError('conflict','Not a form operation');
        return {actorId:row.scope.actor,operationId:row.scope.operation,phase:applicationCostFailed(row)?'unaffordable':row.phase,message:applicationCostFailed(row)?'The rolled cost could not be paid. No form changed.':row.phase==='confirmed'?intent.message:row.reason??'Check form operation status.'};
    }
}
export const formCommands=new FormCommands();
