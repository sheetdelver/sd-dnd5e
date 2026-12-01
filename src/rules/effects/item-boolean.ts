import {itemActivityControl,itemActivityRollField} from './item-activity';
const equippable=new Set(['weapon','equipment','consumable','tool','container']);
const identifiable=new Set([...equippable,'loot']);
/** Native item-template BooleanField defaults. Return undefined for a different
 * item schema, never create arbitrary Boolean leaves from an effect key. */
export function itemBooleanDefault(item:Record<string,unknown>,key:string):boolean|undefined{
    const type=String(item.type),activity=itemActivityRollField(item,key);
    if(activity?.kind==='boolean')return activity.initial as boolean;
    if(itemActivityControl(item,key)==='boolean')return key.endsWith('.spellSlot');
    if(identifiable.has(type)&&key==='system.identified')return true;
    if(equippable.has(type)&&['system.equipped','system.attuned'].includes(key))return false;
    if(type==='consumable'&&['system.uses.autoDestroy','system.damage.replace'].includes(key))return false;
    if(type==='spell'&&key==='system.materials.consumed')return false;
    return undefined;
}
