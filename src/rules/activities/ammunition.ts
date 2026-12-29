import type { RulesContext } from '../shared/context';
import { itemName,number,record,text } from '../shared/source';
import { deterministicFormula606 as formula } from '../../logic/preparation/deterministic-formula';
import { prepareDamageSource606 } from '../../logic/preparation/damage-source';
/** Native6.1.2 WeaponData.ammunitionOptions, exact owned inventory only. */
export function ammunitionOptions(context:RulesContext,item:Record<string,unknown>){
    const data=record(item.system),kind=text(record(data.ammunition).type);
    if(item.type!=='weapon'||!Array.isArray(data.properties)||!data.properties.includes('amm'))return [];
    return context.owned.filter(ammo=>{const d=record(ammo.system),t=record(d.type);return ammo.type==='consumable'&&t.value==='ammo'&&(!kind||t.subtype===kind)&&d.identified!==false&&(number(d.quantity)??0)>0&&text(ammo._id);})
        .map(ammunition=>({ammunition,label:`${itemName(ammunition)} (${record(ammunition.system).quantity})`}));
}
export function ammunitionMagic(context:RulesContext,ammo:Record<string,unknown>|undefined,bindings:Record<string,number>):number|null {
    if(!ammo)return 0;
    if(context.itemIssues?.[String(ammo._id)]?.length)return null;
    const data=record(ammo.system),properties=Array.isArray(data.properties)?data.properties:[];
    return properties.includes('mgc')&&(data.attunement!=='required'||data.attuned===true)&&!context.conditions?.statuses.has('antimagic')?formula(data.magicalBonus??'',bindings):0;
}
export function ammunitionDamage(context:RulesContext,ammo:Record<string,unknown>|undefined){
    if(!ammo)return prepareDamageSource606(undefined);
    return prepareDamageSource606(record(record(ammo.system).damage).base,context.itemIssues?.[String(ammo._id)]?.join(' '));
}
