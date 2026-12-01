import {activityLevelContext} from './activity-level';
import type {CatalogOptions} from '../model';
import {prepareCharacterContext} from '../evaluate';
import {evaluateCasting} from '../shared/casting';
import {evaluateActivities} from './evaluate';

/** Origin and responder are independently prepared from authorized source data.
 * DC, activity bonus and visibility belong to the origin; checks to the responder. */
export function activityResponsePlan(source:unknown,target:unknown,options:CatalogOptions,itemId:string,activityId:string,level=''){
    const origin=prepareCharacterContext(source,options),responder=prepareCharacterContext(target,options);
    if(origin.actorIssues.length||responder.actorIssues.length)throw Error('The activity or responding character has unresolved effects.');
    const item=origin.context.owned.find(item=>item._id===itemId);
    if(!item)throw Error('This check or saving throw is unavailable.');
    const selected=activityLevelContext(origin.context,item,level,activityId);
    const matches=evaluateActivities(selected.context,evaluateCasting(selected.context),responder.context).sections
        .filter(section=>section.itemId===itemId&&section.activityId===activityId);
    if(matches.length!==1||!matches[0].response)throw Error('This check or saving throw is unavailable.');
    const section=matches[0],rolls=section.cells.flatMap(cell=>cell.roll?.key.startsWith('response:')?[cell.roll]:[]);
    const value=section.cells.find(cell=>cell.id==='dc')?.value;
    return {label:section.title,rolls,levels:selected.levels.map(value=>({value:String(value),label:`Level ${value}`})),selectedLevel:selected.selected,dc:typeof value==='number'&&Number.isFinite(value)?value:null};
}

/** Native BasicRoll success/failure: the total decides ordinary checks/saves.
 * No natural-face override, damage, effect or resource application is implied. */
export function activityResponseOutcome(total:number,dc:number|null):'success'|'failure'|null {
    if(!Number.isFinite(total)||dc!==null&&!Number.isFinite(dc))throw Error('Invalid response result');
    return dc===null?null:total>=dc?'success':'failure';
}
