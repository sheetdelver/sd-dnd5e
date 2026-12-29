import {SdkError,isSdkError} from '@sheet-delver/sdk';
import {error,json,type ModuleRouteTable} from '@sheet-delver/sdk/server';
import {record} from '../../rules/shared/source';
import {activityEffectCommands,type EffectSelection} from '../commands/activity-effects';
export const activityEffectRoutes:ModuleRouteTable={'activity/effects':async req=>{
    if(req.method!=='POST')return error('validation','POST required',405);
    try{
        const body=record(await req.json()),fields:Record<string,string[]>={preview:['itemId','activityId','targetId','level'],apply:['operationId','itemId','activityId','targetId','level','profileId','token'],status:['operationId']};
        const extra=fields[String(body.action)],keys=['action','actorId',...(extra??[])];
        const hasUse=body.use!==undefined&&['preview','apply'].includes(String(body.action));
        if(hasUse)keys.push('use');
        const hasPaid=body.paidUse!==undefined&&['preview','apply'].includes(String(body.action));
        if(hasPaid)keys.push('paidUse');
        if(hasUse&&hasPaid)throw new SdkError('validation','Choose either a new use or an existing cast.');
        if(!extra||Object.keys(body).length!==keys.length||Object.keys(body).some(key=>!keys.includes(key))||keys.some(key=>key!=='use'&&typeof body[key]!=='string'))throw new SdkError('validation','Exact effect choices required');
        if(hasUse){const use=record(body.use),fields=['slot','castLevel','scaling','cause','weaponChoice'];if(Object.keys(use).length!==fields.length||Object.keys(use).some(key=>!fields.includes(key))||fields.some(key=>typeof use[key]!=='string'||String(use[key]).length>128))throw new SdkError('validation','Exact resource choices required');}
        const selection={...(hasPaid?{paidUse:body.paidUse}:{}),...(hasUse?{use:body.use}:{}),itemId:body.itemId,activityId:body.activityId,targetId:body.targetId,level:body.level} as EffectSelection;
        if(body.action==='preview')return json({preview:await activityEffectCommands.preview(req,body.actorId as string,selection)});
        return json({operation:body.action==='apply'?await activityEffectCommands.apply(req,body.actorId as string,body.operationId as string,selection,body.profileId as string,body.token as string):await activityEffectCommands.status(req,body.actorId as string,body.operationId as string)});
    }catch(cause){return isSdkError(cause)?error(cause.code,cause.message,cause.status):error('not_ready','Check effect operation status before trying again');}
}};
