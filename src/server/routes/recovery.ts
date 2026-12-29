import { isSdkError, SdkError } from '@sheet-delver/sdk';
import { error, json, type ModuleRouteTable } from '@sheet-delver/sdk/server';
import { record } from '../../rules/shared/source';
import { recoveryCommands } from '../commands/recovery';

export const recoveryRoutes: ModuleRouteTable = {
    'recovery': async req => {
        if (req.method !== 'POST') return error('validation', 'POST required', 405);
        try {
            const body = record(await req.json()), action = body.action;
            const preparing = action === 'preview' || action === 'review';
            const keys = preparing ? ['action', 'actorId', 'type', 'newDay',...(Object.hasOwn(body,'options')?['options']:[])] : ['action', 'actorId', 'operationId'];
            if (Object.keys(body).length !== keys.length || Object.keys(body).some(key => !keys.includes(key)) || typeof body.actorId !== 'string'
                || !['preview', 'review', 'execute', 'status'].includes(String(action)) || !preparing && typeof body.operationId !== 'string') throw new SdkError('validation', 'Exact rest choices and identities required');
            const operation = action === 'preview' ? await recoveryCommands.preview(req, body.actorId, body.type as 'short' | 'long', body.newDay as boolean, body.options)
                : action === 'review' ? await recoveryCommands.review(req, body.actorId, body.type as 'short' | 'long', body.newDay as boolean, body.options)
                : action === 'execute' ? await recoveryCommands.execute(req, body.actorId, body.operationId as string)
                    : await recoveryCommands.status(req, body.actorId, body.operationId as string);
            return json({ operation });
        } catch (cause) { return isSdkError(cause) ? error(cause.code, cause.message, cause.status) : error('not_ready', 'Rest status is unavailable; inspect the previous operation before trying again'); }
    },
};
