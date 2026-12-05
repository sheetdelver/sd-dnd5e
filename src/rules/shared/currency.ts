import {number,record} from './source';

export const CURRENCIES=['pp','gp','ep','sp','cp'] as const;
export const currencyTarget=(key:string)=>/^system\.currency\.(?:pp|gp|ep|sp|cp)$/.test(key);
export function currencyParents(actor:Record<string,unknown>):boolean {
    return [actor.system,record(actor.system).currency].every(value=>value===undefined||value!==null&&typeof value==='object'&&!Array.isArray(value));
}
/** Native CurrencyTemplate's five default denominations. Custom denominations
 * and fractional-digit overrides need an explicit configuration contract. */
export function currencyNumbers(actor:Record<string,unknown>):Record<string,number|null>{
    const source=record(record(actor.system).currency),valid=currencyParents(actor);
    return Object.fromEntries(CURRENCIES.map(key=>{
        const value=valid?source[key]===undefined?0:number(source[key]):null;
        return [`currency.${key}`,value!==null&&value>=0?value:null];
    }));
}
/** Called only on the private post-initial projection, before derived rules. */
export function prepareCurrency(actor:Record<string,unknown>):void {
    if(!currencyParents(actor))return;
    const values=currencyNumbers(actor),system=record(actor.system),currency={...record(system.currency)};
    for(const key of CURRENCIES){const value=values[`currency.${key}`];if(value!==null)currency[key]=Math.floor(value);}
    actor.system={...system,currency};
}
