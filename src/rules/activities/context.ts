import {executionBindings,executionContext} from '../shared/phase-values';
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
/** Native Activity/Check/Save/Summon ability getters after inferred DC preparation. */
export function activityOriginAbility(item:Record<string,unknown>,activity:Record<string,unknown>,castingAbility:string|null,bindings:Record<string,number>={}):string|null {
    const isSpell=item.type==='spell',type=activity.type;
    if(type==='summon'){
        const explicit=text(record(activity.match).ability);
        if(explicit)return explicit;
        if(isSpell)return castingAbility;
        const data=record(item.system);
        if(item.type==='tool')return text(data.ability)??'int';
        if(item.type==='weapon'){
            const kind=text(record(data.type).value),properties=Array.isArray(data.properties)?data.properties:[];
            const choices=properties.includes('fin')||kind==='natural'?['str','dex']
                :['simpleM','martialM'].includes(kind??'')?['str']
                :['simpleR','martialR','siege'].includes(kind??'')?['dex']:[];
            if(choices.length)return choices.reduce((best,key)=>(bindings[`abilities.${key}.mod`]??-Infinity)>(bindings[`abilities.${best}.mod`]??-Infinity)?key:best);
        }
        return castingAbility;
    }
    if(type!=='check'&&type!=='save')return isSpell?castingAbility:null;
    const data=record(activity[type]),dc=record(data.dc);
    let calculation=dc.calculation===''?'':text(dc.calculation)??(type==='save'?'initial':'');
    if(calculation==='initial')calculation=isSpell?'spellcasting':'';
    if(ABILITIES.includes(calculation))return calculation;
    if(calculation==='spellcasting')return castingAbility;
    return type==='check'?text(data.ability):Array.isArray(data.ability)?text(data.ability[0]):null;
}

/** Fresh native Activity.getRollData @mod for application replacement.
 * Do not borrow item-only @mod or rebuild prepared resource capacities. */
export function activityExecutionModifier(context:RulesContext,item:Record<string,unknown>,activity:Record<string,unknown>):number|null {
    const current=executionContext(itemFormulaContext(context,item)),casting=evaluateCasting(current);
    const caster=item.type==='spell'?casting.activityAbilities.get(item)??null:casting.defaultAbility;
    const ability=activity.type==='attack'?attackProfile(current,item,activity,caster).ability
        :activityOriginAbility(item,activity,caster,current.bindings);
    if(ability)return current.bindings[`abilities.${ability}.mod`]??null;
    if(activity.type==='attack'&&record(activity.attack).ability==='none')return 0;
    if(item.type==='spell'||activity.type==='attack'||activity.type==='summon'
        ||record(record(activity[activity.type==='check'?'check':'save']).dc).calculation==='spellcasting')return null;
    return 0;
}

/** Common cost/limit inputs: fresh activity modifier plus cached use capacity.
 * Starting a new activity clears any previous activity's aliases. */
export function activityFormulaBindings(context:RulesContext,item:Record<string,unknown>,activity:Record<string,unknown>,base=executionBindings(context)):Record<string,number>{
    const result={...base},prepared=preparedActivityContext(context,item,activity).bindings;
    delete result.mod;
    const modifier=activityExecutionModifier(context,item,activity);
    if(modifier!==null)result.mod=modifier;
    for(const key of ['max','spent','value']){
        const path=`activity.uses.${key}`;delete result[path];
        if(Object.hasOwn(prepared,path))result[path]=prepared[path];
    }
    return result;
}

/** Prepared resource context for one original activity. Reused by limits,
 * spending, rest and enchantment substitution; it is not a fresh actor roll. */
export function preparedActivityContext(context:RulesContext,item:Record<string,unknown>,activity:Record<string,unknown>,casting: CastingResult=evaluateCasting(context)) {
    context=itemFormulaContext(context,item);
    const inputs=context.preparedFormulaInputs??context,prepared={...context,bindings:inputs.bindings,expressions:inputs.expressions};
    const caster=item.type==='spell'?casting.activityAbilities.get(item)??null:casting.defaultAbility;
    const profile=activity.type==='attack'?attackProfile(prepared,item,activity,caster,'',undefined,'prepared'):null;
    const ability=profile?profile.ability:activityOriginAbility(item,activity,caster,inputs.bindings),level=itemRollLevel(prepared,item);
    const bindings:Record<string,number>={...inputs.bindings,...(level.increase===null?{}:scalingBindings(level.increase)),...(item.type==='spell'&&level.level!==null?{'item.level':level.level}:{})};
    Object.assign(bindings,preparedActivityResourceBindings(prepared,item,activity,bindings,ability));
    delete bindings.mod;
    if(!ability&&(item.type!=='spell'||profile?.selected==='none'))bindings.mod=0;
    else if(ability&&inputs.bindings[`abilities.${ability}.mod`]!==undefined)bindings.mod=inputs.bindings[`abilities.${ability}.mod`];
    return {bindings,ability,reason:level.reason};
}
