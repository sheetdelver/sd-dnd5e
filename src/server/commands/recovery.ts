import { randomUUID } from 'node:crypto';
import { SdkError } from '@sheet-delver/sdk';
import type { ModuleServerRequest } from '@sheet-delver/sdk/server';
import { resolveRulesContext } from '../../logic/rules-context';
import { catalogOptions } from '../../rules/shared/options';
import { planRecovery, applyRolledRecovery, type RecoveryPlan } from '../../rules/shared/recovery';
import {restChoices, applyRestHitDie} from '../../rules/shared/rest-hit-dice';
import { record } from '../../rules/shared/source';
import { characterFingerprint as fingerprint, ownedCharacter as owned, documentChangesDriver } from './document-changes';
import { CommandJournal, commandJournal, type CommandPlan, type CommandRecord, type CommandReceipt, type Json } from './journal';

function settings(req: ModuleServerRequest) {
    const rules = resolveRulesContext(req.runtime.world?.snapshot());
    if (rules.status !== 'supported') throw new SdkError('not_ready', 'World rules are unavailable');
    const allow = rules.settings['dnd5e.allowRests'];
    if (!req.getAccessContext().isGM && (!allow || allow.status === 'unavailable' || allow.value !== true)) throw new SdkError('permission_denied', 'Player rests are disabled or their setting is unavailable');
    return rules;
}
function recovery(plan: Readonly<CommandPlan>): RecoveryPlan {
    const intent = record(plan.intent);
    if (intent.kind !== 'rest' || !['short', 'long'].includes(String(intent.type)) || typeof intent.newDay !== 'boolean' || !Array.isArray(intent.changes) || !Array.isArray(intent.exclusions)) throw new SdkError('conflict', 'This is not a rest review');
    return intent as unknown as RecoveryPlan;
}
export class RecoveryCommands {
    constructor(private journal: CommandJournal = commandJournal) {}
    private async prepare(req: ModuleServerRequest, actorId: string, type: 'short' | 'long', newDay: boolean, options?:unknown) {
        if (!['short', 'long'].includes(type) || typeof newDay !== 'boolean') throw new SdkError('validation', 'Choose a short or long rest and whether a day passed');
        const rules = settings(req), actor = await owned(req, actorId);
        req.runtime.world!.assertRevision(rules.identity!.contextRevision);
        let choices;
        try { choices=options===undefined?undefined:restChoices(options); }
        catch(cause){throw new SdkError('validation',cause instanceof Error?cause.message:'Invalid rest choices');}
        let preview:RecoveryPlan;
        try { preview=planRecovery(actor,catalogOptions(rules),type,newDay,choices); }
        catch(cause){throw new SdkError('validation',cause instanceof Error?cause.message:'Rest choices unavailable');}
        return {actor, preview};
    }
    /** Read-only recovery display; opening/closing a dialog creates no journal. */
    async preview(req: ModuleServerRequest, actorId: string, type: 'short' | 'long', newDay: boolean, options?:unknown) {
        const {preview} = await this.prepare(req, actorId, type, newDay, options);
        return {operationId:null, actorId, phase:'preview', preview, completed:[] as string[]};
    }
    async review(req: ModuleServerRequest, actorId: string, type: 'short' | 'long', newDay: boolean, options?:unknown) {
        const {actor, preview} = await this.prepare(req, actorId, type, newDay, options);
        if (!preview.rest?.rolls.length && !preview.effectChanges?.length && !preview.changes.length && !preview.rolls?.length && !preview.deletions?.length && !preview.effectDeletions?.length && !preview.activityDeletions?.length) return { operationId: null, actorId, phase: 'nothing-to-recover', preview, completed: [] as string[] };
        const expiryItems=new Set(preview.expiryOrder?.filter(step=>step.kind==='delete-item').map(step=>step.summary)??[]);
        const targets = [...new Set([...preview.changes.map(change => change.itemId),...(preview.deletions??[]).map(row=>row.itemId), ...(preview.rolls ?? []).map(roll => roll.itemId)])].filter(target=>!target||!expiryItems.has(target));
        if(preview.rest?.rolls.length && preview.rest.choices.applyHealing && !targets.includes(null))targets.push(null);
        const plan: CommandPlan = { intent: { kind: 'rest', ...preview } as unknown as Json, fingerprints: { source: fingerprint(actor) },
            steps: [...(preview.rest?.rolls??[]).map((die,i)=>({id:`hit-die-${i}`,kind:'roll',summary:die.label})),...(preview.rolls ?? []).map((roll, i) => ({id:`roll-${i}`, kind:'roll', summary:roll.label})),
                ...targets.map((target, i) => ({ id: `recovery-${i}`, kind: target ? 'item' : 'actor', summary: target ?? actorId })),...[...new Set((preview.effectChanges??[]).map(row=>row.uuid))].map((uuid,i)=>({id:`effect-${i}`,kind:'effect',summary:uuid})),...(preview.expiryOrder??[]).map((step,i)=>({id:`expiry-${i}`,...step}))] };
        return this.view(await this.journal.review(req, actorId, randomUUID(), plan));
    }
    async execute(req: ModuleServerRequest, actorId: string, operationId: string) {
        return this.view(await this.journal.executeReviewed(req, actorId, operationId, plan => {
            const preview = recovery(plan);
            const changes = {effectChanges:structuredClone(preview.effectChanges??[]),changes:structuredClone(preview.changes),deletions:structuredClone(preview.deletions??[]),effectDeletions:structuredClone(preview.effectDeletions??[]),activityDeletions:structuredClone(preview.activityDeletions??[])};
            const driver = documentChangesDriver(req, actorId, plan, changes, () => { settings(req); });
            const totals = new Map<string, number>();
            const actualStep=(step:{id:string;kind:string;summary:string})=>step.kind==='item'&&changes.deletions.some(row=>row.itemId===step.summary)?{...step,kind:'delete-item'}:step;
            return {...driver, dispatch:async (step):Promise<CommandReceipt> => {
                if (step.kind === 'roll') {
                    if(step.id.startsWith('hit-die-')){
                        const selection=preview.rest,die=selection?.rolls[Number(step.id.slice(8))];
                        if(!selection || !die)throw new SdkError('conflict','Hit Die was not selected');
                        const actor=await owned(req,actorId);
                        const roll=await req.runtime.rolls.roll(die.formula,die.label,{displayChat:true,speaker:{actor:actorId,alias:String(actor.name??'Character')}});
                        if(roll.formula!==die.formula)throw new SdkError('not_ready','Hit Die formula acknowledgement changed');
                        const healed=applyRestHitDie(changes,selection,die,roll.total);
                        totals.set(step.id,roll.total);
                        return {ids:[`Actor.${actorId}.Item.${die.classId}`],details:{total:roll.total,healed}};
                    }
                    const profile = preview.rolls?.[Number(step.id.slice(5))];
                    if (!profile) throw new SdkError('conflict', 'Recovery roll was not reviewed');
                    const actor = await owned(req, actorId);
                    const roll = await req.runtime.rolls.roll(profile.formula, `Recovery: ${profile.label}`, {displayChat:true, speaker:{actor:actorId, alias:String(actor.name ?? 'Character')}});
                    if (roll.formula !== profile.formula) throw new SdkError('not_ready', 'Recovery formula acknowledgement changed');
                    applyRolledRecovery(changes,profile,roll.total);
                    totals.set(step.id, roll.total);
                    return {ids:[`Actor.${actorId}.Item.${profile.itemId}`], details:{total:roll.total}};
                }
                if(step.kind==='effect'||step.kind==='delete-item')return driver.dispatch(step);
                if(step.kind==='delete-effect'||step.kind==='delete-activity') {
                    const row=(step.kind==='delete-effect'?changes.effectDeletions:changes.activityDeletions).find(row=>row.uuid===step.summary);
                    if(row?.itemId && changes.deletions.some(item=>item.itemId===row.itemId))return {ids:[row.uuid],details:{skippedWithItem:true}};
                    return driver.dispatch(step);
                }
                const target = step.kind === 'item' ? step.summary : null;
                if (!changes.deletions.some(row=>row.itemId===target) && !changes.changes.some(change => change.itemId === target)) return {ids:[`Actor.${actorId}`], details:{matches:true}};
                return driver.dispatch(actualStep(step));
            }, confirm:async (step, receipt) => step.kind === 'roll'
                ? totals.has(step.id) && record(receipt.details).total === totals.get(step.id)
                : ['delete-effect','delete-activity'].includes(step.kind) && record(receipt.details).skippedWithItem===true ? true : driver.confirm(actualStep(step), receipt)};
        }));
    }
    async status(req: ModuleServerRequest, actorId: string, operationId: string) {
        await owned(req, actorId);
        const row = await this.journal.inspect(req, actorId, operationId);
        if (!row) throw new SdkError('not_found', 'Rest review not found');
        return this.view(row);
    }
    private view(row: CommandRecord) {
        const preview = structuredClone(recovery(row.plan));
        for(const [index,die] of (preview.rest?.rolls??[]).entries()){
            const step=row.steps.find(step=>step.id===`hit-die-${index}`),total=record(step?.receipt?.details).total;
            if(step?.state==='confirmed' && typeof total==='number'){
                const healed=applyRestHitDie(preview,preview.rest!,die,total);
                (preview.rest!.results??=[]).push({total,healed});
            }
        }
        for (const [index, roll] of (preview.rolls ?? []).entries()) {
            const step = row.steps.find(step => step.id === `roll-${index}`), total = record(step?.receipt?.details).total;
            if (step?.state === 'confirmed' && typeof total === 'number') {
                roll.total = total;
                applyRolledRecovery(preview,roll,total);
            }
        }
        return { operationId: row.scope.operation, actorId: row.scope.actor, phase: row.phase, preview,
            completed: row.steps.filter(step => step.state === 'confirmed' && step.kind !== 'roll').map(step => step.summary), ...(row.reason ? { reason: row.reason } : {}) };
    }
}
export const recoveryCommands = new RecoveryCommands();
