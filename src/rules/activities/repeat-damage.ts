import type {RulesContext} from '../shared/context';
import {record,text} from '../shared/source';
import {activityUnavailable} from './availability';
import {planConsumption} from './consumption';

/** Only explicit cost-free repeat damage, after the supported initial cast.
 * Does not assert an active mark, move its target or interpret expiry/trigger prose. */
export function repeatDamageActivities(context:RulesContext,item:Record<string,unknown>,activityId:string):string[] {
    const data=record(item.system),type=data.identifier==='hex'?'necrotic':data.identifier==='hunters-mark'?'force':undefined;
    if(!type||item.type!=='spell'||record(data.source).rules!=='2024'||data.level!==1)return [];
    const initial=record(record(data.activities)[activityId]);
    if(initial.type!=='utility'||record(initial.consumption).spellSlot===false)return [];
    const matches=Object.entries(record(data.activities)).filter(([id,raw])=>{
        const activity=record(raw),damage=record(activity.damage),parts=damage.parts;
        if(activity.type!=='damage'||record(activity.consumption).spellSlot!==false||activityUnavailable(context,item,id)
            ||!Array.isArray(parts)||parts.length!==1||!Array.isArray(activity.effects)||activity.effects.length)return false;
        const part=record(parts[0]);
        if(part.number!==1||Number(part.denomination)!==6||text(part.bonus)||record(part.custom).enabled===true||text(record(part.scaling).mode)
            ||!Array.isArray(part.types)||part.types.length!==1||part.types[0]!==type)return false;
        const cost=planConsumption(context,context,String(item._id),id,'',[]);
        return !cost.issues.length&&!cost.changes.length&&!cost.rolls.length&&!cost.deletions?.length;
    });
    return matches.length===1?[matches[0][0]]:[];
}
