import type {RulesContext} from './context';
import {classHitDice} from './health';
import {record,text} from './source';

/** Native6.1.2 HitDice getters after ClassData.prepareFinalData. These are
 * read-only formula outputs, not persisted counters or effect targets. Never
 * supply this aggregate to the earlier class capacity calculation itself. */
export function preparedHitDiceNumbers(context:RulesContext):Record<string,number|null> {
    const classes=context.owned.filter(item=>item.type==='class');
    const identities=classes.map(item=>text(record(item.system).identifier));
    const pools=classes.map(item=>classHitDice(context,item));
    const known=identities.every(Boolean)&&new Set(identities).size===identities.length&&pools.every(Boolean);
    const values:Record<string,number|null>=Object.create(null),prefix='attributes.hd';
    const put=(key:string,value:number)=>{values[key]=known&&Number.isFinite(value)?value:null;};
    const max=pools.reduce((sum,pool)=>sum+(pool?.max??0),0);
    const remaining=pools.reduce((sum,pool)=>sum+(pool?.remaining??0),0);
    const sizes=pools.flatMap(pool=>pool?[Number(pool.die.slice(1))]:[]);
    put(prefix,remaining);put(`${prefix}.value`,remaining);put(`${prefix}.max`,max);
    put(`${prefix}.pct`,max?Math.max(0,Math.min(100,remaining/max*100)):0);
    put(`${prefix}.smallestFace`,sizes.length?Math.min(...sizes):0);
    put(`${prefix}.largestFace`,sizes.length?Math.max(...sizes):0);
    for(const die of new Set(pools.flatMap(pool=>pool?[pool.die]:[])))
        put(`${prefix}.bySize.${die}`,pools.reduce((sum,pool)=>sum+(pool?.die===die?pool.remaining:0),0));
    return values;
}

/** Completed class fields, distinct from the Actor's aggregate HitDice object.
 * Persisted additional/max/value caches never enter these aliases. */
export const CLASS_HD_NUMBERS=['additional','spent','max','value'] as const;
export function classHitDiceScalars(context:RulesContext,item:Record<string,unknown>):Record<string,number|string>{
    const pool=context.preparedClassHitDice?.get(item);
    return pool?{'hd.additional':pool.additional,'hd.spent':pool.spent,'hd.max':pool.max,'hd.value':pool.remaining,
        'hd.denomination':pool.die,hitDice:pool.die}:{};
}
