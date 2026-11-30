import type {EffectPlan} from '../effects/plan';
import { executionBindings, executionContext } from './phase-values';
import {DAMAGE_LABELS_606,BYPASS_LABELS_606,PHYSICAL_DAMAGE_606} from '../../logic/native/6.0.6/defense-identities';
import {normalizeDamageSets606} from '../../logic/preparation/defense-sets';
import {deterministicFormula606 as formula} from '../../logic/preparation/deterministic-formula';
import {effectiveMaximumHP} from './health';
import {number,pathValue,record,text} from './source';
import type {RulesContext} from './context';
import type {DocumentChanges} from './changes';
export const HEALTH_TYPES:Readonly<Record<string,string>>={...DAMAGE_LABELS_606,healing:'Healing',temphp:'Temporary HP',maximum:'Maximum HP adjustment',untyped:'Untyped damage'};
export const HEALTH_PROPERTIES:Readonly<Record<string,string>>={...BYPASS_LABELS_606,falling:'Falling'};
export interface DamageInput {type:string;amount:number;properties:string[];restoreMaximum?:boolean}
export interface DamagePlan extends DocumentChanges {concentration?:{dc:number;loss:number;required:boolean|null};issues:string[];notes:string[];maximumReduction:number;maximumAdjustment:number;amount:number;temporary:number;hp:number;temp:number;rows:{type:string;before:number;after:number;adjustments:string[]}[]}
const valid=(n:number|null):n is number=>n!==null&&Number.isSafeInteger(n)&&n>=0&&n<=1e9;
const strings=(raw:unknown)=>raw===undefined?[]:Array.isArray(raw)&&raw.every(v=>typeof v==='string')?[...new Set(raw)] as string[]:null;
/** Native6.1.2 TraitsFields.prepareResistImmune, after mapped initial effects. */
export function damageDefenses(context:RulesContext){
    const source=record(record(context.actor.system).traits),issues:string[]=[],traits:Record<string,{value:string[];bypasses:string[];custom:string}>={};
    for(const key of ['di','dr','dv','dm']){
        const entry=record(source[key]),values=key==='dm'?[]:strings(entry.value),bypasses=strings(entry.bypasses);
        if(!values||values.some(id=>!Object.hasOwn(HEALTH_TYPES,id)&&!['ALL','falling','maximum'].includes(id))||!bypasses||bypasses.some(id=>!Object.hasOwn(BYPASS_LABELS_606,id)))issues.push(`${key}: defense values need interpretation.`);
        traits[key]={value:values??[],bypasses:bypasses??[],custom:text(entry.custom)??''};
    }
    if(context.conditions?.statuses.has('petrified')){
        traits.dr.value.push('ALL');traits.dr.bypasses=[];traits.di.value.push('poison');
    }
    const normalized=normalizeDamageSets606({di:traits.di.value,dr:traits.dr.value,dv:traits.dv.value});
    for(const key of ['di','dr','dv'])traits[key].value=normalized[key as 'di'|'dr'|'dv']??[];
    // Late traits replace the completed fields; do not reapply petrification or
    // remove resistances a second time after final immunity changes.
    for (const [path, result] of Object.entries(context.finalTraits ?? {})) {
        const match = /^system\.traits\.(di|dr|dv|dm)\.(value|bypasses|custom)$/.exec(path);
        if (!match) continue;
        const [, key, field] = match;
        if (result.reason || result.value === null) { issues.push(result.reason ?? `${path}: final trait is unavailable.`); continue; }
        if (field === 'custom' && typeof result.value === 'string') traits[key].custom = result.value;
        else if (field !== 'custom' && Array.isArray(result.value)) {
            const valid = field === 'bypasses'
                ? result.value.every(id => Object.hasOwn(BYPASS_LABELS_606, id))
                : result.value.every(id => Object.hasOwn(HEALTH_TYPES, id) || ['ALL', 'falling', 'maximum'].includes(id));
            if (!valid) issues.push(`${path}: final defense values need interpretation.`);
            traits[key][field as 'value' | 'bypasses'] = [...result.value];
        }
    }
    return {traits,issues};
}
/** Native6.1.2 calculateDamage/applyDamage for ordinary damage, healing and temp HP.
 * Shared adjustment budgets are used once across all components of this event.
 */
