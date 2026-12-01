import {record, text} from '../shared/source';

export interface EnchantmentRiders {
    activities: {sourceId:string; data:Record<string,unknown>}[];
    effects: {sourceId:string; data:Record<string,unknown>; template:boolean}[];
}
// Native6.1.2 conditionTypes / ActiveEffectDataModel.collectRiders: these
// binary statuses add no dependent documents. Unconscious creates Prone;
// exhaustion, concentration and custom statuses need separate lifecycle rules.
const STATIC_STATUSES=new Set(['blinded','charmed','deafened','frightened','grappled',
    'incapacitated','invisible','paralyzed','petrified','poisoned','prone','restrained',
    'stunned','surprised','dodging']);
const ids = (value:unknown):string[] => {
    if (value == null) return [];
    if (!Array.isArray(value) || value.some(id=>typeof id!=='string'||!id)) throw Error('The rider references are malformed.');
    return value;
};
const hasValues = (value:unknown):boolean => Array.isArray(value)?value.length>0:Object.values(record(value)).some(value=>Array.isArray(value)?value.length:!!value);
const section=(value:unknown,allowed:string[]):Record<string,unknown>=>{
    if(value==null)return {};
    if(typeof value!=='object'||Array.isArray(value))throw Error('The rider metadata is malformed.');
    const data=record(value);
    if(Object.keys(data).some(key=>!allowed.includes(key)))throw Error('This profile has an unsupported rider type.');
    for(const value of Object.values(data))ids(value);
    return data;
};

/** Native6.1.2 EnchantmentData.collectRiders: copy exact owned activity/effect
 * templates, preserving their mechanics. External documents and nested grants
 * require a separate resolver; never substitute another document by name. */
export function enchantmentRiders(item:Record<string,unknown>, profile:Record<string,unknown>, ref:Record<string,unknown>):EnchantmentRiders {
    const own=section(record(profile.system).rider,['activities','effects','items']), linked=section(ref.riders,['activity','effect','item']);
    if(ids(own.items).length||ids(linked.item).length) throw Error('Granted item copies must still be created in Foundry.');
    const activityIds=[...new Set([...ids(own.activities),...ids(linked.activity)])];
    const effectIds=[...new Set([...ids(own.effects),...ids(linked.effect)])];
    const sourceActivities=record(record(item.system).activities), sourceEffects=(Array.isArray(item.effects)?item.effects:[]).map(record);
    const result:EnchantmentRiders={activities:[],effects:[]};
    const effect=(reference:string,template:boolean) => {
        const id=reference.startsWith('.ActiveEffect.')?reference.slice(14):reference;
        const matches=sourceEffects.filter(row=>row._id===id);
        if(matches.length!==1)throw Error('An attached effect is missing or outside this granting item.');
        const source=matches[0], system=record(source.system), flags=record(record(source.flags).dnd5e), duration=record(source.duration);
        if(source.type!=='base'||system.isConcealed||flags.dependentOn||hasValues(flags.dependents)||hasValues(system.rider)
            ||ids(source.statuses).some(status=>!STATIC_STATUSES.has(status))||flags.isTemporary||['value','seconds','rounds','turns'].some(key=>duration[key]!=null)||text(duration.expiry))
            throw Error('This attached effect needs additional visibility, duration or dependency handling in Foundry.');
        const previous=result.effects.find(row=>row.sourceId===id);
        if(previous){if(previous.template!==template)throw Error('One effect cannot be both a direct grant and an activity template.');return;}
        const data=structuredClone(source);
        delete data._id;delete data.id;delete data.uuid;
        if(!template)delete record(record(data.flags).dnd5e).rider;
        result.effects.push({sourceId:id,data,template});
    };
    for(const id of activityIds){
        const source=record(sourceActivities[id]);
        if(!text(source.type)||record(record(source.flags).dnd5e).dependentOn||source.type==='enchant')
            throw Error('An attached activity is missing or has an additional enchantment dependency.');
        if(source.type==='forward'&&!activityIds.includes(String(record(source.activity).id)))
            throw Error('A forwarded rider must refer to another activity in this same grant.');
        // Server application resolves the exact source and creates a fresh cache
        // for the copied activity, never reuses the original activity's cache.
        if(source.type==='cast'&&!text(record(source.spell).uuid))throw Error('The granted Cast activity needs an exact source spell.');
        if(source.effects!==undefined&&!Array.isArray(source.effects))throw Error('The attached activity effect references are malformed.');
        for(const raw of Array.isArray(source.effects)?source.effects:[]){
            const entry=record(raw);
            if(text(entry.uuid)||hasValues(entry.riders))throw Error('External or nested attached activity effects need Foundry.');
            effect(String(entry._id??''),true);
        }
        result.activities.push({sourceId:id,data:structuredClone(source)});
    }
    for(const id of effectIds)effect(id,false);
    if(result.activities.length+result.effects.length>32)throw Error('The enchantment has too many attached documents for one operation.');
    return result;
}
