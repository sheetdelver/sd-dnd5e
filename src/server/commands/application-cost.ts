import {activityLevelContext} from '../../rules/activities/activity-level';
import {evaluateCasting} from '../../rules/shared/casting';
import type {RulesContext} from '../../rules/shared/context';
import type {ModuleServerRequest} from '@sheet-delver/sdk/server';
import {SdkError} from '@sheet-delver/sdk';
import {prepareCharacterContext} from '../../rules/evaluate';
import {catalogOptions} from '../../rules/shared/options';
import {resolveRulesContext} from '../../logic/rules-context';
import {consumptionDescriptor,planConsumption,type EffectUseChoices,type ConsumptionPlan} from '../../rules/activities/consumption';
import {record} from '../../rules/shared/source';
import {consumptionDriver,consumptionSteps} from './consumption';
import {ownedCharacter,characterFingerprint} from './document-changes';
import type {CommandDriver,CommandPlan,CommandRecord} from './journal';

export function applicationCost(actor:Record<string,unknown>,rules:ReturnType<typeof resolveRulesContext>,itemId:string,activityId:string,requested:EffectUseChoices){
    const prepared=prepareCharacterContext(actor,catalogOptions(rules)),context=prepared.context;
    const item=context.owned.find(row=>row._id===itemId);
    if(!item)throw new SdkError('validation','Choose an owned activity.');
    const resources=consumptionDescriptor(context,item,record(record(record(item.system).activities)[activityId]),activityId);
    const method=resources?.causes?.find(row=>row.value===requested.cause);
    const use={...requested,slot:requested.slot||resources?.defaultSlot||'',castLevel:requested.castLevel||(method?.value?method.defaultCastLevel:resources?.defaultCastLevel)||'',scaling:requested.scaling||String((method?.value?method.scaling:resources?.scaling)?.initialValue??''),weaponChoice:requested.weaponChoice||resources?.defaultWeaponChoice||''};
    const payment=planConsumption(context,prepared.sourceContext,itemId,activityId,use.slot,prepared.actorIssues,use.weaponChoice,{},use.castLevel,use.scaling,use.cause);
    return {resources,use,payment};
}
export const applicationCostSteps=(payment?:ConsumptionPlan)=>payment?consumptionSteps(payment).filter(step=>step.kind!=='retain-use'):[];
/** One journal, one actor lock, one payment. Build the existing application driver
 * against confirmed post-payment source; never nest a second journal command. */
export function withApplicationCost(req:ModuleServerRequest,actorId:string,plan:Readonly<CommandPlan>,payment:ConsumptionPlan|undefined,build:(plan:Readonly<CommandPlan>,actor:Record<string,unknown>)=>Promise<CommandDriver>,validate:()=>Promise<string|null>):CommandDriver{
    const cost=payment?consumptionDriver(req,actorId,plan,payment):undefined,costIds=new Set(applicationCostSteps(payment).map(row=>row.id));
    const remaining=new Set(costIds);
    let application:CommandDriver|undefined,applicationPlan:Readonly<CommandPlan>=plan;
    const ready=async()=>{
        if(!application){const actor=await ownedCharacter(req,actorId);applicationPlan={...plan,fingerprints:{...plan.fingerprints,source:characterFingerprint(actor)}};application=await build(applicationPlan,actor);}
        return application;
    };
    return {
        revalidate:async()=>{
            const issue=await validate();if(issue)return issue;
            if(application)return application.revalidate(applicationPlan);
            const changed=cost?await cost.revalidate(plan)
                :characterFingerprint(await ownedCharacter(req,actorId))===plan.fingerprints.source?null:'Character changed before application.';
            if(changed||remaining.size||cost?.current().issues.length)return changed;
            return (await ready()).revalidate(applicationPlan);
        },
        dispatch:async step=>{
            if(cost&&costIds.has(step.id))return cost.dispatch(step);
            if(cost?.current().issues.length)return {ids:[`Actor.${actorId}`],details:{skipped:true}};
            return (await ready()).dispatch(step);
        },
        confirm:async(step,receipt)=>{if(cost&&costIds.has(step.id)){const confirmed=await cost.confirm(step,receipt);if(confirmed)remaining.delete(step.id);return confirmed;}return record(receipt.details).skipped===true?true:(await ready()).confirm(step,receipt);}
    };
}
export function applicationCostFailed(row:CommandRecord){return row.phase==='confirmed'&&((record(record(row.steps.find(step=>step.id==='resolve-cost'&&step.state==='confirmed')?.receipt?.details).preview).issues as unknown[]|undefined)?.length??0)>0;}

export function applicationLevelContext(context:RulesContext,payment?:ConsumptionPlan){
    if(!payment)return context;
    const item=context.owned.find(row=>row._id===payment.itemId);
    if(!item)return context;
    const level=payment.castLevel||String(evaluateCasting(context).slots.find(pool=>pool.key===payment.slot)?.level??'');
    return activityLevelContext(context,item,level,payment.activityId).context;
}
