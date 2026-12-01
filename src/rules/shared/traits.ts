import {communicationTarget} from './communication';
import {damageDefenses,HEALTH_TYPES} from './damage';
import {setProjectedValue} from '../effects/project';
import type { RuleCell, RuleSection } from '../model';
import type { RulesContext } from './context';
import { record, text, number } from './source';
import { TRAINING_606 } from '../../logic/native/6.0.6/training-identities';
import { DAMAGE_LABELS_606, CONDITION_LABELS_606, BYPASS_LABELS_606 } from '../../logic/native/6.0.6/defense-identities';

/** Names only; no trait is granted from a class/species display name. */
function labels(tree: unknown, result: Record<string, string> = Object.create(null)): Record<string, string> {
    for (const [key, value] of Object.entries(record(tree))) {
        const label = text(value) ?? text(record(value).label);
        if (label) result[key] = label;
        if (record(value).children) labels(record(value).children, result);
    }
    return result;
}
const languageLabels = labels(TRAINING_606.languages);
const names = (values: string[], known: Readonly<Record<string, string>>) => values.map(key => Object.hasOwn(known, key) ? known[key] : key).join(', ');
const strings = (value: unknown): string[] | null => value === undefined ? [] : Array.isArray(value) && value.every(v => typeof v === 'string') ? [...new Set(value)] : null;
const NOTE = 'Recorded character traits, including choices already applied by advancements. No grants are added again; effects and conditions are not composed here.';

function trait(id: string, label: string, source: unknown, known: Readonly<Record<string, string>>, damage = false): RuleCell {
    const data = record(source), values = strings(data.value), bypasses = strings(data.bypasses);
    const custom = data.custom === undefined ? '' : typeof data.custom === 'string' ? data.custom : null;
    const base: RuleCell = { id, label, state: 'source', value: null, note: NOTE };
    if (values === null || custom === null || damage && bypasses === null) return { ...base, state: 'pending', note: 'The stored trait collection needs interpretation.' };
    const display = values.map(key => {
        const name = key === 'ALL' ? 'All' : names([key], known);
        const bypass = damage && ['ALL', 'bludgeoning', 'piercing', 'slashing'].includes(key) && bypasses?.length
            ? ` (physical damage bypassed by ${names(bypasses, BYPASS_LABELS_606)})` : '';
        return name + bypass;
    });
    display.push(...custom.split(';').map(v => v.trim()).filter(Boolean));
    return { ...base, value: display.join('; ') || 'None recorded' };
}

export function traitSections(context: RulesContext): RuleSection[] {
    const traits = structuredClone(record(record(context.actor.system).traits));
    for (const [path, result] of Object.entries(context.finalTraits ?? {})) {
        if(path.startsWith('system.traits.'))setProjectedValue(traits,path.slice('system.traits.'.length),result.value);
    }
    if (context.conditions?.statuses.has('petrified') && !context.finalTraits?.['system.traits.ci.value']) {
        const ci = record(traits.ci), values = strings(ci.value);
        if (values) traits.ci = { ...ci, value: [...new Set([...values, 'poisoned', 'diseased'])] };
    }
    const training = [trait('armor', 'Armor training', traits.armorProf, TRAINING_606.armor),
        trait('weapons', 'Weapon training', traits.weaponProf, TRAINING_606.weapons),
        trait('languages', 'Languages', traits.languages, languageLabels)];
    for(const [path,result]of Object.entries(context.finalNumbers??{}))if(communicationTarget(path)==='value')setProjectedValue(traits,path.slice('system.traits.'.length),result.value);
    const communication = record(record(traits.languages).communication);
    for (const [key, source] of Object.entries(communication)) {
        const data = record(source), distance = number(data.value), unit = text(data.units===undefined?context.options.distanceUnit??'ft':data.units);
        const path=`system.traits.languages.communication.${key}`,finalRange=context.finalNumbers?.[`${path}.value`],finalUnit=context.finalTraits?.[`${path}.units`];
        const reason=finalRange?.reason??finalUnit?.reason;
        const valid=distance!==null&&distance>=0&&!reason&&(data.units===undefined||typeof data.units==='string');
        training.push({ id: `communication-${key}`, label: key === 'telepathy' ? 'Telepathy' : key, state:valid?'calculated':'pending',
            value:valid?unit?`${distance} ${unit}`:distance:null,note:reason??'Communication range and units, including mapped initial and final effects.' });
    }
    const prepared=damageDefenses(context);
    const defenses = [trait('dr', 'Damage resistances', prepared.traits.dr, HEALTH_TYPES, true),
        trait('di', 'Damage immunities', prepared.traits.di, HEALTH_TYPES, true),
        trait('dv', 'Damage vulnerabilities', prepared.traits.dv, HEALTH_TYPES, true),
        trait('ci', 'Condition immunities', traits.ci, CONDITION_LABELS_606)];
    for(const cell of defenses.filter(cell=>['di','dr','dv'].includes(cell.id))){cell.state=prepared.issues.length?'pending':'calculated';cell.note=prepared.issues.join(' ')||'Mapped defenses, including petrification and native immunity normalization.';}
    for (const [key, value] of Object.entries(record(record(traits.dm).amount))) {
        defenses.push({ id: `damage-${key}`, label: `Damage adjustment: ${names([key], DAMAGE_LABELS_606)}`, state: 'source',
            value: typeof value === 'string' || typeof value === 'number' ? value : null, note: 'Shared damage application resolves this adjustment once per damage event.' });
    }
    for (const cell of [...training, ...defenses]) {
        const key = ({ armor: 'armorProf', weapons: 'weaponProf' } as Record<string, string>)[cell.id] ?? cell.id;
        const applied = Object.entries(context.finalTraits ?? {}).filter(([path]) => path.startsWith(`system.traits.${key}.`));
        if (!applied.length) continue;
        const reasons = applied.flatMap(([, result]) => result.reason ? [result.reason] : []);
        cell.state = reasons.length || cell.state === 'pending' ? 'pending' : 'calculated';
        if (cell.state === 'pending') cell.value = null;
        cell.note = reasons.join(' ') || 'Final trait values; earlier condition and derived preparation is not repeated.';
    }
    return [
        { id: 'character-training', ruleId: 'character/training', title: 'Proficiencies & languages (recorded)', cells: training },
        { id: 'character-traits', ruleId: 'character/traits', title: 'Defenses (recorded)', cells: defenses },
    ];
}

