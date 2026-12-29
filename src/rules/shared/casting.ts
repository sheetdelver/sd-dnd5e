import {preparedAbilityCombat} from './ability-combat';
import {boundFormula} from '../activities/formulas';
import {rollBonus} from './bonus';
import type { RuleCell, RuleSection } from '../model';
import type { RulesContext } from './context';
import { record, text, number, itemName, pathValue } from './source';
import { deterministicFormula606 as formula } from '../../logic/preparation/deterministic-formula';
import { CASTING_PROGRESSIONS, PACT_SLOTS, SPELL_SLOTS } from '../classes/casting-progression';

interface Caster {
    item: Record<string, unknown>; selected: Record<string, unknown>;
    casting: Record<string, unknown>; level: number | null; progression: string; reason?: string;
}
const NOTE = 'Shared class preparation includes mapped initial effects and conditions. Activity-specific overrides are shown on the activity.';
const integer = (value: unknown) => { const n = number(value); return n !== null && Number.isInteger(n) && n >= 0 ? n : null; };

function casters(context: RulesContext): Caster[] {
    const classes = context.owned.filter(item => item.type === 'class' && record(item.system).identified !== false);
    return classes.map(item => {
        const data = record(item.system), identifier = text(data.identifier);
        const subclasses = context.owned.filter(child => child.type === 'subclass' && identifier && record(child.system).classIdentifier === identifier);
        const selected = subclasses.length === 1 && (text(record(record(subclasses[0].system).spellcasting).progression) ?? 'none') !== 'none' ? subclasses[0] : item;
        const casting = record(record(selected.system).spellcasting), progression = text(casting.progression) ?? 'none';
        const reason = subclasses.length > 1 || identifier && classes.filter(c => record(c.system).identifier === identifier).length > 1
            ? 'Class/subclass identity is ambiguous.' : record(selected.system).identified === false ? 'Subclass casting data is concealed.' : undefined;
        return { item, selected, casting, level: integer(data.levels), progression, ...(reason ? { reason } : {}) };
    });
}

function casterLevel(all: Caster[], pool: 'spell' | 'pact', context: RulesContext): number | null {
    // An unknown progression could contribute to either pool. Do not silently drop it.
    if (all.some(c => c.reason || c.progression !== 'none' && !Object.hasOwn(CASTING_PROGRESSIONS, c.progression))) return null;
    const relevant = all.filter(c => CASTING_PROGRESSIONS[c.progression]?.pool === pool);
    let total = 0;
    for (const caster of relevant) {
        const config = CASTING_PROGRESSIONS[caster.progression];
        if (caster.level === null || config.rounding === 'edition' && !context.options.rulesVersion) return null;
        const roundUp = config.rounding === 'up' || config.rounding === 'edition' && context.options.rulesVersion === 'modern';
        let contribution = (roundUp ? Math.ceil : Math.floor)(caster.level / config.divisor);
        // Native single-class exception is conditional on a nonzero contribution.
        if (relevant.length === 1 && config.divisor > 1 && contribution) contribution = Math.ceil(caster.level / config.divisor);
        total += contribution;
    }
    return total;
}

function slotOverride(source: Record<string, unknown>): { value: number | null; invalid: boolean } {
    const raw = source.override;
    if (raw === undefined || raw === null || raw === '') return { value: null, invalid: false };
    const n = typeof raw === 'string' && raw.trim() ? Number(raw) : number(raw);
    return n !== null && Number.isFinite(n) ? { value: Math.max(0, Math.trunc(n)), invalid: false } : { value: null, invalid: true };
}
function slotCell(context:RulesContext,key: string, label: string, source: unknown, maximum: number | null, pact = false): RuleCell {
    const data = record(source), override = slotOverride(data);
    const preparedMax = override.invalid ? null : override.value ?? maximum;
    const stored = data.value === undefined ? 0 : integer(data.value);
    const preparedCurrent=stored===null||preparedMax===null?null:pact?Math.min(stored,preparedMax):stored;
    const final=(field:string,base:number|null)=>{
        const result=context.finalNumbers?.[`system.spells.${key}.${field}`];
        return result?result.reason?null:integer(result.value):base;
    };
    const max=final('max',preparedMax),current=final('value',preparedCurrent);
    const value = max === null || current === null ? null : `${current} / ${max}`;
    return { id: key, label, value, state: value === null ? 'pending' : 'base',
        ...(max !== null && current !== null ? { edit: { label, path: `system.spells.${key}.value`, kind: 'number' as const, value: current, min: 0, max } } : {}), note: value === null
        ? 'Slot progression, override, counter or effect needs valid data.'
        : `Current slots / maximum${override.value !== null ? ' (prepared override)' : ''}. ${NOTE}` };
}

