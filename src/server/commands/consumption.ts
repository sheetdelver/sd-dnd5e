import {useFollowThrough} from '../../rules/activities/use-follow-through';
import { randomUUID } from 'node:crypto';
import { SdkError } from '@sheet-delver/sdk';
import type { ModuleServerRequest } from '@sheet-delver/sdk/server';
import { resolveRulesContext } from '../../logic/rules-context';
import { catalogOptions } from '../../rules/shared/options';
import { prepareCharacterContext } from '../../rules/evaluate';
import { planConsumption, type ConsumptionPlan } from '../../rules/activities/consumption';
import { record } from '../../rules/shared/source';
import { characterFingerprint, ownedCharacter, documentChangesDriver } from './document-changes';
import { CommandJournal, commandJournal, type CommandDriver, type CommandPlan, type CommandRecord, type CommandReceipt, type Json } from './journal';

function settings(req: ModuleServerRequest) {
    const rules = resolveRulesContext(req.runtime.world?.snapshot());
    if (rules.status !== 'supported') throw new SdkError('not_ready', 'World rules are unavailable');
    return rules;
}
function consumption(plan: Readonly<CommandPlan>): ConsumptionPlan {
    const intent = record(plan.intent);
    if (intent.kind !== 'consumption' || !Array.isArray(intent.changes) || !Array.isArray(intent.deletions) || !Array.isArray(intent.issues)) throw new SdkError('conflict', 'This is not a resource-spending review');
    return intent as unknown as ConsumptionPlan;
}
/** Cost dice resolve before document writes. Use the receipted final plan for
 * both UI/status and later roll authority; never reroll a cost to reconstruct it. */
export function consumptionResult(row:CommandRecord):ConsumptionPlan {
    const original=consumption(row.plan);
    const resolved=record(row.steps.find(step=>step.id==='resolve-cost'&&step.state==='confirmed')?.receipt?.details).preview as unknown as ConsumptionPlan|undefined;
    return resolved??original;
}
export function consumptionSteps(preview:ConsumptionPlan){
    return [
        ...preview.rolls.map((roll,i)=>({id:`roll-${i}`,kind:'roll',summary:roll.label})),
        ...(preview.rolls.length?[{id:'resolve-cost',kind:'resolve-cost',summary:'Resolve all resource costs'}]:[]),
        ...preview.targets.map((target,i)=>({id:`spend-${i}`,kind:target?'item':'actor',summary:target??'Character resources'})),
        ...((preview.followThrough?.retained||preview.rolls.length)?[{id:'retain-use',kind:'retain-use',summary:'Retain confirmed use context'}]:[]),
    ];
}
/** Reusable driver for composing a reviewed payment with another journal step.
 * Never executes or locks a second command journal inside the caller's lock. */
