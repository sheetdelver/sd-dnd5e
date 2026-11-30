import {record,text} from '../shared/source';
export interface ForwardResolution {activity:Record<string,unknown>;reason?:string;targetId?:string}
/** Native6.1.2 ForwardActivity.use: run another activity on the same item,
 * replacing its resource consumption with the forwarding activity's costs.
 * Forward chains retain the outer cause: intermediate activities do not charge
 * their costs. Cast still needs its separate linked-spell workflow.
 */
export function resolveForward(item:Record<string,unknown>,raw:unknown):ForwardResolution {
    const source=record(raw);if(source.type!=='forward')return {activity:source};
    const activities=record(record(item.system).activities),seen=new Set<string>();
    let target=source,id:string|null=null;
    while(target.type==='forward'){
        id=text(record(target.activity).id);
        if(!id||!Object.hasOwn(activities,id))return {activity:source,reason:'The forwarded activity is missing from this item.'};
        if(seen.has(id)||seen.size>=64)return {activity:source,reason:'The forwarded activity chain is cyclic or exceeds its traversal limit.'};
        seen.add(id);target=record(activities[id]);
    }
    if(!target.type)return {activity:source,reason:'The forwarded activity type is unavailable.'};
    if(target.type==='cast')return {activity:source,targetId:id??undefined,reason:'Open the linked spell and choose this casting method in its resource review.'};
    const consume=record(source.consumption),ignoreLinked=item.type==='spell'&&record(target.consumption).spellSlot===false;
    const activity={...target,_id:source._id,name:text(source.name)??target.name,
        consumption:{...consume,...(ignoreLinked?{targets:[]}:{}),spellSlot:false},uses:source.uses,
        activation:target.activation};
    return {activity,targetId:id??undefined};
}
