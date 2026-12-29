import { SdkError,type RollMode } from '@sheet-delver/sdk';
import type { ModuleServerRequest } from '@sheet-delver/sdk/server';
import { resolveRulesContext } from '../../logic/rules-context';
import { catalogOptions } from '../../rules/shared/options';
import { prepareCharacterContext } from '../../rules/evaluate';
import { sessionSections } from '../../rules/shared/session';
import { rollFormula } from '../../rules/shared/rolls';
import { deathSaveState,deathSaveOutcome,keptD20 } from '../../rules/shared/death-save';
import { record } from '../../rules/shared/source';
import type { DocumentChanges } from '../../rules/shared/changes';
import { ownedCharacter,characterFingerprint,documentChangesDriver } from './document-changes';
import { CommandJournal,commandJournal,type CommandRecord,type Json } from './journal';
function settings(req:ModuleServerRequest){
    const rules=resolveRulesContext(req.runtime.world?.snapshot());
    if(rules.status!=='supported')throw new SdkError('not_ready','World rules unavailable');return rules;
}
export class DeathSaveCommands {
    constructor(private journal:CommandJournal=commandJournal){}
    async roll(req:ModuleServerRequest,actorId:string,operationId:string,options:Record<string,unknown>){
        const existing=await this.journal.inspect(req,actorId,operationId);if(existing)return this.view(existing);
        if(Object.keys(options).some(key=>!['rollMode','advantage','situationalBonus'].includes(key)))throw new SdkError('validation','Unsupported death save choices');
        const mode=options.rollMode??'publicroll';
        if(!['publicroll','gmroll','blindroll','selfroll'].includes(String(mode)))throw new SdkError('validation','Invalid roll visibility');
        const rules=settings(req),actor=await ownedCharacter(req,actorId),prepared=prepareCharacterContext(actor,catalogOptions(rules));
        req.runtime.world!.assertRevision(rules.identity!.contextRevision);
        const state=deathSaveState(prepared.context),descriptor=sessionSections(prepared.context)[0].cells.find(cell=>cell.id==='death')?.roll;
        const formula=descriptor?rollFormula(descriptor,options):null;
        if(prepared.actorIssues.length||!state||!formula)throw new SdkError('not_ready','This death save needs current zero HP, eligible counters and mapped effects.');
        const reviewed=await this.journal.review(req,actorId,operationId,{intent:{kind:'death-save',mode,formula,state} as unknown as Json,fingerprints:{source:characterFingerprint(actor)},steps:[{id:'roll',kind:'roll',summary:'Death saving throw'},{id:'outcome',kind:'actor',summary:actorId}]});
        if(reviewed.phase!=='reviewed')return this.view(reviewed);
        return this.view(await this.journal.executeReviewed(req,actorId,operationId,plan=>{
            const changes:DocumentChanges={changes:[]},driver=documentChangesDriver(req,actorId,plan,changes,()=>{settings(req);});
            let rolled=false;
            return {...driver,dispatch:async step=>{
                if(step.kind!=='roll')return driver.dispatch(step);
                const roll=await req.runtime.rolls.roll(formula,'Death saving throw',{displayChat:true,rollMode:mode as RollMode,speaker:{actor:actorId,alias:String(actor.name??'Character')}});
                if(roll.formula!==formula)throw new SdkError('not_ready','Roll formula acknowledgement changed');
                const result=deathSaveOutcome(state,roll.total,keptD20(roll));changes.changes=result.changes;rolled=true;
                return {ids:[`Actor.${actorId}`],details:{outcome:result.outcome,total:roll.total}};
            },confirm:async(step,receipt)=>step.kind==='roll'?rolled:driver.confirm(step,receipt)};
        }));
    }
    async status(req:ModuleServerRequest,actorId:string,operationId:string){
        const row=await this.journal.inspect(req,actorId,operationId);if(!row)throw new SdkError('not_found','Death save operation not found');return this.view(row);
    }
    private view(row:CommandRecord){
        const intent=record(row.plan.intent);if(intent.kind!=='death-save')throw new SdkError('conflict','Not a death save operation');
        const details=record(row.steps.find(step=>step.id==='roll')?.receipt?.details);
        return {actorId:row.scope.actor,operationId:row.scope.operation,phase:row.phase,message:row.phase==='confirmed'?(intent.mode==='blindroll'?'Death save resolved.':details.outcome??'Death save resolved.'):row.reason??'Check death save status before rolling again.'};
    }
}
export const deathSaveCommands=new DeathSaveCommands();
