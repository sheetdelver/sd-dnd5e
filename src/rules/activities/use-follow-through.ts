import type {RuleFormula,RuleRoll} from '../model';
import type {RulesContext} from '../shared/context';
import type {ConsumptionPlan} from './consumption';
import {evaluateActivities} from './evaluate';
import {evaluateCasting} from '../shared/casting';
import {record,text} from '../shared/source';
import {formulaRoll} from './formulas';
import {rollFormula} from '../shared/rolls';
import {simpleSpellConsumption} from '../shared/quick-cast';

export interface UseFollowThrough {
    label:string;
    level:string;
    condition?:string;
    notice?:string;
    rolls:{key:string;label:string;options:Record<string,string>;roll?:RuleRoll;formula?:RuleFormula}[];
}
/** Connect one confirmed, simple cost to this exact activity's rolls. Does not
 * interpret trigger prose, pick a target, execute effects or spend a second time.
 * Formula choices are rebuilt by the server when each follow-through is used. */
export function useFollowThrough(context:RulesContext,plan:ConsumptionPlan):UseFollowThrough|undefined {
    if(!simpleSpellConsumption(plan))return;
    const item=context.owned.find(row=>row._id===plan.itemId);
    if(!item)return;
    const casting=evaluateCasting(context),activity=record(record(record(item.system).activities)[plan.activityId]);
    // Linked casting methods can select a different granted formula context.
    // Do not silently substitute the standard method until that binding is mapped.
    if(plan.cause)return;
    const section=evaluateActivities(context,casting).byItem.get(item)?.find(row=>row.activityId===plan.activityId);
    if(!section||section.activityPresentation?.role!=='action')return;
    const level=plan.followThrough?.level||plan.castLevel||String(casting.slots.find(pool=>pool.key===plan.slot)?.level??'');
    const rolls:UseFollowThrough['rolls']=[];
    for(const cell of section.cells){
        const descriptor=cell.roll??cell.formulaRoll;
        if(!descriptor||descriptor.key.startsWith('response:'))continue;
        const fields=[...(descriptor.choices?[descriptor.choices]:[]),...(descriptor.contexts?.fields??[])];
        const options:Record<string,string>={};
        for(const field of fields){
            const value=field.key==='castLevel'?level:field.key==='scaling'?plan.scaling:field.key==='attackMode'?plan.weaponChoice:undefined;
            if(['castLevel','scaling','attackMode'].includes(field.key))options[field.key]=value||field.initialValue;
        }
        if(cell.roll?!rollFormula(cell.roll,options):!formulaRoll(cell.formulaRoll!,options))continue;
        rolls.push({key:descriptor.key,label:cell.label.replace(/ \(base\)/g,''),options,...(cell.roll?{roll:cell.roll}:{formula:cell.formulaRoll!})});
    }
    if(!rolls.length)return;
    const activation=record(item.type==='spell'&&record(activity.activation).override!==true?record(item.system).activation:activity.activation);
    // Round-trip removes optional undefined descriptor fields before journal JSON.
    return JSON.parse(JSON.stringify({label:section.title,level,rolls,
        ...(text(activation.condition)?{condition:String(activation.condition)}:{}),
        ...(section.effectApplication||section.form||section.enchantment?{notice:'Effects are separate; these controls roll only.'}:{})})) as UseFollowThrough;
}
