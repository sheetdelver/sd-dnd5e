import {classHitDiceScalars} from '../shared/hit-dice-values';
import {classCastingScalars} from '../shared/class-casting';
import {itemProficiencyScalars} from '../shared/item-proficiency';
import {preparedActivityContext} from '../activities/context';
import type { RulesContext } from '../shared/context';
import { executionContext, executionProficiency } from '../shared/phase-values';
import { rollFormulaContext } from '../shared/roll-context';
import { number, pathValue, record } from '../shared/source';
import {preparedResourceBindings} from '../shared/resources';
import {evaluateCasting} from '../shared/casting';
import {scalingBindings} from '../activities/scaling';
import {itemRollLevel} from '../activities/linked-spell';

// Only catalog-mapped actor references and schema-backed numeric item leaves.
// Consumption/target-token state is deliberately not inferred.
const actorReference = /^(?:prof|details\.(?:level|tier)|abilities\.(?:str|dex|con|int|wis|cha)\.(?:value|mod)|attributes\.[\w.]+|resources\.(?:primary|secondary|tertiary)\.(?:value|max)|classes\.[\w-]+\.levels|scale\.[\w.-]+)$/;
const itemLeaves = ['quantity', 'level', 'levels', 'weight.value', 'price.value', 'armor.value'];

/** Native6.1.2 ActiveEffect5e.forApplication + Foundry14 Roll.replaceFormulaData.
 * Substitute once before persistence, without rolling or re-evaluating later.
 * Unknown references stay unavailable rather than becoming zero. */
export function effectApplicationChanges(context:RulesContext, origin:Record<string,unknown>, target:Record<string,unknown>, changes:unknown, activity:Record<string,unknown>, targetActorContext?:RulesContext):Record<string,unknown>[] {
    if(!Array.isArray(changes) || changes.length>256)throw Error('The effect changes are unavailable or exceed review limits.');
    const current=executionContext(context);
    const actorData=rollFormulaContext(current,{proficiencyBase:executionProficiency(context),coefficient:0});
    const bindingsFor=(item:Record<string,unknown>,isOrigin:boolean)=>{
        const data:Record<string,string|number>=Object.create(null);
        for(const [key,value] of Object.entries(actorData.bindings))if(actorReference.test(key))data[key]=value;
        for(const [key,value] of Object.entries(actorData.expressions))if(actorReference.test(key))data[key]=value;
        if(!context.options.proficiencyMode)delete data.prof;
        for(const [key,value]of Object.entries(itemProficiencyScalars(context,item)??{}))data['item.'+key]=typeof value==='boolean'?Number(value):value;
        for(const [key,value]of Object.entries({...classCastingScalars(context,item),...classHitDiceScalars(context,item)}))data['item.'+key]=value;
        if(Object.hasOwn(data,'item.prof.term'))data['item.prof']=data['item.prof.term'];
        for(const key of itemLeaves){const value=number(pathValue(item.system,key));if(value!==null)data[`item.${key}`]=value;}
        const scaling=itemRollLevel(context,item);
        if(scaling.reason)throw Error(scaling.reason);
        if(scaling.increase!==null)Object.assign(data,scalingBindings(scaling.increase));
        if(scaling.level!==null)data['item.level']=scaling.level;
        const numeric=Object.fromEntries(Object.entries(data).filter((row):row is [string,number]=>typeof row[1]==='number'));
        const prepared=isOrigin?preparedActivityContext(context,item,activity).bindings:preparedResourceBindings(context,item,Object.fromEntries(Object.entries(numeric).filter(([key])=>key.startsWith('item.')||key.startsWith('scaling'))));
        for(const key of ['max','spent','value'])if(Object.hasOwn(prepared,`item.uses.${key}`))data[`item.uses.${key}`]=prepared[`item.uses.${key}`];
        if(isOrigin){
            const ability=item.type==='spell'?evaluateCasting(current).activityAbilities.get(item):null;
            const modifier=item.type==='spell'?ability?current.bindings[`abilities.${ability}.mod`]:undefined:0;
            if(modifier!==undefined)data.mod=modifier;
            for(const key of ['max','spent','value'])if(Object.hasOwn(prepared,`activity.uses.${key}`))data[`activity.uses.${key}`]=prepared[`activity.uses.${key}`];
        }
        return data;
    };
    const targetActorData=targetActorContext?rollFormulaContext(executionContext(targetActorContext),{proficiencyBase:executionProficiency(targetActorContext),coefficient:0}):null;
    const originData=bindingsFor(origin,true), targetData=targetActorData
        ? Object.fromEntries([...Object.entries(targetActorData.bindings),...Object.entries(targetActorData.expressions)].filter(([key])=>actorReference.test(key)&& (key!=='prof'||!!targetActorContext?.options.proficiencyMode)))
        : bindingsFor(target,false);
    return changes.map(raw=>{
        const change=structuredClone(record(raw));
        if(change.replacement && !['origin','target'].includes(String(change.replacement)))throw Error('This effect uses an unsupported replacement context.');
        if(!change.replacement || typeof change.value!=='string' || !change.value.includes('@'))return change;
        if(change.value.length>4096)throw Error('The effect formula exceeds review limits.');
        const bindings=change.replacement==='origin'?originData:targetData;
        change.value=change.value.replace(/@([a-zA-Z][\w.-]*)/g,(match,key)=>Object.hasOwn(bindings,key)?String(bindings[key]):match);
        if(String(change.value).includes('@'))throw Error('This effect needs an unmapped origin or target reference; apply it in Foundry.');
        return change;
    });
}

/** Retained internal name for owned-item enchantment callers. */
export const enchantmentApplicationChanges=effectApplicationChanges;
