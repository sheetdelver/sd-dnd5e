import {isSdkError,SdkError} from '@sheet-delver/sdk';
import {error,json,type ModuleRouteTable} from '@sheet-delver/sdk/server';
import {record} from '../../rules/shared/source';
import {inventoryCommands} from '../commands/inventory';
export const inventoryRoutes:ModuleRouteTable={'inventory/move':async req=>{
    if(req.method!=='POST')return error('validation','POST required',405);
    try{
        const body=record(await req.json()),keys=body.action==='move'?['action','actorId','operationId','itemId','destination']:['action','actorId','operationId'];
        if(!['move','status'].includes(String(body.action))||Object.keys(body).length!==keys.length||Object.keys(body).some(key=>!keys.includes(key))||keys.some(key=>typeof body[key]!=='string'))throw new SdkError('validation','Exact inventory choices required');
        return json({operation:body.action==='move'?await inventoryCommands.move(req,body.actorId as string,body.operationId as string,body.itemId as string,body.destination as string):await inventoryCommands.status(req,body.actorId as string,body.operationId as string)});
    }catch(cause){return isSdkError(cause)?error(cause.code,cause.message,cause.status):error('not_ready','Check inventory operation status before moving again');}
}};
