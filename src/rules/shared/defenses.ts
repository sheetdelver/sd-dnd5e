import type { RuleCell, RuleSection } from '../model';
import type { RulesContext } from './context';
import { number, record, text, pending, pathValue } from './source';
import { armorFormulas, type ArmorFormula } from '../items/armor/calculations';
import { deterministicFormula606 as formula } from '../../logic/preparation/deterministic-formula';
import { finalCell, executionBindings } from './phase-values';

const NOTE = 'Calculated from stored configuration, equipment and mapped effects/conditions.';
const armorType = (item: Record<string, unknown>) => text(record(record(item.system).type).value);
function equipment(context: RulesContext) {
    const worn = context.owned.filter(item => item.type === 'equipment' && record(item.system).equipped === true);
    const armors = worn.filter(item => ['light', 'medium', 'heavy', 'natural'].includes(armorType(item) ?? ''));
    const shields = worn.filter(item => armorType(item) === 'shield');
    return { armor: armors[0], shield: shields[0], multiple: armors.length > 1 || shields.length > 1 };
}

function armorValue(item: Record<string, unknown> | undefined, context: RulesContext): number | null {
    if (!item) return 0;
    if (context.itemIssues?.[String(item._id)]?.length) return null;
    const data = record(item.system), armor = record(data.armor), base = number(armor.value);
    if (data.identified === false || base === null) return null;
    // Native magicAvailable: armor supports mgc; required attunement must be fulfilled.
    const magical = Array.isArray(data.properties) && data.properties.includes('mgc')
        && (data.attunement !== 'required' || data.attuned === true) && !context.conditions?.statuses.has('antimagic');
    const bonus = magical ? formula(armor.magicalBonus ?? '', context.bindings) : 0;
    return bonus === null ? null : base + bonus;
}

/** Native prepared formula list, shared by AC selection and final effects. */
export function armorFormulaCandidates(context:RulesContext):ArmorFormula[]|null{
    const ac=record(record(record(context.actor.system).attributes).ac);
    let selected = ac.calcs ?? ['unarmored', 'armored'];
    if (text(ac.calc) && Object.hasOwn(armorFormulas, String(ac.calc)) && Array.isArray(selected)) selected = [...new Set([...selected, ac.calc])];
    if (!Array.isArray(selected) || selected.some(key => typeof key !== 'string' || !Object.hasOwn(armorFormulas, key))) return null;
    if (ac.formulas !== undefined && !Array.isArray(ac.formulas)) return null;
    const candidates: ArmorFormula[] = Object.entries(armorFormulas).filter(([key])=>selected.includes(key)).map(([key,value])=>({...value,id:key,type:'base'}));
    for (const source of Array.isArray(ac.formulas) ? ac.formulas : []) {
        const custom = record(source);
        if (typeof custom.formula !== 'string' || ['armored', 'shielded'].some(key => custom[key] != null && typeof custom[key] !== 'boolean')) return null;
        candidates.push({ ...(typeof custom.label==='string'?{label:custom.label}:{}), formula: custom.formula, armored: typeof custom.armored === 'boolean' ? custom.armored : undefined, shielded: typeof custom.shielded === 'boolean' ? custom.shielded : undefined });
    }
    if (ac.calc === 'custom' && text(ac.formula)) candidates.push({ formula: String(ac.formula),label:'Custom' });
    return candidates;
}

