import {constantFilter606} from '../../logic/preparation/constant-filters';
import {record} from '../shared/source';
import {staticStatusApplicationIssue} from './status-application';
import {conditionPresetRiders,independentConditionPreset} from './condition-presets';

export const statusRiderSummary=(rider:Record<string,unknown>):string=>
    `Also applies ${rider.name}${record(rider.system).type==='exhaustion'?' (level 1)':''} as a separate condition.`;
/** Native6.1.2 collectRiders creates independent canonical conditions, not
 * dependents of the granting effect. Existing canonical IDs (even disabled) are untouched.
 * Only unconditional permanent base profiles are admitted by the caller. */
export function statusRiderPlan(effect:Record<string,unknown>,target:Record<string,unknown>,concentration?:number|null):Record<string,unknown>[] {
    const system=record(effect.system),raw=system.rider,rider=record(raw),explicit=rider.statuses;
    if(raw!=null&&(typeof raw!=='object'||Array.isArray(raw)||Object.keys(rider).some(key=>key!=='statuses'))
        ||explicit!==undefined&&(!Array.isArray(explicit)||explicit.some(status=>typeof status!=='string'||!independentConditionPreset(status))))
        throw Error('This profile declares unmapped status riders; manage it in Foundry.');
    const requested=new Set<string>(Array.isArray(explicit)?explicit:[]);
    for(const status of Array.isArray(effect.statuses)?effect.statuses:[])
        for(const rider of conditionPresetRiders(status))requested.add(rider);
    if(!requested.size)return [];
    const conditions=constantFilter606(system.conditions);
    if(conditions.status!=='ready'||!conditions.matches)
        throw Error('Conditional status riders require additional applicability handling.');
    if(target.effects!==undefined&&!Array.isArray(target.effects))throw Error('Recipient effects are unavailable.');
    const planned:Record<string,unknown>[]=[];
    // Set iteration includes appended descendants. Direct riders are planned
    // first, then newly created presets' riders, matching native batch hooks.
    for(const status of requested){
        const preset=independentConditionPreset(status)!;
        const existing=(Array.isArray(target.effects)?target.effects:[]).filter(raw=>record(raw)._id===preset._id);
        if(existing.length>1)throw Error(`The canonical ${preset.name} condition is ambiguous.`);
        if(existing.length)continue;
        // The preset's initial Exhaustion level1 has no secondary status. Raw
        // Exhaustion sets remain unsupported by the base-effect status guard.
        if(record(preset.system).type!=='exhaustion'){
            const issue=staticStatusApplicationIssue(preset.statuses,concentration,true);if(issue)throw Error(issue);
        }
        planned.push(preset);
        for(const child of conditionPresetRiders(status))requested.add(child);
    }
    return planned;
}
