import type { DocumentEffectDeletion, DocumentActivityDeletion, DocumentDeletion } from './changes';
import { record, text } from './source';

type Node = {kind:'effect'|'item'|'activity';source:Record<string,unknown>;itemId:string|null;id:string;uuid:string};
/** Native6.1.2 rest selection and persisted dependency graph. External documents
 * and runtime-only dependencies require Foundry; no world traversal or writes. */
export function restExpiry(actor:Record<string,unknown>,type:'short'|'long') {
    const events=type==='long'?['longRest','shortRest']:['shortRest'];
    return effectRemoval(actor,root=>{
        const flags=record(record(root.source.flags).dnd5e);
        return events.includes(String(record(root.source.duration).expiry))&&!flags.dependentOn
            &&(!root.itemId||root.source.type==='enchantment'&&root.source.transfer===true);
    },'Rest-expiring effect');
}

/** Explicit same-character effect removal uses the same dependency closure as
 * rest expiry. Runtime concentration and external references remain excluded. */
export function ownedEffectRemoval(actor:Record<string,unknown>,uuid:string){
    const result=effectRemoval(actor,root=>root.uuid===uuid,'Effect removal');
    if(!result.order.some(row=>row.summary===uuid))result.exclusions.push('The exact effect and its stored dependencies could not be resolved.');
    return result;
}

function effectRemoval(actor:Record<string,unknown>,select:(node:Node)=>boolean,label:string) {
    const actorId=text(actor._id), prefix=actorId?`Actor.${actorId}`:'';
    const items=(Array.isArray(actor.items)?actor.items:[]).map(record), nodes:Node[]=[];
    for(const document of [actor,...items]) {
        const itemId=document===actor?null:text(document._id), parent=`${prefix}${itemId?`.Item.${itemId}`:''}`;
        if(document!==actor)nodes.push({kind:'item',source:document,itemId,id:itemId??'',uuid:parent});
        for(const effect of (Array.isArray(document.effects)?document.effects:[]).map(record)) {
            const id=text(effect._id)??'';nodes.push({kind:'effect',source:effect,itemId,id,uuid:`${parent}.ActiveEffect.${id}`});
        }
        if(itemId)for(const [id,value] of Object.entries(record(record(document.system).activities)))
            nodes.push({kind:'activity',source:record(value),itemId,id,uuid:`${parent}.Activity.${id}`});
    }
    const selected=new Map<string,Node>(),exclusions:string[]=[];
    for(const root of nodes.filter(row=>row.kind==='effect'&&select(row))) {
        const group=new Map<string,Node>(),visiting=new Set<string>();let reason='';
        const visit=(row:Node)=> {
            if(visiting.size>64 || group.size>256){reason='dependency graph exceeds review limits';return;}
            if(!/^[A-Za-z0-9_-]{1,128}$/.test(row.id) || ['__proto__','constructor','prototype'].includes(row.id)){reason='invalid dependent identity';return;}
            if(visiting.has(row.uuid)){reason='effect dependency cycle';return;}
            if(group.has(row.uuid))return;
            if(!actorId || !row.id || nodes.filter(n=>n.uuid===row.uuid).length!==1){reason='exact dependent identity unavailable';return;}
            const owner=row.itemId?items.find(item=>item._id===row.itemId):actor;
            if(record(owner?.system).identified===false || record(row.source.system).isConcealed===true){reason='dependent content needs visibility review';return;}
            if(row.kind==='effect' && Array.isArray(row.source.statuses) && row.source.statuses.includes('concentrating')){reason='concentration needs the runtime dependent registry';return;}
            visiting.add(row.uuid);
            const refs=record(record(row.source.flags).dnd5e).dependents;
            if(refs!==undefined&&!Array.isArray(refs)){reason='dependent collection is malformed';return;}
            for(const ref of Array.isArray(refs)?refs:[]) {
                const target=nodes.find(n=>n.uuid===text(record(ref).uuid));
                if(!target){reason='dependent document is outside this character’s stored graph';continue;}
                visit(target);
            }
            // Native ActivitiesTemplate removes caches when a Cast activity is
            // removed. SDK writes cannot depend on that initiating-client hook.
            // Match both the exact relative activity and spell source, never name.
            if(row.kind==='activity'&&row.source.type==='cast'){
                const relative=row.uuid.slice(prefix.length);
                const caches=nodes.filter(candidate=>candidate.kind==='item'&&record(record(candidate.source.flags).dnd5e).cachedFor===relative);
                const uuid=text(record(row.source.spell).uuid);
                if(caches.length>1){reason='cached spell identity is ambiguous';return;}
                for(const cache of caches){
                    const source=text(record(cache.source._stats).compendiumSource)??text(record(record(cache.source.flags).dnd5e).sourceId);
                    if(cache.source.type!=='spell'||!uuid||source!==uuid){reason='cached spell source does not match its activity';return;}
                    visit(cache);
                }
            }
            for(const candidate of nodes) {
                const dep=text(record(record(candidate.source.flags).dnd5e).dependentOn);
                if(dep===row.uuid || row.kind==='effect' && candidate.itemId===row.itemId && (dep===row.id || dep===`.ActiveEffect.${row.id}`))visit(candidate);
                // Deleting an item also deletes its embedded content; inspect its
                // outward dependencies before allowing that parent deletion.
                if(row.kind==='item'&&candidate.kind!=='item'&&candidate.itemId===row.id)visit(candidate);
                if(row.kind==='item'&&candidate.kind==='item'&&record(candidate.source.system).container===row.id){
                    // Only this root's own granted contents may disappear with
                    // the container. A player-added item must never be deleted.
                    if(dep===root.uuid)visit(candidate);
                    else reason='a dependent container has unrelated contents; empty it before removal';
                }
            }
            visiting.delete(row.uuid);group.set(row.uuid,row);
        };
        visit(root);
        if(reason){exclusions.push(`${label}: ${reason}; resolve in Foundry.`);continue;}
        for(const [uuid,row] of group)selected.set(uuid,row);
    }
    const removedItems=new Set([...selected.values()].filter(row=>row.kind==='item').map(row=>row.id));
    const deletions:DocumentEffectDeletion[]=[],itemDeletions:DocumentDeletion[]=[],activityDeletions:DocumentActivityDeletion[]=[];
    for(const row of selected.values()) {
        const label=text(row.source.name)??'Unnamed dependent';
        if(row.kind==='item')itemDeletions.push({itemId:row.id,label:`Remove ${label}`});
        else if(!row.itemId||!removedItems.has(row.itemId)) {
            if(row.kind==='effect')deletions.push({itemId:row.itemId,effectId:row.id,uuid:row.uuid,label});
            else if(row.itemId)activityDeletions.push({itemId:row.itemId,activityId:row.id,uuid:row.uuid,label});
        }
    }
    const order=[...selected.values()].filter(row=>row.kind==='item'||!row.itemId||!removedItems.has(row.itemId))
        .map(row=>({kind:`delete-${row.kind}` as 'delete-effect'|'delete-item'|'delete-activity',summary:row.kind==='item'?row.id:row.uuid}));
    return {deletions,itemDeletions,activityDeletions,order,exclusions};
}
