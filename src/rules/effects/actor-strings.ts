import {communicationTarget} from '../shared/communication';
import {applyCustomString606,initializeCustomString606} from '../../logic/preparation/trait-strings';

export const SIZE_LABELS:Readonly<Record<string,string>>={tiny:'Tiny',sm:'Small',med:'Medium',lg:'Large',huge:'Huge',grg:'Gargantuan'};
const sizes=Object.keys(SIZE_LABELS);
const aliases:Record<string,string>={small:'sm',medium:'med',large:'lg',gargantuan:'grg'};
export function actorSize(value:unknown):string|null {
    if(value===undefined)return 'med';
    if(typeof value!=='string')return null;
    const key=aliases[value.trim()]??value.trim();
    return sizes.includes(key)?key:null;
}
export const actorStringTarget=(key:string)=>communicationTarget(key)==='units'||key==='system.traits.size'||/^system\.attributes\.(movement|senses)\.special$/.test(key);
export const initialActorString=(key:string,value:unknown,distanceUnit='ft')=>key==='system.traits.size'?actorSize(value):initializeCustomString606(communicationTarget(key)==='units'&&value===undefined?distanceUnit:value);

/** Native6.1.2 ActorSizeField ordinal operations, not string concatenation.
 * Unknown/custom size configurations remain outside the standard-size registry. */
export function applyActorString(key:string,before:string,type:string,raw:unknown):string|null {
    if(key!=='system.traits.size')return applyCustomString606(before,type,raw);
    const current=actorSize(before);if(!current||typeof raw!=='string'&&typeof raw!=='number')return null;
    if(typeof raw==='string'&&raw.includes('@'))return null;
    const numeric=String(raw).trim()!==''&&Number.isFinite(Number(raw));
    if(type==='add'||type==='subtract'){
        if(!numeric)return current;
        const delta=parseInt(String(raw),10);
        if(!Number.isSafeInteger(delta))return null;
        return sizes[Math.max(0,Math.min(sizes.length-1,sizes.indexOf(current)+(type==='add'?delta:-delta)))];
    }
    if(type==='multiply')return current;
    const delta=actorSize(raw);
    if(!delta)return null;
    if(type==='override')return delta;
    // Native compares uncast delta keys; full-key aliases are cleaned afterward.
    const ordinal=sizes.indexOf(String(raw));
    if(type==='upgrade')return ordinal>sizes.indexOf(current)?delta:current;
    if(type==='downgrade')return ordinal<sizes.indexOf(current)?delta:current;
    return null;
}
