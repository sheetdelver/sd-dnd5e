import {isSdkError,SdkError} from '@sheet-delver/sdk';
import {error,json,type ModuleRouteTable} from '@sheet-delver/sdk/server';
import {record} from '../../rules/shared/source';
import {formCommands} from '../commands/forms';
export const formRoutes:ModuleRouteTable={forms:async req=>{
    if(req.method!=='POST')return error('validation','POST required',405);
    try{
        const body=record(await req.json()),keys=body.action==='status'?['action','actorId','operationId']:['action','actorId','operationId','itemId','activityId','profileId'];
        if(!['apply','status'].includes(String(body.action))||Object.keys(body).length!==keys.length||Object.keys(body).some(key=>!keys.includes(key))||keys.some(key=>typeof body[key]!=='string'))throw new SdkError('validation','Exact form choices required');
        return json({operation:body.action==='status'?await formCommands.status(req,body.actorId as string,body.operationId as string):await formCommands.apply(req,body.actorId as string,body.operationId as string,body.itemId as string,body.activityId as string,body.profileId as string)});
    }catch(cause){return isSdkError(cause)?error(cause.code,cause.message,cause.status):error('not_ready','Check form operation status before trying again');}
}};
