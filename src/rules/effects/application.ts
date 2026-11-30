import type { RulesContext } from '../shared/context';
import { executionContext, executionProficiency } from '../shared/phase-values';
import { rollFormulaContext } from '../shared/roll-context';
import { number, pathValue, record } from '../shared/source';

// Only catalog-mapped actor references and schema-backed numeric item leaves.
// Activity/consumption/target-token state is deliberately not inferred.
const actorReference = /^(?:prof|details\.level|abilities\.(?:str|dex|con|int|wis|cha)\.(?:value|mod)|attributes\.[\w.]+|classes\.[\w-]+\.levels|scale\.[\w.-]+)$/;
const itemLeaves = ['quantity', 'levels', 'weight.value', 'price.value', 'armor.value'];

/** Native6.1.2 ActiveEffect5e.forApplication + Foundry14 Roll.replaceFormulaData.
 * Substitute once before persistence, without rolling or re-evaluating later.
 * Unknown references stay unavailable rather than becoming zero. */
export function enchantmentApplicationChanges(context:RulesContext, origin:Record<string,unknown>, target:Record<string,unknown>, changes:unknown):Record<string,unknown>[] {
    if(!Array.isArray(changes) || changes.length>256)throw Error('The enchantment changes are unavailable or exceed review limits.');
    const current=executionContext(context);
    const actorData=rollFormulaContext(current,{proficiencyBase:executionProficiency(context),coefficient:0});
    const bindingsFor=(item:Record<string,unknown>)=>{
        const data:Record<string,string|number>=Object.create(null);
        for(const [key,value] of Object.entries(actorData.bindings))if(actorReference.test(key))data[key]=value;
        for(const [key,value] of Object.entries(actorData.expressions))if(actorReference.test(key))data[key]=value;
        if(!context.options.proficiencyMode)delete data.prof;
        for(const key of itemLeaves){const value=number(pathValue(item.system,key));if(value!==null)data[`item.${key}`]=value;}
        return data;
    };
    const originData=bindingsFor(origin), targetData=bindingsFor(target);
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
