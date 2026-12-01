import {applyBooleanField} from '../../logic/preparation/boolean-field';
import {itemBooleanDefault} from './item-boolean';
import {itemResourceField} from './item-resources';
import {itemActivityControl,itemActivityRollField} from './item-activity';
import {itemNumericTarget,itemNumericChange} from './item-numeric';
import {itemStringTarget,itemStringChange} from './item-strings';
import {legacyItemChange,applyLegacyItemDamage,itemSetChange} from './item-legacy';
import {applyItemDamageField} from './item-damage';
import {applyItemConsumptionFormula} from './item-consumption';
import {applyItemCreatureField} from './item-creature';
import {needsOriginContext} from './replacement';
import {collectRollRules,isRollRule,type CatalogRollRules} from './roll-rules';
import type { RulesContext } from '../shared/context';
import type { EffectPlan,EffectEntry,EffectChange } from './plan';
import { record, pathValue } from '../shared/source';
import { effectPriority } from './numeric';
import { setProjectedValue,validProjectionParents } from './project';
import {itemPredicate,bindItemPredicate} from './item-predicates';
import { composeFormulaEffect606 } from '../../logic/preparation/formula-effects';

/** Permanent item enchantment contributions, separate from Actor transfer effects.
 * Native Item5e applies all declared initial/final changes in one priority pass.
 * Predicates see the unchanged phase-entry item snapshot, not earlier changes. */
