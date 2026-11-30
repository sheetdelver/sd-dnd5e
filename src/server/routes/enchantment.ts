import {isSdkError, SdkError} from '@sheet-delver/sdk';
import {error, json, type ModuleRouteTable} from '@sheet-delver/sdk/server';
import {record} from '../../rules/shared/source';
import {enchantmentCommands} from '../commands/enchantment';
export const enchantmentRoutes: ModuleRouteTable = {enchantment: async req => {
    if (req.method !== 'POST') return error('validation', 'POST required', 405);
    try {
        const body = record(await req.json()), keys = body.action === 'status' ? ['action', 'actorId', 'operationId'] : ['action', 'actorId', 'operationId', 'itemId', 'activityId', 'targetId', 'profileId'];
        if (!['apply', 'remove', 'status'].includes(String(body.action)) || Object.keys(body).length !== keys.length || Object.keys(body).some(key => !keys.includes(key))
            || keys.some(key => typeof body[key] !== 'string')) throw new SdkError('validation', 'Exact enchantment choices required');
        return json({operation: body.action === 'status' ? await enchantmentCommands.status(req, body.actorId as string, body.operationId as string)
            : await enchantmentCommands.apply(req, body.actorId as string, body.operationId as string, body.itemId as string, body.activityId as string, body.targetId as string, body.profileId as string, body.action as 'apply' | 'remove')});
    } catch (cause) {return isSdkError(cause) ? error(cause.code, cause.message, cause.status) : error('not_ready', 'Check enchantment operation status before trying again');}
}};