export function armorClassCell(context: RulesContext, snapshot?: Record<string, number | null>): RuleCell {
    if (context.finalNumbers?.['system.attributes.ac.value']) return finalCell(context, 'system.attributes.ac.value', {
        id: 'baseAC', label: 'Armor class', value: null, state: 'calculated', note: NOTE,
    });
    const ac = record(record(record(context.actor.system).attributes).ac);
    const override = ac.calc === 'flat' ? number(ac.flat) ?? 0 : number(ac.override);
    const base: RuleCell = override === null ? pending('baseAC', 'Armor class (base)', 'An armor value or selected AC formula needs interpretation.')
        : {id:'baseAC',label:'Armor class',value:override,state:'base',note:NOTE};
    const put = (key:string,value:number|null) => { if(snapshot) snapshot[`attributes.ac.${key}`]=value; };
    for (const key of ['armor','shield','base','bonus','min','dex',...['str','dex','con','int','wis','cha'].map(k=>`clamped.${k}`)]) put(key,null);
    put('override',override); put('flat',number(ac.flat)??0);
    put('cover',Math.max(number(ac.cover)??0,context.conditions?.cover??0));
    const { armor, shield, multiple } = equipment(context);
    const armorAC = armor ? armorValue(armor, context) : 10, shieldAC = armorValue(shield, context);
    put('armor',armorAC);put('shield',shieldAC);
    if (armorAC === null || shieldAC === null) return base;
    const flat = number(ac.flat) ?? 0;
    const bindings: Record<string, number> = { ...context.bindings, 'attributes.ac.armor': armorAC, 'attributes.ac.shield': shieldAC, 'attributes.ac.flat': flat };
    const cap = record(record(armor?.system).armor).dex;
    if (cap != null && number(cap) === null) return base;
    for (const key of ['str', 'dex', 'con', 'int', 'wis', 'cha']) {
        const modifier = bindings[`abilities.${key}.mod`];
        if (modifier !== undefined) bindings[`attributes.ac.clamped.${key}`] = armor && armorType(armor) === 'heavy' ? 0 : Math.min(modifier, number(cap) ?? Infinity);
    }
    if (bindings['attributes.ac.clamped.dex'] !== undefined) bindings['attributes.ac.dex'] = bindings['attributes.ac.clamped.dex'];
    for (const [key,value] of Object.entries(bindings)) if(key.startsWith('attributes.ac.')) put(key.slice(14),value);
    const candidates=armorFormulaCandidates(context);if(!candidates)return base;
    const values = candidates.filter(candidate => candidate.formula && (candidate.armored === undefined || candidate.armored === !!armor)
        && (candidate.shielded === undefined || candidate.shielded === !!shield)).map(candidate => formula(candidate.formula, bindings));
    const bonus = formula(ac.bonus ?? '', bindings), minimum = formula(ac.min ?? '', bindings);
    put('bonus',bonus);put('min',minimum);
    if (values.some(value => value === null) || bonus === null || minimum === null) return base;
    const acBase = values.length ? Math.max(...values as number[]) : flat; put('base',acBase);
    const cover = Math.max(number(ac.cover) ?? 0, context.conditions?.cover ?? 0);
    return { ...base, state: 'base', value: override ?? Math.max(minimum, acBase + shieldAC + bonus + cover),
        note: `${NOTE}${multiple ? ' Multiple armor/shields are equipped; the first of each in source order is used, as in Foundry.' : ''}` };
}

