import type {RulesContext} from './context';
import type {DocumentChanges} from './changes';
import {classHitDice, baseMaximumHP, effectiveMaximumHP} from './health';
import {hitDiePlan, hitDieHealing, type HitDiePlan} from './hit-die';
import {executionBindings} from './phase-values';
import {number, record, itemName} from './source';

export interface RestChoices {
    hitDice: {classId:string; count:number}[];
    applyHealing: boolean;
    resetMaximum: boolean;
    /** Spend more dice within this rest without recovering class resources again. */
    onlyHitDice: boolean;
}
export interface RestDicePool {classId:string; label:string; formula:string; total:number; spent:number; available:number; unavailable?:string}
export interface RestSelection {
    choices:RestChoices;
    results?:{total:number;healed:number}[];
    pools:RestDicePool[];
    rolls:HitDiePlan[];
    maximumAdjustment:number | null;
    canResetMaximum:boolean;
    canRecoverDaily:boolean;
}
/** Only player choices cross the boundary; formulas, counters and HP never do. */
export function restChoices(value:unknown):RestChoices {
    const row=record(value), keys=['hitDice','applyHealing','resetMaximum','onlyHitDice'];
    if(Object.keys(row).length!==keys.length || Object.keys(row).some(key=>!keys.includes(key))
        || !['applyHealing','resetMaximum','onlyHitDice'].every(key=>typeof row[key]==='boolean')
        || !Array.isArray(row.hitDice) || row.hitDice.length>20) throw Error('Invalid rest choices');
    const seen=new Set<string>();let total=0;
    for(const value of row.hitDice){
        const entry=record(value);
        if(Object.keys(entry).length!==2 || typeof entry.classId!=='string' || !/^[\w-]{1,128}$/.test(entry.classId)
            || !Number.isSafeInteger(entry.count) || Number(entry.count)<1 || Number(entry.count)>40 || seen.has(entry.classId)) throw Error('Invalid Hit Dice selection');
        seen.add(entry.classId); total+=Number(entry.count);
    }
    if(total>40)throw Error('Select at most 40 Hit Dice at a time');
    return {hitDice:row.hitDice.map(value=>({classId:value.classId as string,count:value.count as number})).sort((a,b)=>a.classId.localeCompare(b.classId)),
        applyHealing:row.applyHealing as boolean,resetMaximum:row.resetMaximum as boolean,onlyHitDice:row.onlyHitDice as boolean};
}

export function prepareRestSelection(context:RulesContext, source:RulesContext, type:'short'|'long', choices:RestChoices, unresolved:boolean):RestSelection {
    if(type==='long' && (choices.hitDice.length || choices.onlyHitDice))throw Error('Hit Dice are spent during a short rest');
    if(choices.onlyHitDice && !choices.hitDice.length)throw Error('Select an available Hit Die');
    const hp=record(record(source.actor.system).attributes).hp;
    const preparedHP=record(record(record(context.actor.system).attributes).hp);
    const adjustment=number(record(hp).tempmax??0),base=baseMaximumHP(context).value,effective=effectiveMaximumHP(context).value;
    const canResetMaximum=!unresolved && adjustment!==null && Number.isSafeInteger(adjustment) && adjustment!==0 && base!==null
        && effective===Math.max(0,base+adjustment) && number(preparedHP.tempmax??0)===adjustment;
    if(choices.resetMaximum && adjustment!==0 && !canResetMaximum)throw Error('The maximum HP adjustment cannot be reset automatically');
    const con=executionBindings(context)['abilities.con.mod'];
    const pools:RestDicePool[]=[],rolls:HitDiePlan[]=[];
    for(const cls of context.owned.filter(item=>item.type==='class' && record(item.system).identified!==false)){
        const classId=String(cls._id??''),pool=classHitDice(context,cls),planned=hitDiePlan(context,classId,{allowFullHP:true});
        if(!pool)continue;
        const unavailable=unresolved?'Hit Dice are unavailable while character rules are unresolved.':planned.reason;
        pools.push({classId,label:itemName(cls),formula:con===undefined?pool.die:`1${pool.die}${con<0?'':'+'}${con}`,total:pool.max,spent:pool.spent,available:pool.remaining,...(unavailable?{unavailable}:{})});
        const count=choices.hitDice.find(row=>row.classId===classId)?.count??0;
        if(!count)continue;
        if(unavailable || !planned.plan || count>pool.remaining)throw Error('The selected Hit Dice are no longer available');
        for(let index=0;index<count;index++)rolls.push({...planned.plan,
            ...(choices.resetMaximum && canResetMaximum?{maximum:base!,hp:Math.min(planned.plan.hp,base!)}:{})});
    }
    if(choices.hitDice.some(row=>!pools.some(pool=>pool.classId===row.classId)))throw Error('The selected class is unavailable');
    return {choices,pools,rolls,maximumAdjustment:adjustment,canResetMaximum,canRecoverDaily:false};
}

/** Per-die healing preserves modifiers/defenses/minimums and clamps cumulatively. */
export function applyRestHitDie(changes:DocumentChanges, selection:RestSelection, die:HitDiePlan, total:number):number {
    const row=changes.changes.find(row=>row.itemId===null && row.path==='system.attributes.hp.value');
    const current=row?.after??die.hp;
    const healed=hitDieHealing({...die,hp:current},total);
    if(!selection.choices.applyHealing || !healed)return 0;
    if(row)row.after=current+healed;
    else changes.changes.push({itemId:null,path:'system.attributes.hp.value',before:die.hp,after:die.hp+healed,label:'Hit points'});
    if(die.death)for(const field of ['success','failure'] as const){
        const path=`system.attributes.death.${field}`;
        if(!changes.changes.some(row=>row.path===path && row.itemId===null))changes.changes.push({itemId:null,path,before:die.death[field],after:0,label:`Death ${field}`});
    }
    return healed;
}
