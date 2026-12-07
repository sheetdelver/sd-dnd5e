import {applicationUse} from './application-use';
import {isSdkError, SdkError} from '@sheet-delver/sdk';
import {error, json, type ModuleRouteTable} from '@sheet-delver/sdk/server';
import {record} from '../../rules/shared/source';
import {enchantmentCommands} from '../commands/enchantment';
export const enchantmentRoutes: ModuleRouteTable = {enchantment: async req => {
    if (req.method !== 'POST') return error('validation', 'POST required', 405);
    try {
        const body = record(await req.json()),use=applicationUse(body.use), keys = body.action === 'status' ? ['action', 'actorId', 'operationId']
            :body.action==='preview'?['action','actorId','itemId','activityId','level',...(use?['use']:[])]
            : ['action', 'actorId', 'operationId', 'itemId', 'activityId', 'targetId', 'profileId',...(use?['use','useToken']:[]),...(['level','sourceToken'].filter(key=>body.action==='apply'&&Object.hasOwn(body,key)))];
        if (!['apply', 'remove', 'status','preview'].includes(String(body.action)) || Object.keys(body).length !== keys.length || Object.keys(body).some(key => !keys.includes(key))
            || keys.some(key => key!=='use'&&typeof body[key] !== 'string')||use&&!['preview','apply'].includes(String(body.action))) throw new SdkError('validation', 'Exact enchantment choices required');
        if(body.action==='preview')return json({choice:await enchantmentCommands.preview(req,body.actorId as string,body.itemId as string,body.activityId as string,body.level as string,use)});
        return json({operation: body.action === 'status' ? await enchantmentCommands.status(req, body.actorId as string, body.operationId as string)
            : await enchantmentCommands.apply(req, body.actorId as string, body.operationId as string, body.itemId as string, body.activityId as string, body.targetId as string, body.profileId as string, body.action as 'apply' | 'remove',typeof body.level==='string'?body.level:'',typeof body.sourceToken==='string'?body.sourceToken:'',use,typeof body.useToken==='string'?body.useToken:'')});
    } catch (cause) {return isSdkError(cause) ? error(cause.code, cause.message, cause.status) : error('not_ready', 'Check enchantment operation status before trying again');}
}};
