import { itemTable } from '../shared';
import type {RulesContext} from '../../shared/context';
import type {RuleCell} from '../../model';
import {record,text} from '../../shared/source';

/** Native WeaponData.masteryOptions. These describe on-hit choices; target effects stay manual. */
export function weaponMasteryCells(context:RulesContext,item:Record<string,unknown>):RuleCell[]{
    if(item.type!=='weapon')return [];
    const data=record(item.system),mastery=text(data.mastery);
    if(!mastery)return [];
    const source=record(record(record(record(context.actor.system).traits).weaponProf).mastery);
    const finalValue=context.finalTraits?.['system.traits.weaponProf.mastery.value'];
    const finalBonus=context.finalTraits?.['system.traits.weaponProf.mastery.bonus'];
    const trained=finalValue?finalValue.value:source.value??[],bonus=finalBonus?finalBonus.value:source.bonus??[];
    const valid=(v:unknown):v is string[]=>Array.isArray(v)&&v.every(s=>typeof s==='string');
    if(finalValue?.reason||finalBonus?.reason||!valid(trained)||!valid(bonus))return [{id:'mastery',label:'Weapon mastery',value:null,state:'pending',note:'Mastery training or bonus choices need interpretation.'}];
    const eligible=trained.includes(String(record(data.type).baseItem));
    const values=eligible?[...new Set([mastery,...bonus])]:[mastery];
    return [{id:'mastery',label:eligible?'Weapon mastery choices':'Weapon mastery (not trained)',state:'calculated',
        value:values.map(value=>value.charAt(0).toUpperCase()+value.slice(1)).join(', '),
        note:eligible?'Choose a mastery when resolving this weapon’s hit. Apply its target consequences manually.':'This character has not recorded mastery training for this weapon type.'}];
}
export default itemTable('weapon', 'Weapons');
