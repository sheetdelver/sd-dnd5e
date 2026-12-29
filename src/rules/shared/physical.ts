import {currencyNumbers} from './currency';
import type { RuleCell, RuleSection } from '../model';
import type { RulesContext } from './context';
import { number, record, text, itemName } from './source';
import {boundConstant} from '../activities/formulas';
import { convertWeight606 } from '../../logic/preparation/physical';
import {containerCells} from '../items/containers/capacity';
import {actorSize,SIZE_LABELS} from '../effects/actor-strings';

const TYPES = new Set(['weapon', 'equipment', 'consumable', 'tool', 'loot', 'container']);
const UNITS = new Set(['lb', 'kg', 'tn', 'Mg']);
const SIZES = ['tiny', 'sm', 'med', 'lg', 'huge', 'grg'];
const CAPACITY = [.5, 1, 1, 2, 4, 8];
const THRESHOLDS = { lb: [5, 10, 15], kg: [2.5, 5, 7.5] };
const tenth = (n: number) => Math.round(n * 10) / 10;
const positive = (value: unknown, initial: number) => { const n = value === undefined ? initial : number(value); return n !== null && n >= 0 ? n : null; };
interface Weight { total: number; contents: number; count: number; units: string; parent: string | null; quantity: number }

/** Native6.1.2 PhysicalItem/Container and prepareEncumbrance, owned documents only. */
export function evaluatePhysical(context: RulesContext): {sections: RuleSection[]; containers: Map<string, RuleCell[]>; itemWeights: Map<string, RuleCell>; numbers:Record<string,number|null>} {
    const units = context.options.metricWeight === undefined ? null : context.options.metricWeight ? 'kg' : 'lb';
    const system = record(context.actor.system), items = context.owned.filter(item => TYPES.has(String(item.type)));
    const byId = new Map(items.map(item => [String(item._id), item]));
    const cache = new Map<string, Weight | null>(), issues = new Set<string>();
    if (byId.size !== items.length || items.some(item => !text(item._id))) issues.add('Physical item identities are missing or duplicated.');
    if (!units || context.options.currencyWeight === undefined) issues.add('Weight and currency settings are needed.');
    const coins = (raw: unknown) => {
        if (!context.options.currencyWeight) return 0;
        let total = 0;
        for (const n of Object.values(currencyNumbers({system:{currency:raw}}))) { if (n === null) return null; total += Math.floor(n); }
        return total / (units === 'kg' ? 110 : 50);
    };
    function weight(id: string, path = new Set<string>()): Weight | null {
        if (path.has(id) || path.size > 128) { issues.add('Container membership is recursive or too deep.'); return null; }
        if (cache.has(id)) return cache.get(id)!;
        const item = byId.get(id); if (!item) return null;
        const data = record(item.system), source = record(data.weight), quantity = positive(data.quantity, 1);
        const value = positive(typeof data.weight === 'number' ? data.weight : source.value, 0), itemUnits = text(source.units) ?? units;
        const parent = text(data.container), parentItem = parent ? byId.get(parent) : undefined;
        if (data.identified === false || context.itemIssues?.[id]?.length || value === null || quantity === null || !itemUnits || !UNITS.has(itemUnits) || parent && parentItem?.type !== 'container') {
            issues.add(`${itemName(item)}: weight, container or item effects need interpretation.`); cache.set(id, null); return null;
        }
        const next = new Set(path); next.add(id);
        let contents = 0, count = 0;
        if (item.type === 'container') {
            const money = coins(data.currency); if (money === null) { issues.add('Container currency is invalid.'); return null; }
            // Native container currencyWeight is expressed directly in its weight unit.
            contents = money;
            for (const child of items.filter(child => record(child.system).container === id)) {
                const held = weight(String(child._id), next); if (!held) return null;
                contents += convertWeight606(held.total, held.units, itemUnits); count += held.quantity + held.count;
            }
        }
        const properties = Array.isArray(data.properties) ? data.properties : [];
        const result = { total: item.type === 'container' ? value + (properties.includes('weightlessContents') ? 0 : contents) : value * quantity, contents, count, units: itemUnits, parent, quantity };
        cache.set(id, result); return result;
    }
    let total = coins(system.currency); if (total === null) issues.add('Character currency is invalid.');
    for (const item of items) {
        const row = weight(String(item._id));
        if (!row) total = null;
        else if (!row.parent && units && total !== null) total += convertWeight606(row.total, row.units, units);
    }
    const attrs = record(system.attributes), config = record(attrs.encumbrance), bonuses = record(config.bonuses), multipliers = record(config.multipliers);
    const size = actorSize(record(system.traits).size), index = size===null?-1:SIZES.indexOf(size), powerful = record(record(context.actor.flags).dnd5e).powerfulBuild === true;
    const strength = context.bindings['abilities.str.value'], sizeMod = index < 0 ? null : CAPACITY[Math.min(index + Number(powerful), SIZES.length - 1)];
    let maximumMultiplier:number|null=null;
    const thresholds = ['encumbered', 'heavilyEncumbered', 'maximum'].map((key, i) => {
        const bonus = boundConstant(bonuses[key] ?? '', context.bindings,context.expressions), allBonus = boundConstant(bonuses.overall ?? '', context.bindings,context.expressions);
        const multiple = boundConstant(multipliers[key] ?? '1', context.bindings,context.expressions), overall = boundConstant(multipliers.overall ?? '1', context.bindings,context.expressions);
        if(key==='maximum')maximumMultiplier=multiple===null||overall===null?null:multiple*overall;
        return !units || strength === undefined || sizeMod === null || bonus === null || allBonus === null || multiple === null || overall === null ? null
            : tenth(strength * sizeMod * THRESHOLDS[units][i] * multiple * overall) + bonus + allBonus;
    });
    const weightValue=issues.size||!units||total===null?null:tenth(total),maximum=thresholds[2];
    const percentage=(value:number|null)=>{
        if(value===null||maximum===null)return null;
        const result=Math.max(0,Math.min(100,(value*100)/maximum));
        return Number.isFinite(result)?result:null;
    };
    const numbers:Record<string,number|null>={
        'attributes.encumbrance.value':weightValue,
        'attributes.encumbrance.max':maximum,
        'attributes.encumbrance.mod':sizeMod===null||maximumMultiplier===null?null:tenth(sizeMod*maximumMultiplier),
        'attributes.encumbrance.pct':percentage(weightValue),
        ...Object.fromEntries(['encumbered','heavilyEncumbered','maximum'].map((key,i)=>[`attributes.encumbrance.thresholds.${key}`,thresholds[i]])),
        ...Object.fromEntries(['encumbered','heavilyEncumbered'].map((key,i)=>[`attributes.encumbrance.stops.${key}`,percentage(thresholds[i])]))
    };
    const row = (id:string,label:string,key:string,note?:string):RuleCell=>{
        const final=context.finalNumbers?.[`system.${key}`],value=final?final.value:numbers[key];
        return {id,label,value:value===null?null:`${tenth(value)} ${units??''}`.trim(),state:value===null?'pending':'calculated',note:final?.reason??note};
    };
    const cells = [row('weight','Carried weight','attributes.encumbrance.value',[...issues].join(' ')||'Nested contents and enabled currency weight included once.'),
        row('encumbered','Encumbered threshold','attributes.encumbrance.thresholds.encumbered'),
        row('heavy','Heavily encumbered threshold','attributes.encumbrance.thresholds.heavilyEncumbered'),
        row('capacity','Carrying capacity','attributes.encumbrance.max')];
    const finalSize=context.finalTraits?.['system.traits.size'];
    const shownSize=finalSize?actorSize(finalSize.value):size;
    cells.push({id:'size',label:'Size',state:shownSize===null?'pending':'calculated',value:shownSize===null?null:SIZE_LABELS[shownSize],note:'Final size changes do not repeat earlier carrying-capacity preparation.'});
    cells.push({ id: 'mode', label: 'Encumbrance rule', state: context.options.encumbrance ? 'source' : 'pending', value: context.options.encumbrance ?? null, note: 'Thresholds are calculated here. Recorded encumbrance conditions control movement; this view does not create conditions.' });
    const containers = new Map<string, RuleCell[]>();
    for (const item of items.filter(item => item.type === 'container')) {
        const contents = units && context.options.currencyWeight !== undefined && byId.size === items.length
            ? cache.get(String(item._id)) ?? null : null;
        containers.set(String(item._id), containerCells(item, contents, units));
    }
    const itemWeights = new Map<string, RuleCell>();
    for (const item of items) {
        const held = cache.get(String(item._id));
        itemWeights.set(String(item._id), { id: 'weight', label: 'Stack weight',
            value: held ? `${tenth(held.total)} ${held.units}` : null,
            state: held ? 'calculated' : 'pending',
            note: item.type === 'container' ? 'Includes contents unless weightless.' : 'Weight of the full stack.' });
    }
    return {numbers,itemWeights, sections:[{ id: 'character-carrying', title: 'Carrying capacity', ruleId: 'character/carrying', cells }], containers};
}

export const physicalSections = (context: RulesContext): RuleSection[] => evaluatePhysical(context).sections;
