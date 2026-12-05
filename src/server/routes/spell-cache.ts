import {isSdkError, SdkError} from '@sheet-delver/sdk';
import {error, json, type ModuleRouteTable} from '@sheet-delver/sdk/server';
import {record} from '../../rules/shared/source';
import {spellCacheCommands} from '../commands/spell-cache';
export const spellCacheRoutes: ModuleRouteTable = {'spell-cache': async req => {
    if (req.method !== 'POST') return error('validation', 'POST required', 405);
    try {
        const body = record(await req.json()), keys = ['load', 'refresh', 'replace'].includes(String(body.action)) ? ['action', 'actorId', 'operationId', 'itemId', 'activityId'] : ['action', 'actorId', 'operationId'];
        if (!['load', 'refresh', 'replace', 'status'].includes(String(body.action)) || Object.keys(body).length !== keys.length || Object.keys(body).some(key => !keys.includes(key)) || keys.some(key => typeof body[key] !== 'string')) throw new SdkError('validation', 'Exact linked spell choices required');
        return json({operation: body.action === 'status' ? await spellCacheCommands.status(req, body.actorId as string, body.operationId as string)
            : await spellCacheCommands.load(req, body.actorId as string, body.operationId as string, body.itemId as string, body.activityId as string, body.action as 'load' | 'refresh' | 'replace')});
    } catch (cause) {return isSdkError(cause) ? error(cause.code, cause.message, cause.status) : error('not_ready', 'Check linked spell operation status before trying again');}
}};
