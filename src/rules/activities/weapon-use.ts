import type {RuleSection} from '../model';
import type {RulesContext} from '../shared/context';
import type {EffectPlan} from '../effects/plan';
import {record,text} from '../shared/source';
import {evaluateCasting} from '../shared/casting';
import {evaluateActivities} from './evaluate';
import {localEffectDependency} from '../effects/dependency';
import {isActivityTemplate} from './availability';

/** A deliberate normal-weapon roll, not a claim that an applied effect expired.
 * Reprepare from source with only this weapon's temporary enchantments omitted.
 * Permanent magic, actor effects, other items and the affected action stay intact. */
export function separateWeaponUses(source:RulesContext,current:RulesContext,plan:EffectPlan,activities:ReturnType<typeof evaluateActivities>,prepare:(actor:Record<string,unknown>)=>RulesContext):void {
    for(const [item,entries] of activities.byItem){
        if(item.type!=='weapon')continue;
        const original=source.owned.find(candidate=>candidate._id===item._id);
        if(!original||record(original.system).identified===false)continue;
        const temporary=plan.entries.filter(entry=>entry.item?._id===item._id&&entry.source.type==='enchantment'
            &&entry.reason==='Item enchantment; not a direct character effect.'&&entry.source.transfer===true
            &&(entry.source.disabled===undefined||entry.source.disabled===false)&&text(entry.source._id)
            &&isTemporary(entry.source));
        const applicable=temporary.filter(entry=>localEffectDependency(current,item,entry.source._id)?.status!=='inactive');
        if(!applicable.length)continue;
        const ids=new Set(applicable.map(entry=>String(entry.source._id)));
        const sourceEffects=Array.isArray(original.effects)?original.effects.map(record):[];
        if([...ids].some(id=>sourceEffects.filter(effect=>effect._id===id).length!==1))continue;
        const normalIds=new Set(Object.entries(record(record(original.system).activities)).filter(([id,raw])=>{
            const activity=record(raw);
            return activity.type==='attack'&&!isActivityTemplate(original,id)
                &&!record(record(activity.flags).dnd5e).dependentOn;
        }).map(([id])=>id));
        if(!normalIds.size)continue;
        const copy=structuredClone(source.actor),weapon=(copy.items as Record<string,unknown>[]).find(candidate=>candidate._id===item._id)!;
        weapon.effects=sourceEffects.map(effect=>({...structuredClone(effect),...(ids.has(String(effect._id))?{disabled:true}:{})}));
        const normalContext=prepare(copy),normalWeapon=normalContext.owned.find(candidate=>candidate._id===item._id);
        if(!normalWeapon)continue;
        const names=applicable.map(entry=>entry.name).join(', ');
        const note=`Normal weapon use without ${names}. Permanent weapon bonuses and character effects still apply. This does not remove or expire the effects.`;
        const normal=evaluateActivities(normalContext,evaluateCasting(normalContext)).byItem.get(normalWeapon)?.filter(entry=>normalIds.has(entry.activityId??'')).map(entry=>{
            const cells=entry.cells.map(({edit,...cell})=>({...cell,
                ...(cell.roll?{roll:{...cell.roll,key:`normal:${cell.roll.key}`,label:`${cell.roll.label} (Normal)`}}:{}),
                ...(cell.formulaRoll?{formulaRoll:{...cell.formulaRoll,key:`normal:${cell.formulaRoll.key}`,label:`${cell.formulaRoll.label} (Normal)`}}:{})}));
            cells.push({id:'weapon-use',label:'Weapon use',value:`Without ${names}`,state:'source',note});
            // Separate roll choice only. Existing resource/effect commands remain
            // on the original action and rebuild against the unchanged source.
            const {consumption,enchantment,effectApplication,form,spellCache,response,...section}=entry;
            return {...section,id:`normal-${entry.id}`,title:`${entry.title} (Normal)`,cells} satisfies RuleSection;
        })??[];
        if(!normal.length)continue;
        for(const entry of entries)if(normalIds.has(entry.activityId??'')){
            entry.title+=' (With effects)';
            const unresolved=applicable.map(effect=>localEffectDependency(current,item,effect.source._id)).find(state=>state?.status==='unavailable');
            if(unresolved&&entry.activityPresentation)entry.activityPresentation={...entry.activityPresentation,role:'unresolved',reason:unresolved.reason};
        }
        const position=activities.sections.findIndex(entry=>entries.includes(entry));
        if(position>=0)activities.sections.splice(position,0,...normal);
        activities.byItem.set(item,[...normal,...entries]);
    }
}

function isTemporary(effect:Record<string,unknown>):boolean {
    const duration=record(effect.duration);
    return ['value','seconds','rounds','turns'].some(key=>typeof duration[key]==='number'&&Number.isFinite(duration[key])&&Number(duration[key])>=0)
        ||['shortRest','longRest'].includes(String(duration.expiry))
        ||record(record(effect.flags).dnd5e).isTemporary===true;
}
