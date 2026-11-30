import {needsOriginContext} from './replacement';
import {collectRollRules,isRollRule,type CatalogRollRules} from './roll-rules';
import type { RulesContext } from '../shared/context';
import type { EffectPlan,EffectEntry,EffectChange } from './plan';
import { record, pathValue } from '../shared/source';
import { effectPriority } from './numeric';
import { setProjectedValue } from './project';
import {itemPredicate,bindItemPredicate} from './item-predicates';
import { composeFormulaEffect606 } from '../../logic/preparation/formula-effects';
import { deterministicFormula606 as formula } from '../../logic/preparation/deterministic-formula';

/** Permanent item enchantment contributions, separate from Actor transfer effects.
 * Native Item5e applies all declared initial/final changes in one priority pass.
 * Predicates see the unchanged phase-entry item snapshot, not earlier changes. */
export function projectItemEnchantments(context: RulesContext, plan: EffectPlan) {
    const actor = structuredClone(context.actor), items = (Array.isArray(actor.items) ? actor.items : []).map(record);
    // Attack abilities are a non-persisted native SetField. Enchantments seed
    // it before final activity preparation adds ordinary/default abilities.
    for (const item of items) for (const activity of Object.values(record(record(item.system).activities)).map(record)) {
        if (activity.type === 'attack') record(activity.attack).abilities = [];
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
    for(const {entry,item,change,issue} of contributions.sort((a,b)=>effectPriority(a.change)-effectPriority(b.change))){
        const data=record(entry.source.system);
            if (!['initial','final'].includes(change.phase) || needsOriginContext(change)) { issue(`${change.key}: enchantment phase/origin is not mapped.`); continue; }
            if(isRollRule(change)) {
                const plan=rulePlans[String(item._id)]??={entries:[],issues:[]};
                plan.entries.push({...entry,source:{...entry.source,system:{...data,conditions:bindItemPredicate(context,entry.item!,data.conditions)}},eligibility:'eligible',changes:[{...change,phase:'initial',conditions:bindItemPredicate(context,entry.item!,change.conditions)}]});
                applied++; continue; // Conditions are evaluated when this item supplies a roll.
            }
            const predicate = itemPredicate(context,entry.item!,change.conditions);
            if (predicate.status !== 'ready') { issue(`${change.key}: predicate needs context.`); continue; }
            if (!predicate.matches) continue;
            const selector = /^activities\[([a-z]+)\]\.([a-zA-Z0-9_.]+)$/.exec(change.key);
            const keys = change.key === 'system.ability' && item.type !== 'spell'
                ? Object.entries(record(record(item.system).activities)).filter(([, value]) => record(value).type === 'attack').map(([id]) => `system.activities.${id}.attack.abilities`)
                : selector ? Object.entries(record(record(item.system).activities)).filter(([, value]) => record(value).type === selector[1]).map(([id]) => `system.activities.${id}.${selector[2]}`) : [change.key];
            for (const key of keys) {
                const previous = pathValue(item, key); let value: unknown;
                if (['system.properties', 'system.damage.base.types'].includes(key) || /^system\.activities\.[a-zA-Z0-9_-]+\.attack\.abilities$/.test(key)) {
                    const before = previous === undefined ? [] : previous, incoming = Array.isArray(change.value) ? change.value : [change.value];
                    if (!Array.isArray(before) || before.some(v => typeof v !== 'string') || incoming.some(v => typeof v !== 'string')) { issue(`${key}: invalid set.`); continue; }
                    const values = new Set(before as string[]);
                    if (change.operation === 'override') value = incoming;
                    else if (change.operation === 'add' || change.operation === 'subtract') {
                        for (const delta of incoming as string[]) {
                            if (change.operation === 'subtract' || delta.startsWith('-')) values.delete(delta.replace(/^-\s*/, '')); else values.add(delta);
                        }
                        value = [...values];
                    } else { issue(`${key}: set operation is not mapped.`); continue; }
                } else if (['name', 'img', 'system.rarity', 'system.description.value', 'system.method', 'system.ability', 'system.attunement', 'system.price.denomination', 'system.weight.units'].includes(key) || /^system\.activities\.[a-zA-Z0-9_-]+\.(?:attack\.ability|save\.dc\.calculation|check\.dc\.calculation)$/.test(key)) {
                    if (typeof change.value !== 'string' || !['add', 'override'].includes(change.operation)) { issue(`${key}: text operation is not mapped.`); continue; }
                    const delta = change.operation==='override'?change.value.replace('{}',String(previous??'')):change.value;
                    value = change.operation === 'add' ? String(previous ?? '') + delta : delta;
                } else if (['system.armor.magicalBonus', 'system.magicalBonus', 'system.uses.max', 'system.damage.bonus', 'system.range.value'].includes(key) || /^system\.damage\.(?:base|versatile)\.(?:bonus|custom\.formula)$/.test(key) || /^system\.activities\.[a-zA-Z0-9_-]+\.(?:attack\.bonus|healing\.(?:bonus|custom\.formula)|damage\.critical\.bonus|(?:save|check)\.dc\.formula|flat\.(?:attack|save))$/.test(key)) {
                    value = composeFormulaEffect606(previous, change.value, change.operation);
                    if (value === null) { issue(`${key}: formula operation needs context.`); continue; }
                } else if (['system.price.value', 'system.armor.value', 'system.weight.value', 'system.proficient', 'system.prepared', 'system.strength'].includes(key) || /^system\.damage\.(?:base|versatile)\.(?:number|denomination)$/.test(key)) {
                    const before = formula(previous ?? 0, context.bindings), delta = formula(change.value, context.bindings);
                    if (before === null || delta === null) { issue(`${key}: numeric input needs context.`); continue; }
                    const operations: Record<string, () => number> = { add: () => before + delta, subtract: () => before - delta, multiply: () => before * delta, override: () => delta, upgrade: () => Math.max(before, delta), downgrade: () => Math.min(before, delta) };
                    if (!Object.hasOwn(operations, change.operation)) { issue(`${key}: numeric operation is not mapped.`); continue; }
                    value = Math.max(0, operations[change.operation]());
                } else if (/^system\.activities\.[a-zA-Z0-9_-]+\.attack\.flat$/.test(key) || /^system\.damage\.(?:base|versatile)\.custom\.enabled$/.test(key) || /^system\.activities\.[a-zA-Z0-9_-]+\.healing\.custom\.enabled$/.test(key)) {
                    if(change.value!==null&&!['boolean','string','number'].includes(typeof change.value)){issue(`${key}: invalid Boolean delta.`);continue;}
                    const before=Boolean(previous),delta=change.value==='false'?false:Boolean(change.value);
                    const operations:Record<string,()=>boolean>={add:()=>before||delta,subtract:()=>before!==delta,multiply:()=>before&&delta,override:()=>delta,upgrade:()=>before||delta,downgrade:()=>before&&delta};
                    if(!Object.hasOwn(operations,change.operation)){issue(`${key}: Boolean operation is not mapped.`);continue;}
                    value=operations[change.operation]();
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