export function projectItemEnchantments(context: RulesContext, plan: EffectPlan) {
    const actor = structuredClone(context.actor), items = (Array.isArray(actor.items) ? actor.items : []).map(record);
    // Attack abilities are a non-persisted native SetField. Enchantments seed
    // it before final activity preparation adds ordinary/default abilities.
    for (const item of items) for (const activity of Object.values(record(record(item.system).activities)).map(record)) {
        if (activity.type === 'attack') record(activity.attack).abilities = [];
        // Native persisted:false field is initialized before enchantments.
        if (activity.type === 'save' && validProjectionParents(activity,'save.dc.bonus')) setProjectedValue(activity,'save.dc.bonus','');
        if(activity.type==='summon')for(const key of ['flat.attack','flat.save'])if(validProjectionParents(activity,key))setProjectedValue(activity,key,null);
    }
    const rulePlans:Record<string,EffectPlan> = Object.create(null);
    const issues: string[] = []; const unresolvedItems: Record<string, string[]> = {}; let applied = 0;
    const contributions:{entry:EffectEntry;item:Record<string,unknown>;change:EffectChange;issue:(reason:string)=>void}[]=[];
    for (const entry of plan.entries) {
        if (!entry.item || entry.source.type !== 'enchantment' || entry.reason !== 'Item enchantment; not a direct character effect.') continue;
        const item = items.find(item => item._id === entry.item!._id); if (!item) continue;
        const issue = (reason: string) => { issues.push(`${entry.owner}: ${reason}`); (unresolvedItems[String(item._id)] ??= []).push(reason); };
        const duration = record(entry.source.duration), data = record(entry.source.system);
        if (['value', 'seconds', 'rounds', 'turns'].some(key => duration[key] != null) || record(record(entry.source.flags).dnd5e).isTemporary === true) { issue('Enchantment duration needs world-time context.'); continue; }
        if (entry.changesIssue) { issue(entry.changesIssue); continue; }
        const filter = itemPredicate(context,entry.item,data.conditions);
        if (filter.status !== 'ready') { issue('Enchantment predicate needs context.'); continue; }
        if (!filter.matches) continue;
        for(const change of entry.changes)contributions.push({entry,item,change,issue});
    }
    for(const {entry,item,change:originalChange,issue} of contributions.sort((a,b)=>effectPriority(a.change)-effectPriority(b.change))){
        const change=legacyItemChange(item,originalChange),data=record(entry.source.system);
            if (!['initial','final'].includes(change.phase) || needsOriginContext(change)) { issue(`${change.key}: enchantment phase/origin is not mapped.`); continue; }
            if(isRollRule(change)) {
                const plan=rulePlans[String(item._id)]??={entries:[],issues:[]};
                plan.entries.push({...entry,source:{...entry.source,system:{...data,conditions:bindItemPredicate(context,entry.item!,data.conditions)}},eligibility:'eligible',changes:[{...change,phase:'initial',conditions:bindItemPredicate(context,entry.item!,change.conditions)}]});
                applied++; continue; // Conditions are evaluated when this item supplies a roll.
            }
            const predicate = itemPredicate(context,entry.item!,change.conditions);
            if (predicate.status !== 'ready') { issue(`${change.key}: predicate needs context.`); continue; }
            if (!predicate.matches) continue;
            const legacyDamage=applyLegacyItemDamage(item,change,issue);
            if(legacyDamage!==undefined){applied+=legacyDamage;continue;}
            const selector = /^activities\[([a-z]+)\]\.([a-zA-Z0-9_.]+)$/.exec(change.key);
            const keys = change.key === 'system.ability' && item.type !== 'spell'
                ? Object.entries(record(record(item.system).activities)).filter(([, value]) => record(value).type === 'attack').map(([id]) => `system.activities.${id}.attack.abilities`)
                : selector ? Object.entries(record(record(item.system).activities)).filter(([, value]) => record(value).type === selector[1]).map(([id]) => `system.activities.${id}.${selector[2]}`) : [change.key];
            for (const key of keys) {
                const creatureField=applyItemCreatureField(context,entry.item!,item,key,change,issue);
                if(creatureField!==undefined){if(creatureField)applied++;continue;}
                const consumptionField=applyItemConsumptionFormula(item,key,change,issue);
                if(consumptionField!==undefined){if(consumptionField)applied++;continue;}
                const damageField=applyItemDamageField(item,key,change,context,issue);
                if(damageField!==undefined){if(damageField)applied++;continue;}
                const activityField=itemActivityRollField(item,key);
                if(activityField&&!validProjectionParents(item,key)){issue(`${key}: activity field parent is malformed.`);continue;}
                const stored=pathValue(item,key),previous=stored===undefined?activityField?.initial:stored,numeric=itemNumericTarget(String(item.type),key,item),booleanDefault=itemBooleanDefault(item,key); let value: unknown;
                if (key === 'system.properties' || activityField?.kind==='set') {
                    value=itemSetChange(previous,change);
                    if(value===null){issue(`${key}: invalid set or unsupported operation.`);continue;}
                } else if (activityField?.kind==='string'||itemStringTarget(key)) {
                    value=itemStringChange(context,entry.item!,previous,change.operation,change.value);
                    if(value===null){issue(`${key}: text operation or explicit reference is unavailable.`);continue;}
                } else if(numeric){
                    if(!validProjectionParents(item,key)){issue(`${key}: numeric parent data is malformed.`);continue;}
                    const result=itemNumericChange(numeric,previous,change,context);
                    if('issue' in result){issue(`${key}: ${result.issue}`);continue;}
                    value=result.value;
                } else if (activityField?.kind==='formula'||itemResourceField(item,key)==='formula'||itemActivityControl(item,key)==='formula'||['system.armor.magicalBonus', 'system.magicalBonus', 'system.damage.bonus', 'system.range.value'].includes(key)) {
                    if(!validProjectionParents(item,key)){issue(`${key}: formula parent data is malformed.`);continue;}
                    value = composeFormulaEffect606(previous, change.value, change.operation);
                    if (value === null) { issue(`${key}: formula operation needs context.`); continue; }
                } else if (booleanDefault!==undefined) {
                    if(!validProjectionParents(item,key)||previous!==undefined&&typeof previous!=='boolean'){
                        issue(`${key}: Boolean starting value is unavailable.`);continue;
                    }
                    const result=applyBooleanField(previous===undefined?booleanDefault:previous as boolean,change.operation,change.value,context.bindings);
                    if(!('value' in result)){issue(`${key}: ${result.reason}`);continue;}
                    value=result.value;
                } else if (['system.activation', 'system.duration', 'system.range', 'system.target'].includes(key) && change.operation === 'override') {
                    // Native CastActivity serializes these schema overrides as
                    // JSON. They describe the spell; they do not run a timer,
                    // place a template or mutate the actor's stored spell.
                    let parsed: unknown = change.value;
                    if (typeof parsed === 'string') {
                        try { parsed = parsed.length <= 16384 ? JSON.parse(parsed) : null; }
                        catch { parsed = null; }
                    }
                    const plain = (input: unknown, depth = 0): boolean => {
                        if (depth > 4) return false;
                        if (input === null || ['string', 'boolean'].includes(typeof input)) return true;
                        if (typeof input === 'number') return Number.isFinite(input);
                        return !!input && typeof input === 'object' && !Array.isArray(input) && Object.entries(input).every(([key, value]) =>
                            !['__proto__', 'prototype', 'constructor'].includes(key) && plain(value, depth + 1));
                    };
                    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || !plain(parsed)) { issue(`${key}: invalid schema override.`); continue; }
                    value = structuredClone(parsed);
                }
                else { issue(`${key}: item contribution is not mapped yet.`); continue; }
                setProjectedValue(item, key, value);
                if (key === 'system.rarity' && typeof value === 'string') setProjectedValue(item, 'system.rarities', value ? [value] : []);
                applied++;
            }
    }
    const rollRules:Record<string,CatalogRollRules>=Object.create(null);
    for(const [id,plan] of Object.entries(rulePlans))rollRules[id]=collectRollRules(plan);
    return { actor, applied, rollRules, issues: [...new Set(issues)], unresolvedItems };
}
