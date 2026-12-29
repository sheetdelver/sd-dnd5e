import { createHash } from 'node:crypto';
import { SdkError } from '@sheet-delver/sdk';
import type { ModuleServerRequest } from '@sheet-delver/sdk/server';
import type { DocumentChanges } from '../../rules/shared/changes';
import { pathValue, record } from '../../rules/shared/source';
import { setProjectedValue } from '../../rules/effects/project';
import type { CommandDriver, CommandPlan, CommandReceipt } from './journal';

export function characterFingerprint(actor: unknown): string {
    // Modification timestamps are receipt noise. Source identities used by
    // linked spells and applied effects must invalidate a review.
    const json = JSON.stringify(actor, (key, value) => key === '_stats' ?
        (record(value).compendiumSource === undefined && record(value).duplicateSource === undefined ? undefined : {compendiumSource: record(value).compendiumSource,duplicateSource: record(value).duplicateSource}) : value && typeof value === 'object' && !Array.isArray(value)
        ? Object.fromEntries(Object.keys(value).sort().map(k => [k, value[k]])) : value);
    if (!json || json.length > 8 * 1024 * 1024) throw new SdkError('not_ready', 'Character source exceeds operation bounds');
    return createHash('sha256').update(json).digest('hex');
}
export async function ownedCharacter(req: ModuleServerRequest, actorId: string) {
    if (!/^[\w-]{1,128}$/.test(actorId)) throw new SdkError('validation', 'Exact character identity required');
    const actor = await req.runtime.documents.get('Actor', actorId, { minOwnership: 'owner' });
    if (!actor || actor._id !== actorId || actor.type !== 'character') throw new SdkError('permission_denied', 'Current character ownership required');
    return actor;
}

