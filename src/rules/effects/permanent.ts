import {hasNoConcentrationSources} from '../shared/conditions';
import {record,text} from '../shared/source';
import {staticStatusApplicationIssue} from './status-application';
import {statusRiderPlan} from './status-riders';
import {effectApplicationDurationIssue} from './duration';
import type {EffectApplicationProbe} from './application-state';
export const effectHasContent=(value:unknown):boolean=>Array.isArray(value)?value.length>0:value!==null&&typeof value==='object'?Object.values(value).some(effectHasContent):!!value;
/** Base effects needing no clock or external lifecycle; rest expiry is local. */
export function permanentActorEffectIssue(effect:Record<string,unknown>,applied=false,concentration?:number|null,riderTarget?:Record<string,unknown>,probe?:EffectApplicationProbe):string|undefined {
    const system=record(effect.system),flags=record(record(effect.flags).dnd5e);
    if(effect.type!=='base'||system.isConcealed)return 'A visible base-effect profile is required.';
    const durationIssue=effectApplicationDurationIssue(effect,applied);if(durationIssue)return durationIssue;
    const statusIssue=staticStatusApplicationIssue(effect.statuses,concentration,!!riderTarget);if(statusIssue)return statusIssue;
    let riders:Record<string,unknown>[]=[];
    if(riderTarget)try{riders=statusRiderPlan(effect,riderTarget,concentration,probe);}catch(error){return (error as Error).message;}
    const statuses=[...(Array.isArray(effect.statuses)?effect.statuses:[]),...riders.flatMap(rider=>Array.isArray(rider.statuses)?rider.statuses:[])];
    if(statuses.some(status=>status==='incapacitated'||status==='dead')&&Array.isArray(system.changes)
        &&system.changes.some(change=>record(change).key==='system.attributes.concentration.limit')
        &&(!riderTarget||!hasNoConcentrationSources(riderTarget)))
        return 'Changing concentration capacity during this application requires Foundry.';
    if(effectHasContent(flags.dependentOn)||effectHasContent(flags.dependents)||!riderTarget&&effectHasContent(system.rider)||!applied&&effectHasContent(system.origin)||applied&&(effectHasContent(record(system.origin).effect)||effectHasContent(record(system.origin).behavior)))
        return 'This effect has riders or dependent effects; manage it in Foundry.';
    if(!Array.isArray(system.changes))return 'The effect changes are unavailable.';
    if(Object.keys(record(effect.flags)).some(key=>key!=='dnd5e'))return 'This effect has module-specific behavior; manage it in Foundry.';
}
export function permanentActivityIssue(item:Record<string,unknown>,activity:Record<string,unknown>):string|undefined {
    const data=record(item.system),duration=record(activity.duration),itemDuration=record(data.duration);
    if(duration.concentration||!duration.override&&itemDuration.concentration||Array.isArray(data.properties)&&data.properties.includes('concentration'))return 'Concentration-linked effects must be managed in Foundry.';
    if([duration,...(item.type==='spell'&&!duration.override?[itemDuration]:[])].some(d=>text(d.units)&&!['inst','perm'].includes(String(d.units))))return 'Timed activity effects must be managed in Foundry.';
}
