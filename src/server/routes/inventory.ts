import {inventoryTransferCommands} from '../commands/inventory-transfer';
import {isSdkError,SdkError} from '@sheet-delver/sdk';
import {error,json,type ModuleRouteTable} from '@sheet-delver/sdk/server';
import {record} from '../../rules/shared/source';
import {inventoryCommands} from '../commands/inventory';
import {inventoryItemCommands,type InventoryItemInput} from '../commands/inventory-items';
export const inventoryRoutes:ModuleRouteTable={
'inventory/recipients':async req=>{
    if(req.method!=='GET')return error('validation','GET required',405);
    try{const actors=await req.runtime.documents.list('Actor',{filter:{type:'character'},pageSize:100},{minOwnership:'owner'});return json({actors:actors.rows.map(row=>({id:row._id,name:row.name}))});}
    catch(cause){return isSdkError(cause)?error(cause.code,cause.message,cause.status):error('not_ready','Available characters could not be loaded');}
},
'inventory/transfer':async req=>{
    if(req.method!=='POST')return error('validation','POST required',405);
    try{
        const body=record(await req.json()),keys=body.action==='transfer'?['action','actorId','operationId','itemId','recipientId','quantity']:['action','actorId','operationId'];
        if(!['transfer','status'].includes(String(body.action))||Object.keys(body).length!==keys.length||Object.keys(body).some(key=>!keys.includes(key))||keys.some(key=>typeof body[key]!== (key==='quantity'?'number':'string')))throw new SdkError('validation','Exact transfer choices required');
        return json({operation:body.action==='status'?await inventoryTransferCommands.status(req,body.actorId as string,body.operationId as string):await inventoryTransferCommands.transfer(req,body.actorId as string,body.operationId as string,body.itemId as string,body.recipientId as string,body.quantity as number)});
    }catch(cause){return isSdkError(cause)?error(cause.code,cause.message,cause.status):error('not_ready','Check transfer status and both inventories before trying again');}
},
'inventory/items':async req=>{
    if(req.method!=='POST')return error('validation','POST required',405);
    try {
        const body=record(await req.json()),extra:Record<string,string[]>={status:[],add:['uuid','quantity'],create:['name','quantity'],edit:['itemId','name','quantity'],remove:['itemId']};
        const fields=extra[String(body.action)],keys=['action','actorId','operationId',...(fields??[])];
        if(!fields||Object.keys(body).length!==keys.length||Object.keys(body).some(key=>!keys.includes(key))||keys.some(key=>typeof body[key]!== (key==='quantity'?'number':'string')))throw new SdkError('validation','Exact inventory item choices required');
        return json({operation:body.action==='status'?await inventoryItemCommands.status(req,body.actorId as string,body.operationId as string):await inventoryItemCommands.apply(req,body.actorId as string,body.operationId as string,body as unknown as InventoryItemInput)});
    }catch(cause){return isSdkError(cause)?error(cause.code,cause.message,cause.status):error('not_ready','Check inventory operation status before trying again');}
},'inventory/move':async req=>{
    if(req.method!=='POST')return error('validation','POST required',405);
    try{
        const body=record(await req.json()),keys=body.action==='move'?['action','actorId','operationId','itemId','destination']:['action','actorId','operationId'];
        if(!['move','status'].includes(String(body.action))||Object.keys(body).length!==keys.length||Object.keys(body).some(key=>!keys.includes(key))||keys.some(key=>typeof body[key]!=='string'))throw new SdkError('validation','Exact inventory choices required');
        return json({operation:body.action==='move'?await inventoryCommands.move(req,body.actorId as string,body.operationId as string,body.itemId as string,body.destination as string):await inventoryCommands.status(req,body.actorId as string,body.operationId as string)});
    }catch(cause){return isSdkError(cause)?error(cause.code,cause.message,cause.status):error('not_ready','Check inventory operation status before moving again');}
}};
