import {consumptionDriver,consumptionSteps,consumptionResult} from './consumption';
import {planConsumption,consumptionDescriptor,type EffectUseChoices} from '../../rules/activities/consumption';
import {evaluateCasting} from '../../rules/shared/casting';
import {potentialStatusRiders} from '../../rules/effects/status-riders';
import {SdkError,isSdkError} from '@sheet-delver/sdk';
import type {ModuleServerRequest} from '@sheet-delver/sdk/server';
import {resolveRulesContext} from '../../logic/rules-context';
import {prepareCharacterContext} from '../../rules/evaluate';
import {catalogOptions} from '../../rules/shared/options';
import {activityEffectChoice,activityEffectPlan} from '../../rules/activities/effect-application';
import {record,text} from '../../rules/shared/source';
import {acknowledgedDocumentUpdate,ownedCharacter,characterFingerprint,containsDocumentFields} from './document-changes';
import {enchantmentSources,enchantmentSourcesCurrent} from './enchantment-sources';
import {CommandJournal,commandJournal,type CommandRecord,type CommandReceipt,type Json} from './journal';
export interface EffectSelection {itemId:string;activityId:string;targetId:string;level:string;use?:EffectUseChoices;paidUse?:string}
export class ActivityEffectCommands {
    constructor(private journal:CommandJournal=commandJournal){}
    private async prepare(req:ModuleServerRequest,actorId:string,selection:EffectSelection){
        const source=await ownedCharacter(req,actorId),target=selection.targetId===actorId?source:await ownedCharacter(req,selection.targetId),rules=resolveRulesContext(req.runtime.world?.snapshot());
        if(rules.status!=='supported')throw new SdkError('not_ready','World rules are unavailable');
        const prepared=prepareCharacterContext(source,catalogOptions(rules)),origin=prepared.context,recipient=selection.targetId===actorId?origin:prepareCharacterContext(target,catalogOptions(rules)).context;
        const item=origin.owned.find(row=>row._id===selection.itemId),refs=record(record(record(item?.system).activities)[selection.activityId]).effects;
        const linked=item&&Array.isArray(refs)&&refs.length<=32?await enchantmentSources(req,item,selection.activityId):undefined;
        const paid=selection.paidUse?await this.journal.inspect(req,actorId,selection.paidUse):null;
        if(selection.paidUse){
            if(!paid||paid.phase!=='confirmed'||record(paid.plan.intent).kind!=='consumption')throw new SdkError('conflict','A confirmed use is required.');
            this.journal.assertContext(req,paid);
            const plan=consumptionResult(paid),application=plan.followThrough?.application;
            if(plan.issues.length||application?.itemId!==selection.itemId||application.activityId!==selection.activityId)throw new SdkError('validation','This effect is not part of that use.');
            if(plan.followThrough?.retained&&record(paid.steps.find(step=>step.id==='retain-use'&&step.state==='confirmed')?.receipt?.details).source!==characterFingerprint(source))throw new SdkError('conflict','The character changed after this use.');
        }
        const activity=record(record(record(item?.system).activities)[selection.activityId]);
        const resources=!paid&&selection.use&&item?consumptionDescriptor(origin,item,activity,selection.activityId):undefined;
        const method=resources?.causes?.find(row=>row.value===selection.use?.cause);
        const use=!paid&&selection.use?{slot:selection.use.slot||resources?.defaultSlot||'',castLevel:selection.use.castLevel||(method?.value?method.defaultCastLevel:resources?.defaultCastLevel)||'',scaling:selection.use.scaling,cause:selection.use.cause,weaponChoice:selection.use.weaponChoice||resources?.defaultWeaponChoice||''}:undefined;
        const payment=use?planConsumption(origin,prepared.sourceContext,selection.itemId,selection.activityId,use.slot,prepared.actorIssues,use.weaponChoice,{},use.castLevel,use.scaling,use.cause):undefined;
        const level=(paid?consumptionResult(paid).followThrough?.level:undefined)||payment?.castLevel||String(evaluateCasting(origin).slots.find(pool=>pool.key===payment?.slot)?.level??selection.level);
        let choice:ReturnType<typeof activityEffectChoice>;
        try{choice=activityEffectChoice(origin,recipient,selection.itemId,selection.activityId,level,linked?.sources);}catch(cause){throw new SdkError('validation',(cause as Error).message);}
        if(payment?.issues.length)choice.unavailable=payment.issues[0];
        req.runtime.world!.assertRevision(rules.identity!.contextRevision);
        const fingerprints={source:characterFingerprint(source),target:characterFingerprint(target)};
        return {source,target,origin,recipient,choice,fingerprints,linked,payment,resources,use,level,rules,paid,revision:rules.identity!.contextRevision,token:characterFingerprint({fingerprints,world:rules.identity,selection,linked:linked?.token})};
    }
    async preview(req:ModuleServerRequest,actorId:string,selection:EffectSelection){const {choice,token,payment,resources,use,paid}=await this.prepare(req,actorId,selection);return {choice,token,...(payment?{payment,resources,use}:{}),...(paid?{commandIds:Object.fromEntries(choice.profiles.map(profile=>[profile.id,characterFingerprint({paidUse:selection.paidUse,actorId,targetId:selection.targetId,profileId:profile.id})]))}:{})};}
    async apply(req:ModuleServerRequest,actorId:string,operationId:string,selection:EffectSelection,profileId:string,token:string){
        await ownedCharacter(req,actorId);const old=await this.journal.inspect(req,actorId,operationId);if(old)return this.view(req,old);
        const rejected=(message:string)=>({actorId,operationId,phase:'rejected-zero-write' as const,message});
        let prepared:Awaited<ReturnType<ActivityEffectCommands['prepare']>>,change:ReturnType<typeof activityEffectPlan>;
        try{
            prepared=await this.prepare(req,actorId,selection);
            if(prepared.paid&&operationId!==characterFingerprint({paidUse:selection.paidUse,actorId,targetId:selection.targetId,profileId}))throw new SdkError('validation','The effect must use its casting identity.');
            if(prepared.token!==token)return rejected('The source or recipient changed; refresh the effect preview.');
            if(prepared.payment?.issues.length)return rejected(prepared.payment.issues[0]);
            change=activityEffectPlan(prepared.origin,prepared.recipient,selection.itemId,selection.activityId,profileId,prepared.level,prepared.linked?.sources);
        }catch(cause){if(isSdkError(cause)&&!['validation','not_ready','conflict'].includes(cause.code))throw cause;return rejected((cause as Error).message);}
        const paymentSteps=prepared.payment?consumptionSteps(prepared.payment).filter(step=>step.kind!=='retain-use'):[];
        const riderIds=change.existingId?[]:prepared.payment?potentialStatusRiders(change.payload):change.riders.map(row=>String(row._id));
        const reviewed=await this.journal.review(req,actorId,operationId,{intent:{kind:'activity-effect',targetId:selection.targetId,message:`${change.label} on ${text(prepared.target.name)??'character'}.${prepared.payment?'':' Resources are unchanged.'}`,...(prepared.payment?{payment:prepared.payment as unknown as Json}:{})},fingerprints:prepared.fingerprints,steps:[...paymentSteps,{id:'effect',kind:change.existingId?'update':'create',summary:change.label},...riderIds.map((id,index)=>({id:`rider-${index}`,kind:'rider',summary:id}))]});
        if(reviewed.phase!=='reviewed')return this.view(req,reviewed);
        let acknowledged:Record<string,unknown>|undefined;
        let expected=structuredClone(prepared.target),expectedSource=prepared.fingerprints.source,effectsStarted=false;
        const payment=prepared.payment?consumptionDriver(req,actorId,reviewed.plan,prepared.payment):undefined;
        const costIds=new Set(paymentSteps.map(step=>step.id));
        return this.view(req,await this.journal.executeReviewed(req,actorId,operationId,()=>({
            revalidate:async()=>{
                if(prepared.paid)this.journal.assertContext(req,prepared.paid);
                req.runtime.world!.assertRevision(prepared.revision);
                if(prepared.linked&&!await enchantmentSourcesCurrent(req,prepared.linked.receipts))return 'Linked effect source changed; refresh the preview.';
                req.runtime.world!.assertRevision(prepared.revision);
                if(payment&&!effectsStarted){
                    const issue=await payment.revalidate(reviewed.plan);if(issue)return issue;
                    return selection.targetId!==actorId&&characterFingerprint(await ownedCharacter(req,selection.targetId))!==prepared.fingerprints.target?'The recipient changed before application.':null;
                }
                const source=await ownedCharacter(req,actorId),target=selection.targetId===actorId?source:await ownedCharacter(req,selection.targetId);
                return characterFingerprint(source)===(selection.targetId===actorId?characterFingerprint(expected):expectedSource)&&characterFingerprint(target)===characterFingerprint(expected)?null:'The source or recipient changed; refresh the effect preview.';
            },
            dispatch:async(step):Promise<CommandReceipt>=>{
                if(payment&&costIds.has(step.id))return payment.dispatch(step);
                acknowledged=undefined;
                if(payment?.current().issues.length)return {ids:[`Actor.${actorId}`],details:{skipped:true}};
                if(!effectsStarted){
                    effectsStarted=true;
                    expectedSource=characterFingerprint(await ownedCharacter(req,actorId));
                    expected=structuredClone(await ownedCharacter(req,selection.targetId));
                    if(payment){
                        const recipient=prepareCharacterContext(expected,catalogOptions(prepared.rules)).context;
                        change=activityEffectPlan(prepared.origin,recipient,selection.itemId,selection.activityId,profileId,prepared.level,prepared.linked?.sources);
                        if(change.riders.some(row=>!riderIds.includes(String(row._id))))throw new SdkError('conflict','The required conditions changed during this use.');
                    }
                }
                const rider=step.kind==='rider'?change.riders.find(row=>row._id===step.summary):undefined;
                if(step.kind==='rider'&&!rider)return {ids:[`Actor.${selection.targetId}`],details:{skipped:true}};
                const parent={type:'Actor',id:selection.targetId};let required=rider??change.payload;
                if(!rider&&change.existingId){
                    const existing=(Array.isArray(prepared.target.effects)?prepared.target.effects:[]).map(record).find(row=>row._id===change.existingId)!;
                    required=structuredClone(existing);
                }
                const result=rider?await req.runtime.documents.effects.create(parent,rider,{keepId:true}):change.existingId?await req.runtime.documents.effects.update(parent,change.existingId,change.payload):await req.runtime.documents.effects.create(parent,change.payload);
                const id=text(result._id);if(!id)throw new SdkError('not_ready','Exact effect acknowledgement unavailable');
                const updating=!rider&&!!change.existingId;
                acknowledged=updating?acknowledgedDocumentUpdate(required,result,change.payload):structuredClone(result);
                return {ids:[`Actor.${selection.targetId}.ActiveEffect.${id}`],details:{effectId:id,matches:updating?!!acknowledged:(rider?id===rider._id:true)&&containsDocumentFields(result,required)}};
            },
            confirm:async(step,receipt)=>{
                if(payment&&costIds.has(step.id))return payment.confirm(step,receipt);
                if(record(receipt.details).skipped===true)return true;
                if(!acknowledged||record(receipt.details).matches!==true)return false;
                const updating=step.kind!=='rider'&&!!change.existingId,rows=(Array.isArray(expected.effects)?expected.effects:[]).map(record);
                if(!updating&&rows.some(row=>row._id===acknowledged!._id))return false;
                expected.effects=updating?rows.map(row=>row._id===change.existingId?acknowledged!:row):[...rows,acknowledged];
                if(selection.targetId!==actorId&&characterFingerprint(await ownedCharacter(req,actorId))!==expectedSource)return false;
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
        const resolved=record(record(row.steps.find(step=>step.id==='resolve-cost'&&step.state==='confirmed')?.receipt?.details).preview);
        const unaffordable=row.phase==='confirmed'&&Array.isArray(resolved.issues)&&resolved.issues.length>0;
        return {actorId:row.scope.actor,actorIds:[row.scope.actor,String(intent.targetId)],operationId:row.scope.operation,phase:unaffordable?'unaffordable':row.phase,message:unaffordable?'The rolled resource cost could not be paid. No effect was applied.':row.phase==='confirmed'?intent.message:row.reason??'Check effect operation status.'};
    }
}
export const activityEffectCommands=new ActivityEffectCommands();
