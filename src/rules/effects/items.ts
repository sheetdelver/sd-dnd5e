import {collectRollRules,isRollRule,type CatalogRollRules} from './roll-rules';
import type { RulesContext } from '../shared/context';
import type { EffectPlan } from './plan';
import { record, pathValue } from '../shared/source';
import { effectPriority } from './numeric';
import { setProjectedValue } from './project';
import { constantFilter606 } from '../../logic/preparation/constant-filters';
import { composeFormulaEffect606 } from '../../logic/preparation/formula-effects';
import { deterministicFormula606 as formula } from '../../logic/preparation/deterministic-formula';

/** Permanent item enchantment contributions, separate from Actor transfer effects. */
export function projectItemEnchantments(context: RulesContext, plan: EffectPlan) {
    const actor = structuredClone(context.actor), items = (Array.isArray(actor.items) ? actor.items : []).map(record);
    const rulePlans:Record<string,EffectPlan> = Object.create(null);
    const issues: string[] = []; const unresolvedItems: Record<string, string[]> = {}; let applied = 0;
    for (const entry of plan.entries) {
        if (!entry.item || entry.source.type !== 'enchantment' || entry.reason !== 'Item enchantment; not a direct character effect.') continue;
        const item = items.find(item => item._id === entry.item!._id); if (!item) continue;
        const issue = (reason: string) => { issues.push(`${entry.owner}: ${reason}`); (unresolvedItems[String(item._id)] ??= []).push(reason); };
        const duration = record(entry.source.duration), data = record(entry.source.system);
        if (['value', 'seconds', 'rounds', 'turns'].some(key => duration[key] != null) || record(record(entry.source.flags).dnd5e).isTemporary === true) { issue('Enchantment duration needs world-time context.'); continue; }
        if (entry.changesIssue) { issue(entry.changesIssue); continue; }
        const filter = constantFilter606(data.conditions);
        if (filter.status !== 'ready') { issue('Enchantment predicate needs context.'); continue; }
        if (!filter.matches) continue;
        for (const change of [...entry.changes].sort((a, b) => effectPriority(a) - effectPriority(b))) {
            if (change.phase !== 'initial' || change.replacement && change.replacement !== 'target') { issue(`${change.key}: enchantment phase/origin is not mapped.`); continue; }
            if(isRollRule(change)) {
                const plan=rulePlans[String(item._id)]??={entries:[],issues:[]};
                plan.entries.push({...entry,eligibility:'eligible',changes:[change]});
                applied++; continue; // Conditions are evaluated when this item supplies a roll.
            }
            const predicate = constantFilter606(change.conditions);
            if (predicate.status !== 'ready') { issue(`${change.key}: predicate needs context.`); continue; }
            if (!predicate.matches) continue;
            const selector = /^activities\[([a-z]+)\]\.([a-zA-Z0-9_.]+)$/.exec(change.key);
            const keys = selector ? Object.entries(record(record(item.system).activities)).filter(([, value]) => record(value).type === selector[1]).map(([id]) => `system.activities.${id}.${selector[2]}`) : [change.key];
            for (const key of keys) {
                const previous = pathValue(item, key); let value: unknown;
                if (['system.properties', 'system.damage.base.types'].includes(key)) {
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
                } else if (['name', 'img', 'system.rarity', 'system.description.value', 'system.method'].includes(key) || /^system\.activities\.[a-zA-Z0-9_-]+\.attack\.ability$/.test(key)) {
                    if (typeof change.value !== 'string' || !['add', 'override'].includes(change.operation)) { issue(`${key}: text operation is not mapped.`); continue; }
                    const delta = change.value.replaceAll('{}', String(previous ?? ''));
                    value = change.operation === 'add' ? String(previous ?? '') + delta : delta;
                } else if (['system.armor.magicalBonus', 'system.magicalBonus'].includes(key) || /^system\.activities\.[a-zA-Z0-9_-]+\.attack\.bonus$/.test(key)) {
                    value = composeFormulaEffect606(previous, change.value, change.operation);
                    if (value === null) { issue(`${key}: formula operation needs context.`); continue; }
                } else if (['system.price.value', 'system.armor.value'].includes(key)) {
                    const before = formula(previous ?? 0, context.bindings), delta = formula(change.value, context.bindings);
                    if (before === null || delta === null) { issue(`${key}: numeric input needs context.`); continue; }
                    const operations: Record<string, () => number> = { add: () => before + delta, subtract: () => before - delta, multiply: () => before * delta, override: () => delta, upgrade: () => Math.max(before, delta), downgrade: () => Math.min(before, delta) };
                    if (!Object.hasOwn(operations, change.operation)) { issue(`${key}: numeric operation is not mapped.`); continue; }
                    value = Math.max(0, operations[change.operation]());
                } else if (key === 'system.activation' && change.operation === 'override' && change.value && typeof change.value === 'object' && !Array.isArray(change.value)) value = structuredClone(change.value);
                else { issue(`${key}: item contribution is not mapped yet.`); continue; }
                setProjectedValue(item, key, value);
                if (key === 'system.rarity' && typeof value === 'string') setProjectedValue(item, 'system.rarities', value ? [value] : []);
                applied++;
            }
        }
    }
    const rollRules:Record<string,CatalogRollRules>=Object.create(null);
    for(const [id,plan] of Object.entries(rulePlans))rollRules[id]=collectRollRules(plan);
    return { actor, applied, rollRules, issues: [...new Set(issues)], unresolvedItems };
}
