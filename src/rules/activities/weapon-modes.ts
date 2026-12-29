import { ammunitionOptions } from './ammunition';
import type { RulesContext } from '../shared/context';
import { number, record } from '../shared/source';
import { prepareDamageSource606, type DamageSource606 } from '../../logic/preparation/damage-source';

/** Native6.1.2 WeaponData.attackModes. Choices never grant properties by weapon name. */
export function weaponModes(context: RulesContext, item: Record<string,unknown>) {
    if(item.type !== 'weapon') return [];
    const data=record(item.system),properties=Array.isArray(data.properties)?data.properties:[],kind=record(data.type).value;
    const melee=['simpleM','martialM'].includes(String(kind)),ranged=['simpleR','martialR','siege'].includes(String(kind));
    const versatile=properties.includes('ver'),two=properties.includes('two'),thrown=properties.includes('thr');
    const light=properties.includes('lgt') || record(record((context.executionActor??context.actor).flags).dnd5e).enhancedDualWielding===true&&melee&&!two;
    const modes:{value:string;label:string}[]=[];
    if(!(thrown&&ranged)) {
        if(versatile||!two)modes.push({value:'oneHanded',label:'One-handed'});
        if(versatile||two)modes.push({value:'twoHanded',label:'Two-handed'});
    }
    if(light)modes.push({value:'offhand',label:'Offhand'});
    if(thrown){modes.push({value:'thrown',label:'Thrown'});if(light)modes.push({value:'thrown-offhand',label:'Thrown offhand'});}
    else if(!melee&&!ranged&&(number(record(data.range).value)??0)>(number(record(data.range).reach)??0))modes.push({value:'ranged',label:'Ranged'});
    return modes;
}
export function weaponDamageSource(item:Record<string,unknown>,base:DamageSource606|null,mode:string):DamageSource606|null {
    const data=record(item.system);
    if(mode!=='twoHanded'||!Array.isArray(data.properties)||!data.properties.includes('ver'))return base;
    if(!base)return null;
    const versatile=structuredClone(record(record(data.damage).versatile));
    const steps=[4,6,8,10,12,20,100];
    versatile.number ||= base.number;
    versatile.denomination ||= steps[Math.min(steps.indexOf(base.denomination??0)+1,steps.length-1)] ?? null;
    return prepareDamageSource606(versatile).value;
}

/** One shared setup choice composes mode and exact ammunition for attack/damage. */
export function weaponRollChoices(context:RulesContext,item:Record<string,unknown>){
    const modes=weaponModes(context,item),ammo=ammunitionOptions(context,item);
    return modes.flatMap(mode=>[
        {...mode,mode:mode.value,ammunition:undefined as Record<string,unknown>|undefined,label:ammo.length?`${mode.label} · No ammunition`:mode.label},
        ...ammo.map(option=>({value:JSON.stringify([mode.value,option.ammunition._id]),mode:mode.value,label:`${mode.label} · ${option.label}`,ammunition:option.ammunition})),
    ]);
}
