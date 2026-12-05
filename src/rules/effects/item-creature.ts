import type {RulesContext} from '../shared/context';
import type {EffectChange} from './plan';
import {pathValue,record} from '../shared/source';
import {itemActivityPath} from './item-activity';
import {itemNumericChange} from './item-numeric';
import {itemSetChange} from './item-legacy';
import {itemStringChange} from './item-strings';
import {composeFormulaEffect606} from '../../logic/preparation/formula-effects';
import {applyBooleanField} from '../../logic/preparation/boolean-field';
import {setProjectedValue,validProjectionParents} from './project';

type Kind='formula'|'number'|'set'|'string'|'boolean';
/** Native Summon/Transform schema leaves already consumed by profile inspection.
 * Resolve array members explicitly. Effects cannot create profiles, redirect UUIDs
 * or invent creature statistics; placement and creature replacement stay separate. */
export function applyItemCreatureField(context:RulesContext,source:Record<string,unknown>,item:Record<string,unknown>,key:string,change:EffectChange,issue:(reason:string)=>void):boolean|undefined {
    const path=itemActivityPath(item,key);if(!path)return;
    const activity=record(record(record(item.system).activities)[key.split('.')[2]]),summon=activity.type==='summon';
    if(!summon&&activity.type!=='transform')return;
    let target=activity,field=path,kind:Kind|undefined;
    if(path.startsWith('profiles.')){
        const match=/^profiles\.(0|[1-9]\d*)\.(cr|count|level\.(?:min|max)|name|types|sizes|movement)$/.exec(path);
        if(!match)return;
        field=match[2];
        if(field==='count'&&!summon||summon&&['sizes','movement'].includes(field))return;
        const index=Number(match[1]),rows=activity.profiles;
        const raw=Array.isArray(rows)&&Number.isSafeInteger(index)&&Object.hasOwn(rows,index)?rows[index]:undefined;
        if(!raw||typeof raw!=='object'||Array.isArray(raw)){issue(`${key}: choose an existing creature profile.`);return false;}
        target=record(raw);
        kind=['cr','count'].includes(field)?'formula':field.startsWith('level.')?'number':field==='name'?'string':'set';
    }else if(summon){
        if(/^flat\.(attack|save)$/.test(path))kind='number';
        else if(/^bonuses\.(ac|hd|hp|attackDamage|saveDamage|healing)$/.test(path)||path==='tempHP')kind='formula';
        else if(['creatureSizes','creatureTypes'].includes(path))kind='set';
        else if(['match.attacks','match.saves','match.proficiency'].includes(path))kind='boolean';
        else if(path==='match.ability'||path==='summon.mode')kind='string';
    }else if(path==='transform.mode')kind='string';
    if(!kind)return;
    if(!validProjectionParents(target,field)){issue(`${key}: creature field parent is malformed.`);return false;}
    const raw=pathValue(target,field),previous=raw===undefined?kind==='number'?null:kind==='set'?[]:kind==='boolean'?false:'':raw;
    let value:unknown;
    if(kind==='number'){
        const bound=field.startsWith('level.');
        const result=itemNumericChange({label:key,initial:null,min:bound?0:-Infinity,integer:bound,nullableOverride:true},previous,change,context);
        if('issue'in result){issue(`${key}: ${result.issue}`);return false;}value=result.value;
    }else if(kind==='boolean'){
        if(typeof previous!=='boolean'){issue(`${key}: creature Boolean field is malformed.`);return false;}
        const result=applyBooleanField(previous,change.operation,change.value,context.bindings);
        if(!('value'in result)){issue(`${key}: ${result.reason}`);return false;}value=result.value;
    }else {
        value=kind==='formula'?composeFormulaEffect606(previous,change.value,change.operation)
            :kind==='set'?itemSetChange(previous,change):itemStringChange(context,source,previous,change.operation,change.value);
        if(value===null){issue(`${key}: creature field operation is unavailable.`);return false;}
    }
    setProjectedValue(target,field,value);return true;
}