/** One SDK operation per step, shared by recovery and activity spending. */
export function documentChangesDriver(req: ModuleServerRequest, actorId: string, plan: Readonly<CommandPlan>, preview: DocumentChanges<number | string | boolean | null>, validate: () => void): CommandDriver {
    let expected: Record<string, unknown> | null = null;
    const changes = (step: { kind: string; summary: string }) => preview.changes.filter(change => change.itemId === (step.kind === 'item' ? step.summary : null));
    return {
        revalidate: async () => {
            validate();
            const actor = await ownedCharacter(req, actorId);
            if (characterFingerprint(actor) !== (expected ? characterFingerprint(expected) : plan.fingerprints.source)) return 'Character changed; review again';
            expected ??= structuredClone(actor);
            return null;
        },
        dispatch: async (step): Promise<CommandReceipt> => {
            if(step.kind==='effect') {
                const rows=preview.effectChanges?.filter(row=>row.uuid===step.summary)??[];
                if(!rows.length)throw new SdkError('conflict','Effect update was not reviewed');
                const row=rows[0];
                const receipt=await req.runtime.documents.effects.update({type:row.itemId?`Actor.${actorId}.Item`:'Actor',id:row.itemId??actorId},row.effectId,Object.fromEntries(rows.map(change=>[change.path,change.after])));
                return {ids:[row.uuid],details:{matches:receipt._id===row.effectId&&rows.every(change=>pathValue(receipt,change.path)===change.after)}};
            }
            if(step.kind==='delete-activity') {
                const row=preview.activityDeletions?.find(row=>row.uuid===step.summary);
                if(!row)throw new SdkError('conflict','Activity removal was not reviewed');
                const receipt=await req.runtime.documents.items.update({type:'Actor',id:actorId},row.itemId,{[`system.activities.-=${row.activityId}`]:null});
                const activities=record(receipt.system).activities,rows=record(activities),marker=record(rows[row.activityId]);
                // Native v14 emits a deletion operator at the removed key.
                // Its presence is an acknowledgement, not a retained activity.
                const deleted=!!activities&&typeof activities==='object'&&!Array.isArray(activities)
                    &&(!Object.hasOwn(rows,row.activityId)||Object.keys(marker).length===1&&marker.__$OPERATOR$__==='ForcedDeletion');
                return {ids:[row.uuid],details:{deletionAcknowledged:receipt._id===row.itemId&&deleted}};
            }
            if (step.kind === 'delete-effect') {
                const row=preview.effectDeletions?.find(row=>row.uuid===step.summary);
                if(!row)throw new SdkError('conflict','Effect expiry was not reviewed');
                await req.runtime.documents.effects.delete({type:row.itemId?`Actor.${actorId}.Item`:'Actor',id:row.itemId??actorId},row.effectId);
                return {ids:[row.uuid],details:{deletionAcknowledged:true}};
            }
            if (step.kind === 'delete-item') {
                if (!preview.deletions?.some(row => row.itemId === step.summary)) throw new SdkError('conflict', 'Item deletion was not reviewed');
                await req.runtime.documents.items.delete({ type: 'Actor', id: actorId }, step.summary);
                // This SDK method acknowledges with void. Identity is the reviewed
                // request; confirm requires an owner-visible read with the item absent.
                return { ids: [`Actor.${actorId}.Item.${step.summary}`], details: { deletionAcknowledged: true } };
            }
            const rows = changes(step), patch = Object.fromEntries(rows.map(change => [change.path, change.after]));
            const receipt = step.kind === 'item'
                ? await req.runtime.documents.items.update({ type: 'Actor', id: actorId }, step.summary, patch)
                : await req.runtime.documents.patch('Actor', actorId, patch);
            if (receipt._id !== (step.kind === 'item' ? step.summary : actorId)) throw new SdkError('not_ready', 'Exact document acknowledgement unavailable');
            return { ids: [step.kind === 'item' ? `Actor.${actorId}.Item.${step.summary}` : `Actor.${actorId}`], details: { matches: rows.every(change => pathValue(receipt, change.path) === change.after) } };
        },
        confirm: async (step, receipt) => {
            if (!expected) return false;
            if(step.kind==='effect') {
                const rows=preview.effectChanges?.filter(row=>row.uuid===step.summary)??[];
                if(!rows.length||record(receipt.details).matches!==true)return false;
                const row=rows[0],owner=row.itemId?(Array.isArray(expected.items)?expected.items.map(record).find(item=>item._id===row.itemId):null):expected;
                const target=Array.isArray(owner?.effects)?owner.effects.map(record).find(effect=>effect._id===row.effectId):null;
                if(!target)return false;
                for(const change of rows)setProjectedValue(target,change.path,change.after);
            } else if(step.kind==='delete-activity') {
                const row=preview.activityDeletions?.find(row=>row.uuid===step.summary);
                if(!row || record(receipt.details).deletionAcknowledged!==true)return false;
                const target=Array.isArray(expected.items)?expected.items.map(record).find(item=>item._id===row.itemId):null;
                if(!target)return false;
                delete record(record(target.system).activities)[row.activityId];
            } else if (step.kind === 'delete-effect') {
                const row=preview.effectDeletions?.find(row=>row.uuid===step.summary);
                if(!row || record(receipt.details).deletionAcknowledged!==true)return false;
                const target=row.itemId?(Array.isArray(expected.items)?expected.items.map(record).find(item=>item._id===row.itemId):null):expected;
                if(!target || !Array.isArray(target.effects))return false;
                target.effects=target.effects.filter(effect=>record(effect)._id!==row.effectId);
            } else if (step.kind === 'delete-item') {
                if (record(receipt.details).deletionAcknowledged !== true || !Array.isArray(expected.items)) return false;
                expected.items = expected.items.filter(item => record(item)._id !== step.summary);
            } else {
                if (record(receipt.details).matches !== true) return false;
                const target = step.kind === 'item' ? (Array.isArray(expected.items) ? expected.items.map(record).find(item => item._id === step.summary) : null) : expected;
                if (!target) return false;
                for (const change of changes(step)) setProjectedValue(target, change.path, change.after);
            }
            return characterFingerprint(await ownedCharacter(req, actorId)) === characterFingerprint(expected);
        },
    };
}

// Receipts may include native defaults; every reviewed payload leaf must remain.
export function containsDocumentFields(actual:unknown,expected:unknown):boolean {
    if(expected===null||typeof expected!=='object')return actual===expected;
    if(Array.isArray(expected))return Array.isArray(actual)&&actual.length===expected.length&&expected.every((value,index)=>containsDocumentFields(actual[index],value));
    return actual!==null&&typeof actual==='object'&&Object.entries(expected).every(([key,value])=>containsDocumentFields(record(actual)[key],value));
}

/** Foundry update receipts may contain only changed fields. Reconstruct the
 * reviewed document only after its exact ID and every requested leaf are
 * acknowledged. Callers must still compare the complete owner-visible readback;
 * this is not permission to accept unrelated changes or replay an update. */
export function acknowledgedDocumentUpdate(previous:Record<string,unknown>,receipt:Record<string,unknown>,patch:Record<string,unknown>):Record<string,unknown>|undefined {
    if(typeof previous._id!=='string'||receipt._id!==previous._id)return undefined;
    const expected=structuredClone(previous);
    for(const [path,value]of Object.entries(patch)){
        const actual=Object.hasOwn(receipt,path)?receipt[path]:pathValue(receipt,path);
        // Native diffs omit requested leaves which already equal the source.
        // A changed leaf still needs an explicit acknowledgement.
        if(!containsDocumentFields(actual,value)
            &&!(actual===undefined&&containsDocumentFields(pathValue(previous,path),value)))return undefined;
        setProjectedValue(expected,path,value);
    }
    return expected;
}
