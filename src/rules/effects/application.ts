import type { RulesContext } from '../shared/context';
import { executionContext, executionProficiency } from '../shared/phase-values';
import { rollFormulaContext } from '../shared/roll-context';
import { number, pathValue, record } from '../shared/source';
import {resourceFormulaBindings, resourceMaximum} from '../shared/resources';
import {evaluateCasting} from '../shared/casting';
import {formulaScaling, scalingBindings} from '../activities/scaling';

// Only catalog-mapped actor references and schema-backed numeric item leaves.
// Consumption/target-token state is deliberately not inferred.
const actorReference = /^(?:prof|details\.level|abilities\.(?:str|dex|con|int|wis|cha)\.(?:value|mod)|attributes\.[\w.]+|classes\.[\w-]+\.levels|scale\.[\w.-]+)$/;
const itemLeaves = ['quantity', 'level', 'levels', 'weight.value', 'price.value', 'armor.value'];

/** Native6.1.2 ActiveEffect5e.forApplication + Foundry14 Roll.replaceFormulaData.
 * Substitute once before persistence, without rolling or re-evaluating later.
 * Unknown references stay unavailable rather than becoming zero. */
export function enchantmentApplicationChanges(context:RulesContext, origin:Record<string,unknown>, target:Record<string,unknown>, changes:unknown, activity:Record<string,unknown>):Record<string,unknown>[] {
    if(!Array.isArray(changes) || changes.length>256)throw Error('The enchantment changes are unavailable or exceed review limits.');
    const current=executionContext(context);
    const actorData=rollFormulaContext(current,{proficiencyBase:executionProficiency(context),coefficient:0});
    const bindingsFor=(item:Record<string,unknown>,isOrigin:boolean)=>{
        const data:Record<string,string|number>=Object.create(null);
        for(const [key,value] of Object.entries(actorData.bindings))if(actorReference.test(key))data[key]=value;
        for(const [key,value] of Object.entries(actorData.expressions))if(actorReference.test(key))data[key]=value;
        if(!context.options.proficiencyMode)delete data.prof;
        for(const key of itemLeaves){const value=number(pathValue(item.system,key));if(value!==null)data[`item.${key}`]=value;}
        const flags=record(record(item.flags).dnd5e),source=record(item.system);
        const increase=number(flags.scaling??0),level=number(source.level);
        // Ordinary owned items have no Cast cache. Its configured level/context
        // needs the linked-spell resolver and remains outside this application.
        if(!flags.cachedFor&&increase!==null){
            const scaling=formulaScaling(context,item,increase);
            if(scaling!==null)Object.assign(data,scalingBindings(scaling));
            if(item.type==='spell'&&level!==null)data['item.level']=level+increase;
        }else if(item.type==='spell')delete data['item.level'];
        const numeric=Object.fromEntries(Object.entries(data).filter((row):row is [string,number]=>typeof row[1]==='number'));
        const prepared=resourceFormulaBindings(item,{...context.bindings,...Object.fromEntries(Object.entries(numeric).filter(([key])=>key.startsWith('item.')||key.startsWith('scaling')))},[],context.expressions);
        for(const key of ['max','spent','value'])if((!flags.cachedFor||key==='spent')&&Object.hasOwn(prepared,`item.uses.${key}`))data[`item.uses.${key}`]=prepared[`item.uses.${key}`];
        if(isOrigin){
            const ability=item.type==='spell'?evaluateCasting(current).activityAbilities.get(item):null;
            const modifier=item.type==='spell'?ability?current.bindings[`abilities.${ability}.mod`]:undefined:0;
            if(modifier!==undefined)data.mod=modifier;
            // Uses were prepared earlier; changing a final ability/proficiency
            // must not recompute the activity's capacity during application.
            const preparedAbility=item.type==='spell'?evaluateCasting(context).activityAbilities.get(item):null;
            const preparedModifier=item.type==='spell'?preparedAbility?context.bindings[`abilities.${preparedAbility}.mod`]:undefined:0;
            const capacity=resourceMaximum(activity.uses,{...prepared,...(preparedModifier===undefined?{}:{mod:preparedModifier})},context.expressions);
            const spent=number(record(activity.uses).spent??0);
            if(spent!==null&&Number.isInteger(spent)&&spent>=0)data['activity.uses.spent']=spent;
            if(capacity!==null&&Number.isInteger(capacity)&&capacity>=0){
                data['activity.uses.max']=capacity;
                if(spent!==null&&Number.isInteger(spent)&&spent>=0)data['activity.uses.value']=Math.max(0,capacity-spent);
            }
        }
        return data;
    };
    const originData=bindingsFor(origin,true), targetData=bindingsFor(target,false);
    return changes.map(raw=>{
        const change=structuredClone(record(raw));
        if(change.replacement && !['origin','target'].includes(String(change.replacement)))throw Error('This enchantment uses an unsupported replacement context.');
        if(!change.replacement || typeof change.value!=='string' || !change.value.includes('@'))return change;
        if(change.value.length>4096)throw Error('The enchantment formula exceeds review limits.');
        const bindings=change.replacement==='origin'?originData:targetData;
        change.value=change.value.replace(/@([a-zA-Z][\w.-]*)/g,(match,key)=>Object.hasOwn(bindings,key)?String(bindings[key]):match);
        if(String(change.value).includes('@'))throw Error('This enchantment needs an unmapped origin or target reference; apply it in Foundry.');
        return change;
    });
}
