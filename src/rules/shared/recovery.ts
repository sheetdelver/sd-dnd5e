import type { CatalogOptions } from '../model';
import { prepareCharacterContext } from '../evaluate';
import { baseMaximumHP } from './health';
import { evaluateCasting } from './casting';
import { number, record, text, itemName, pathValue } from './source';
import { deterministicFormula606 as formula } from '../../logic/preparation/deterministic-formula';
import {boundFormula, simpleRollFormula} from '../activities/formulas';

export interface RecoveryChange { itemId: string | null; path: string; before: unknown; after: number; label: string }
export interface RecoveryRoll {itemId: string; path: string; before: unknown; spent: number; maximum: number; label: string; formula: string; total?: number}
export interface RecoveryPlan { type: 'short' | 'long'; newDay: boolean; changes: RecoveryChange[]; exclusions: string[]; rolls?: RecoveryRoll[] }
const valid = (n: number | null): n is number => n !== null && Number.isSafeInteger(n) && n >= 0 && n <= 1e9;

export function rolledRecoveryChange(roll: RecoveryRoll, total: number): RecoveryChange {
    if (!Number.isSafeInteger(total) || Math.abs(total) > 1e9) throw new Error('Recovery total requires manual interpretation');
    return {itemId:roll.itemId, path:roll.path, before:roll.before, label:roll.label,
        after:Math.max(0, Math.min(roll.maximum, roll.spent - total))};
}