function castingValues(context: RulesContext, ability: string | null, bindings = context.bindings) {
    const system = record(context.actor.system),prof=context.proficiency;
    const prepared=ability?preparedAbilityCombat(context,ability,bindings):{attack:prof===null?null:prof+(context.conditions?.rollReduction??0),dc:prof===null?null:8+prof};
    const attack=(kind:string)=>{
        const bonus=rollBonus(pathValue(system,`rolls.attack.${kind}.bonus`),{bindings,expressions:context.expressions}).flat;
        return prepared.attack===null||bonus===null?null:prepared.attack+bonus;
    };
    return {melee:attack('msak'),ranged:attack('rsak'),dc:prepared.dc};
}

function casterSection(caster: Caster, index: number, context: RulesContext, prepared: number | null): RuleSection {
    const { casting, item, selected, level, progression } = caster;
    const ability = text(casting.ability);
    const bindings = { ...context.bindings };
    if (level !== null && selected.type === 'class') bindings['item.levels'] = level;
    const cell = (id: string, label: string, value: number | null, signed = false): RuleCell => ({
        id, label, value: caster.reason ? null : value, state: caster.reason || value === null ? 'pending' : 'base',
        ...(signed ? { format: 'signed' as const } : {}), note: caster.reason ?? (value === null ? 'A required ability, level or formula reference is unresolved.' : NOTE),
    });
    const values = castingValues(context, ability, bindings);
    const rawPreparation=record(casting.preparation).formula??'';
    const expression=typeof rawPreparation==='string'?boundFormula(rawPreparation,bindings,context.expressions):typeof rawPreparation==='number'?String(rawPreparation):null;
    const snapshot=context.preparedClassCasting?.get(selected);
    const prep=snapshot?snapshot['preparation.max']:expression===null?null:formula(expression,{});
    return { id: `casting-class-${index}`, title: `${itemName(item)} spellcasting`, ruleId: 'character/casting-class', cells: [
        { id: 'progression', label: 'Progression', state: caster.reason ? 'pending' : 'source', value: caster.reason ? null : progression, note: caster.reason },
        { id: 'ability', label: 'Casting ability', state: caster.reason ? 'pending' : 'source', value: caster.reason ? null : ability?.toUpperCase() ?? 'None configured' },
        cell('meleeAttack', 'Melee spell attack (base)', values.melee, true),
        cell('rangedAttack', 'Ranged spell attack (base)', values.ranged, true),
        cell('saveDC', 'Spell save DC (base)', values.dc),
        { id: 'preparedCount', label: 'Prepared spells counted', state: prepared === null ? 'pending' : 'source', value: prepared,
            note: prepared === null ? 'A prepared spell has an unresolved source or preparation state.' : 'Owned leveled spells prepared normally for this class. Cantrips, always-prepared and innate spells do not count.' },
        cell('preparation', 'Preparation limit (base)', prep),
        ...(selected !== item && !caster.reason ? [{ id: 'castingSource', label: 'Casting source', value: itemName(selected), state: 'source' as const }] : []),
    ] };
}

/** Shared slot pools combine class contributions. Class/subclass identities never grant casting by name. */
export interface CastingResult { slots: {key:string;label:string;level:number;maximum:number|null;current:number|null}[]; sections: RuleSection[]; spells: Map<Record<string, unknown>, RuleCell[]>;
    activityAbilities: Map<Record<string, unknown>, string | null>; defaultAbility: string | null }
