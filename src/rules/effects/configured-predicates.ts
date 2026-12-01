import {classHitDiceScalars,CLASS_HD_NUMBERS} from '../shared/hit-dice-values';
import {actorResourceValues} from '../shared/actor-resources';
import {classCastingScalars,CLASS_CASTING_NUMBERS} from '../shared/class-casting';
import {creatureTypePredicate} from '../shared/creature-type';
import {itemProficiencyScalars} from '../shared/item-proficiency';
import {conditionRollValues} from '../shared/conditions';
import type {RuleFilterRead606} from '../../logic/preparation/constant-filters';
import type {RulesContext} from '../shared/context';
import {record,pathValue} from '../shared/source';
import {preparedResourceBindings} from '../shared/resources';
import {ITEM_PREDICATE_SCALARS,ITEM_PREDICATE_SETS} from './item-predicates';

/** Native Item5e.getRollData aliases the selected item and Scaling into roll.
 * Only qualified schema leaves and prepared resource counters enter filters;
 * no arbitrary source traversal, flags, target actors or implicit zero values. */
export function configuredPredicateData(context:RulesContext,item:Record<string,unknown>|undefined,bindings:Record<string,number>,phase:'prepared'|'execution'='execution') {
    const result:Record<string,RuleFilterRead606|null>=Object.create(null);
    for(const field of ['value','subtype','custom']){const key=`details.type.${field}`;result[key]=creatureTypePredicate(context,key,phase)??null;}
    for(const [key,value]of Object.entries(conditionRollValues(context)))result[key]=value===null?null:typeof value==='number'?{key,value,origin:'source'}:{key,kind:'scalar',value:undefined,origin:'configured-roll'};
    const data=record(item?.system),resources=item?preparedResourceBindings(context,item):{};
    const scalar=(key:string,value:unknown):RuleFilterRead606|null=>
        typeof value==='number'&&Number.isFinite(value)?{key,value,origin:'source'}
        :value===null||typeof value==='boolean'||typeof value==='string'?{key,kind:'scalar',value,origin:'configured-roll'}:null;
    const actorResources=phase==='prepared'?context.preparedActorResources??actorResourceValues(context.actor):actorResourceValues(context.actor);
    for(const [key,value]of Object.entries(actorResources))result[key]=value===null?null:scalar(key,Object.hasOwn(bindings,key)?bindings[key]:value);
    const proficiency=item?itemProficiencyScalars(context,item):null;
    const casting=item?{...classCastingScalars(context,item),...classHitDiceScalars(context,item)}:{};
    for(const prefix of ['item.','roll.item.']) {
        for(const path of [...CLASS_CASTING_NUMBERS.map(key=>'spellcasting.'+key),'spellcasting.type',...CLASS_HD_NUMBERS.map(key=>'hd.'+key),'hd.denomination','hitDice']) {
            const key=prefix+path;
            result[key]=Object.hasOwn(casting,path)?scalar(key,casting[path]):null;
        }
        for(const path of ['flat','multiplier','hasProficiency','rounding','term','dice']) {
            const key=prefix+'prof.'+path;
            result[key]=item?proficiency&&Object.hasOwn(proficiency,'prof.'+path)?scalar(key,proficiency['prof.'+path]):null:scalar(key,undefined);
        }
        for(const path of ITEM_PREDICATE_SCALARS){
            const key=prefix+path;
            const value=path==='name'?item?.name:Object.hasOwn(bindings,'item.'+path)?bindings['item.'+path]:pathValue(data,path);
            result[key]=item?scalar(key,value):{key,kind:'scalar',value:undefined,origin:'configured-roll'};
        }
        for(const path of ITEM_PREDICATE_SETS){
            const key=prefix+path,value=pathValue(data,path);
            result[key]=Array.isArray(value)&&value.every(entry=>typeof entry==='string')
                ?{key,kind:'set',value,sourceValue:value,origin:'schema-initialized-source'}:null;
        }
        for(const leaf of ['max','spent','value']){
            const key=prefix+'uses.'+leaf;
            result[key]=scalar(key,resources['item.uses.'+leaf]);
        }
    }
    for(const key of ['value','increase'])for(const prefix of ['scaling.','roll.scaling.'])
        result[prefix+key]=scalar(prefix+key,bindings['scaling.'+key]);
    return result;
}
