import {isSdkError,SdkError} from '@sheet-delver/sdk';
import {error,json,type ModuleRouteTable} from '@sheet-delver/sdk/server';
import {record} from '../../rules/shared/source';
import type {DamageInput} from '../../rules/shared/damage';
import {damageCommands} from '../commands/damage';
export const damageRoutes:ModuleRouteTable={'health/apply':async req=>{
    if(req.method!=='POST')return error('validation','POST required',405);
    try{
        const body=record(await req.json()),keys=body.action==='apply'?['action','actorId','operationId','rows','multiplier']:['action','actorId','operationId'];
        if(!['apply','status'].includes(String(body.action))||Object.keys(body).length!==keys.length||Object.keys(body).some(key=>!keys.includes(key))||typeof body.actorId!=='string'||typeof body.operationId!=='string'||body.action==='apply'&&(!Array.isArray(body.rows)||typeof body.multiplier!=='number'))throw new SdkError('validation','Exact damage/healing choices required');
        return json({operation:body.action==='apply'?await damageCommands.apply(req,body.actorId,body.operationId,body.rows as DamageInput[],body.multiplier as number):await damageCommands.status(req,body.actorId,body.operationId)});
    }catch(cause){return isSdkError(cause)?error(cause.code,cause.message,cause.status):error('not_ready','Check health operation status before applying again');}
}};
