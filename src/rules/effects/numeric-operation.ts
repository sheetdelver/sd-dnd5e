import {deterministicFormula606 as formula} from '../../logic/preparation/deterministic-formula';

/** D&D6.1.2 ActiveEffect5e.applyChangeField wraps the native field operations:
 * null upgrades/downgrades become overrides, and add/subtract may have bounds.
 * Caller owns schema defaults, unknown-state gating and result cleaning. */
export function numericOperation(before:number|null,operation:string,value:unknown,bindings:Record<string,number>):number|null {
    const current=Number(before),bound=operation==='add'?'<=':operation==='subtract'?'>=':null;
    if(bound&&typeof value==='string'&&value.includes(bound)){
        const parts=value.split(bound);
        if(parts.length!==2)return null;
        const delta=formula(parts[0],bindings),limit=formula(parts[1],bindings);
        if(delta===null||limit===null)return null;
        return operation==='add'?Math.max(current,Math.min(current+delta,limit)):Math.min(current,Math.max(current-delta,limit));
    }
    const delta=value===null?0:typeof value==='boolean'?Number(value):formula(value,bindings);
    if(value===undefined||delta===null)return null;
    if(before===null&&['upgrade','downgrade'].includes(operation))return delta;
    switch(operation){
        case 'add':return current+delta;
        case 'subtract':return current-delta;
        case 'multiply':return current*delta;
        case 'override':return delta;
        case 'upgrade':return Math.max(current,delta);
        case 'downgrade':return Math.min(current,delta);
        default:return null;
    }
}
