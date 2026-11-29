import type {DocumentChanges} from './changes';
import {itemName,record,text} from './source';

const TYPES=new Set(['weapon','equipment','consumable','tool','loot','container']);
export interface InventoryChoice {id:string;label:string;container:string;destinations:{id:string;label:string}[]}
export interface InventoryMovePlan extends DocumentChanges<string|null> {label:string;destination:string;issues:string[]}
const owned=(actor:unknown)=>Array.isArray(record(actor).items)?(record(actor).items as unknown[]).map(record):[];
/** Owned containment only. A destination cannot be this item or any descendant.
 * Capacity is advisory in native ContainerData.computeCapacity, not a write limit.
 */
export function inventoryChoices(actor:unknown):InventoryChoice[]{
    const items=owned(actor),byId=new Map(items.map(item=>[text(item._id),item]));
    if(byId.size!==items.length)return [];
    const accessible=(item:Record<string,unknown>,forbidden?:string)=>{
        const visited=new Set<string>();let cursor:Record<string,unknown>|undefined=item;
        while(cursor){
            const id=text(cursor._id);if(!id||id===forbidden||visited.has(id)||visited.size>=128||record(cursor.system).identified===false)return false;
            visited.add(id);const parent=text(record(cursor.system).container);
            if(!parent)return true;
            cursor=byId.get(parent);if(cursor?.type!=='container')return false;
        }
        return false;
    };
    return items.filter(item=>TYPES.has(String(item.type))&&text(item._id)&&accessible(item)).map(item=>{
        const id=String(item._id);
        return {id,label:itemName(item),container:text(record(item.system).container)??'',destinations:[{id:'',label:'Carried directly'},
            ...items.filter(other=>other.type==='container'&&accessible(other,id)).map(other=>({id:String(other._id),label:itemName(other)}))]};
    });
}
export function planInventoryMove(actor:unknown,itemId:string,destination:string):InventoryMovePlan{
    const result:InventoryMovePlan={label:'Item',destination:'Carried directly',changes:[],issues:[]};
    const choice=inventoryChoices(actor).find(item=>item.id===itemId),target=choice?.destinations.find(item=>item.id===destination);
    if(!choice||!target){result.issues.push('Choose an owned physical item and an available container; an item cannot contain itself or its ancestors.');return result;}
    result.label=choice.label;result.destination=target.label;
    if(choice.container!==destination)result.changes.push({itemId,path:'system.container',before:record(owned(actor).find(item=>item._id===itemId)?.system).container??null,after:destination||null,label:'Container'});
    return result;
}