export function planDamage(context:RulesContext,source:RulesContext,inputs:DamageInput[],multiplier=1,actorIssues:string[]=[],effects?:EffectPlan):DamagePlan {
    context = executionContext(context);
    const result:DamagePlan={changes:[],issues:[],notes:[],maximumReduction:0,maximumAdjustment:0,amount:0,temporary:0,hp:0,temp:0,rows:[]};
    const {traits,issues}=damageDefenses(context);result.issues.push(...issues,...actorIssues);
    if(!Array.isArray(inputs)||!inputs.length||inputs.length>32||![.5,1,2].includes(multiplier)){result.issues.push('Choose bounded damage/healing amounts and a supported multiplier.');return result;}
    for(const row of inputs)if(!row||!Object.hasOwn(HEALTH_TYPES,row.type)||!valid(row.amount)||!Array.isArray(row.properties)||row.properties.some(id=>!Object.hasOwn(HEALTH_PROPERTIES,id))||row.restoreMaximum!==undefined&&(row.type!=='maximum'||typeof row.restoreMaximum!=='boolean'))result.issues.push('A damage component is invalid.');
    const system=record(context.actor.system),attrs=record(system.attributes),hp=record(attrs.hp),current=number(hp.value),temp=number(hp.temp??0),maximum=effectiveMaximumHP(context).value,threshold=number(hp.dt??0);
    if(!valid(current)||!valid(temp)||!valid(maximum)||threshold===null){result.issues.push('Current, temporary or maximum HP is unavailable.');return result;}
    const sourceAdjustment=number(pathValue(source.actor,'system.attributes.hp.tempmax')??0);
    if(sourceAdjustment===null){result.issues.push('The source maximum-HP adjustment is unavailable.');return result;}
    result.maximumAdjustment=sourceAdjustment;result.hp=current;result.temp=temp;
    for(const key of ['di','dr','dv','dm'])if(traits[key].custom)result.issues.push(`Custom ${key} requires manual interpretation: ${traits[key].custom}`);
    const adjustments:Record<string,number>={};
    for(const [key,raw] of Object.entries(record(record(record(system.traits).dm).amount))){
        const amount=formula(raw,executionBindings(context));
        if(amount===null||!Object.hasOwn(HEALTH_TYPES,key)&&!['ALL','falling','maximum'].includes(key))result.issues.push(`Damage adjustment ${key} needs interpretation.`);
        else adjustments[key]=amount;
    }
    if(result.issues.length)return result;
    for(const row of inputs){
        const healing=['healing','temphp','maximum'].includes(row.type),physical=(PHYSICAL_DAMAGE_606 as readonly string[]).includes(row.type),notes:string[]=[];
        const bypass=(key:string)=>physical&&traits[key].bypasses.some(id=>row.properties.includes(id));
        const applies=(key:string)=>!bypass(key)&&(traits[key].value.includes(row.type)||!healing&&traits[key].value.includes('ALL')||row.properties.includes('falling')&&traits[key].value.includes('falling'));
        let amount=row.amount;
        if(applies('di')){amount=0;notes.push('Immune');}
        else {
            if(!bypass('dm'))for(const key of [row.type,...(row.properties.includes('falling')?['falling']:[]),...(!healing?['ALL']:[])]){
                const bonus=adjustments[key]??0;if(!bonus)continue;
                const before=amount;amount=Math.sign(amount)!==Math.sign(amount+bonus)?0:amount+bonus;
                adjustments[key]+=before-amount;if(before!==amount)notes.push(`${key} adjustment ${amount-before}`);
            }
            amount*=multiplier;
            if(applies('dr')){amount=Math.trunc(amount/2);notes.push('Resistant');}
            if(applies('dv')){amount*=2;notes.push('Vulnerable');}
        }
        if(row.type==='healing'||row.type==='maximum'&&row.restoreMaximum)amount=-amount;
        if(row.type==='temphp')result.temporary+=amount;else if(row.type==='maximum')result.maximumReduction+=amount;else result.amount+=amount;
        result.rows.push({type:row.type,before:row.amount,after:amount,adjustments:notes});
    }
    if(result.maximumReduction<0)result.amount+=result.maximumReduction;
    result.amount=Math.trunc(result.amount);
    if(result.amount>0&&result.amount<threshold){
        result.amount=0;result.notes.push('Below damage threshold.');
        for(const row of result.rows){row.after=0;row.adjustments.push('Below damage threshold');}
    }
    const absorbed=result.amount>0?Math.min(temp,result.amount):0;
    result.temp=Math.max(temp-absorbed,result.temporary);
    const preparedHP=context.finalNumbers?current:Math.min(current,maximum);
    const damage=context.finalNumbers?.['system.attributes.hp.damage']?.value ?? maximum-preparedHP;
    // Native applyDamage updates the source tempmax, keeping prepared effect
    // adjustments separate. The next character preparation clamps displayed HP.
    const deltaHP=Math.min(Math.max(result.amount-absorbed,-damage+result.maximumReduction),preparedHP-result.maximumReduction);
    result.hp=preparedHP-deltaHP;
    result.maximumAdjustment=sourceAdjustment-result.maximumReduction;
    if(!Number.isSafeInteger(result.maximumAdjustment)||Math.abs(result.maximumAdjustment)>1e9){result.issues.push('Maximum-HP adjustment requires a bounded whole number.');return result;}
    if(!valid(result.temp)||!valid(result.hp)){result.issues.push('The resulting HP values require manual interpretation.');return result;}
    const add=(path:string,after:number,label:string)=>{const before=pathValue(source.actor,path)??null;if(before!==after)result.changes.push({itemId:null,path,before,after,label});};
    add('system.attributes.hp.value',result.hp,'Hit points');add('system.attributes.hp.temp',result.temp,'Temporary HP');
    if(result.maximumReduction)add('system.attributes.hp.tempmax',result.maximumAdjustment,'Maximum-HP adjustment');
    if(current===0&&result.hp>0){add('system.attributes.death.success',0,'Death successes');add('system.attributes.death.failure',0,'Death failures');}
    // Native6.1.2 onUpdateHP challenges the net HP + temporary HP loss, not the
    // entered amount. Maximum reductions at the new effective cap do not trigger.
    const loss=current+temp-result.hp-result.temp;
    if(Number.isSafeInteger(loss)&&loss>0&&(result.temp<temp||result.hp<maximum-result.maximumReduction)
        &&context.options.disableConcentration!==true&&context.options.rulesVersion){
        const limit=number(record(attrs.concentration).limit??1);
        const candidates=effects?.entries.filter(entry=>!entry.item&&entry.statuses.includes('concentrating'));
        const known=candidates?.some(entry=>entry.eligibility==='eligible');
        const unknown=!effects||effects.issues.length>0||candidates?.some(entry=>entry.eligibility==='pending');
        const required=limit===0?false:limit===null||context.options.disableConcentration===undefined?null:known?true:unknown?null:false;
        if(required!==false){
            const dc=Math.max(10,Math.min(Math.floor(loss/2),context.options.rulesVersion==='modern'?30:Infinity));
            result.concentration={dc,loss,required};
            result.notes.push(`${required?'Concentration save':'If concentrating, save'} DC ${dc} (${loss} HP and temporary HP lost). Use Checks & saves; ending concentration remains manual.`);
        }
    }
    if(result.amount>0)result.notes.push('Death failures from damage, massive damage and automatic conditions remain manual.');
    return result;
}
