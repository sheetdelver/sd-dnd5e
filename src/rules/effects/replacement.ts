import type {EffectChange} from './plan';

/** Native6.1.2 forApplication resolves origin references when an effect is
 * created. An already substituted literal needs no live source actor. Never
 * rebind a remaining origin reference against the recipient. */
export function needsOriginContext(change:Pick<EffectChange,'replacement'|'value'>):boolean {
    if(!change.replacement || change.replacement==='target')return false;
    if(change.replacement!=='origin')return true;
    const value=JSON.stringify(change.value);
    return value===undefined || value.includes('@');
}