/** Native 6.1.2 rest defaults and UsesField recovery. Pure plans; the SDK rolls during execution. */
export function planRecovery(source: unknown, options: CatalogOptions, type: 'short' | 'long', newDay: boolean): RecoveryPlan {
    const { context, sourceContext, actorIssues } = prepareCharacterContext(source, options);
    const original = sourceContext.actor, system = record(context.actor.system), attrs = record(system.attributes);
    const result: RecoveryPlan = { type, newDay, changes: [], exclusions: [], rolls:[] };
    const excluded = (label: string, reason: string) => result.exclusions.push(`${label}: ${reason}`);
    const add = (label: string, path: string, after: number | null, itemId: string | null = null) => {
        const document = itemId ? sourceContext.owned.find(item => item._id === itemId) : original;
        if (!document || !valid(after)) { excluded(label, 'the recovery value needs interpretation.'); return; }
        const before = pathValue(document, path) ?? null;
        if (before !== after) result.changes.push({ itemId, path, before, after, label });
    };
    const unresolved = actorIssues.length > 0;
    if (type === 'long') {
        const exhaustion = number(attrs.exhaustion ?? 0);
        const blocked = ['malnourished', 'dehydrated'].some(status => context.conditions?.statuses.has(status));
        if (unresolved) excluded('Exhaustion', 'unmapped effects may change exhaustion recovery.');
        else if (valid(exhaustion) && exhaustion > 0 && !blocked) add('Exhaustion', 'system.attributes.exhaustion', exhaustion - 1);
        else if (blocked) excluded('Exhaustion', 'malnourished or dehydrated.');
        if (unresolved) excluded('Hit points', 'unmapped effects may change the recovery maximum.');
        else {
            // Native computes HP recovery from the pre-rest actor, before exhaustion updates.
            const maximum = baseMaximumHP(context).value;
            add('Hit points', 'system.attributes.hp.value', maximum);
            if (number(record(attrs.hp).value) === 0 && valid(maximum) && maximum > 0) {
                add('Death successes', 'system.attributes.death.success', 0);
                add('Death failures', 'system.attributes.death.failure', 0);
            }
        }
        add('Temporary HP', 'system.attributes.hp.temp', 0);
        add('Temporary maximum HP', 'system.attributes.hp.tempmax', 0);
        const classes = context.owned.filter(item => item.type === 'class' && record(item.system).identified !== false);
        const pools = classes.map(item => {
            const data = record(item.system), hd = record(data.hd), level = number(data.levels), extra = formula(hd.additional ?? '', context.bindings);
            return { item, max: level === null || extra === null ? null : Math.max(0, level + extra), spent: number(hd.spent ?? 0), die: Number(text(hd.denomination)?.slice(1)) };
        });
        if (unresolved || !options.rulesVersion || !pools.length || pools.some(pool => !valid(pool.max) || !valid(pool.spent) || !valid(pool.die))) excluded('Hit dice', 'class pools, edition or effects need interpretation.');
        else {
            let remaining = Math.max(1, Math.floor(pools.reduce((sum, pool) => sum + pool.max!, 0) * (options.rulesVersion === 'modern' ? 1 : .5)));
            for (const pool of pools.sort((a, b) => b.die - a.die)) {
                const recovered = Math.min(pool.spent!, remaining); remaining -= recovered;
                if (recovered && text(pool.item._id)) add(`${itemName(pool.item)} hit dice spent`, 'system.hd.spent', pool.spent! - recovered, String(pool.item._id));
            }
        }
    } else excluded('Hit-die healing', 'roll and apply healing separately; this recovery does not spend hit dice.');

    for (const cell of evaluateCasting(context).sections.find(section => section.ruleId === 'character/casting-slots')?.cells ?? []) {
        if (type === 'short' && cell.id !== 'pact' || !cell.edit?.max) continue;
        if (unresolved) excluded(cell.label, 'unmapped effects may change slot capacity.');
        else add(cell.label, cell.edit.path, cell.edit.max);
    }
    for (const [key, raw] of Object.entries(record(system.resources))) {
        const resource = record(raw);
        if (/^[a-zA-Z0-9_-]+$/.test(key) && resource[type === 'long' ? 'lr' : 'sr'] === true) add(text(resource.label) ?? key, `system.resources.${key}.value`, number(resource.max));
    }
    const periods = type === 'long' ? ['lr', 'sr'] : ['sr'];
    if (newDay && options.manualDailyRecovery === true) periods.unshift('day', 'dawn', 'dusk');
    if (newDay && options.manualDailyRecovery === undefined) excluded('Daily recovery', 'calendar recovery settings are unavailable.');
    else if (newDay && options.manualDailyRecovery === false) excluded('Daily recovery', 'managed by the Foundry calendar.');
    for (const item of context.owned) {
        const data = record(item.system), id = text(item._id);
        if (!id || data.identified === false) continue;
        const bindings = { ...context.bindings };
        const max = formula(record(data.uses).max ?? '', bindings); if (max !== null) bindings['item.uses.max'] = max;
        const pools = [{ name: itemName(item), path: 'system.uses', uses: record(data.uses) }, ...Object.entries(record(data.activities)).map(([key, value]) => ({ name: `${itemName(item)} · ${text(record(value).name) ?? key}`, path: `system.activities.${key}.uses`, uses: record(record(value).uses) }))];
        for (const pool of pools) {
            const rows = Array.isArray(pool.uses.recovery) ? pool.uses.recovery.map(record) : [];
            const periodOf = (row: Record<string, unknown>) => { const p = text(row.period) ?? 'lr'; return p.startsWith('@scale.') ? context.periods[p.slice(1)] : p; };
            if (rows.some(row => !periodOf(row))) { excluded(pool.name, 'recovery period needs a resolved class scale.'); continue; }
            const period = periods.find(p => rows.some(row => periodOf(row) === p));
            const row = rows.find(row => periodOf(row) === period);
            if (!period || !row || !/^[\w.-]+$/.test(pool.path)) continue;
            const maximum = formula(pool.uses.max, bindings), spent = number(pool.uses.spent ?? 0);
            if (unresolved || context.itemIssues?.[id]?.length || !valid(maximum) || !valid(spent)) { excluded(pool.name, 'use limits or effects need interpretation.'); continue; }
            const recoveryType = text(row.type) ?? 'recoverAll';
            if (recoveryType === 'recoverAll') add(`${pool.name} uses spent`, `${pool.path}.spent`, 0, id);
            else if (recoveryType === 'loseAll') {
                if (record(data.uses).autoDestroy || data.autoDestroy) excluded(pool.name, 'depletion may destroy the item; handle it in Foundry.');
                else add(`${pool.name} uses spent`, `${pool.path}.spent`, maximum, id);
            } else if (recoveryType === 'formula') {
                const delta = formula(row.formula, bindings);
                if (newDay && ['day', 'dawn', 'dusk'].includes(period) && options.restVariant === 'gritty') excluded(pool.name, 'multi-day recovery requires manual resolution.');
                else if (delta === null) {
                    const expression = typeof row.formula === 'string' ? boundFormula(row.formula, bindings, context.expressions) : null;
                    if (!expression || !simpleRollFormula(expression)) excluded(pool.name, 'recovery formula requires manual resolution.');
                    else if (record(data.uses).autoDestroy || data.autoDestroy) excluded(pool.name, 'rolled recovery may deplete and destroy this item; handle it in Foundry.');
                    else result.rolls!.push({itemId:id, path:`${pool.path}.spent`, before:pathValue(sourceContext.owned.find(item => item._id === id), `${pool.path}.spent`) ?? null,
                        spent, maximum, formula:expression, label:`${pool.name} uses spent`});
                }
                else if (!Number.isSafeInteger(delta)) excluded(pool.name, 'fractional recovery requires manual resolution.');
                else if ((record(data.uses).autoDestroy || data.autoDestroy) && spent - delta >= maximum) excluded(pool.name, 'depletion may destroy the item; handle it in Foundry.');
                else add(`${pool.name} uses spent`, `${pool.path}.spent`, Math.max(0, Math.min(maximum, spent - delta)), id);
            } else excluded(pool.name, 'unknown recovery type.');
        }
    }
    const events = type === 'long' ? ['longRest', 'shortRest'] : ['shortRest'];
    for (const document of [context.actor, ...context.owned]) for (const raw of Array.isArray(document.effects) ? document.effects : []) {
        if (events.includes(String(record(record(raw).duration).expiry))) { excluded('Rest-expiring effects', 'remove the relevant effects in Foundry; automatic expiry is not mapped.'); break; }
    }
    result.exclusions = [...new Set(result.exclusions)];
    return result;
}
