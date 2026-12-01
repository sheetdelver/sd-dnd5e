import {itemFormulaContext} from '../shared/item-proficiency';
import type {RulesContext} from '../shared/context';
import type {CastingResult} from '../shared/casting';
import {evaluateCasting} from '../shared/casting';
import {record,text} from '../shared/source';
import {preparedActivityResourceBindings} from '../shared/resources';
import {attackProfile} from './attack';
import {itemRollLevel} from './linked-spell';
import {scalingBindings} from './scaling';

const ABILITIES=['str','dex','con','int','wis','cha'];
/** Native Activity/Check/Save ability getters after inferred DC preparation. */
export function activityOriginAbility(item:Record<string,unknown>,activity:Record<string,unknown>,castingAbility:string|null):string|null {
    const isSpell=item.type==='spell',type=activity.type;
    if(type!=='check'&&type!=='save')return isSpell?castingAbility:null;
    const data=record(activity[type]),dc=record(data.dc);
    let calculation=dc.calculation===''?'':text(dc.calculation)??(type==='save'?'initial':'');
    if(calculation==='initial')calculation=isSpell?'spellcasting':'';
    if(ABILITIES.includes(calculation))return calculation;
    if(calculation==='spellcasting')return castingAbility;
    return type==='check'?text(data.ability):Array.isArray(data.ability)?text(data.ability[0]):null;
}

/** Prepared resource context for one original activity. Reused by limits,
 * spending, rest and enchantment substitution; it is not a fresh actor roll. */
export function preparedActivityContext(context:RulesContext,item:Record<string,unknown>,activity:Record<string,unknown>,casting: CastingResult=evaluateCasting(context)) {
    context=itemFormulaContext(context,item);
    const inputs=context.preparedFormulaInputs??context,prepared={...context,bindings:inputs.bindings,expressions:inputs.expressions};
    const caster=item.type==='spell'?casting.activityAbilities.get(item)??null:casting.defaultAbility;
    const profile=activity.type==='attack'?attackProfile(prepared,item,activity,caster,'',undefined,'prepared'):null;
    const ability=profile?.ability??activityOriginAbility(item,activity,caster),level=itemRollLevel(prepared,item);
    const bindings:Record<string,number>={...inputs.bindings,...(level.increase===null?{}:scalingBindings(level.increase)),...(item.type==='spell'&&level.level!==null?{'item.level':level.level}:{})};
    Object.assign(bindings,preparedActivityResourceBindings(prepared,item,activity,bindings,ability));
    delete bindings.mod;
    if(!ability&&item.type!=='spell')bindings.mod=0;
    else if(ability&&inputs.bindings[`abilities.${ability}.mod`]!==undefined)bindings.mod=inputs.bindings[`abilities.${ability}.mod`];
    return {bindings,ability,reason:level.reason};
}
