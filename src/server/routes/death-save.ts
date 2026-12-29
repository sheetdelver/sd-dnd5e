import {isSdkError,SdkError} from '@sheet-delver/sdk';
import {error,json,type ModuleRouteTable} from '@sheet-delver/sdk/server';
import {record} from '../../rules/shared/source';
import {deathSaveCommands} from '../commands/death-save';
export const deathSaveRoutes:ModuleRouteTable={'health/death-save':async req=>{
    if(req.method!=='POST')return error('validation','POST required',405);
    try{
        const body=record(await req.json()),keys=body.action==='roll'?['action','actorId','operationId','options']:['action','actorId','operationId'];
        if(!['roll','status'].includes(String(body.action))||Object.keys(body).length!==keys.length||Object.keys(body).some(key=>!keys.includes(key))||typeof body.actorId!=='string'||typeof body.operationId!=='string'||body.action==='roll'&&(!body.options||typeof body.options!=='object'||Array.isArray(body.options)))throw new SdkError('validation','Exact death save choices required');
        return json({operation:body.action==='roll'?await deathSaveCommands.roll(req,body.actorId,body.operationId,record(body.options)):await deathSaveCommands.status(req,body.actorId,body.operationId)});
    }catch(cause){return isSdkError(cause)?error(cause.code,cause.message,cause.status):error('not_ready','Check death save status before rolling again');}
}};
