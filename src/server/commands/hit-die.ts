import { SdkError } from '@sheet-delver/sdk';
import type { ModuleServerRequest } from '@sheet-delver/sdk/server';
import { resolveRulesContext } from '../../logic/rules-context';
import { catalogOptions } from '../../rules/shared/options';
import { prepareCharacterContext } from '../../rules/evaluate';
import { hitDiePlan, hitDieHealing, type HitDiePlan } from '../../rules/shared/hit-die';
import type { DocumentChanges } from '../../rules/shared/changes';
import { record } from '../../rules/shared/source';
import { ownedCharacter, characterFingerprint, documentChangesDriver } from './document-changes';
import { CommandJournal, commandJournal, type CommandRecord, type Json } from './journal';
function settings(req:ModuleServerRequest){
    const rules=resolveRulesContext(req.runtime.world?.snapshot());
    if(rules.status!=='supported')throw new SdkError('not_ready','World rules unavailable');
    return rules;
}
export class HitDieCommands {
    constructor(private journal:CommandJournal=commandJournal){}
    async spend(req:ModuleServerRequest,actorId:string,classId:string,operationId:string){
        const existing=await this.journal.inspect(req,actorId,operationId);
        if(existing){if(record(existing.plan.intent).classId!==classId)throw new SdkError('conflict','Operation belongs to another class');return this.view(existing);}
        const rules=settings(req),actor=await ownedCharacter(req,actorId),p=prepareCharacterContext(actor,catalogOptions(rules));
        req.runtime.world!.assertRevision(rules.identity!.contextRevision);
        const result=hitDiePlan(p.context,classId);
        if(p.actorIssues.length||!result.plan)throw new SdkError('not_ready',result.reason??'Effects affecting healing need interpretation.');
        const intent=result.plan;
        const reviewed=await this.journal.review(req,actorId,operationId,{intent:{kind:'hit-die',...intent} as unknown as Json,fingerprints:{source:characterFingerprint(actor)},steps:[
            {id:'roll',kind:'roll',summary:'Roll hit-die healing'}, {id:'die',kind:'item',summary:classId}, {id:'hp',kind:'actor',summary:actorId},
        ]});
        if(reviewed.phase!=='reviewed')return this.view(reviewed);
        return this.view(await this.journal.executeReviewed(req,actorId,operationId,plan=>{
            const changes:DocumentChanges={changes:[{itemId:classId,path:'system.hd.spent',before:intent.spent,after:intent.spent+1,label:'Hit dice spent'}]};
            const driver=documentChangesDriver(req,actorId,plan,changes,()=>{settings(req);});
            let total:number|undefined;
            return {...driver,dispatch:async step=>{
                if(step.kind!=='roll')return driver.dispatch(step);
                const roll=await req.runtime.rolls.roll(intent.formula,intent.label,{displayChat:true,speaker:{actor:actorId,alias:String(actor.name??'Character')}});
                if(roll.formula!==intent.formula)throw new SdkError('not_ready','Roll formula acknowledgement changed');
                const healed=hitDieHealing(intent,roll.total);total=roll.total;
                changes.changes.push({itemId:null,path:'system.attributes.hp.value',before:intent.hp,after:intent.hp+healed,label:'Hit points'});
                if(healed>0&&intent.death)for(const field of ['success','failure'] as const)changes.changes.push({itemId:null,path:`system.attributes.death.${field}`,before:intent.death[field],after:0,label:`Death save ${field}`});
                return {ids:[`Actor.${actorId}`],details:{total,healed}};
            },confirm:async(step,receipt)=>step.kind==='roll'?total!==undefined&&record(receipt.details).total===total:driver.confirm(step,receipt)};
        }));
    }
    async status(req:ModuleServerRequest,actorId:string,operationId:string){
        const row=await this.journal.inspect(req,actorId,operationId);
        if(!row)throw new SdkError('not_found','Hit-die operation not found');return this.view(row);
    }
    private view(row:CommandRecord){
        if(record(row.plan.intent).kind!=='hit-die')throw new SdkError('conflict','Not a hit-die operation');
        const rolled=record(row.steps.find(s=>s.id==='roll')?.receipt?.details);
        return {actorId:row.scope.actor,operationId:row.scope.operation,phase:row.phase,label:(row.plan.intent as unknown as HitDiePlan).label,total:rolled.total??null,healed:rolled.healed??null,reason:row.reason??null};
    }
}
export const hitDieCommands=new HitDieCommands();
