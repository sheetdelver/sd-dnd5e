import { isSdkError, SdkError } from '@sheet-delver/sdk';
import { error,json,type ModuleRouteTable } from '@sheet-delver/sdk/server';
import { record } from '../../rules/shared/source';
import { hitDieCommands } from '../commands/hit-die';
export const hitDieRoutes:ModuleRouteTable={ 'health/hit-die':async req=>{
    if(req.method!=='POST')return error('validation','POST required',405);
    try{
        const body=record(await req.json()),keys=body.action==='spend'?['action','actorId','classId','operationId']:['action','actorId','operationId'];
        if(!['spend','status'].includes(String(body.action))||Object.keys(body).length!==keys.length||keys.some(k=>typeof body[k]!=='string')||Object.keys(body).some(k=>!keys.includes(k)))throw new SdkError('validation','Exact hit-die choices required');
        return json({operation:body.action==='spend'?await hitDieCommands.spend(req,body.actorId as string,body.classId as string,body.operationId as string):await hitDieCommands.status(req,body.actorId as string,body.operationId as string)});
    }catch(cause){return isSdkError(cause)?error(cause.code,cause.message,cause.status):error('not_ready','Check hit-die status before trying another spend');}
}};