export function evaluateCasting(context: RulesContext): CastingResult {
    const all = casters(context), spellLevel = casterLevel(all, 'spell', context), pactLevel = casterLevel(all, 'pact', context);
    const spells = record(record(context.actor.system).spells);
    const slots = spellLevel === null ? null : SPELL_SLOTS[Math.min(spellLevel, 20) - 1] ?? [];
    const pact = pactLevel === null ? null : [...PACT_SLOTS].reverse().find(row => row.level <= Math.min(pactLevel, 20));
    const rows = Array.from({ length: 9 }, (_, i) => slotCell(context,`spell${i + 1}`, `Level ${i + 1} slots`, spells[`spell${i + 1}`], slots === null ? null : slots[i] ?? 0));
    const pactData = record(spells.pact), pactMax = slotOverride(pactData).value ?? pact?.slots ?? 0;
    rows.push(slotCell(context,'pact', `Pact slots${pactLevel === null ? '' : pactMax ? ` · level ${pact?.tier ?? 1}` : ''}`, pactData, pactLevel === null ? null : pact?.slots ?? 0, true));
    for (const row of rows) row.slotPool = { level: row.id === 'pact' ? pact?.tier ?? 1 : Number(row.id.slice(5)), maximum: row.edit?.max ?? null, current: typeof row.edit?.value === 'number' ? row.edit.value : null };
    const pool: RuleSection = { id: 'casting-slots', title: 'Spell slots (base)', ruleId: 'character/casting-slots', cells: rows };
    const mapped = spellContexts(context, all);
    const classes = all.filter(c => c.reason || c.progression !== 'none').map((caster, index) => {
        const count = mapped.counts.get(caster);
        return casterSection(caster, index, context, count === undefined ? 0 : count);
    });
    return { slots: rows.map(row => ({key:row.id,label:row.label,level:row.id === 'pact' ? pact?.tier ?? 1 : Number(row.id.slice(5)),maximum:row.edit?.max ?? null,current:typeof row.edit?.value === 'number' ? row.edit.value : null})), spells: mapped.cells, activityAbilities: mapped.activityAbilities, defaultAbility: mapped.defaultAbility,
        sections: [pool, ...classes] };
}

/** Native SpellData.prepareFinalData counts into the matching class and its
 * selected subclass. Reuse the spell-origin/preparation interpretation. */
export function classPreparationCounts(context:RulesContext,preparedItems?:ReadonlySet<Record<string,unknown>>):Map<Record<string,unknown>,number|null>{
    const all=casters(context),mapped=spellContexts(context,all,preparedItems),result=new Map<Record<string,unknown>,number|null>();
    for(const caster of all){
        const count=mapped.counts.get(caster)??null;
        result.set(caster.item,count);
        const subclasses=context.owned.filter(item=>item.type==='subclass'&&record(item.system).classIdentifier===record(caster.item.system).identifier);
        if(subclasses.length===1&&record(subclasses[0].system).identified!==false)result.set(subclasses[0],count);
    }
    return result;
}

export const castingSections = (context: RulesContext): RuleSection[] => evaluateCasting(context).sections;

interface SpellOrigin { source: Record<string, unknown> | null; caster: Caster | null; reason?: string }
function spellOrigin(spell: Record<string, unknown>, context: RulesContext, all: Caster[]): SpellOrigin {
    const requested = text(record(spell.system).sourceItem);
    let source: Record<string, unknown> | null = null;
    if (requested) {
        const parts = requested.split(':'), key = parts.at(-1), type = parts.length === 2 ? parts[0] : null;
        const matches = context.owned.filter(item => (!type || item.type === type) && record(item.system).identifier === key);
        if (parts.length > 2 || matches.length !== 1 || record(matches[0]?.system).identified === false)
            return { source: null, caster: null, reason: 'The spell source identifier is missing, ambiguous or concealed.' };
        source = matches[0];
    } else {
        source = context.roots.get(spell) ?? null;
        if (context.roots.get(spell) === null) return { source: null, caster: null, reason: 'The spell advancement origin is unresolved.' };
        if (source === spell) source = null;
    }
    const root = source && !['class', 'subclass'].includes(String(source.type)) ? context.roots.get(source) : source;
    if (source && root === null) return { source, caster: null, reason: 'The granting feature has an unresolved origin.' };
    let caster: Caster | null = null;
    if (root?.type === 'class') caster = all.find(c => c.item === root) ?? null;
    else if (root?.type === 'subclass') {
        const parent = context.classOwners.get(root);
        caster = all.find(c => c.item === parent) ?? null;
        if (!caster) return { source, caster: null, reason: 'The granting subclass needs one matching class.' };
    }
    return { source, caster: caster?.progression === 'none' ? null : caster, ...(caster?.reason ? { reason: caster.reason } : {}) };
}

