import {record, text} from '../shared/source';

export interface EnchantmentRiders {
    items:string[];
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
export function enchantmentRiders(item:Record<string,unknown>, profile:Record<string,unknown>, ref:Record<string,unknown>,copyingItem=false):EnchantmentRiders {
    const own=section(record(profile.system).rider,['activities','effects','items']), linked=section(ref.riders,['activity','effect','item']);
    const itemUuids=[...new Set([...ids(own.items),...ids(linked.item)])];
    const activityIds=[...new Set([...ids(own.activities),...ids(linked.activity)])];
    const effectIds=[...new Set([...ids(own.effects),...ids(linked.effect)])];
    const sourceActivities=record(record(item.system).activities), sourceEffects=(Array.isArray(item.effects)?item.effects:[]).map(record);
    const result:EnchantmentRiders={activities:[],effects:[],items:itemUuids};
    const effect=(reference:string,template:boolean) => {
        const id=reference.startsWith('.ActiveEffect.')?reference.slice(14):reference;
        const matches=sourceEffects.filter(row=>row._id===id);
        if(matches.length!==1)throw Error('An attached effect is missing or outside this granting item.');
        const source=matches[0], system=record(source.system), flags=record(record(source.flags).dnd5e), duration=record(source.duration);
        const statuses=ids(source.statuses),inert=(template||copyingItem)&&source.transfer===false;
        // Native copies activity templates without executing them. Explicitly
        // non-transferred templates stay inert even while the journal creates
        // effects before attaching activities. Their use-time rules are checked
        // by the activity executor, not by this copy operation.
        if(source.type!=='base'&&!(copyingItem&&inert&&source.type==='enchantment')||system.isConcealed||flags.dependentOn||hasValues(flags.dependents)
            ||!inert&&(hasValues(system.rider)||statuses.some(status=>!STATIC_STATUSES.has(status))||flags.isTemporary
                ||['value','seconds','rounds','turns'].some(key=>duration[key]!=null)||text(duration.expiry)))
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
        if(!text(source.type)||record(record(source.flags).dnd5e).dependentOn||!copyingItem&&source.type==='enchant')
            throw Error('An attached activity is missing or has an additional enchantment dependency.');
        if(source.type==='forward'&&!activityIds.includes(String(record(source.activity).id)))
            throw Error('A forwarded rider must refer to another activity in this same grant.');
        // Server application resolves the exact source and creates a fresh cache
        // for the copied activity, never reuses the original activity's cache.
        if(source.type==='cast'&&!text(record(source.spell).uuid))throw Error('The granted Cast activity needs an exact source spell.');
        if(source.effects!==undefined&&!Array.isArray(source.effects))throw Error('The attached activity effect references are malformed.');
        for(const raw of Array.isArray(source.effects)?source.effects:[]){
            const entry=record(raw);
            if(!copyingItem&&(text(entry.uuid)||hasValues(entry.riders)))throw Error('External or nested attached activity effects need Foundry.');
            if(!text(entry.uuid))effect(String(entry._id??''),true);
        }
        result.activities.push({sourceId:id,data:structuredClone(source)});
    }
    for(const id of effectIds)effect(id,false);
    if(result.activities.length+result.effects.length+result.items.length>32)throw Error('The enchantment has too many attached documents for one operation.');
    return result;
}


/** Native EnchantmentData.collectRiders/createWithContents payload qualification.
 * Server callers opt into Cast caches or complete container-tree resolution. */
export function enchantmentItemCopy(source:Record<string,unknown>,allowCast=false,allowContainer=false):Record<string,unknown>{
    const data=record(source.system),flags=record(record(source.flags).dnd5e);
    if(!['weapon','equipment','consumable','tool','loot','feat',...(allowContainer?['container']:[])].includes(String(source.type))||data.identified===false)
        throw Error('Choose a readable ordinary item or feature; containers and other grant types need Foundry.');
    if(data.advancement!==undefined&&(Array.isArray(data.advancement)?data.advancement.length:Object.keys(record(data.advancement)).length)
        ||flags.dependentOn||hasValues(flags.dependents)||flags.cachedFor)
        throw Error('This granted item has advancement choices or existing dependencies; create it in Foundry.');
    if(data.activities!==undefined&&(typeof data.activities!=='object'||data.activities===null||Array.isArray(data.activities))
        ||data.advancement!==undefined&&(typeof data.advancement!=='object'||data.advancement===null))
        throw Error('The granted item activities or advancements are malformed.');
    const activities=record(data.activities);
    // Native item creation only creates additional activity documents for Cast.
    // Other activity definitions are inert until used, including Enchant. Their
    // transferred effects still require qualification; templates are not applied.
    if(!allowCast&&Object.values(activities).some(raw=>record(raw).type==='cast'))
        throw Error('This granted item has nested spell or item grants; create it in Foundry.');
    if(source.effects!==undefined&&!Array.isArray(source.effects))throw Error('The granted item effects are malformed.');
    const effects=(Array.isArray(source.effects)?source.effects:[]).map(record);
    if(effects.some(effect=>text(effect.origin)||hasValues(record(effect.system).origin)))
        throw Error('The granted item effects have an existing application origin; create it in Foundry.');
    const templates=new Set(Object.values(activities).flatMap(raw=>Array.isArray(record(raw).effects)?(record(raw).effects as unknown[]).map(ref=>String(record(ref)._id)):[]));
    // Reuse permanent same-item effect/activity qualification without changing
    // the source's direct-transfer or activity-template identities.
    enchantmentRiders(source,{system:{rider:{activities:Object.keys(activities),effects:effects.filter(effect=>!templates.has(String(effect._id))).map(effect=>String(effect._id))}}},{},true);
    const copy=structuredClone(source);
    for(const key of ['_id','id','uuid','folder','ownership'])delete copy[key];
    if(source.type!=='feat')copy.system={...record(copy.system),container:null};
    return copy;
}
