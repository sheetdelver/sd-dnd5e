import {actorResourceField} from '../shared/actor-resources';
import {creatureTypeTarget} from '../shared/creature-type';
import {SKILL_ABILITIES} from '../shared/checks';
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
/** Native RollConfigField selectors. Death saves have no ability field. */
export function rollAbilityTarget(key:string):boolean {
    if(/^system\.attributes\.(init|concentration)\.ability$/.test(key))return true;
    const match=/^system\.(skills|tools)\.([\w-]+)\.ability$/.exec(key);
    return !!match&&!['__proto__','constructor','prototype'].includes(match[2])&&(match[1]==='tools'||Object.hasOwn(SKILL_ABILITIES,match[2]));
}
function initialRollAbility(key:string):string {
    const parts=key.split('.');return parts[1]==='skills'?SKILL_ABILITIES[parts[2]]:parts[1]==='tools'?'int':'';
}
export const actorStringTarget=(key:string)=>actorResourceField(key)==='string'||creatureTypeTarget(key)||rollAbilityTarget(key)||communicationTarget(key)==='units'||key==='system.traits.size'||/^system\.attributes\.(movement|senses)\.special$/.test(key);
export function initialActorString(key:string,value:unknown,distanceUnit='ft'):string|null {
    if(key==='system.traits.size')return actorSize(value);
    if(value===undefined){
        if(rollAbilityTarget(key))value=initialRollAbility(key);
        else if(communicationTarget(key)==='units')value=distanceUnit;
    }
    return initializeCustomString606(value);
}

/** Native6.1.2 ActorSizeField ordinal operations, not string concatenation.
 * Unknown/custom size configurations remain outside the standard-size registry. */
export function applyActorString(key:string,before:string,type:string,raw:unknown):string|null {
    if(rollAbilityTarget(key)){
        const result=applyCustomString606(before,type,raw);
        return result!==null&&(['str','dex','con','int','wis','cha'].includes(result)||result===''&&key.startsWith('system.attributes.'))?result:null;
    }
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
