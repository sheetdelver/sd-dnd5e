import {SdkError,isSdkError} from '@sheet-delver/sdk';
import type {ModuleServerRequest} from '@sheet-delver/sdk/server';
import {resolveRulesContext} from '../../logic/rules-context';
import {prepareCharacterContext} from '../../rules/evaluate';
import {catalogOptions} from '../../rules/shared/options';
import {activityEffectChoice,activityEffectPlan} from '../../rules/activities/effect-application';
import {record,text} from '../../rules/shared/source';
import {setProjectedValue} from '../../rules/effects/project';
import {ownedCharacter,characterFingerprint,containsDocumentFields} from './document-changes';
import {enchantmentSources,enchantmentSourcesCurrent} from './enchantment-sources';
import {CommandJournal,commandJournal,type CommandRecord} from './journal';
export interface EffectSelection {itemId:string;activityId:string;targetId:string;level:string}
export class ActivityEffectCommands {
    constructor(private journal:CommandJournal=commandJournal){}
    private async prepare(req:ModuleServerRequest,actorId:string,selection:EffectSelection){
        const source=await ownedCharacter(req,actorId),target=selection.targetId===actorId?source:await ownedCharacter(req,selection.targetId),rules=resolveRulesContext(req.runtime.world?.snapshot());
        if(rules.status!=='supported')throw new SdkError('not_ready','World rules are unavailable');
        const origin=prepareCharacterContext(source,catalogOptions(rules)).context,recipient=selection.targetId===actorId?origin:prepareCharacterContext(target,catalogOptions(rules)).context;
        const item=origin.owned.find(row=>row._id===selection.itemId),refs=record(record(record(item?.system).activities)[selection.activityId]).effects;
        const linked=item&&Array.isArray(refs)&&refs.length<=32?await enchantmentSources(req,item,selection.activityId):undefined;
        let choice:ReturnType<typeof activityEffectChoice>;
        try{choice=activityEffectChoice(origin,recipient,selection.itemId,selection.activityId,selection.level,linked?.sources);}catch(cause){throw new SdkError('validation',(cause as Error).message);}
        req.runtime.world!.assertRevision(rules.identity!.contextRevision);
        const fingerprints={source:characterFingerprint(source),target:characterFingerprint(target)};
        return {source,target,origin,recipient,choice,fingerprints,linked,revision:rules.identity!.contextRevision,token:characterFingerprint({fingerprints,world:rules.identity,selection,linked:linked?.token})};
    }
    async preview(req:ModuleServerRequest,actorId:string,selection:EffectSelection){const {choice,token}=await this.prepare(req,actorId,selection);return {choice,token};}
    async apply(req:ModuleServerRequest,actorId:string,operationId:string,selection:EffectSelection,profileId:string,token:string){
        await ownedCharacter(req,actorId);const old=await this.journal.inspect(req,actorId,operationId);if(old)return this.view(req,old);
        const rejected=(message:string)=>({actorId,operationId,phase:'rejected-zero-write' as const,message});
        let prepared:Awaited<ReturnType<ActivityEffectCommands['prepare']>>,change:ReturnType<typeof activityEffectPlan>;
        try{
            prepared=await this.prepare(req,actorId,selection);
            if(prepared.token!==token)return rejected('The source or recipient changed; refresh the effect preview.');
            change=activityEffectPlan(prepared.origin,prepared.recipient,selection.itemId,selection.activityId,profileId,selection.level,prepared.linked?.sources);
        }catch(cause){if(isSdkError(cause)&&!['validation','not_ready','conflict'].includes(cause.code))throw cause;return rejected((cause as Error).message);}
        const reviewed=await this.journal.review(req,actorId,operationId,{intent:{kind:'activity-effect',targetId:selection.targetId,message:`${change.label} on ${text(prepared.target.name)??'character'}. Resources are unchanged.`},fingerprints:prepared.fingerprints,steps:[{id:'effect',kind:change.existingId?'update':'create',summary:change.label},...change.riders.map((rider,index)=>({id:`rider-${index}`,kind:'rider',summary:`Apply ${rider.name}`}))]});
        if(reviewed.phase!=='reviewed')return this.view(req,reviewed);
        let acknowledged:Record<string,unknown>|undefined;
        const expected=structuredClone(prepared.target);
        return this.view(req,await this.journal.executeReviewed(req,actorId,operationId,()=>({
            revalidate:async()=>{
                req.runtime.world!.assertRevision(prepared.revision);
                if(prepared.linked&&!await enchantmentSourcesCurrent(req,prepared.linked.receipts))return 'Linked effect source changed; refresh the preview.';
                req.runtime.world!.assertRevision(prepared.revision);
                const source=await ownedCharacter(req,actorId),target=selection.targetId===actorId?source:await ownedCharacter(req,selection.targetId);
                return characterFingerprint(source)===(selection.targetId===actorId?characterFingerprint(expected):prepared.fingerprints.source)&&characterFingerprint(target)===characterFingerprint(expected)?null:'The source or recipient changed; refresh the effect preview.';
            },
            dispatch:async step=>{
                acknowledged=undefined;
                const rider=step.kind==='rider'?change.riders[Number(step.id.slice(6))]:undefined;
                const parent={type:'Actor',id:selection.targetId};let required=rider??change.payload;
                if(!rider&&change.existingId){
                    const existing=(Array.isArray(prepared.target.effects)?prepared.target.effects:[]).map(record).find(row=>row._id===change.existingId)!;
                    required=structuredClone(existing);delete required._stats;
                    for(const [path,value]of Object.entries(change.payload))setProjectedValue(required,path,value);
                }
                const result=rider?await req.runtime.documents.effects.create(parent,rider,{keepId:true}):change.existingId?await req.runtime.documents.effects.update(parent,change.existingId,change.payload):await req.runtime.documents.effects.create(parent,change.payload);
                const id=text(result._id);if(!id)throw new SdkError('not_ready','Exact effect acknowledgement unavailable');
                acknowledged=structuredClone(result);
                return {ids:[`Actor.${selection.targetId}.ActiveEffect.${id}`],details:{effectId:id,matches:(rider?id===rider._id:!change.existingId||id===change.existingId)&&containsDocumentFields(result,required)}};
            },
            confirm:async(step,receipt)=>{
                if(!acknowledged||record(receipt.details).matches!==true)return false;
                const updating=step.kind!=='rider'&&!!change.existingId,rows=(Array.isArray(expected.effects)?expected.effects:[]).map(record);
                if(!updating&&rows.some(row=>row._id===acknowledged!._id))return false;
                expected.effects=updating?rows.map(row=>row._id===change.existingId?acknowledged!:row):[...rows,acknowledged];
                if(selection.targetId!==actorId&&characterFingerprint(await ownedCharacter(req,actorId))!==prepared.fingerprints.source)return false;
                return characterFingerprint(await ownedCharacter(req,selection.targetId))===characterFingerprint(expected);
            }
        })));
    }
    async status(req:ModuleServerRequest,actorId:string,operationId:string){
        const row=await this.journal.inspect(req,actorId,operationId);if(!row)throw new SdkError('not_found','Effect operation not found');return this.view(req,row);
    }
    private async view(req:ModuleServerRequest,row:CommandRecord){
        const intent=record(row.plan.intent);if(intent.kind!=='activity-effect')throw new SdkError('conflict','Not an activity effect operation');
        await ownedCharacter(req,row.scope.actor);await ownedCharacter(req,String(intent.targetId));
        return {actorId:row.scope.actor,actorIds:[row.scope.actor,String(intent.targetId)],operationId:row.scope.operation,phase:row.phase,message:row.phase==='confirmed'?intent.message:row.reason??'Check effect operation status.'};
    }
}
export const activityEffectCommands=new ActivityEffectCommands();
