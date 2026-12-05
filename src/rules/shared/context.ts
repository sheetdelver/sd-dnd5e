import {actorResourceNumbers} from './actor-resources';
import type {classHitDice} from './health';
import type {ClassCasting} from './class-casting';
import {bindExperience} from './experience';
import {currencyNumbers} from './currency';
import type {ItemProficiency} from './item-proficiency';
import {communicationNumbers} from './communication';
import type {CatalogRollRules} from '../effects/roll-rules';
import type { EffectModeState } from '../../logic/preparation/mode-effects';
import type { CatalogOptions } from '../model';
import { advancements, resolveScales, rebuildDiceScale, type ScaleResult } from './progression';
import { number, record, text } from './source';
import type { ConditionState } from './conditions';
import type {EffectApplicationProbe} from '../effects/application-state';

export interface RulesContext {
    /** Private source-based creation probe; never a prepared Actor or a world cache. */
    effectApplicationState?:EffectApplicationProbe;
    creatureTypePrepared?: boolean;
    experiencePrepared?: boolean;
    preparedClassHitDice?: Map<Record<string,unknown>,ReturnType<typeof classHitDice>>;
    preparedClassCasting?: Map<Record<string,unknown>,ClassCasting>;
    preparedItemProficiencies?: Map<Record<string,unknown>,ItemProficiency>;
    /** Earlier formula inputs retained when constructing fresh execution views. */
    preparedFormulaInputs?: {bindings:Record<string,number>; expressions:Record<string,string>};
    /** Named counters and recovery flags before final effects, for prepared roll filters. */
    preparedActorResources?: Record<string,number|boolean|string|null>;
    /** Species hover prepared once before initial effects. */
    speciesAttributesPrepared?: boolean;
    preparedHover?: boolean | null;
    preparedSpecialSenses?: string | null;
    /** Final scale formula aliases; prepared consumers retain expressions. */
    finalScaleExpressions?: Record<string,string|null>;
    finalScalePeriods?: Record<string,string|null>;
    /** Complete pre-collected binary statuses for effect predicates; undefined means unknown. */
    predicateStatuses?: Set<string>;
    /** Late deterministic expressions whose earlier derived consumers stay cached. */
    finalCachedFormulas?: Record<string, string | null>;
    /** Final trait fields, separate from cached condition/preparation inputs. */
    finalTraits?: Record<string, { value: string[] | string | null; reason?: string }>;
    /** Private final formula projection for fresh actions; never prepared caches. */
    executionModeStates?: Record<string, EffectModeState>;
    executionActor?: Record<string, unknown>;
    /** Immutable entry values for final-phase predicates; never arbitrary source traversal. */
    phaseNumbers?: Record<string, number | null>;
    /** Qualified numeric fields after the final pass, including unresolved results. */
    finalNumbers?: Record<string, { value: number | null; reason?: string }>;
    rollRules?: CatalogRollRules;
    itemRollRules?: Record<string,CatalogRollRules>;
    conditions?: ConditionState;
    itemIssues?: Record<string, string[]>;
    modeStates?: Record<string, EffectModeState>;
    options: CatalogOptions;
    actor: Record<string, unknown>;
    owned: Record<string, unknown>[];
    level: number | null;
    proficiency: number | null;
    expressions: Record<string, string>;
    bindings: Record<string, number>;
    periods: Record<string, string>;
    roots: Map<Record<string, unknown>, Record<string, unknown> | null>;
    classOwners: Map<Record<string, unknown>, Record<string, unknown> | null>;
    scales: Map<Record<string, unknown>, ScaleResult[]>;
    grants: Map<Record<string, unknown>, Record<string, unknown>[]>;
}
const originId = (value: unknown): string | null => text(value)?.split('.')[0] ?? null;

