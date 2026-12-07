import {SdkError} from '@sheet-delver/sdk';
import {record} from '../../rules/shared/source';
import type {EffectUseChoices} from '../../rules/activities/consumption';
export function applicationUse(value:unknown):EffectUseChoices|undefined{
    if(value===undefined)return;
    const use=record(value),fields=['slot','castLevel','scaling','cause','weaponChoice'];
    if(Object.keys(use).length!==fields.length||Object.keys(use).some(key=>!fields.includes(key))||fields.some(key=>typeof use[key]!=='string'||String(use[key]).length>128))throw new SdkError('validation','Exact resource choices required');
    return use as unknown as EffectUseChoices;
}
