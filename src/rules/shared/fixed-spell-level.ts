import {number,record} from './source';

/** Native converted scroll metadata. ConsumableData supplies item.level from
 * this flag; activity usage fixes its increase independently of actor slots. */
export function fixedSpellLevel(item:Record<string,unknown>):{level:number;base:number;increase:number;reason?:never}|{level?:never;base?:never;increase?:never;reason:string}|undefined {
    const raw=record(record(item.flags).dnd5e).spellLevel;
    if(raw==null||raw===false||raw===0||raw==='')return;
    const flag=record(raw),level=number(flag.value),base=number(flag.base);
    if(item.type!=='consumable'||level===null||base===null||!Number.isInteger(level)||!Number.isInteger(base)||base<0||level>9||level<base)
        return {reason:'The fixed scroll level needs a consumable with valid base and casting levels (0–9).'};
    return {level,base,increase:Math.max(0,level-base)};
}
