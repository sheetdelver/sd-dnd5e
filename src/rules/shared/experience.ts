import type {RulesContext} from './context';
import {record,number} from './source';

/** Native default progression, indexed by the level being completed. */
export const EXPERIENCE_LEVELS=[0,300,900,2700,6500,14000,23000,34000,48000,64000,85000,100000,120000,140000,165000,195000,225000,265000,305000,355000] as const;
export const EXPERIENCE_FIELDS=['value','min','max','pct','boonsEarned'] as const;
export const experienceTarget=(key:string)=>/^system\.details\.xp\.(?:value|min|max|pct|boonsEarned)$/.test(key);
export function experienceParents(actor:Record<string,unknown>){
    const system=record(actor.system),details=record(system.details);
    return [actor.system,system.details,details.xp].every(value=>value===undefined||value!==null&&typeof value==='object'&&!Array.isArray(value));
}
export function experienceNumbers(context:RulesContext):Record<string,number|null>{
    const xp=record(record(record(context.actor.system).details).xp),valid=experienceParents(context.actor);
    return Object.fromEntries(EXPERIENCE_FIELDS.map(field=>{
        const raw=field==='value'?xp.value===undefined?0:xp.value:context.experiencePrepared?xp[field]:null;
        const value=valid?number(raw):null;
        return [`details.xp.${field}`,field==='value'&&value!==null&&(!Number.isInteger(value)||value<0)?null:value];
    }));
}
export function bindExperience(context:RulesContext){
    for(const [key,value]of Object.entries(experienceNumbers(context))){delete context.bindings[key];if(value!==null)context.bindings[key]=value;}
}
/** Base preparation happens once, before initial actor effects. Initial/final XP
 * changes do not repeat the cached thresholds, percentage or boon calculation. */
export function prepareExperience(context:RulesContext){
    const system=record(context.actor.system),details=record(system.details);
    if(!experienceParents(context.actor))return;
    const value=experienceNumbers(context)['details.xp.value'];
    const level=context.level??(context.owned.some(item=>item.type==='class')?null:0);
    const xp:Record<string,number|null>={value,min:null,max:null,pct:null,boonsEarned:null};
    if(level!==null){
        const exp=(at:number)=>EXPERIENCE_LEVELS[Math.min(at,EXPERIENCE_LEVELS.length-1)];
        xp.min=level?exp(level-1):0;
        if(level<20){
            xp.max=exp(level||1);
            if(value!==null)xp.pct=Math.max(0,Math.min(100,Math.round((value-xp.min)*100/(xp.max-xp.min))));
        }else if(context.options.levelingMode==='xpBoons'){
            if(value!==null){
                const overflow=value-exp(20);xp.boonsEarned=Math.max(0,Math.floor(overflow/30000));
                xp.pct=Math.max(0,Math.min(100,Math.round((overflow-30000*xp.boonsEarned)*100/30000)));
            }
        }else if(context.options.levelingMode)xp.pct=100;
    }
    // Infinity at the native cap is intentionally unavailable to finite formulas.
    context.actor.system={...system,details:{...details,xp}};
    context.experiencePrepared=true;bindExperience(context);
}
