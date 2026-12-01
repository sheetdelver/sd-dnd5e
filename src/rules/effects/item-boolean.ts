import {record} from '../shared/source';
import {itemActivityControl} from './item-activity';
const equippable=new Set(['weapon','equipment','consumable','tool','container']);
const identifiable=new Set([...equippable,'loot']);
/** Native item-template BooleanField defaults. Return undefined for a different
 * item schema, never create arbitrary Boolean leaves from an effect key. */
export function itemBooleanDefault(item:Record<string,unknown>,key:string):boolean|undefined{
    const type=String(item.type);
    if(itemActivityControl(item,key)==='boolean')return key.endsWith('.spellSlot');
    if(identifiable.has(type)&&key==='system.identified')return true;
    if(equippable.has(type)&&['system.equipped','system.attuned'].includes(key))return false;
    if(type==='consumable'&&['system.uses.autoDestroy','system.damage.replace'].includes(key))return false;
    if(type==='spell'&&key==='system.materials.consumed')return false;
    const match=/^system\.activities\.([a-zA-Z0-9_-]+)\.attack\.flat$/.exec(key);
    if(match&&record(record(record(item.system).activities)[match[1]]).type==='attack')return false;
    return undefined;
}
