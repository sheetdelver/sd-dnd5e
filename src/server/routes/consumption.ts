import { isSdkError, SdkError } from '@sheet-delver/sdk';
import { error, json, type ModuleRouteTable } from '@sheet-delver/sdk/server';
import { record } from '../../rules/shared/source';
import {useFollowThroughCommands} from '../commands/use-follow-through';
import { consumptionCommands } from '../commands/consumption';
export const consumptionRoutes: ModuleRouteTable = {
    consumption: async req => {
        if (req.method !== 'POST') return error('validation', 'POST required', 405);
        try {
            const body = record(await req.json()), action = body.action;
            if(action==='roll-follow-through'){
                const fields=['action','actorId','operationId','key','options',...(Object.hasOwn(body,'invocationId')?['invocationId']:[])];
                if(Object.keys(body).length!==fields.length||Object.keys(body).some(key=>!fields.includes(key))||['actorId','operationId','key'].some(key=>typeof body[key]!=='string')||Object.hasOwn(body,'invocationId')&&typeof body.invocationId!=='string'||!body.options||typeof body.options!=='object'||Array.isArray(body.options))throw new SdkError('validation','Exact use and roll choices required');
                return json({operation:await useFollowThroughCommands.roll(req,String(body.actorId),String(body.operationId),String(body.key),record(body.options),body.invocationId as string|undefined)});
            }
            const preparing=action==='preview'||action==='review';
            const keys = preparing ? ['action', 'actorId', 'itemId', 'activityId', 'slot',...['weaponChoice','castLevel','scaling','cause'].filter(key=>Object.hasOwn(body,key))] : ['action', 'actorId', 'operationId'];
            if (Object.keys(body).length !== keys.length || Object.keys(body).some(key => !keys.includes(key)) || keys.some(key => typeof body[key] !== 'string') || !['preview','review', 'execute', 'status'].includes(String(action))) throw new SdkError('validation', 'Exact resource choices and identities required');
            const operation = preparing ? await consumptionCommands[action as 'preview'|'review'](req, body.actorId as string, body.itemId as string, body.activityId as string, body.slot as string,body.weaponChoice as string|undefined,body.castLevel as string|undefined,body.scaling as string|undefined,body.cause as string|undefined)
                : action === 'execute' ? await consumptionCommands.execute(req, body.actorId as string, body.operationId as string) : await consumptionCommands.status(req, body.actorId as string, body.operationId as string);
            return json({ operation });
        } catch (cause) { return isSdkError(cause) ? error(cause.code, cause.message, cause.status) : error('not_ready', 'Resource status unavailable; inspect the previous operation before trying again'); }
    },
};
