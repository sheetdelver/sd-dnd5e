import {fixedSpellLevel} from './fixed-spell-level';
import {classHitDiceScalars} from './hit-dice-values';
import {classCastingScalars} from './class-casting';
import type {RulesContext} from './context';
import {record,number} from './source';
import {preparedProficiencyValues} from './proficiency-values';

const WEAPONS:Record<string,string>={simpleM:'sim',simpleR:'sim',martialM:'mar',martialR:'mar'};
const ARMOR:Record<string,string|true>={natural:true,clothing:true,light:'lgt',medium:'med',heavy:'hvy',shield:'shl'};
/** Native6.1.2 item-data proficiency getters. Source caches never supply prof. */
export function itemTraining(context:RulesContext,item:Record<string,unknown>):number|null {
    const data=record(item.system),system=record(context.actor.system),type=record(data.type);
    if(item.type==='spell'||item.type==='feat')return 1;
    const tavern=record(record(context.actor.flags).dnd5e).tavernBrawlerFeat===true;
    if(item.type==='consumable')return Number(tavern);
    if(!['weapon','equipment','tool'].includes(String(item.type)))return null;
    if(data.proficient!=null)return number(data.proficient);
    if(context.actor.type==='npc')return 1;
    if(item.type==='tool'){
        const tools=record(system.tools),values=[type.baseItem,type.value].map(key=>record(tools[String(key)]).value??0).map(number);
        return values.some(value=>value===null)?null:Math.max(...values as number[]);
    }
    const weapon=item.type==='weapon',category=(weapon?WEAPONS:ARMOR)[String(type.value)];
    if(category===true||weapon&&(type.value==='natural'||type.value==='improv'&&tavern))return 1;
    const training=record(record(system.traits)[weapon?'weaponProf':'armorProf']).value??[];
    if(!Array.isArray(training)||!training.every(value=>typeof value==='string'))return null;
    return Number(training.includes(category)||typeof type.baseItem==='string'&&training.includes(type.baseItem));
}
export function itemProficiency(context:RulesContext,item:Record<string,unknown>){
    return preparedProficiencyValues(context.proficiency,itemTraining(context,item),false,context.options.proficiencyMode);
}
export type ItemProficiency=ReturnType<typeof itemProficiency>;
export function preparedItemProficiency(context:RulesContext,item:Record<string,unknown>){
    return context.preparedItemProficiencies?context.preparedItemProficiencies.get(item):itemProficiency(context,item);
}

/** A scoped formula view, shared by resource preparation and activity execution.
 * Each item retains its pre-final object; unknown/foreign items cannot reuse a
 * preceding item's aliases. Root/term stay dice expressions in dice mode. */
export function itemFormulaContext(context:RulesContext,item:Record<string,unknown>):RulesContext {
    const value=preparedItemProficiency(context,item);
    const inputs=context.preparedFormulaInputs??context;
    const project=(base:{bindings:Record<string,number>;expressions:Record<string,string>})=>{
        const bindings={...base.bindings},expressions={...base.expressions};
        const fixed=fixedSpellLevel(item);
        if(fixed?.level!==undefined)bindings['item.level']=fixed.level;
        else if(fixed?.reason)delete bindings['item.level'];
        for(const values of [bindings,expressions])for(const key of Object.keys(values))if(key==='item.prof'||key.startsWith('item.prof.')||key.startsWith('item.spellcasting.')||key.startsWith('item.hd.')||key==='item.hitDice')delete values[key];
        for(const [key,value]of Object.entries({...classCastingScalars(context,item),...classHitDiceScalars(context,item)}))if(typeof value==='number')bindings['item.'+key]=value;else if(key==='hitDice'||key==='hd.denomination')expressions['item.'+key]=value;
        if(value){
            bindings['item.prof.flat']=value.flat;bindings['item.prof.multiplier']=value.multiplier;
            for(const [key,term]of [['item.prof',value.term],['item.prof.term',value.term],['item.prof.dice',value.dice]] as const)if(term!==null){
                expressions[key]=term;if(Number.isFinite(Number(term)))bindings[key]=Number(term);
            }
        }
        return {bindings,expressions};
    };
    return {...context,...project(context),preparedFormulaInputs:project(inputs)};
}

/** Qualified leaves of a completed item object for roll filters/substitution.
 * An initial-phase item has no completed proficiency object yet. */
export function itemProficiencyScalars(context:RulesContext,item:Record<string,unknown>):Record<string,number|string|boolean>|null {
    const value=context.preparedItemProficiencies?.get(item);
    if(!value)return null;
    return {'prof.flat':value.flat,'prof.multiplier':value.multiplier,'prof.hasProficiency':value.hasProficiency,'prof.rounding':value.rounding,
        ...(value.dice===null?{}:{'prof.dice':value.dice}),...(value.term===null?{}:{'prof.term':value.term})};
}
