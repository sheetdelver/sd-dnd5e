import type {UseFollowThrough} from '../../../rules/activities/use-follow-through';

type Choice = UseFollowThrough['rolls'][number];
/** The server owns paid options, mutually exclusive choices and roll receipts. */
export async function submitUseRoll(fetchWithAuth:(url:string,init:RequestInit)=>Promise<Response>,actorId:string,operationId:string,choice:Choice,options:Record<string,unknown>){
    const response=await fetchWithAuth('/api/modules/dnd5e/consumption',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
        action:'roll-follow-through',actorId,operationId,key:choice.key,
        ...(choice.repeatable?{invocationId:Array.from(crypto.getRandomValues(new Uint8Array(16)),byte=>byte.toString(16).padStart(2,'0')).join('')}:{}),
        options:{...options,...choice.options}
    })});
    const data=await response.json();
    if(!response.ok||data.operation?.actorId!==actorId||data.operation?.phase!=='confirmed')throw Error('Damage could not be confirmed.');
}