const SENSES: Record<string, string> = { darkvision: 'Darkvision', blindsight: 'Blindsight', tremorsense: 'Tremorsense', truesight: 'Truesight' };
export function preparedSpecialSenses(context:RulesContext):string|null {
    if(context.preparedSpecialSenses!==undefined)return context.preparedSpecialSenses;
    const source=record(record(record(context.actor.system).attributes).senses);
    const species=context.owned.filter(item=>item.type==='race'&&record(item.system).identified!==false);
    const racial=species.length===1?record(record(species[0].system).senses):{};
    if(species.length>1||[source.special,racial.special].some(value=>value!=null&&typeof value!=='string'))return null;
    return [text(source.special),text(racial.special)].filter(Boolean).join(';');
}
export function sensesSection(context: RulesContext, snapshot?:Record<string,number|null>): RuleSection {
    const source = record(record(record(context.actor.system).attributes).senses), ranges = record(source.ranges);
    const species = context.owned.filter(item => item.type === 'race' && record(item.system).identified !== false);
    const racial = species.length === 1 ? record(record(species[0].system).senses) : {}, racialRanges = record(racial.ranges);
    const units = text(source.units) ?? text(racial.units) ?? context.options.distanceUnit;
    const cells = Object.entries(SENSES).map(([key, label]): RuleCell => {
        // Native prepareRace fills null ranges; an explicit zero overrides the species.
        const fallback = ranges[key] === null || ranges[key] === undefined;
        const raw = fallback ? racialRanges[key] ?? 0 : ranges[key];
        const final = context.finalNumbers?.[`system.attributes.senses.ranges.${key}`];
        const value = final ? final.value : number(raw);
        if(snapshot) snapshot[`attributes.senses.ranges.${key}`]=fallback&&species.length>1?null:value;
        const valid = value !== null && Number.isInteger(value) && value >= 0 && !(fallback && species.length > 1);
        return { id: key, label, state: valid ? 'base' : 'pending', value: valid ? units ? `${value} ${units}` : value : null,
            note: valid ? `Actor range with species fallback. Final mapped range effects included.${units ? '' : ' Distance units are not recorded.'}`
                : 'A sense range or the selected species needs valid source data.' };
    });
    const special=context.finalTraits?.['system.attributes.senses.special'];
    const value=special?special.value:preparedSpecialSenses(context);
    cells.push({ id: 'special', label: 'Special senses', state:typeof value==='string'?'calculated':'pending',
        value:typeof value==='string'?value.split(';').map(part=>part.trim()).filter(Boolean).join('; ')||'None recorded':null });
    return { id: 'character-senses', title: 'Senses (base)', ruleId: 'character/senses', cells };
}
