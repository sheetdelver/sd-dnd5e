import {composeFormulaEffect606} from '../../logic/preparation/formula-effects';
import {pathValue,record} from '../shared/source';
import type {EffectChange} from './plan';
import {hasItemActivities,itemActivityPath} from './item-activity';
import {setProjectedValue,validProjectionParents} from './project';

const nativeTargets=new Set(['activityUses','itemUses','material','attribute','spellSlots','hitDice']);
const recoveryTypes=new Set(['recoverAll','loseAll','formula']);
/** Native ConsumptionTargetsField and UsesField.recovery contain schema rows.
 * Resolve an existing array row explicitly; never create or redirect a cost,
 * recovery period or resource. Formula evaluation stays with its consumer. */
export function applyItemConsumptionFormula(item:Record<string,unknown>,key:string,change:EffectChange,issue:(reason:string)=>void):boolean|undefined {
    const cost=/^system\.activities\.([A-Za-z0-9_-]+)\.consumption\.targets\.(0|[1-9]\d*)\.(value|scaling\.formula)$/.exec(key);
    const recovery=/^system\.(?:activities\.([A-Za-z0-9_-]+)\.)?uses\.recovery\.(0|[1-9]\d*)\.formula$/.exec(key);
    if(!cost&&!recovery)return;
    const match=cost??recovery!,data=record(item.system),activity=match[1]?record(record(data.activities)[match[1]]):undefined;
    const rows=cost?record(activity?.consumption).targets:record(activity?activity.uses:data.uses).recovery,index=Number(match[2]);
    const raw=Array.isArray(rows)&&Number.isSafeInteger(index)&&Object.hasOwn(rows,index)?rows[index]:undefined;
    const supported=hasItemActivities(item)&&(!match[1]||!!itemActivityPath(item,key));
    if(!supported||!raw||typeof raw!=='object'||Array.isArray(raw)||(cost?!nativeTargets.has(String(record(raw).type??'activityUses')):!recoveryTypes.has(String(record(raw).type??'recoverAll')))){
        issue(`${key}: choose an existing native ${cost?'consumption target':'recovery profile'}.`);return false;
    }
    const target=record(raw),field=cost?cost[3]:'formula';
    if(!validProjectionParents(target,field)){issue(`${key}: resource formula parent is malformed.`);return false;}
    const previous=pathValue(target,field),value=composeFormulaEffect606(previous===undefined?(field==='value'?'1':''):previous,change.value,change.operation);
    if(value===null){issue(`${key}: resource formula operation is unavailable.`);return false;}
    setProjectedValue(target,field,value);return true;
}
