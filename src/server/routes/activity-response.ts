import {SdkError,isSdkError} from '@sheet-delver/sdk';
import {error,json,type ModuleRouteTable} from '@sheet-delver/sdk/server';
import {record} from '../../rules/shared/source';
import {activityResponseCommands,type ResponseSelection} from '../commands/activity-response';

export const activityResponseRoutes:ModuleRouteTable={'activity/response':async req=>{
    if(req.method!=='POST')return error('validation','POST required',405);
    try{
        const body=record(await req.json()),fields:Record<string,string[]>={preview:['itemId','activityId','targetId'],roll:['operationId','itemId','activityId','targetId','token','key','options'],status:['operationId']};
        const extra=fields[String(body.action)],keys=['action','actorId',...(extra??[]),...(body.action!=='status'&&Object.hasOwn(body,'level')?['level']:[])];
        if(!extra||Object.keys(body).length!==keys.length||Object.keys(body).some(key=>!keys.includes(key))||keys.some(key=>key==='options'?body[key]===null||typeof body[key]!=='object'||Array.isArray(body[key]):typeof body[key]!=='string'))throw new SdkError('validation','Exact response choices required');
        const selection={itemId:body.itemId,activityId:body.activityId,targetId:body.targetId,level:body.level??''} as ResponseSelection;
        if(body.action==='preview'){
            const {label,rolls,token,levels,selectedLevel}=await activityResponseCommands.preview(req,body.actorId as string,selection);
            return json({preview:{label,rolls,token,levels,selectedLevel}});
        }
        return json({operation:body.action==='roll'?await activityResponseCommands.roll(req,body.actorId as string,body.operationId as string,selection,body.token as string,body.key as string,record(body.options)):await activityResponseCommands.status(req,body.actorId as string,body.operationId as string)});
    }catch(cause){return isSdkError(cause)?error(cause.code,cause.message,cause.status):error('not_ready','Check response status before rolling again');}
}};
