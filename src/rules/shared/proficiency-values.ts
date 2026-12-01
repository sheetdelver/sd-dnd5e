import type {CatalogOptions} from '../model';
import {proficiencyRollTerm} from './d20';

/** Native6.1.2 Proficiency getters, using the same bounded dice representation as
 * shared rolls. A cached object keeps its base/multiplier after final actor changes. */
export function preparedProficiencyValues(base:number|null,coefficient:number|null|undefined,roundUp:boolean,mode:CatalogOptions['proficiencyMode']) {
    if(base===null||coefficient==null||!Number.isFinite(base)||!Number.isFinite(coefficient))return null;
    const flat=(roundUp?Math.ceil:Math.floor)(base*coefficient);
    const dice=proficiencyRollTerm(base,coefficient,roundUp);
    const term=mode==='dice'?dice:mode==='bonus'?String(flat):dice===String(flat)?dice:null;
    return {flat,multiplier:coefficient,dice,term,rounding:roundUp?'up':'down',hasProficiency:base>0&&coefficient>0};
}
