import type {RulesContext} from './context';
import {record} from './source';

export function selectedSpecies(actor:Record<string,unknown>):{state:'available';item:Record<string,unknown>}|{state:'none'|'unavailable'}{
    const system=record(actor.system),details=record(system.details);
    if([actor.system,system.details].some(malformed))return {state:'unavailable'};
    const id=details.race;
    if(id==null||id==='')return {state:'none'};
    const matches=(Array.isArray(actor.items)?actor.items:[]).map(record).filter(item=>item._id===id);
    return typeof id==='string'&&matches.length===1&&matches[0].type==='race'&&!malformed(matches[0].system)&&record(matches[0].system).identified!==false
        ?{state:'available',item:matches[0]}:{state:'unavailable'};
}
const malformed=(value:unknown)=>value!==undefined&&(value===null||typeof value!=='object'||Array.isArray(value));
const unknown=()=>({unavailableSpeciesAttribute:true});
const movementTypes=['walk','burrow','climb','fly','swim'];
const senseTypes=['darkvision','blindsight','tremorsense','truesight'];

/** Native CharacterData.prepareEmbeddedData -> AttributesFields.prepareRace,
 * before initial Actor effects. No singleton/name fallback or unit conversion.
 * A broken selected link makes only inherited values unavailable. */
export function speciesAttributeSources(actor:Record<string,unknown>,distanceUnit?:string){
    const attributes=record(record(actor.system).attributes),selected=selectedSpecies(actor);
    const racial=selected.state==='available'?record(selected.item.system):{};
    const build=(key:'movement'|'senses')=>{
        const source=record(attributes[key]),species=record(racial[key]),valuesKey=key==='movement'?'speeds':'ranges';
        const invalidActor=[actor.system,record(actor.system).attributes,attributes[key]].some(malformed);
        const invalidSpecies=selected.state==='unavailable'||malformed(racial[key]);
        const own=record(source[valuesKey]),inherited=record(species[valuesKey]);
        const values=Object.fromEntries((key==='movement'?movementTypes:senseTypes).map(id=>{
            if(invalidActor||malformed(source[valuesKey]))return [id,unknown()];
            const value=own[id],fallback=key==='movement'?!value:value==null;
            return [id,!fallback?value:invalidSpecies||malformed(species[valuesKey])?unknown():inherited[id]||(key==='movement'?value??'':0)];
        }));
        const units=invalidActor?unknown():source.units??(invalidSpecies?unknown():species.units??distanceUnit);
        const result:Record<string,unknown>={...source,[valuesKey]:values,units};
        if(key==='movement')result.hover=invalidActor?unknown():source.hover===true?true:invalidSpecies||source.hover!=null&&typeof source.hover!=='boolean'||species.hover!=null&&typeof species.hover!=='boolean'?unknown():species.hover===true;
        else result.special=invalidActor||invalidSpecies||[source.special,species.special].some(value=>value!=null&&typeof value!=='string')?unknown():[source.special,species.special].filter(Boolean).join(';');
        return result;
    };
    return {movement:build('movement'),senses:build('senses')};
}
export function prepareSpeciesAttributes(actor:Record<string,unknown>,distanceUnit?:string){
    const system=record(actor.system),attributes=record(system.attributes);
    if([actor.system,system.attributes,attributes.movement,attributes.senses].some(malformed))return false;
    actor.system={...system,attributes:{...attributes,...speciesAttributeSources(actor,distanceUnit)}};
    return true;
}
export function speciesAttributes(context:RulesContext,key:'movement'|'senses'){
    return context.speciesAttributesPrepared?record(record(record(context.actor.system).attributes)[key]):speciesAttributeSources(context.actor,context.options.distanceUnit)[key];
}
