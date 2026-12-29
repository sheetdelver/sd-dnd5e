import {SdkError} from '@sheet-delver/sdk';
import type {ModuleServerRequest} from '@sheet-delver/sdk/server';
import {resolveRulesContext} from '../../logic/rules-context';
import {catalogOptions} from '../../rules/shared/options';
import {prepareCharacterContext} from '../../rules/evaluate';
import {planDamage,HEALTH_TYPES,type DamageInput,type DamagePlan} from '../../rules/shared/damage';
import {record} from '../../rules/shared/source';
import {ownedCharacter,characterFingerprint,documentChangesDriver} from './document-changes';
import {CommandJournal,commandJournal,type CommandRecord,type Json} from './journal';
function settings(req:ModuleServerRequest){const rules=resolveRulesContext(req.runtime.world?.snapshot());if(rules.status!=='supported')throw new SdkError('not_ready','World rules unavailable');return rules;}
export class DamageCommands {
    constructor(private journal:CommandJournal=commandJournal){}
    async apply(req:ModuleServerRequest,actorId:string,operationId:string,rows:DamageInput[],multiplier:number){
        const existing=await this.journal.inspect(req,actorId,operationId);if(existing)return this.view(existing);
        const rules=settings(req),actor=await ownedCharacter(req,actorId),p=prepareCharacterContext(actor,catalogOptions(rules));
        req.runtime.world!.assertRevision(rules.identity!.contextRevision);
        const changes=planDamage(p.context,p.sourceContext,rows,multiplier,p.actorIssues,p.effects);
        if(changes.issues.length)throw new SdkError('not_ready',changes.issues.join(' '));
        const reviewed=await this.journal.review(req,actorId,operationId,{intent:{kind:'health-application',...changes} as unknown as Json,fingerprints:{source:characterFingerprint(actor)},steps:[{id:'hp',kind:'actor',summary:actorId}]});
        if(reviewed.phase!=='reviewed')return this.view(reviewed);
        return this.view(await this.journal.executeReviewed(req,actorId,operationId,plan=>{
            const driver=documentChangesDriver(req,actorId,plan,changes,()=>{settings(req);});
            if(changes.changes.length)return driver;
            // Immune/full-HP events still get an idempotent receipt without a no-op write.
            return {...driver,dispatch:async()=>({ids:[`Actor.${actorId}`]}),confirm:async()=>true};
        }));
    }
    async status(req:ModuleServerRequest,actorId:string,operationId:string){const row=await this.journal.inspect(req,actorId,operationId);if(!row)throw new SdkError('not_found','Health operation not found');return this.view(row);}
    private view(row:CommandRecord){
        if(record(row.plan.intent).kind!=='health-application')throw new SdkError('conflict','Not a health operation');
        const plan=row.plan.intent as unknown as DamagePlan;
        return {actorId:row.scope.actor,operationId:row.scope.operation,phase:row.phase,message:row.phase==='confirmed'?`${plan.maximumReduction?`Maximum-HP adjustment ${plan.maximumAdjustment}; HP recalculates on the sheet`:`HP ${plan.hp}`}; temporary HP ${plan.temp}. ${plan.rows.map(r=>`${HEALTH_TYPES[r.type]} ${Math.abs(r.after)}${r.adjustments.length?' ('+r.adjustments.join(', ')+')':''}.`).join(' ')} ${plan.notes.join(' ')}`:row.reason??'Check health operation status.',rows:plan.rows,...(row.phase==='confirmed'&&plan.concentration?{concentration:plan.concentration}:{})};
    }
}
export const damageCommands=new DamageCommands();
