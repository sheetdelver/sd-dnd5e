import type {DocumentChanges} from './changes';
import {itemName,record,text} from './source';

export const INVENTORY_TYPES=new Set(['weapon','equipment','consumable','tool','loot','container']);
export interface InventoryChoice {id:string;label:string;container:string;quantity:number;destinations:{id:string;label:string}[]}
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
    return items.filter(item=>INVENTORY_TYPES.has(String(item.type))&&text(item._id)&&accessible(item)).map(item=>{
        const id=String(item._id);
        return {id,label:itemName(item),container:text(record(item.system).container)??'',quantity:typeof record(item.system).quantity==='number'?Number(record(item.system).quantity):1,destinations:[{id:'',label:'Carried directly'},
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

export interface InventoryDetails {name:string;quantity:number}
const count=(value:unknown):value is number=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=1&&value<=1e6;
export function inventoryDetailIssue(details:InventoryDetails):string|null {
    return !details||typeof details.name!=='string'||!details.name.trim()||details.name.length>200||/[\u0000-\u001f]/.test(details.name)||!count(details.quantity)
        ? 'Enter a name and a whole quantity between 1 and 1,000,000.' : null;
}
/** A server-resolved source copy, never an arbitrary browser-provided Item. */
export function inventoryCopy(source:unknown,quantity:number,uuid?:string):Record<string,unknown> {
    const item=record(source),system=record(item.system);
    if(!INVENTORY_TYPES.has(String(item.type))||system.identified===false||!count(quantity))throw Error('Choose an identified physical item and a valid quantity.');
    if(item.type==='container'&&quantity!==1)throw Error('Containers are individual items; choose quantity 1.');
    if(Array.isArray(system.advancement)&&system.advancement.length||Object.keys(record(system.advancement)).length)throw Error('Items with advancement choices require their advancement workflow.');
    for(const document of [item,...(Array.isArray(item.effects)?item.effects:[]).map(record)]){
        const flags=record(record(document.flags).dnd5e);
        if(flags.dependentOn||flags.dependents!==undefined&&(!Array.isArray(flags.dependents)||flags.dependents.length))throw Error('Items linked to dependent documents need their native transfer workflow.');
    }
    const copy:Record<string,unknown>={name:itemName(item),type:item.type,img:item.img??'icons/svg/item-bag.svg',system:structuredClone(system),effects:structuredClone(Array.isArray(item.effects)?item.effects:[]),flags:structuredClone(record(item.flags))};
    const data=record(copy.system);data.container=null;data.quantity=quantity;
    if(Object.hasOwn(data,'equipped'))data.equipped=false;
    if(Object.hasOwn(data,'attuned'))data.attuned=false;
    const flags=record(record(copy.flags).dnd5e);delete flags.advancementOrigin;delete flags.advancementRoot;delete flags.sourceId;
    if(uuid)copy._stats={compendiumSource:uuid};
    return copy;
}
export interface InventoryTransferEntry {id:string;parent:string|null;remaining:number;copy:Record<string,unknown>}
/** Parent-first copies, with source identities retained only for remapping.
 * All contents are qualified before any write. Two journal steps per entry. */
export function planInventoryTransfer(actor:unknown,itemId:string,quantity:number):{label:string;entries:InventoryTransferEntry[]} {
    const items=owned(actor),choices=inventoryChoices(actor),choice=choices.find(row=>row.id===itemId);
    if(!choice||!count(quantity)||quantity>choice.quantity)throw Error('Choose an owned item and an available whole quantity.');
    const entries:InventoryTransferEntry[]=[],visited=new Set<string>();
    const visit=(id:string,amount:number,parent:string|null,depth=0)=>{
        if(depth>5)throw Error('Container contents exceed the native five-level nesting limit.');
        if(visited.has(id)||entries.length>=32)throw Error('Transfer at most 32 items together in a valid container hierarchy.');
        visited.add(id);
        const source=items.find(item=>item._id===id),row=choices.find(row=>row.id===id);
        if(!source||!row||!count(row.quantity))throw Error('Every contained item must be identified and available before transfer.');
        if(source.type==='container'&&row.quantity!==1)throw Error('Containers must have quantity 1 before transfer.');
        const copy=inventoryCopy(source,amount,text(record(source._stats).compendiumSource)??undefined);
        entries.push({id,parent,remaining:row.quantity-amount,copy});
        for(const child of items.filter(item=>record(item.system).container===id)){
            if(source.type!=='container')throw Error('Only a container can hold transferred contents.');
            visit(String(child._id),Number(record(child.system).quantity??1),id,depth+1);
        }
    };
    visit(itemId,quantity,null);
    return {label:choice.label,entries};
}
export function planInventoryEdit(actor:unknown,itemId:string,details:InventoryDetails):DocumentChanges<string|number>{
    const issue=inventoryDetailIssue(details);if(issue)throw Error(issue);
    if(!inventoryChoices(actor).some(item=>item.id===itemId))throw Error('Choose an available owned inventory item.');
    const source=owned(actor).find(item=>item._id===itemId)!;
    if(source.type==='container'&&details.quantity!==1)throw Error('Containers are individual items; choose quantity 1.');
    return {changes:[{itemId,path:'name',before:source.name??null,after:details.name.trim(),label:'Name'},
        {itemId,path:'system.quantity',before:record(source.system).quantity??null,after:details.quantity,label:'Quantity'}].filter(row=>row.before!==row.after)};
}
/** Move direct children to the removed container's parent; never delete contents. */
export function planInventoryRemove(actor:unknown,itemId:string):DocumentChanges<string|null>{
    const choices=inventoryChoices(actor),choice=choices.find(item=>item.id===itemId);
    if(!choice)throw Error('Choose an available owned inventory item.');
    const children=owned(actor).filter(item=>record(item.system).container===itemId);
    if(children.some(item=>!choices.some(choice=>choice.id===item._id)))throw Error('Move or reveal unavailable container contents before removing this container.');
    return {changes:children.map(item=>({itemId:String(item._id),path:'system.container',before:itemId,after:choice.container||null,label:'Keep contained item'})),deletions:[{itemId,label:choice.label}]};
}