const MOVEMENT: Record<string, string> = { walk: 'Walking', burrow: 'Burrowing', climb: 'Climbing', fly: 'Flying', swim: 'Swimming' };
// Native 6.1.2 uses simplified distance conversions, not physical SI conversion.
const FEET_PER_UNIT: Record<string, number> = { ft: 1, mi: 5280, m: 10 / 3, km: 10000 / 3 };
export function preparedMovement(context: RulesContext) {
    const system = record(context.actor.system), source = record(record(system.attributes).movement), speeds = record(source.speeds);
    const species = context.owned.filter(item => item.type === 'race' && record(item.system).identified !== false);
    const racial = species.length === 1 ? record(record(species[0].system).movement) : {};
    const racialSpeeds = record(racial.speeds), units = text(source.units) ?? text(racial.units) ?? context.options.distanceUnit;
    const { armor } = equipment(context), strength = context.bindings['abilities.str.value'];
    const requirement = number(record(armor?.system).strength) ?? 0;
    const ignores = record(record(context.actor.flags).dnd5e).ignoreArmorSpeedReduction === true;
    const needsStrength = armor && requirement > 0 && !ignores;
    const reduction = needsStrength && strength !== undefined && strength < requirement ? units && Object.hasOwn(FEET_PER_UNIT, units) ? 10 / FEET_PER_UNIT[units] : null : 0;
    const bonus = formula(source.bonus ?? '', context.bindings);
    const condition = context.conditions, conditionReduction = condition?.speedReduction ?? 0;
    const reduced = conditionReduction === 0 ? 0 : units && Object.hasOwn(FEET_PER_UNIT, units) ? conditionReduction / FEET_PER_UNIT[units] : null;
    const multiplier = (source.multiplier === undefined ? 1 : number(source.multiplier));
    const values = Object.fromEntries(Object.entries(MOVEMENT).map(([key]) => {
        const own = speeds[key], fallback = !own;
        const raw = fallback ? racialSpeeds[key] ?? '' : own;
        const speed = formula(raw, context.bindings);
        const unavailable = speed === null || bonus === null || reduction === null || reduced === null || multiplier === null || needsStrength && strength === undefined
            || fallback && species.length > 1 || armor && record(armor.system).identified === false;
        const restricted = condition?.noMovement || condition?.crawl && key !== 'walk';
        const remaining = Math.max(0, (restricted ? 0 : speed ?? 0) - (reduction ?? 0) - (reduced ?? 0));
        let value = unavailable ? null : remaining * multiplier! > 0 ? Math.max(0, remaining + bonus!) * multiplier! * (condition?.halfMovement ? .5 : 1) : 0;
        if (value !== null && value > 0 && condition) {
            const penalties = units === 'm' ? [3, 6, 1.5] : units === 'ft' ? [10, 20, 5] : [0, 0, 0];
            if (condition.statuses.has('heavilyEncumbered')) value = Math.max(0, value - penalties[1]);
            else if (condition.statuses.has('encumbered')) value = Math.max(0, value - penalties[0]);
            if (condition.statuses.has('exceedingCarryingCapacity')) value = Math.min(value, penalties[2]);
        }
        return [key,value];
    }));
    const hover=context.preparedHover!==undefined?context.preparedHover
        :species.length>1||source.hover!=null&&typeof source.hover!=='boolean'||racial.hover!=null&&typeof racial.hover!=='boolean'?null:source.hover===true||racial.hover===true;
    return {values,units,hover};
}
export function movementSection(context: RulesContext): RuleSection {
    const prepared = preparedMovement(context), bindings = executionBindings(context);
    const cells: RuleCell[] = Object.entries(MOVEMENT).map(([key,label])=> {
        const path = `attributes.movement.speeds.${key}`;
        const value = Object.hasOwn(context.finalCachedFormulas??{},path) ? bindings[path] ?? null : prepared.values[key];
        return {id:key,label:`${label} speed (base)`,state:value===null?'pending':'calculated',value:value===null?null:prepared.units?`${value} ${prepared.units}`:value,
            note:value===null?'Speed formula, species, armor or final effect needs interpretation.':'Prepared speed with final changes; earlier movement restrictions are not applied twice.'};
    });
    const lateHover=pathValue(context.executionActor,'system.attributes.movement.hover');
    const hover=lateHover===undefined?prepared.hover:typeof lateHover==='boolean'?lateHover:null;
    cells.push({id:'hover',label:'Hover (base)',state:hover===null?'pending':'calculated',value:hover});
    const terrainPath='system.attributes.movement.ignoredDifficultTerrain';
    const terrain=context.finalTraits?.[terrainPath]?.value ?? (context.finalTraits?.[terrainPath]?null:pathValue(context.actor,terrainPath)??[]);
    const validTerrain=Array.isArray(terrain)&&terrain.every(value=>typeof value==='string');
    cells.push({id:'ignoredDifficultTerrain',label:'Ignored difficult terrain',state:validTerrain?'calculated':'pending',value:validTerrain?terrain.join(', ')||'None':null});
    const specialPath='system.attributes.movement.special',special=context.finalTraits?.[specialPath];
    const description=special?special.value:pathValue(context.actor,specialPath)??'';
    if(description!=='' )cells.push({id:'special',label:'Special movement',state:typeof description==='string'?'calculated':'pending',value:typeof description==='string'?description:null});
    return { id: 'character-movement', title: 'Movement (base)', ruleId: 'character/movement', cells };
}
