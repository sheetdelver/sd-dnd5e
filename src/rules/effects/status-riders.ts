import {constantFilter606} from '../../logic/preparation/constant-filters';
import {record} from '../shared/source';
import {staticStatusApplicationIssue} from './status-application';
import {conditionPresetRiders,independentConditionPreset} from './condition-presets';
import type {EffectApplicationProbe} from './application-state';

export const statusRiderSummary=(rider:Record<string,unknown>):string=>
    `Also applies ${rider.name}${record(rider.system).type==='exhaustion'?' (level 1)':''} as a separate condition.`;
/** Reserve journal identities only; actual applicability is still evaluated
 * against the recipient after payment. Never authorizes creation by itself. */
export function potentialStatusRiders(effect:Record<string,unknown>):string[]{
    const explicit=record(record(effect.system).rider).statuses;
    const requested=new Set<string>(Array.isArray(explicit)?explicit:[]);
    for(const status of Array.isArray(effect.statuses)?effect.statuses:[])
        for(const child of conditionPresetRiders(status))requested.add(child);
    const result:string[]=[];
    for(const status of requested){
        const preset=independentConditionPreset(status);
        if(!preset)throw Error('Unmapped status rider.');
        result.push(String(preset._id));
        for(const child of conditionPresetRiders(status))requested.add(child);
    }
    return result;
}
const changesImmunity=(source:Record<string,unknown>):boolean=>
    [source.changes,record(source.system).changes].some(changes=>Array.isArray(changes)
        &&changes.some(change=>/^system\.traits\.ci(?:\.|$)/.test(String(record(change).key))));
function presetSuppressed(status:string,effect:Record<string,unknown>,target:Record<string,unknown>):boolean{
    const immunity=record(record(record(target.system).traits).ci).value;
    // Creation hooks read prepared immunity. A changing immunity graph needs
    // prospective preparation, not the pre-application value supplied here.
    const documents=[target,...(Array.isArray(target.items)?target.items:[]).map(record)];
    if(changesImmunity(effect)||documents.some(document=>(Array.isArray(document.effects)?document.effects:[]).some(raw=>changesImmunity(record(raw))))
        ||immunity!==undefined&&(!Array.isArray(immunity)||immunity.some(value=>typeof value!=='string')))
        throw Error('Condition rider immunity needs a stable prepared value; manage this application in Foundry.');
    return Array.isArray(immunity)&&immunity.includes(status);
}
/** Native6.1.2 collectRiders creates independent canonical conditions, not
 * dependents of the granting effect. Existing canonical IDs (even disabled) are untouched.
 * Creation callers may qualify parent activation from the recipient's original
 * source snapshot. Without that probe only constant conditions are admitted. */
export function statusRiderPlan(effect:Record<string,unknown>,target:Record<string,unknown>,concentration?:number|null,probe?:EffectApplicationProbe):Record<string,unknown>[] {
    const system=record(effect.system),raw=system.rider,rider=record(raw),explicit=rider.statuses;
    if(raw!=null&&(typeof raw!=='object'||Array.isArray(raw)||Object.keys(rider).some(key=>key!=='statuses'))
        ||explicit!==undefined&&(!Array.isArray(explicit)||explicit.some(status=>typeof status!=='string'||!independentConditionPreset(status))))
        throw Error('This profile declares unmapped status riders; manage it in Foundry.');
    const requested=new Set<string>(Array.isArray(explicit)?explicit:[]);
    for(const status of Array.isArray(effect.statuses)?effect.statuses:[])
        for(const rider of conditionPresetRiders(status))requested.add(rider);
    if(!requested.size)return [];
    if(probe){
        const state=probe(effect);
        if(state.active===null)throw Error(state.reason??'Effect applicability is unavailable.');
        if(!state.active)return [];
    }else{
        const conditions=constantFilter606(system.conditions);
        if(conditions.status!=='ready'||!conditions.matches)
            throw Error('Conditional status riders require additional applicability handling.');
    }
    if(target.effects!==undefined&&!Array.isArray(target.effects))throw Error('Recipient effects are unavailable.');
    const planned:Record<string,unknown>[]=[];
    // Native creates one batch of direct riders before running their hooks.
    // Simulate those batches against the same original source, so a parent or
    // status-dependent effect can change the immunity seen by a descendant.
    let batch=[...requested];
    while(batch.length){
      const fresh=batch.filter(status=>!(Array.isArray(target.effects)?target.effects:[]).some(raw=>record(raw)._id===independentConditionPreset(status)!._id));
      const added=fresh.map(status=>independentConditionPreset(status)!);
      const preceding=[...planned];
      const next:string[]=[];
      for(const status of batch){
        const preset=independentConditionPreset(status)!;
        const existing=(Array.isArray(target.effects)?target.effects:[]).filter(raw=>record(raw)._id===preset._id);
        if(existing.length>1)throw Error(`The canonical ${preset.name} condition is ambiguous.`);
        if(existing.length)continue;
        // Suppressed native conditions are still created, but their active-only
        // concentration and descendant hooks do not run.
        const lifecycle=conditionPresetRiders(status).length>0
            ||(preset.statuses as string[]).some(value=>value==='incapacitated'||value==='dead');
        const state=lifecycle&&probe?probe(preset,{added:[effect,...preceding,...added.filter(row=>row._id!==preset._id)]}):undefined;
        if(state?.active===null)throw Error(state.reason??'Condition rider applicability is unavailable.');
        const suppressed=lifecycle&&(state?state.active===false:presetSuppressed(status,effect,target));
        // The preset's initial Exhaustion level1 has no secondary status. Raw
        // Exhaustion sets remain unsupported by the base-effect status guard.
        if(!suppressed&&record(preset.system).type!=='exhaustion'){
            const issue=staticStatusApplicationIssue(preset.statuses,concentration,true);if(issue)throw Error(issue);
        }
        planned.push(preset);
        if(!suppressed)for(const child of conditionPresetRiders(status))if(!requested.has(child)){requested.add(child);next.push(child);}
      }
      batch=next;
    }
    return planned;
}
