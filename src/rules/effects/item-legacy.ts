import type {EffectChange} from './plan';
import {record} from '../shared/source';
import {prepareDamageSource606} from '../../logic/preparation/damage-source';
import {composeFormulaEffect606} from '../../logic/preparation/formula-effects';

/** Native6.1.2 EnchantmentData._applyLegacy. Expansion happens in priority
 * order against the private item, so later type changes include added parts. */
export function legacyItemChange(item:Record<string,unknown>,change:EffectChange):EffectChange {
    const aliases:Record<string,string>={
        'system.attack.bonus':'activities[attack].attack.bonus',
        'system.attack.flat':'activities[attack].attack.flat',
        'system.damageBonus':'system.damage.bonus',
        'system.save.dc':'activities[save].save.dc.formula',
        'system.save.scaling':'activities[save].save.dc.calculation',
    };
    const key=aliases[change.key];
    if(!key)return change;
    const value=change.key==='system.save.scaling'
        ? change.value==='flat'?'':change.value===''&&item.type==='spell'?'spellcasting':change.value : change.value;
    return {...change,key,value};
}

export function itemSetChange(before:unknown,change:EffectChange):string[]|null {
    const current=before===undefined?[]:before,incoming=Array.isArray(change.value)?change.value:[change.value];
    if(!Array.isArray(current)||current.some(v=>typeof v!=='string')||incoming.some(v=>typeof v!=='string'))return null;
    if(change.operation==='override')return [...new Set(incoming as string[])];
    if(change.operation==='upgrade')return [...new Set((current as string[]).every(v=>incoming.includes(v))?incoming as string[]:current as string[])];
    if(change.operation==='downgrade')return [...new Set((incoming as string[]).every(v=>current.includes(v))?incoming as string[]:current as string[])];
    if(change.operation==='multiply')return [...new Set(current as string[])];
    if(!['add','subtract'].includes(change.operation))return null;
    const values=new Set(current as string[]);
    for(const delta of incoming as string[]){
        const removed=delta.replace(/^\s*-\s*/,'');
        if(change.operation==='subtract'||removed!==delta)values.delete(removed);else values.add(delta);
    }
    return [...values];
}

/** These legacy aliases affect several DamageData models rather than a single
 * item leaf. Return undefined for ordinary fields, or the number of writes. */
export function applyLegacyItemDamage(item:Record<string,unknown>,change:EffectChange,issue:(reason:string)=>void):number|undefined {
    if(!['system.damage.parts','system.damage.types'].includes(change.key))return;
    const data=record(item.system),activities=Object.values(record(data.activities)).map(record);
    const damageActivities=activities.filter(activity=>['attack','damage','save'].includes(String(activity.type)));
    if(damageActivities.some(activity=>record(activity.damage).parts!==undefined&&!Array.isArray(record(activity.damage).parts))){
        issue('Enchanted activity damage parts are malformed.');return 0;
    }
    let applied=0;
    if(change.key==='system.damage.types'){
        const targets=[...(record(data.damage).base?[record(record(data.damage).base)]:[]),
            ...damageActivities.flatMap(activity=>(record(activity.damage).parts as unknown[]??[]).map(record))];
        for(const target of targets){
            const types=itemSetChange(target.types,change);
            if(types===null){issue('Enchanted damage types need a supported Set operation.');continue;}
            target.types=types;applied++;
        }
        return applied;
    }
    if(!['add','subtract','multiply','override','upgrade','downgrade'].includes(change.operation)){issue('Legacy damage-part operation needs interpretation.');return 0;}
    let parsed:unknown=change.value;
    if(typeof parsed==='string'){
        try{parsed=parsed.length<=16384?JSON.parse(parsed):null;}catch{parsed=null;}
    }
    // Native legacy tuple format uses its first row, not all supplied rows.
    if(Array.isArray(parsed)){
        const first=parsed[0];
        parsed=Array.isArray(first)&&typeof first[0]==='string'&&typeof first[1]==='string'
            ?{custom:{enabled:true,formula:first[0]},types:[first[1]]}:null;
    }
    if(!parsed||typeof parsed!=='object'){issue('Legacy damage-part data is malformed.');return 0;}
    const fact=prepareDamageSource606(parsed);
    if(!fact.value){issue(fact.reason??'Legacy damage-part data is unresolved.');return 0;}
    const {number,denomination,bonus,types,modifiers,custom,scaling}=fact.value;
    const part={number,denomination,bonus,types,modifiers,custom,scaling,enchantment:true,locked:true};
    for(const activity of damageActivities){
        activity.damage??={};const damage=record(activity.damage),parts=damage.parts as unknown[]??[];
        // Native creates a new DamageData model for each delta. Array subtraction
        // cannot match that distinct instance; multiply/upgrade/downgrade are
        // inherited no-ops. Do not invent structural removal or die arithmetic.
        damage.parts=change.operation==='add'?[...parts,structuredClone(part)]
            :change.operation==='override'?[structuredClone(part)]:parts;applied++;
    }
    for(const activity of activities.filter(activity=>activity.type==='heal')){
        activity.healing??={};const healing=record(activity.healing);
        const target=record(healing.custom).enabled===true?record(healing.custom):healing;
        const key=target===healing?'bonus':'formula';
        const value=composeFormulaEffect606(target[key],fact.value.formula,change.operation);
        if(value===null){issue('Legacy healing damage formula needs interpretation.');continue;}
        target[key]=value;applied++;
    }
    return applied;
}
