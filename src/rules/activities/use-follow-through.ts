import {activityEffectChoice} from './effect-application';
import type {RuleResponse} from '../model';
import {repeatDamageActivities} from './repeat-damage';
import {additionalDamageAlternatives} from './additional-damage';
import type {RuleFormula,RuleRoll,RuleSection} from '../model';
import type {RulesContext} from '../shared/context';
import type {ConsumptionPlan} from './consumption';
import {evaluateActivities} from './evaluate';
import {evaluateCasting} from '../shared/casting';
import {linkedResourceCauses} from './linked-spell';
import {record,text} from '../shared/source';
import {formulaRoll} from './formulas';
import {rollFormula} from '../shared/rolls';

export interface UseFollowThrough {
    label:string;
    level:string;
    condition?:string;
    notice?:string;
    /** Roll descriptors retained for a source deleted/depleted by this use. */
    retained?:boolean;
    application?:RuleResponse;
    rolls:{repeatable?:boolean;choiceGroup?:string;key:string;label:string;options:Record<string,string>;roll?:RuleRoll;formula?:RuleFormula}[];
}
/** Connect confirmed resolved costs to this exact activity's rolls. Does not
 * interpret trigger prose, pick a target, execute effects or spend a second time.
 * Formula choices are rebuilt by the server when each follow-through is used. */
export function useFollowThrough(context:RulesContext,plan:ConsumptionPlan):UseFollowThrough|undefined {
    // Whether a cost needs review is a UI policy, not a limit on what a confirmed
    // payment can roll. Random costs need their confirmed resolution receipt;
    // Destructive/variable uses retain validated descriptors before payment.
    if(plan.issues.length||!plan.changes.length&&!plan.deletions?.length||plan.rolls.some(roll=>!Number.isFinite(roll.total))
        ||plan.effectChanges?.length||plan.effectDeletions?.length||plan.activityDeletions?.length)return;
    const item=context.owned.find(row=>row._id===plan.itemId);
    if(!item)return;
    const casting=evaluateCasting(context),activity=record(record(record(item.system).activities)[plan.activityId]);
    // A fixed Forward method keeps the canonical cache/challenge but pays for
    // its own level. Never fall back to standard casting if that method vanished.
    let retained=!!plan.deletions?.length||!!plan.scaling;
    if(plan.cause){
        const method=linkedResourceCauses(context,item,activity).find(row=>row.value===plan.cause);
        if(!method||(method.castLevels??[{value:method.defaultCastLevel}]).every(row=>row.value!==plan.castLevel))return;
        if(plan.scaling&&!method.scaling?.values.includes(Number(plan.scaling)))return;
        retained||=!method.fixed;
    }
    const sections=evaluateActivities(context,casting).byItem.get(item)??[];
    const section=sections.find(row=>row.activityId===plan.activityId);
    if(!section||section.activityPresentation?.role!=='action')return;
    const level=plan.followThrough?.level||plan.castLevel||String(casting.slots.find(pool=>pool.key===plan.slot)?.level??'');
    const rolls:UseFollowThrough['rolls']=[];
    const alternatives=additionalDamageAlternatives(context,item,plan.activityId);
    const repeats=repeatDamageActivities(context,item,plan.activityId);
    const candidates:{section:RuleSection|undefined;label?:string}[]=alternatives?.map(option=>({section:sections.find(row=>row.activityId===option.id),label:option.label}))??[{section,label:undefined}];
    for(const id of repeats)candidates.push({section:sections.find(row=>row.activityId===id),label:'Bonus damage'});
    for(const candidate of candidates)for(const cell of candidate.section?.cells??[]){
        const descriptor=cell.roll??cell.formulaRoll;
        if(!descriptor||descriptor.key.startsWith('response:'))continue;
        const fields=[...(descriptor.choices?[descriptor.choices]:[]),...(descriptor.contexts?.fields??[])];
        const options:Record<string,string>={};
        for(const field of fields){
            const value=field.key==='castLevel'?level:field.key==='scaling'?plan.scaling:field.key==='attackMode'?plan.weaponChoice:undefined;
            if(['castLevel','scaling','attackMode'].includes(field.key))options[field.key]=value||field.initialValue;
        }
        if(cell.roll?!rollFormula(cell.roll,options):!formulaRoll(cell.formulaRoll!,options))continue;
        rolls.push({...(repeats.includes(candidate.section?.activityId??'')?{repeatable:true}:{}),...(alternatives?{choiceGroup:'additional-damage'}:{}),key:descriptor.key,label:candidate.label??cell.label.replace(/ \(base\)/g,''),options,...(cell.roll?{roll:cell.roll}:{formula:cell.formulaRoll!})});
    }
    let application:RuleResponse|undefined;
    if(section.effectApplication&&!plan.deletions?.some(row=>row.itemId===plan.itemId))try{
        const choice=activityEffectChoice(context,context,plan.itemId,plan.activityId,level);
        if(!choice.unavailable&&choice.profiles.some(row=>!row.unavailable))application=section.effectApplication;
    }catch{/* Unsupported lifecycle and external profiles keep their separate controls. */}
    if(!rolls.length&&!application||alternatives&&rolls.length!==alternatives.length)return;
    const activation=record(item.type==='spell'&&record(activity.activation).override!==true?record(item.system).activation:activity.activation);
    // Round-trip removes optional undefined descriptor fields before journal JSON.
    return JSON.parse(JSON.stringify({label:section.title,level,rolls,...(application?{application}:{}),...(retained?{retained:true}:{}),
        ...(text(activation.condition)?{condition:String(activation.condition)}:{}),
        ...(repeats.length?{notice:'Roll bonus damage on a qualifying hit while the spell is active.'}:alternatives?{notice:'For the attack that just hit: choose one damage option. Select Critical hit if that attack was critical.'}:!application&&(section.effectApplication||section.form||section.enchantment)?{notice:'These controls roll only; resolve other effects at the table.'}:{})})) as UseFollowThrough;
}