/** Resolve only a unique, owned numeric advancement; arbitrary persisted system.scale is not authority. */
export function ownedScale(context:RulesContext,key:string):ScaleResult | null {
    const match=/^system\.scale\.([\w-]+)\.([\w-]+)\.(?:value|number|faces|modifiers|period)$/.exec(key);
    if(!match)return null;
    const owners=context.owned.filter(item=>record(item.system).identified!==false&&record(item.system).identifier===match[1]);
    if(owners.length!==1)return null;
    const scales=(context.scales.get(owners[0])??[]).filter(scale=>scale.identifier===match[2]);
    return scales.length===1?scales[0]:null;
}
export function numericScale(context:RulesContext,key:string):ScaleResult|null{
    const scale=ownedScale(context,key);
    return scale&&key.endsWith('.value')&&['number','numeric','usage','cr','distance'].includes(scale.type??'')?scale:null;
}
export function diceScale(context:RulesContext,key:string):ScaleResult|null{
    const scale=ownedScale(context,key);
    return scale?.type==='dice'&&/\.(number|faces)$/.test(key)?scale:null;
}

/** Carry initial scale effects into the rebuilt shared bindings and displayed progression once. */
export function applyScaleEffects(context:RulesContext,changes:{key:string;value:number|null;reason?:string}[]):void {
    const dice=new Map<ScaleResult,{path:string;changes:typeof changes}>();
    for(const change of changes){
        const scale=diceScale(context,change.key);if(!scale)continue;
        const row=dice.get(scale)??{path:change.key.slice(7,change.key.lastIndexOf('.')),changes:[]};
        row.changes.push(change);dice.set(scale,row);
    }
    for(const [scale,row]of dice){
        rebuildDiceScale(scale,row.changes);
        for(const key of [row.path,...['number','faces','die','mods','denom'].map(field=>`${row.path}.${field}`)]){
            delete context.bindings[key];delete context.expressions[key];
        }
        if(scale.expression)context.expressions[row.path]=scale.expression;
        for(const [field,value]of Object.entries(scale.fields??{})){
            if(typeof value==='number')context.bindings[`${row.path}.${field}`]=value;
            else if(['die','denom'].includes(field)||field==='value'&&scale.expression===value)context.expressions[`${row.path}.${field}`]=value;
        }
    }
    for(const change of changes){
        const scale=numericScale(context,change.key);if(!scale)continue;
        const path=change.key.slice(7,-6);
        delete context.bindings[path];delete context.bindings[`${path}.value`];
        scale.numeric=change.reason||change.value===null?undefined:change.value;
        scale.fields=scale.numeric===undefined?{}:{value:scale.numeric};
        scale.cell={...scale.cell,state:scale.numeric===undefined?'pending':'calculated',value:scale.numeric??null,
            note:change.reason??'Owned advancement with initial effect adjustments.'};
        if(scale.numeric!==undefined){context.bindings[path]=scale.numeric;context.bindings[`${path}.value`]=scale.numeric;}
    }
}

