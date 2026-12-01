import {SdkError,isSdkError,type RollMode} from '@sheet-delver/sdk';
import type {ModuleServerRequest} from '@sheet-delver/sdk/server';
import {resolveRulesContext} from '../../logic/rules-context';
import {catalogOptions} from '../../rules/shared/options';
import {activityResponsePlan,activityResponseOutcome} from '../../rules/activities/response-plan';
import {rollFormula} from '../../rules/shared/rolls';
import {record} from '../../rules/shared/source';
import {ownedCharacter,characterFingerprint} from './document-changes';
import {CommandJournal,commandJournal,type CommandRecord} from './journal';

export interface ResponseSelection {itemId:string;activityId:string;targetId:string;level?:string}
function settings(req:ModuleServerRequest){
    const rules=resolveRulesContext(req.runtime.world?.snapshot());
    if(rules.status!=='supported')throw new SdkError('not_ready','World rules unavailable');
    return rules;
}
export class ActivityResponseCommands {
    constructor(private journal:CommandJournal=commandJournal){}
    async preview(req:ModuleServerRequest,actorId:string,selection:ResponseSelection){
        const rules=settings(req),source=await ownedCharacter(req,actorId),target=await ownedCharacter(req,selection.targetId);
        let plan:ReturnType<typeof activityResponsePlan>;
        try{plan=activityResponsePlan(source,target,catalogOptions(rules),selection.itemId,selection.activityId,selection.level);}
        catch(cause){throw new SdkError('not_ready',(cause as Error).message);}
        req.runtime.world!.assertRevision(rules.identity!.contextRevision);
        const fingerprints={source:characterFingerprint(source),target:characterFingerprint(target)};
        return {...plan,targetName:String(target.name??'Character'),fingerprints,revision:rules.identity!.contextRevision,
            token:characterFingerprint({...fingerprints,identity:rules.identity,...selection,level:selection.level??''})};
    }
    async roll(req:ModuleServerRequest,actorId:string,operationId:string,selection:ResponseSelection,token:string,key:string,options:Record<string,unknown>){
        const existing=await this.journal.inspect(req,actorId,operationId);
        if(existing){
            const intent=record(existing.plan.intent);
            if(intent.targetId!==selection.targetId||intent.itemId!==selection.itemId||intent.activityId!==selection.activityId||(intent.level??'')!==(selection.level??'')||intent.key!==key||intent.token!==token||characterFingerprint(intent.options)!==characterFingerprint(options))throw new SdkError('conflict','Operation belongs to another response.');
            return this.view(req,existing);
        }
        if(Object.keys(options).some(key=>!['rollMode','advantage','situationalBonus'].includes(key)))throw new SdkError('validation','Unsupported response choices');
        const mode=options.rollMode??'publicroll';
        if(typeof mode!=='string'||!['publicroll','gmroll','blindroll','selfroll'].includes(mode))throw new SdkError('validation','Invalid roll visibility');
        const rejected=(message:string)=>({actorId,operationId,phase:'rejected-zero-write' as const,message});
        let preview:Awaited<ReturnType<ActivityResponseCommands['preview']>>;
        try{preview=await this.preview(req,actorId,selection);}
        catch(cause){
            if(isSdkError(cause)&&['not_ready','conflict','validation'].includes(cause.code))return rejected(cause.message);
            throw cause;
        }
        if(preview.token!==token)return rejected('The activity or responding character changed. Refresh the response preview.');
        const roll=preview.rolls.find(roll=>roll.key===key),formula=roll&&rollFormula(roll,options);
        if(!roll||!formula)return rejected('This response needs a supported roll. Refresh the response preview.');
        const reviewed=await this.journal.review(req,actorId,operationId,{intent:{kind:'activity-response',...selection,key,token,options:options as Record<string,string>,mode,dc:preview.dc},fingerprints:preview.fingerprints,steps:[{id:'roll',kind:'roll',summary:roll.label}]});
        if(reviewed.phase!=='reviewed')return this.view(req,reviewed);
        let acknowledged=false;
        return this.view(req,await this.journal.executeReviewed(req,actorId,operationId,()=>({
            revalidate:async()=>{
                const source=await ownedCharacter(req,actorId),target=await ownedCharacter(req,selection.targetId);
                settings(req);req.runtime.world!.assertRevision(preview.revision);
                if(characterFingerprint(source)!==preview.fingerprints.source||characterFingerprint(target)!==preview.fingerprints.target)throw new SdkError('conflict','Response sources changed before the roll.');
                return null;
            },
            dispatch:async()=>{
                const result=await req.runtime.rolls.roll(formula,roll.label,{displayChat:true,rollMode:mode as RollMode,speaker:{actor:selection.targetId,alias:preview.targetName}});
                if(result.formula!==formula||!Number.isFinite(result.total))throw new SdkError('not_ready','Roll acknowledgement changed.');
                acknowledged=true;
                // Visibility belongs to Core chat. The command receipt never exposes the roll total.
                return {ids:[`Actor.${selection.targetId}`],details:{outcome:mode==='blindroll'?null:activityResponseOutcome(result.total,preview.dc)}};
            },
            confirm:async()=>acknowledged,
        })));
    }
    async status(req:ModuleServerRequest,actorId:string,operationId:string){
        const row=await this.journal.inspect(req,actorId,operationId);
        if(!row)throw new SdkError('not_found','Response operation not found');
        return this.view(req,row);
    }
    private async view(req:ModuleServerRequest,row:CommandRecord){
        const intent=record(row.plan.intent);
        if(intent.kind!=='activity-response')throw new SdkError('conflict','Not an activity response');
        await ownedCharacter(req,row.scope.actor);await ownedCharacter(req,String(intent.targetId));
        const outcome=record(row.steps.find(step=>step.id==='roll')?.receipt?.details).outcome;
        const result=intent.mode!=='blindroll'&&(outcome==='success'||outcome==='failure')?`Response ${outcome==='success'?'succeeded':'failed'} against DC ${intent.dc}.`:'Response rolled.';
        return {actorId:row.scope.actor,operationId:row.scope.operation,phase:row.phase,message:row.phase==='confirmed'?`${result} Resources and effects are unchanged.`:row.reason??'Check response status before rolling again.'};
    }
}
export const activityResponseCommands=new ActivityResponseCommands();