function spellContexts(context: RulesContext, all: Caster[],preparedItems?:ReadonlySet<Record<string,unknown>>) {
    const counts = new Map<Caster, number | null>(all.map(c => [c, c.reason ? null : 0]));
    const cells = new Map<Record<string, unknown>, RuleCell[]>();
    const fallback = text(record(record(context.actor.system).attributes).spellcasting);
    let defaultAbility: string | null = fallback ?? 'int', best = -Infinity;
    for (const caster of all.filter(c => c.progression !== 'none')) {
        const ability = text(record(record(caster.item.system).spellcasting).ability), modifier = ability ? context.bindings[`abilities.${ability}.mod`] : undefined;
        if (ability && modifier !== undefined && modifier > best) { defaultAbility = ability; best = modifier; }
    }
    if (all.some(c => c.reason)) defaultAbility = null;
    const activityAbilities = new Map<Record<string, unknown>, string | null>();
    for (const spell of context.owned.filter(item => item.type === 'spell' && record(item.system).identified !== false && (!preparedItems||preparedItems.has(item)))) {
        const data = record(spell.system), origin = spellOrigin(spell, context, all), ownAbility = text(data.ability);
        // Native SpellData.availableAbilities falls back to actor configuration, then _typeAbilityMod to INT.
        const ability = ownAbility ?? (origin.caster ? text(origin.caster.casting.ability) ?? 'int' : fallback ?? 'int');
        const unresolved = !ownAbility && origin.reason;
        const available = ownAbility ?? (origin.caster ? text(origin.caster.casting.ability) : fallback);
        activityAbilities.set(spell, unresolved ? null : available ?? defaultAbility);
        const values = castingValues(context, ability);
        const level = integer(data.level), prepared = data.prepared === undefined ? 0 : integer(data.prepared), method = text(data.method) ?? '';
        const qualifying = level !== null && level > 0 && prepared === 1 && ['spell', 'pact'].includes(method);
        const unknownPreparation = level === null || level > 0 && (prepared === null || prepared === 1 && !['', 'spell', 'pact', 'innate', 'atwill', 'ritual'].includes(method));
        if (qualifying || unknownPreparation) {
            if (origin.reason) for (const caster of all) counts.set(caster, null);
            else if (origin.caster) counts.set(origin.caster, unknownPreparation ? null : counts.get(origin.caster) === null ? null : (counts.get(origin.caster) ?? 0) + 1);
        }
        const numeric = (id: string, label: string, value: number | null, signed = false): RuleCell => ({ id, label,
            value: unresolved ? null : value, state: unresolved || value === null ? 'pending' : 'base', ...(signed ? { format: 'signed' as const } : {}),
            note: unresolved || (value === null ? 'Casting ability or bonus formula is unresolved.' : 'Shared casting context includes mapped initial effects and conditions; activity overrides are shown on the activity.') });
        cells.set(spell, [
            { id: 'grantOrigin', label: 'Granted by', value: origin.reason ? null : origin.source ? itemName(origin.source) : 'Independent spell', state: origin.reason ? 'pending' : 'source', note: origin.reason },
            { id: 'castingClass', label: 'Casting class', value: origin.reason ? null : origin.caster ? itemName(origin.caster.item) : 'No class link', state: origin.reason ? 'pending' : 'source' },
            { id: 'resolvedAbility', label: 'Casting ability (base)', value: unresolved ? null : ability.toUpperCase(), state: unresolved ? 'pending' : 'base', note: unresolved || 'Spell override, linked class/subclass, actor setting, then native INT default.' },
            { id: 'countsPrepared', label: 'Counts toward class preparation', value: unknownPreparation || qualifying && origin.reason ? null : qualifying && !!origin.caster,
                state: unknownPreparation || qualifying && origin.reason ? 'pending' : 'source' },
            numeric('baseMelee', 'Melee spell attack (base)', values.melee, true),
            numeric('baseRanged', 'Ranged spell attack (base)', values.ranged, true),
            numeric('baseDC', 'Spell save DC (base)', values.dc),
        ]);
    }
    return { counts, cells, activityAbilities, defaultAbility };
}
