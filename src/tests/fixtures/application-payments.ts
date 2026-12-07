import type {ModuleServerRequest} from '@sheet-delver/sdk/server';
import {record} from '../../rules/shared/source';
import {setProjectedValue} from '../../rules/effects/project';
export function applicationPayments(f:{req:ModuleServerRequest;actor:()=>Record<string,unknown>},itemId:string,activityId:string,cost='1'){
    let writes=0,lost=false;
    const item=(f.actor().items as Record<string,unknown>[]).find(row=>row._id===itemId)!;
    const data=record(item.system);data.uses={max:'2',spent:0};data.quantity=1;
    record(record(data.activities)[activityId]).consumption={spellSlot:false,targets:[{type:'itemUses',value:cost}]};
    const previous=f.req.runtime.documents.items;
    f.req.runtime.documents.items={...previous,update:async(parent,id,patch)=>{
        if(id!==itemId)return previous.update(parent,id,patch);
        writes++;for(const[path,value]of Object.entries(patch))setProjectedValue(item,path,value);
        if(lost)throw Error('Lost cost acknowledgement');return structuredClone(item);
    },delete:async(parent,id)=>{
        if(id!==itemId)return previous.delete(parent,id);
        writes++;f.actor().items=(f.actor().items as Record<string,unknown>[]).filter(row=>row._id!==id);
        if(lost)throw Error('Lost deletion acknowledgement');
    }};
    f.req.runtime.rolls={roll:async(formula:string)=>({formula,total:2})} as any;
    return {item,payments:()=>writes,loseCost:()=>{lost=true;}};
}
export const applicationUse={slot:'',castLevel:'',scaling:'',cause:'',weaponChoice:''};
