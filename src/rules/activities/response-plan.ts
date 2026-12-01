import type {CatalogOptions} from '../model';
import {prepareCharacterContext} from '../evaluate';
import {evaluateCasting} from '../shared/casting';
import {evaluateActivities} from './evaluate';

/** Origin and responder are independently prepared from authorized source data.
 * DC, activity bonus and visibility belong to the origin; checks to the responder. */
export function activityResponsePlan(source:unknown,target:unknown,options:CatalogOptions,itemId:string,activityId:string){
    const origin=prepareCharacterContext(source,options),responder=prepareCharacterContext(target,options);
    if(origin.actorIssues.length||responder.actorIssues.length)throw Error('The activity or responding character has unresolved effects.');
    const matches=evaluateActivities(origin.context,evaluateCasting(origin.context),responder.context).sections
        .filter(section=>section.itemId===itemId&&section.activityId===activityId);
    if(matches.length!==1||!matches[0].response)throw Error('This check or saving throw is unavailable.');
    const section=matches[0],rolls=section.cells.flatMap(cell=>cell.roll?.key.startsWith('response:')?[cell.roll]:[]);
    return {label:section.title,rolls};
}
