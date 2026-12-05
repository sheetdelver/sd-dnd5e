import {classFilterData,classFilterRead} from '../../logic/preparation/class-filter-data';
import type {RulesContext} from '../shared/context';
import {executionLevel} from '../shared/level';
import {number,record} from '../shared/source';
import {itemRollLevel} from './linked-spell';

/** Native BaseActivityData.relevantLevel, shared by visibility and profiles.
 * Positive-level spells use their current casting level, then a configured class,
 * then character level. A qualified absent class is zero here (unlike predicates).
 * Unreadable/ambiguous source data is not qualified absence. */
export function activityRelevantLevel(context:RulesContext,item:Record<string,unknown>,activity:Record<string,unknown>):{level:number|null;reason?:string}{
    const unavailable=(reason:string)=>({level:null,reason});
    const raw=activity.visibility;
    if(raw!==undefined&&(raw===null||typeof raw!=='object'||Array.isArray(raw)))return unavailable('The activity visibility data is malformed.');
    const identifier=record(raw).identifier;
    if(identifier!==undefined&&identifier!==null&&typeof identifier!=='string')return unavailable('The activity class selector is malformed.');
    const casting=itemRollLevel(context,item);
    if(casting.reason)return unavailable(casting.reason);
    if(item.type==='spell'&&(number(record(item.system).level)??0)>0)return {level:casting.level};
    if(identifier){
        const read=classFilterRead(classFilterData(context.actor,context.bindings),`classes.${identifier}.levels`);
        if(!read)return unavailable('The activity’s selected class level is unavailable.');
        return {level:typeof read.value==='number'?read.value:0};
    }
    return {level:executionLevel(context)};
}
