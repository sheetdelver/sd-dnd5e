import {applicationCost,applicationCostSteps,withApplicationCost,applicationCostFailed} from './application-cost';
import type {EffectUseChoices} from '../../rules/activities/consumption';
import {evaluateCasting} from '../../rules/shared/casting';
import {SdkError} from '@sheet-delver/sdk';
import type {ModuleServerRequest} from '@sheet-delver/sdk/server';
import {resolveRulesContext} from '../../logic/rules-context';
import {prepareCharacterContext} from '../../rules/evaluate';
import {catalogOptions} from '../../rules/shared/options';
import {enchantmentChoice,enchantmentPlan} from '../../rules/activities/enchantment';
import {record, text} from '../../rules/shared/source';
import {ownedCharacter, characterFingerprint,documentChangesDriver} from './document-changes';
import {CommandJournal, commandJournal, type CommandRecord, type CommandReceipt,type Json} from './journal';
import {enchantmentRiderDriver, riderSteps} from './enchantment-riders';
import {enchantmentSources,enchantmentSourcesCurrent} from './enchantment-sources';
import {prepareRiderDocuments,riderDocumentsCurrent} from './enchantment-rider-documents';

export class EnchantmentCommands {
    constructor(private journal: CommandJournal = commandJournal) {}
    async preview(req:ModuleServerRequest,actorId:string,itemId:string,activityId:string,level:string,use?:EffectUseChoices){
        const actor=await ownedCharacter(req,actorId),rules=resolveRulesContext(req.runtime.world?.snapshot());
        if(rules.status!=='supported')throw new SdkError('not_ready','World rules are unavailable');
        const context=prepareCharacterContext(actor,catalogOptions(rules)).context,item=context.owned.find(row=>row._id===itemId);
        if(!item)throw new SdkError('validation','Choose an owned enchantment activity.');
        const cost=use?applicationCost(actor,rules,itemId,activityId,use):undefined;
        if(cost)level=cost.payment.castLevel||String(evaluateCasting(context).slots.find(pool=>pool.key===cost.payment.slot)?.level??level);
        try{
            const linked=await enchantmentSources(req,item,activityId);
            req.runtime.world!.assertRevision(rules.identity!.contextRevision);
            const choice=enchantmentChoice(context,item,activityId,level,linked.sources);
            if(!choice)throw Error('Choose an owned enchantment activity.');
            return {...choice,...(cost?{...cost,useToken:characterFingerprint({actor,world:rules.identity,use})}:{}),...(linked.token?{sourceToken:characterFingerprint({linked:linked.token,actor,world:rules.identity,level})}:{})};
        }catch(cause){throw new SdkError('validation',(cause as Error).message);}
    }
    async apply(req: ModuleServerRequest, actorId: string, operationId: string, itemId: string, activityId: string, targetId: string, profileId: string, action: 'apply' | 'remove',level='',sourceToken='',use?:EffectUseChoices,useToken='') {
        const actor = await ownedCharacter(req, actorId), old = await this.journal.inspect(req, actorId, operationId);
        if (old) return this.view(old);
        const rules = resolveRulesContext(req.runtime.world?.snapshot());
        if (rules.status !== 'supported') throw new SdkError('not_ready', 'World rules are unavailable');
        const cost=action==='apply'&&use?await this.preview(req,actorId,itemId,activityId,level,use):undefined;
        if(cost&&(cost.useToken!==useToken||cost.payment?.issues.length))return {actorId,operationId,phase:'rejected-zero-write' as const,message:cost.payment?.issues[0]??'The enchantment choices changed; reopen the enchantment.'};
        if(cost)level=cost.selectedLevel??level;
        const context=prepareCharacterContext(actor,catalogOptions(rules)).context;
        const item=context.owned.find(row=>row._id===itemId);
        const linked=action==='apply'&&item?await enchantmentSources(req,item,activityId):undefined;
        if(linked?.token&&sourceToken!==characterFingerprint({linked:linked.token,actor,world:rules.identity,level}))
            return {actorId,operationId,phase:'rejected-zero-write' as const,message:'The linked enchantment preview changed; refresh it before applying.'};
        let change: ReturnType<typeof enchantmentPlan>;
        try {change = enchantmentPlan(context, itemId, activityId, targetId, profileId, action,level,linked?.sources);}
        catch (cause) {throw new SdkError('validation', (cause as Error).message);}
        if(cost?.payment&&(cost.payment.deletions?.some(row=>row.itemId===targetId)||cost.payment.rolls.length&&cost.payment.targets.includes(targetId)&&record(record(context.owned.find(row=>row._id===targetId)?.system).uses).autoDestroy===true))throw new SdkError('validation','The selected cost would consume the item being enchanted. Choose another target.');
        const parent = {type: `Actor.${actorId}.Item`, id: targetId};
        const bundled=change.riders&&(change.riders.activities.length>0||change.riders.effects.length>0||change.riders.items.length>0);
        let documents:Awaited<ReturnType<typeof prepareRiderDocuments>>;
        try{if(bundled)documents=await prepareRiderDocuments(req,actor,targetId,change.riders!);}
        catch(cause){if(cause instanceof SdkError)throw cause;throw new SdkError('validation',(cause as Error).message);}
        const reviewed = await this.journal.review(req, actorId, operationId, {intent: {kind: 'enchantment', message: `${change.label}.${cost?'':' Resources are unchanged.'}`,...(cost?.payment?{payment:cost.payment as unknown as Json}:{})},
            fingerprints: {source: characterFingerprint(actor)}, steps: [...applicationCostSteps(cost?.payment),...(change.removals
                ? change.removals.order.map((row,index)=>({id:`remove-${index}`,kind:row.kind,summary:row.summary}))
                : bundled?riderSteps(change.riders!,change.label,documents):[{id: action, kind: `${action}-enchantment`, summary: change.label}])]});
        if (reviewed.phase !== 'reviewed') return this.view(reviewed);
        if(change.removals){
            const removal=change.removals;
            return this.view(await this.journal.executeReviewed(req,actorId,operationId,plan=>documentChangesDriver(req,actorId,plan,
                {changes:[],deletions:removal.itemDeletions,effectDeletions:removal.deletions,activityDeletions:removal.activityDeletions},
                ()=>req.runtime.world!.assertRevision(rules.identity!.contextRevision))));
        }
        const validate=async()=>{req.runtime.world!.assertRevision(rules.identity!.contextRevision);
            if(linked&&!await enchantmentSourcesCurrent(req,linked.receipts))return 'Linked enchantment source changed; refresh the preview.';
            if(documents&&!await riderDocumentsCurrent(req,documents))return 'Granted source changed; select the enchantment again.';
            req.runtime.world!.assertRevision(rules.identity!.contextRevision);return null;};
        if(bundled)return this.view(await this.journal.executeReviewed(req,actorId,operationId,plan=>withApplicationCost(req,actorId,plan,cost?.payment,
            async current=>enchantmentRiderDriver(req,actorId,targetId,change.payload!,change.riders!,current,validate,documents),validate)));
        const matches = (row: unknown) => {
            const effect = record(row), data = record(effect.system), expected = record(change.payload?.system);
            return effect.type === 'enchantment' && effect.disabled === false && effect.transfer === true && effect.name === change.payload?.name
                && record(data.origin).activity === record(expected.origin).activity && record(data.origin).profile === profileId
                && record(record(effect.flags).dnd5e).enchantmentProfile === profileId
                && Array.isArray(data.changes) && Array.isArray(expected.changes) && data.changes.length === expected.changes.length
                && expected.changes.every((raw, index) => Object.entries(record(raw)).every(([key, value]) =>
                    JSON.stringify(record((data.changes as unknown[])[index])[key]) === JSON.stringify(value)));
        };
        return this.view(await this.journal.executeReviewed(req, actorId, operationId, plan => withApplicationCost(req,actorId,plan,cost?.payment,async currentPlan => ({
            revalidate: async () => {
                req.runtime.world!.assertRevision(rules.identity!.contextRevision);
                if(linked&&!await enchantmentSourcesCurrent(req,linked.receipts))return 'Linked enchantment source changed; refresh the preview.';
                req.runtime.world!.assertRevision(rules.identity!.contextRevision);
                return characterFingerprint(await ownedCharacter(req, actorId)) === currentPlan.fingerprints.source ? null : 'Character changed; select the enchantment again.';
            },
            dispatch: async (): Promise<CommandReceipt> => {
                const result = await req.runtime.documents.effects.create(parent, change.payload!), id = text(result._id);
                if (!id) throw new SdkError('not_ready', 'Enchantment acknowledgement unavailable');
                return {ids: [`Actor.${actorId}.Item.${targetId}.ActiveEffect.${id}`], details: {effectId: id, matches: matches(result)}};
            },
            confirm: async (_step, receipt) => {
                const current = await ownedCharacter(req, actorId), target = (Array.isArray(current.items) ? current.items : []).map(record).find(item => item._id === targetId);
                if (!target || !Array.isArray(target.effects)) return false;
                return record(receipt.details).matches === true && target.effects.some(raw => record(raw)._id === record(receipt.details).effectId && matches(raw));
            },
        }),validate)));
    }
    async status(req: ModuleServerRequest, actorId: string, operationId: string) {
        await ownedCharacter(req, actorId);
        const row = await this.journal.inspect(req, actorId, operationId);
        if (!row) throw new SdkError('not_found', 'Enchantment operation not found');
        return this.view(row);
    }
    private view(row: CommandRecord) {
        const intent = record(row.plan.intent);
        if (intent.kind !== 'enchantment') throw new SdkError('conflict', 'Not an enchantment operation');
        return {actorId: row.scope.actor, operationId: row.scope.operation, phase: applicationCostFailed(row)?'unaffordable':row.phase, message: applicationCostFailed(row)?'The rolled cost could not be paid. No enchantment was applied.':row.phase === 'confirmed' ? intent.message : row.reason ?? 'Check enchantment operation status.'};
    }
}
export const enchantmentCommands = new EnchantmentCommands();
