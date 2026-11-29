import { executionBindings, executionContext } from './phase-values';
import {damageDefenses} from './damage';
import type { RulesContext } from './context';
import { effectiveMaximumHP } from './health';
import { number, record, text } from './source';
import { deterministicFormula606 as formula } from '../../logic/preparation/deterministic-formula';
export interface HitDiePlan {classId:string;label:string;formula:string;spent:number;hp:number;maximum:number;healingBonus:number;immune:boolean;resistant:boolean;vulnerable:boolean;threshold:number;death:{success:number;failure:number}|null}
/** Native6.1.2 Actor5e.rollHitDie and healing branch of calculateDamage. */
export function hitDiePlan(context:RulesContext,classId:string):{plan?:HitDiePlan;reason?:string} {
    const cls=context.owned.find(i=>i._id===classId&&i.type==='class'&&record(i.system).identified!==false);
    if(!cls||context.itemIssues?.[classId]?.length)return {reason:'This class hit-die pool needs interpretation.'};
    const data=record(cls.system),hd=record(data.hd),die=text(hd.denomination),spent=number(hd.spent??0),levels=number(data.levels),extra=formula(hd.additional??'',context.bindings);
    const currentBindings=executionBindings(context),con=currentBindings['abilities.con.mod'],system=record(executionContext(context).actor.system),hp=record(record(system.attributes).hp),value=number(hp.value),maximum=effectiveMaximumHP(context).value;
    if(!die||!/^d(?:4|6|8|10|12|20)$/.test(die)||spent===null||levels===null||extra===null||![spent,levels,extra].every(Number.isInteger)||spent<0||spent>=Math.max(0,levels+extra))return {reason:'No available mapped hit die in this class.'};
    if(con===undefined||value===null||maximum===null||!Number.isInteger(value)||value<0||!context.options.rulesVersion)return {reason:'HP, Constitution or rules edition is unavailable.'};
    if(value>=maximum)return {reason:'Already at maximum HP.'};
    const traits=record(system.traits),bonus=formula(record(record(traits.dm).amount).healing??'',currentBindings),threshold=number(hp.dt??0);
    if(bonus===null||threshold===null)return {reason:'Healing adjustments need interpretation.'};
    const death=record(record(system.attributes).death),success=number(death.success??0),failure=number(death.failure??0);
    if(value===0&&(success===null||failure===null))return {reason:'Death-save counters are unavailable.'};
    const defenses=damageDefenses(context);
    if(defenses.issues.length||Object.values(defenses.traits).some(trait=>trait.custom))return {reason:'Healing defenses need interpretation.'};
    const has=(key:string)=>defenses.traits[key].value.includes('healing');
    return {plan:{classId,label:`${String(cls.name??'Class')} hit die`,formula:`max(${context.options.rulesVersion==='modern'?1:0},1${die}+(${con}))`,spent,hp:value,maximum,healingBonus:bonus,immune:has('di'),resistant:has('dr'),vulnerable:has('dv'),threshold,death:value===0?{success:success!,failure:failure!}:null}};
}
export function hitDieHealing(plan:HitDiePlan,total:number):number {
    if(!Number.isSafeInteger(total)||total<0||total>1e9)throw Error('Invalid hit-die roll');
    let healing=plan.immune||Math.sign(total)!==Math.sign(total+plan.healingBonus)?0:total+plan.healingBonus;
    if(plan.resistant)healing=Math.trunc(healing/2);
    if(plan.vulnerable)healing*=2;
    healing=Math.trunc(healing);
    if(healing>0&&healing<plan.threshold)healing=0;
    return Math.min(Math.max(0,plan.maximum-plan.hp),healing);
}
