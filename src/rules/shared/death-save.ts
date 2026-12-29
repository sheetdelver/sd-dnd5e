import type { RulesContext } from './context';
import type { DocumentChanges } from './changes';
import { number,record } from './source';

export interface DeathSaveState { hp:number; success:number; failure:number }
export function deathSaveState(context:RulesContext):DeathSaveState|null {
    const attrs=record(record(context.actor.system).attributes),death=record(attrs.death);
    const hp=number(record(attrs.hp).value),success=number(death.success??0),failure=number(death.failure??0);
    return hp===0&&success!==null&&failure!==null&&[success,failure].every(n=>Number.isInteger(n)&&n>=0&&n<3)?{hp,success,failure}:null;
}
/** Read the kept challenge die, never infer a natural result from the roll total
 * or SDK's flattened dice array (which also contains discarded/proficiency dice).
 */
export function keptD20(roll:{terms?:unknown[];[key:string]:unknown}):number {
    const first=record(roll.terms?.[0]),results=first.results;
    if(first.faces!==20||!Array.isArray(results))throw Error('Kept d20 result unavailable');
    const active=results.map(record).filter(result=>result.active===true&&result.discarded!==true&&result.rerolled!==true);
    const face=number(active[0]?.result);
    if(active.length!==1||face===null||!Number.isInteger(face)||face<1||face>20)throw Error('Kept d20 result unavailable');
    return face;
}
/** Native6.1.2 AttributesFields.applyDeathSaveResult, including success-first
 * ordering when modifiers make a natural1 succeed or a natural20 fail.
 */
export function deathSaveOutcome(state:DeathSaveState,total:number,face:number):DocumentChanges&{outcome:string} {
    if(!Number.isFinite(total)||!Number.isInteger(face)||face<1||face>20)throw Error('Invalid death save result');
    const changes:DocumentChanges['changes']=[];
    const write=(key:'success'|'failure',after:number)=>changes.push({itemId:null,path:`system.attributes.death.${key}`,before:state[key],after,label:`Death ${key==='success'?'successes':'failures'}`});
    let outcome='';
    if(total>=10){
        if(face===20){write('success',0);write('failure',0);changes.push({itemId:null,path:'system.attributes.hp.value',before:0,after:1,label:'Hit points'});outcome='Revived with 1 HP.';}
        else if(state.success+1>=3){write('success',0);write('failure',0);outcome='Stable at 0 HP.';}
        else {write('success',state.success+1);outcome='Death save succeeded.';}
    }else{
        const failure=Math.min(3,state.failure+(face===1?2:1));write('failure',failure);
        outcome=failure>=3?'Three death save failures.':face===1?'Two death save failures.':'Death save failed.';
    }
    return {changes,outcome};
}
