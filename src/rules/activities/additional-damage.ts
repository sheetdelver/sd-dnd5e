import type {RulesContext} from '../shared/context';
import {record,text} from '../shared/source';
import {resolveForward} from './forward';
import {activityUnavailable} from './availability';

/** Explicit 2024 Divine Smite semantics: two alternatives for one additional
 * damage roll, not two hits. Names and activation prose are not parsed as rules.
 * Other profiles retain their ordinary separate activity controls. */
export function additionalDamageAlternatives(context:RulesContext,item:Record<string,unknown>,activityId:string):{id:string;label:string}[]|undefined {
    const data=record(item.system),activities=Object.entries(record(data.activities));
    if(item.type!=='spell'||data.identifier!=='divine-smite'||record(data.source).rules!=='2024'||data.level!==1
        ||record(data.duration).units!=='inst'||activities.length>64||!activities.some(([id])=>id===activityId))return;
    const variants:{id:string;label:string;dice:number}[]=[];
    const selected=resolveForward(item,record(data.activities)[activityId]);if(selected.reason)return;
    const payment=(activity:Record<string,unknown>)=>{
        const consumption=record(activity.consumption),targets=consumption.targets??[];
        if(!Array.isArray(targets)||targets.some(row=>!['itemUses'].includes(String(record(row).type)))||record(consumption.scaling).allowed===true)return null;
        return JSON.stringify({slot:consumption.spellSlot!==false,targets});
    };
    const cost=payment(selected.activity);if(cost===null)return;
    const candidates=activities.map(([id,raw])=>({id,...resolveForward(item,raw)})).filter(row=>!row.reason&&row.activity.type==='damage'&&payment(row.activity)===cost);
    if(candidates.length!==2||!candidates.some(row=>row.id===activityId))return;
    for(const {id,activity} of candidates){
        const damage=record(activity.damage),parts=damage.parts,critical=record(damage.critical);
        if(activity.type!=='damage'||activityUnavailable(context,item,id)||payment(activity)!==cost
            ||!Array.isArray(activity.effects)||activity.effects.length||!Array.isArray(parts)||parts.length!==1
            ||critical.allow!==true||text(critical.bonus)||record(activity.activation).override===true)return;
        const part=record(parts[0]),scaling=record(part.scaling),types=part.types;
        if(![2,3].includes(Number(part.number))||part.denomination!==8||text(part.bonus)||record(part.custom).enabled===true
            ||!Array.isArray(types)||types.length!==1||types[0]!=='radiant'
            ||scaling.mode!=='whole'||scaling.number!==1||text(scaling.formula))return;
        variants.push({id,label:Number(part.number)===3?'Fiend or Undead damage':'Additional damage',dice:Number(part.number)});
    }
    if(new Set(variants.map(row=>row.dice)).size!==2)return;
    return variants.sort((a,b)=>a.dice-b.dice).map(({id,label})=>({id,label}));
}
