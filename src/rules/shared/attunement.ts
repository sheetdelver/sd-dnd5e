import {record} from './source';

// Native6.1.2 EquippableItemTemplate consumers and validProperties. Loot and
// features can be magical but do not have the equippable/counting mixin.
const EQUIPPABLE=new Set(['weapon','equipment','consumable','container','tool']);
/** Private post-enchantment item preparation, before initial actor effects.
 * Ignore persisted counter caches, count documents rather than stack quantity,
 * and retain uncertainty when an item's effective fields cannot be established. */
export function prepareAttunement(actor:Record<string,unknown>,itemIssues:Record<string,string[]>):void{
    let count:number|null=0;
    for(const item of (Array.isArray(actor.items)?actor.items:[]).map(record)){
        if(!EQUIPPABLE.has(String(item.type)))continue;
        const data=record(item.system);
        if(data.identified===false||itemIssues[String(item._id)]?.length
            ||data.properties!==undefined&&!Array.isArray(data.properties)
            ||data.attuned!==undefined&&typeof data.attuned!=='boolean'
            ||data.attunement!==undefined&&typeof data.attunement!=='string'){
            count=null;continue;
        }
        if(!Array.isArray(data.properties)||!data.properties.includes('mgc'))data.attunement='';
        if(!data.attunement)data.attuned=false;
        if(data.attuned===true&&count!==null)count++;
    }
    actor.system={...record(actor.system),attributes:{...record(record(actor.system).attributes),
        attunement:{...record(record(record(actor.system).attributes).attunement),value:count}}};
}
export function canAttune(item:Record<string,unknown>):boolean{
    const data=record(item.system);
    return EQUIPPABLE.has(String(item.type))&&Array.isArray(data.properties)&&data.properties.includes('mgc')
        &&typeof data.attunement==='string'&&data.attunement.length>0;
}
