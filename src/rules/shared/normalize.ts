import {itemIdentifier} from './identifiers';
import { record, pathValue, text } from './source';
import { armorFormulas } from '../items/armor/calculations';

/** Native6.1.2 migration aliases. Used for source normalization and effect target shims. */
const BONUSES: Record<string, string> = {
    'attributes.concentration.bonuses.save': 'attributes.concentration.roll.bonus',
    'attributes.death.bonuses.save': 'attributes.death.roll.bonus', 'attributes.init.bonus': 'attributes.init.roll.bonus',
    ...Object.fromEntries(['mwak', 'rwak', 'msak', 'rsak'].flatMap(type => ['attack', 'damage'].map(kind => [`bonuses.${type}.${kind}`, `rolls.${kind}.${type}.bonus`]))),
    ...Object.fromEntries(['check', 'save', 'skill'].map(kind => [`bonuses.abilities.${kind}`, `rolls.ability.${kind}.bonus`])),
};
export function normalizedTarget(key: string): string {
    if (!key.startsWith('system.')) return key;
    const path = key.slice(7);
    if (Object.hasOwn(BONUSES, path)) return `system.${BONUSES[path]}`;
    return key.replace(/^(system\.abilities\.[a-z]+)\.bonuses\.(check|save)$/, '$1.$2.roll.bonus')
        .replace(/^(system\.(?:skills|tools)\.[a-zA-Z0-9_-]+)\.bonuses\.check$/, '$1.roll.bonus')
        .replace(/^(system\.attributes\.senses)\.(blindsight|darkvision|tremorsense|truesight)$/, '$1.ranges.$2')
        .replace(/^(system\.attributes\.movement)\.(walk|fly|swim|climb|burrow)$/, '$1.speeds.$2');
}
function set(object: Record<string, unknown>, path: string, value: unknown) {
    const parts = path.split('.'); if (parts.some(part => ['__proto__', 'prototype', 'constructor'].includes(part))) return;
    let target = object;
    for (const part of parts.slice(0, -1)) { if (!target[part] || typeof target[part] !== 'object') target[part] = {}; target = record(target[part]); }
    target[parts.at(-1)!] = value;
}
function migrateBonuses(object: Record<string, unknown>, paths: Record<string, string>) {
    for (const [old, current] of Object.entries(paths)) {
        const value = pathValue(object, old);
        if (pathValue(object, current) === undefined && value) set(object, current, value);
    }
}
function movement(raw: unknown) {
    const source = record(raw); if (!Object.keys(source).length) return;
    source.speeds ??= {};
    for (const key of ['walk', 'burrow', 'climb', 'fly', 'swim']) if (Object.hasOwn(source, key) && !Object.hasOwn(record(source.speeds), key)) {
        record(source.speeds)[key] = source[key]; delete source[key];
    }
}
/** Private clone only. Older persisted shapes remain valid inputs after a system upgrade. */
export function normalizeCharacterSource(source: unknown): Record<string, unknown> {
    const actor = structuredClone(record(source)), system = record(actor.system), attributes = record(system.attributes), ac = record(attributes.ac);
    if (actor.type === 'character') delete attributes.quality; // Vehicle-only schema field; never a character initiative bonus.
    delete attributes.encumbrance; // Native non-persisted model; derive from source/effects.
    for (const key of ['bonus','min','cover']) delete ac[key];
    for (const key of ['check','save','skill','tool']) delete record(record(record(system.rolls).ability)[key]).proficiency;
    migrateBonuses(system, BONUSES);
    for (const ability of Object.values(record(system.abilities))) migrateBonuses(record(ability), { 'bonuses.check': 'check.roll.bonus', 'bonuses.save': 'save.roll.bonus' });
    for (const group of ['skills', 'tools']) for (const entry of Object.values(record(system[group]))) migrateBonuses(record(entry), { 'bonuses.check': 'roll.bonus' });
    if ((typeof ac.value === 'number' || typeof ac.value === 'string' && ac.value.trim() !== '') && Number.isFinite(Number(ac.value)) && !Object.hasOwn(armorFormulas, String(ac.calc))) { ac.override = Number(ac.value); delete ac.value; }
    const calc = text(ac.calc);
    if (calc) {
        if (calc === 'custom') ac.formulas ??= [{ formula: ac.formula }];
        else if (calc === 'flat' && !Object.hasOwn(ac, 'override')) ac.override = ac.flat;
        else if (calc === 'natural') ac.calcs ??= ['natural'];
        else if (calc !== 'default' && calc !== 'flat') ac.calcs ??= ['unarmored', 'armored', calc];
        delete ac.calc; delete ac.formula;
    }
    const init = record(attributes.init);
    if (typeof init.value === 'number' && init.value && typeof init.bonus !== 'string') {
        init.roll ??= {};
        const roll = record(init.roll);
        roll.bonus = roll.bonus ? `${roll.bonus} ${init.value < 0 ? '-' : '+'} ${Math.abs(init.value)}` : String(init.value);
    }
    movement(attributes.movement);
    delete record(attributes.movement).multiplier; // Non-persisted; initial effects set it after normalization.
    for (const item of Array.isArray(actor.items) ? actor.items.map(record) : []) {
        const data = record(item.system); movement(data.movement);
        const identifier=itemIdentifier(item);if(identifier&&!text(data.identifier))data.identifier=identifier;
        if (data.rarities === undefined && typeof data.rarity === 'string') data.rarities = data.rarity ? [data.rarity] : [];
        if(item.type==='spell'){
            // Native SpellData5.1/5.3 migrations, shared by casting, effects and
            // spending. Current method/prepared fields take precedence.
            const preparation=record(data.preparation);
            if(data.preparation!==undefined&&data.preparation!==null&&typeof data.preparation==='object'&&!Array.isArray(data.preparation)){
                if(preparation.mode==='always'){
                    if(!Object.hasOwn(data,'method'))data.method='spell';
                    if(!Object.hasOwn(data,'prepared'))data.prepared=2;
                }else{
                    if(!Object.hasOwn(data,'method')&&typeof preparation.mode==='string'&&preparation.mode)data.method=preparation.mode==='prepared'?'spell':preparation.mode;
                    if(!Object.hasOwn(data,'prepared')&&typeof preparation.prepared==='boolean')data.prepared=Number(preparation.prepared);
                }
                delete data.preparation;
            }
            if(typeof data.sourceClass==='string'){
                if(data.sourceClass)data.sourceItem=`class:${data.sourceClass}`;
                delete data.sourceClass;
            }
        }
        // ScaleValue migrations precede inherited level lookup. Native truthy
        // n/die aliases overwrite the current fields and remain in source data.
        const advances=Array.isArray(data.advancement)?data.advancement:Object.values(record(data.advancement));
        for(const raw of advances){
            const advancement=record(raw),config=record(advancement.configuration);
            if(advancement.type!=='ScaleValue')continue;
            if(config.type==='numeric')config.type='number';
            if(config.type==='dice')for(const rawStep of Object.values(record(config.scale))){
                const step=record(rawStep);
                if(step.n)step.number=step.n;
                if(step.die)step.faces=step.die;
            }
        }
        for (const raw of Object.values(record(data.activities))) {
            const activity = record(raw), save = record(activity.save);
            // Native Enchant/Summon/Transform migrations move truthy selectors,
            // including replacing a previously stored visibility identifier.
            if (['enchant','summon','transform'].includes(String(activity.type))) {
                const settings=record(activity[String(activity.type)]);
                if(settings.identifier && (activity.visibility===undefined || activity.visibility!==null && typeof activity.visibility==='object' && !Array.isArray(activity.visibility))){
                    activity.visibility={...record(activity.visibility),identifier:settings.identifier};
                    delete settings.identifier;
                }
            }
            // BaseSaveActivityData.migrateData: only Save uses a SetField here;
            // Check/Attack abilities remain scalar. Invalid identifiers stay invalid.
            if (activity.type === 'save' && typeof save.ability === 'string') save.ability = save.ability ? [save.ability] : [];
            // Check.associated is a SetField; native ArrayField cleaning wraps a
            // scalar string (the installed Maze entry still uses "inv").
            const check=record(activity.check);
            if(activity.type==='check'&&typeof check.associated==='string')check.associated=[check.associated];
        }
        if (item.type === 'container') {
            // Native ContainerData migration; normalize privately, never write migrations here.
            data.quantity = 1;
            const capacity = record(data.capacity);
            const hasWeightObject = capacity.weight !== null && typeof capacity.weight === 'object' && !Array.isArray(capacity.weight);
            if (capacity.type && capacity.value && capacity.count === undefined && !hasWeightObject) {
                if (capacity.type === 'weight') capacity.weight = {value:capacity.value};
                else if (capacity.type === 'items') capacity.count = capacity.value;
                delete capacity.type; delete capacity.value;
            }
        }
    }
    return actor;
}
