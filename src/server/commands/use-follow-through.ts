import {SdkError,type RollMode} from '@sheet-delver/sdk';
import type {ModuleServerRequest} from '@sheet-delver/sdk/server';
import {resolveRulesContext} from '../../logic/rules-context';
import {catalogOptions} from '../../rules/shared/options';
import {prepareCharacterContext} from '../../rules/evaluate';
import {useFollowThrough} from '../../rules/activities/use-follow-through';
import {consumptionResult} from './consumption';
import {formulaRoll} from '../../rules/activities/formulas';
import {rollFormula} from '../../rules/shared/rolls';
import {record} from '../../rules/shared/source';
import {ownedCharacter,characterFingerprint} from './document-changes';
import {CommandJournal,commandJournal,type CommandRecord,type Json} from './journal';

/** One child receipt per confirmed use/roll. Retries inspect that child; they
 * never spend again or repeat an ambiguous roll. No client formulas or patches. */
export class UseFollowThroughCommands {
    constructor(private journal:CommandJournal=commandJournal){}
    async roll(req:ModuleServerRequest,actorId:string,parentId:string,key:string,options:Record<string,unknown>,invocationId?:string){
        await ownedCharacter(req,actorId);
        const parent=await this.journal.inspect(req,actorId,parentId);
        if(!parent||record(parent.plan.intent).kind!=='consumption'||parent.phase!=='confirmed')throw new SdkError('conflict','A confirmed use is required.');
        this.journal.assertContext(req,parent);
        const plan=consumptionResult(parent);
        const index=plan.followThrough?.rolls.findIndex(row=>row.key===key)??-1;
        if(index<0||index>=64)throw new SdkError('validation','This roll is not part of that use.');
        const group=plan.followThrough!.rolls[index].choiceGroup;
        const receiptIndex=group?plan.followThrough!.rolls.findIndex(row=>row.choiceGroup===group):index;
        const repeatable=plan.followThrough!.rolls[index].repeatable===true;
        if(repeatable&&!/^(?:[a-f0-9]{32}|[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})$/i.test(invocationId??''))throw new SdkError('validation','A repeat damage request needs its own roll identity.');
        if(!repeatable&&invocationId!==undefined)throw new SdkError('validation','This use permits one roll only.');
        const operationId=`${parentId}-roll-${receiptIndex}${repeatable?`-${invocationId}`:''}`;
        const existing=await this.journal.inspect(req,actorId,operationId);
        if(existing){
            const intent=record(existing.plan.intent);
            if(intent.kind!=='use-follow-through'||intent.parentId!==parentId||intent.key!==key)throw new SdkError('conflict','Roll identity changed.');
            return this.view(existing);
        }
        const mode=options.rollMode??'publicroll';
        if(Object.hasOwn(options,'manualValue'))throw new SdkError('validation','Manual totals are available through the ordinary sheet roll controls.');
        if(typeof mode!=='string'||!['publicroll','gmroll','blindroll','selfroll'].includes(mode))throw new SdkError('validation','Invalid roll visibility.');
        const rules=resolveRulesContext(req.runtime.world?.snapshot());
        if(rules.status!=='supported')throw new SdkError('not_ready','World rules are unavailable.');
        const source=await ownedCharacter(req,actorId);
        let choice:NonNullable<typeof plan.followThrough>['rolls'][number]|undefined;
        if(plan.followThrough?.retained){
            const receipt=parent.steps.find(step=>step.id==='retain-use'&&step.state==='confirmed')?.receipt;
            if(record(receipt?.details).source!==characterFingerprint(source))throw new SdkError('conflict','The character changed after this use. Start a new action from the current sheet.');
            choice=plan.followThrough.rolls[index];
        }else{
            const prepared=prepareCharacterContext(source,catalogOptions(rules));
            if(prepared.actorIssues.length)throw new SdkError('not_ready','This character has unresolved roll calculations.');
            choice=useFollowThrough(prepared.context,plan)?.rolls.find(row=>row.key===key);
        }
        if(!choice||choice.choiceGroup!==group||!!choice.repeatable!==repeatable)throw new SdkError('not_ready','This activity changed or its roll is unavailable.');
        // Casting level, scaling and weapon mode belong to the paid use, not new
        // client selections. Other ordinary roll options use the shared compiler.
        const paidOptions=plan.followThrough!.rolls[index].options;
        for(const [name,value] of Object.entries(paidOptions))if(options[name]!==undefined&&options[name]!==value)throw new SdkError('validation','The roll must use the choices from this use.');
        const selected={...options,...paidOptions};
        const formula=choice.roll?rollFormula(choice.roll,selected):formulaRoll(choice.formula!,selected);
        if(!formula)throw new SdkError('validation','Unsupported roll choices.');
        const fingerprint=characterFingerprint(source);
        await this.journal.review(req,actorId,operationId,{intent:{kind:'use-follow-through',parentId,key,options:selected as Json},fingerprints:{source:fingerprint},steps:[{id:'roll',kind:'roll',summary:choice.label}]});
        let acknowledged=false;
        const row=await this.journal.executeReviewed(req,actorId,operationId,()=>({
            revalidate:async()=>{
                this.journal.assertContext(req,parent);
                return characterFingerprint(await ownedCharacter(req,actorId))===fingerprint?null:'Character changed before the roll.';
            },
            dispatch:async()=>{
                const result=await req.runtime.rolls.roll(formula,`${plan.label} · ${choice.label}`,{displayChat:true,rollMode:mode as RollMode,speaker:{actor:actorId,alias:String(source.name??'Character')}});
                if(result.formula!==formula||!Number.isFinite(result.total))throw new SdkError('not_ready','Roll acknowledgement changed.');
                acknowledged=true;
                // Totals and visibility stay in Core chat, including blind rolls.
                return {ids:[`Actor.${actorId}`]};
            },confirm:async()=>acknowledged,
        }));
        return this.view(row);
    }
    private view(row:CommandRecord){return {actorId:row.scope.actor,operationId:row.scope.operation,phase:row.phase,message:row.phase==='confirmed'?'Roll completed.':row.reason??'The roll could not be confirmed. It has not been repeated.'};}
}
export const useFollowThroughCommands=new UseFollowThroughCommands();