export function buildRulesContext(source: unknown, options: CatalogOptions = {}, preparedProficiency?: number | null, preparedLevel?:number|null): RulesContext {
    const actor = record(source), owned = (Array.isArray(actor.items) ? actor.items : []).map(record);
    const visible = owned.filter(item => record(item.system).identified !== false);
    const classes = visible.filter(item => item.type === 'class');
    const levels = classes.map(item => number(record(item.system).levels));
    const classLevel = levels.length && levels.every(v => v !== null && Number.isInteger(v) && v >= 0)
        ? levels.reduce<number>((sum, v) => sum + v!, 0) : null;
    const level=preparedLevel===undefined?classLevel:preparedLevel;
    const originalId = text(record(record(actor.system).details).originalClass);
    const originalKnown = classes.filter(item => item._id === originalId).length === 1;
    const unique = (id: unknown) => { const matches = visible.filter(item => item._id === id); return matches.length === 1 ? matches[0] : null; };
    const context: RulesContext = { options, actor, owned, level, proficiency: preparedProficiency === undefined ? classLevel === null ? null : Math.floor((classLevel + 7) / 4) : preparedProficiency,
        expressions: Object.create(null), bindings: Object.create(null), periods: Object.create(null), roots: new Map(), classOwners: new Map(), scales: new Map(), grants: new Map() };
    if (context.proficiency !== null) {
        context.bindings.prof = context.proficiency;
        context.bindings['attributes.prof'] = context.proficiency;
    }
    if (level !== null) { context.bindings.detailsLevel = level; context.bindings['details.level'] = level; }
    const abilities = record(record(actor.system).abilities);
    for (const key of ['str', 'dex', 'con', 'int', 'wis', 'cha']) {
        context.bindings[`abilities.${key}.max`] = number(record(abilities[key]).max) ?? 20;
        const value = number(record(abilities[key]).value);
        if (value !== null) {
            context.bindings[`abilities.${key}.value`] = value;
            context.bindings[`abilities.${key}.mod`] = Math.floor((value - 10) / 2);
        }
    }
    for(const [key,value]of Object.entries(communicationNumbers(actor)))if(value!==null)context.bindings[key.slice(7)]=value;
    for(const [key,value]of Object.entries(currencyNumbers(actor)))if(value!==null)context.bindings[key]=value;
    for(const [key,value]of Object.entries(actorResourceNumbers(actor)))if(value!==null)context.bindings[key]=value;
    bindExperience(context);
    const parents = new Map<Record<string, unknown>, Set<Record<string, unknown>>>();
    for (const owner of visible) {
        const granted = new Set<Record<string, unknown>>();
        for (const grant of advancements(owner).filter(a => a.type === 'ItemGrant')) {
            for (const id of Object.keys(record(record(grant.value).added))) {
                const child = unique(id);
                if (child && child !== owner) { granted.add(child); const links = parents.get(child) ?? new Set(); links.add(owner); parents.set(child, links); }
            }
        }
        for (const child of visible) {
            const flags = record(record(child.flags).dnd5e);
            if (originId(flags.advancementOrigin) === owner._id && child !== owner) {
                granted.add(child); const links = parents.get(child) ?? new Set(); links.add(owner); parents.set(child, links);
            }
        }
        context.grants.set(owner, [...granted]);
    }
    function root(item: Record<string, unknown>, seen = new Set<Record<string, unknown>>()): Record<string, unknown> | null {
        if (seen.has(item)) return null;
        seen.add(item);
        const flags = record(record(item.flags).dnd5e);
        const origin = text(flags.advancementRoot) ?? text(flags.advancementOrigin);
        if (origin) { const parent = unique(originId(origin)); return parent ? root(parent, seen) : null; }
        const links = [...(parents.get(item) ?? [])];
        if (links.length > 1) return null;
        return links.length ? root(links[0], seen) : item;
    }
    const identifierCounts = new Map<string, number>();
    for (const item of visible) { const key = text(record(item.system).identifier); if (key) identifierCounts.set(key, (identifierCounts.get(key) ?? 0) + 1); }
    for (const item of visible) {
        const data = record(item.system), key = text(data.identifier), rootItem = root(item);
        context.roots.set(item, rootItem);
        let classItem = rootItem?.type === 'class' ? rootItem : item.type === 'class' ? item : null;
        const subclass = rootItem?.type === 'subclass' ? rootItem : item.type === 'subclass' ? item : null;
        if (subclass) { const matches = classes.filter(c => record(c.system).identifier === record(subclass.system).classIdentifier); classItem = matches.length === 1 ? matches[0] : null; }
        context.classOwners.set(item,classItem);
        // Scale advancements prepare during embedding, before initial actor effects.
        const scaleLevel = rootItem === null || subclass && !classItem ? null : classItem ? number(record(classItem.system).levels) : classLevel;
        const scales = resolveScales(item, scaleLevel, originalKnown && classItem ? classItem._id === originalId : null);
        context.scales.set(item, scales);
        if (!key || identifierCounts.get(key) !== 1) continue;
        if (item.type === 'class') { const value = number(data.levels); if (value !== null && Number.isInteger(value) && value >= 0) context.bindings[`classes.${key}.levels`] = value; }
        const counts = new Map<string, number>();
        for (const scale of scales) if (scale.identifier) counts.set(scale.identifier, (counts.get(scale.identifier) ?? 0) + 1);
        for (const scale of scales) {
            if (!scale.identifier || counts.get(scale.identifier) !== 1) continue;
            const path = `scale.${key}.${scale.identifier}`;
            if (scale.expression) context.expressions[path] = scale.expression;
            if (scale.numeric !== undefined) context.bindings[path] = scale.numeric;
            if (scale.period) context.periods[path] = scale.period;
            for(const [field,value]of Object.entries(scale.fields??{})){if(typeof value==='number')context.bindings[`${path}.${field}`]=value;else if(['die','denom'].includes(field)||field==='value'&&scale.expression===value)context.expressions[`${path}.${field}`]=value;}
        }
    }
    return context;
}