export function consumptionDriver(req:ModuleServerRequest,actorId:string,plan:Readonly<CommandPlan>,preview:ConsumptionPlan):CommandDriver & {current:()=>ConsumptionPlan}{
    const changes={changes:structuredClone(preview.changes),deletions:structuredClone(preview.deletions??[])};
    const driver=documentChangesDriver(req,actorId,plan,changes,()=>{settings(req);});
    const totals:Record<string,number>={};let resolved:ConsumptionPlan|undefined;
    const actualStep=(step:{id:string;kind:string;summary:string})=>changes.deletions.some(row=>row.itemId===step.summary)?{...step,kind:'delete-item'}:step;
    return {...driver,current:()=>resolved??preview,dispatch:async(step):Promise<CommandReceipt>=>{
        if(step.kind==='retain-use')return {ids:[`Actor.${actorId}`],details:{source:characterFingerprint(await ownedCharacter(req,actorId))}};
        if(step.kind==='roll'){
            const profile=preview.rolls[Number(step.id.slice(5))];
            if(!profile)throw new SdkError('conflict','Unknown resource roll');
            const actor=await ownedCharacter(req,actorId),roll=await req.runtime.rolls.roll(profile.formula,profile.label,{displayChat:true,speaker:{actor:actorId,alias:String(actor.name??'Character')}});
            if(roll.formula!==profile.formula||!Number.isFinite(roll.total))throw new SdkError('not_ready','Resource roll acknowledgement changed');
            totals[profile.key]=roll.total;return {ids:[`Actor.${actorId}`],details:{total:roll.total}};
        }
        if(step.kind==='resolve-cost'){
            const actor=await ownedCharacter(req,actorId),p=prepareCharacterContext(actor,catalogOptions(settings(req)));
            resolved=planConsumption(p.context,p.sourceContext,preview.itemId,preview.activityId,preview.slot,p.actorIssues,preview.weaponChoice,totals,preview.castLevel,preview.scaling,preview.cause);
            if(resolved.rolls.some(roll=>roll.total===undefined)||resolved.targets.some(id=>!preview.targets.includes(id)))throw new SdkError('conflict','Resource targets changed after review');
            const followThrough=useFollowThrough(p.context,resolved);
            if(followThrough)resolved.followThrough=followThrough;
            changes.changes=resolved.changes;changes.deletions=resolved.deletions??[];
            return {ids:[`Actor.${actorId}`],details:{preview:resolved as unknown as Json}};
        }
        const target=step.kind==='item'?step.summary:null;
        if(!changes.changes.some(change=>change.itemId===target)&&!changes.deletions.some(row=>row.itemId===target))return {ids:[`Actor.${actorId}`],details:{matches:true}};
        return driver.dispatch(actualStep(step));
    },confirm:async(step,receipt)=>step.kind==='retain-use'
        ?await driver.revalidate(plan)===null&&record(receipt.details).source===characterFingerprint(await ownedCharacter(req,actorId))
        :step.kind==='roll'
        ?record(receipt.details).total===totals[preview.rolls[Number(step.id.slice(5))].key]
        :step.kind==='resolve-cost'?!!resolved:driver.confirm(actualStep(step),receipt)};
}
export class ConsumptionCommands {
    constructor(private journal: CommandJournal = commandJournal) {}
    private async prepare(req: ModuleServerRequest, actorId: string, itemId: string, activityId: string, slot: string,weaponChoice = '',castLevel = '', scaling = '',cause = '') {
        const rules = settings(req), actor = await ownedCharacter(req, actorId);
        req.runtime.world!.assertRevision(rules.identity!.contextRevision);
        const prepared = prepareCharacterContext(actor, catalogOptions(rules));
        const preview = planConsumption(prepared.context, prepared.sourceContext, itemId, activityId, slot, prepared.actorIssues,weaponChoice,{},castLevel,scaling,cause);
        const followThrough=useFollowThrough(prepared.context,preview);
        if(followThrough)preview.followThrough=followThrough;
        return {actor,preview};
    }
    async preview(req: ModuleServerRequest, actorId: string, itemId: string, activityId: string, slot: string,weaponChoice = '',castLevel = '', scaling = '',cause = '') {
        const {preview}=await this.prepare(req,actorId,itemId,activityId,slot,weaponChoice,castLevel,scaling,cause);
        return {operationId:null,actorId,phase:'preview',preview,completed:[] as string[]};
    }
    async review(req: ModuleServerRequest, actorId: string, itemId: string, activityId: string, slot: string,weaponChoice = '',castLevel = '', scaling = '',cause = '') {
        const {actor,preview}=await this.prepare(req,actorId,itemId,activityId,slot,weaponChoice,castLevel,scaling,cause);
        if (preview.issues.length || !preview.changes.length && !preview.deletions?.length && !preview.rolls.length) return { operationId: null, actorId, phase: preview.issues.length ? 'unavailable' : 'no-cost', preview, completed: [] as string[] };
        const plan:CommandPlan={intent:{kind:'consumption',...preview} as unknown as Json,fingerprints:{source:characterFingerprint(actor)},steps:consumptionSteps(preview).map(step=>step.kind==='actor'?{...step,summary:actorId}:step)};
        return this.view(await this.journal.review(req, actorId, randomUUID(), plan));
    }
    async execute(req: ModuleServerRequest, actorId: string, operationId: string) {
        return this.view(await this.journal.executeReviewed(req,actorId,operationId,plan=>{
            return consumptionDriver(req,actorId,plan,consumption(plan));
        }));
    }
    async status(req: ModuleServerRequest, actorId: string, operationId: string) {
        await ownedCharacter(req, actorId);
        const row = await this.journal.inspect(req, actorId, operationId);
        if (!row) throw new SdkError('not_found', 'Resource-spending review not found');
        return this.view(row);
    }
    private view(row: CommandRecord) {
        const preview=consumptionResult(row);
        return { operationId: row.scope.operation, actorId: row.scope.actor, phase: row.phase==='confirmed'&&preview.issues.length?'unaffordable':row.phase, preview, completed: row.steps.filter(step => step.state === 'confirmed'&&['item','actor'].includes(step.kind)&&!preview.issues.length).map(step => step.summary), ...(row.reason ? { reason: row.reason } : {}) };
    }
}
export const consumptionCommands = new ConsumptionCommands();
