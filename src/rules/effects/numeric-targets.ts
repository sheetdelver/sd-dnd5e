import {actorResourceField} from '../shared/actor-resources';
import {levelTarget} from '../shared/level';
import {experienceTarget,experienceNumbers} from '../shared/experience';
import {currencyTarget} from '../shared/currency';
import {communicationTarget} from '../shared/communication';
import { rollBoundTarget } from './roll-targets';
import {diceScale,numericScale,type RulesContext} from '../shared/context';
/** Native6.1.2 Common/Creature NumberField constraints for the initial phase.
 * Extend this registry as additional schema families and phases are mapped. */
import { SKILL_LABELS, TOOL_LABELS_606 } from '../../logic/preparation/check-identities';
export interface NumericTarget { label: string; initial: number | null; derivedInitial?: boolean; nullableFinal?: boolean; nullableArithmetic?: boolean; nullableOverride?: boolean; integer?: boolean; min: number; max?: number; step?: number; choices?: readonly number[] }
const ABILITIES: Record<string, string> = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };
export function numericTarget(key: string, context?:RulesContext): NumericTarget | null {
    if (key.split('.').some(part => ['__proto__', 'constructor', 'prototype'].includes(part))) return null;
    if(actorResourceField(key)==='number')return {label:'Character resource',initial:0,integer:true,min:-Infinity,nullableArithmetic:true,nullableFinal:true,nullableOverride:true};
    if(levelTarget(key))return {label:'Character level',initial:context?.level??null,derivedInitial:true,integer:true,min:0};
    if(experienceTarget(key)){
        if(key.endsWith('.value'))return {label:'Experience',initial:0,min:0,integer:true};
        return context?.experiencePrepared?{label:'Prepared experience',initial:experienceNumbers(context)[key.slice(7)],derivedInitial:true,min:-Infinity}:null;
    }
    if(currencyTarget(key))return {label:key.split('.').at(-1)!.toUpperCase(),initial:0,min:0};
    if(communicationTarget(key)==='value')return {label:`${key.split('.').at(-2)} range`,initial:null,min:0,nullableArithmetic:true,nullableFinal:true,nullableOverride:true};
    const dice=context&&diceScale(context,key);
    if(dice)return {label:dice.cell.label,initial:typeof dice.fields?.[key.split('.').at(-1)!]==='number'?dice.fields[key.split('.').at(-1)!] as number:null,
        derivedInitial:true,integer:true,min:-Infinity,nullableArithmetic:key.endsWith('.number'),nullableFinal:key.endsWith('.number')};
    const scale=context&&numericScale(context,key);
    if(scale)return {label:scale.cell.label,initial:scale.numeric??null,derivedInitial:true,
        min:['usage','cr'].includes(scale.type??'')?0:-Infinity,
        ...(scale.type==='usage'?{integer:true,nullableArithmetic:true,nullableFinal:true}:{})};
    if(numericFlagTarget(key))return {label:key.slice(12),initial:key.endsWith('meleeCriticalDamageDice')?0:20,min:-Infinity};
    const scalar: Record<string, NumericTarget> = {
        'system.attributes.prof': {label:'Proficiency bonus',initial:null,min:-Infinity},
        'system.attributes.hp.value': {label:'Current HP',initial:null,integer:true,min:0,nullableArithmetic:true},
        'system.attributes.hp.temp': {label:'Temporary HP',initial:0,integer:true,min:0},
        'system.attributes.death.success': {label:'Death successes',initial:0,integer:true,min:0},
        'system.attributes.death.failure': {label:'Death failures',initial:0,integer:true,min:0},
        'system.attributes.hp.max': {label:'HP maximum override',initial:null,integer:true,min:0},
        'system.attributes.hp.tempmax': {label:'Temporary HP maximum adjustment',initial:0,integer:true,min:-Infinity},
        'system.attributes.hp.dt': {label:'Damage threshold',initial:0,integer:true,min:0},
        'system.attributes.ac.flat': {label:'Flat armor class',initial:null,integer:true,min:0},
        'system.attributes.ac.override': {label:'Armor class override',initial:null,integer:true,min:0},
        'system.attributes.ac.cover': {label:'Cover',initial:0,integer:true,min:0},
        'system.attributes.movement.multiplier': {label:'Movement multiplier',initial:1,min:0},
        'system.attributes.attunement.value': {label:'Attuned items',initial:0,integer:true,min:0},
        'system.attributes.attunement.max': {label:'Attunement limit',initial:3,integer:true,min:0},
        'system.attributes.exhaustion': {label:'Exhaustion proxy',initial:0,integer:true,min:0},
        'system.attributes.concentration.limit': {label:'Concentration limit',initial:1,integer:true,min:0},
    };
    if (Object.hasOwn(scalar,key)) return scalar[key];
    const slot=/^system\.spells\.(?:spell[1-9]|pact)\.(value|override)$/.exec(key);
    if(slot)return {label:slot[1]==='value'?'Current spell slots':'Spell slot override',initial:slot[1]==='value'?0:null,integer:true,min:0,
        ...(slot[1]==='override'?{nullableArithmetic:true,nullableFinal:true}:{})};
    const sense = /^system\.attributes\.senses\.ranges\.(blindsight|darkvision|tremorsense|truesight)$/.exec(key);
    if (sense) return {label:`${sense[1]} range`,initial:null,nullableArithmetic:true,integer:true,min:0};
    if (rollBoundTarget(key)) return {label:key.endsWith('.min') ? 'Minimum d20 result' : 'Maximum d20 result',initial:null,nullableFinal:true,integer:true,min:1,max:20};
    const globalTraining = /^system\.rolls\.ability\.(check|save|skill|tool)\.proficiency$/.exec(key);
    if (globalTraining) return {label:`${globalTraining[1]} proficiency`,initial:0,min:0,
        choices:globalTraining[1] === 'save' ? [0,1] : [0,.5,1,2]};
    const ability = /^system\.abilities\.(str|dex|con|int|wis|cha)\.(value|max|proficient)$/.exec(key);
    if (ability?.[2] === 'max') return {label:`${ABILITIES[ability[1]]} maximum`,initial:null,integer:true,min:0,nullableArithmetic:true};
    if (ability) return ability[2] === 'value'
        ? { label: `${ABILITIES[ability[1]]} score`, initial: 10, integer: true, min: 0 }
        : { label: `${ABILITIES[ability[1]]} save training`, initial: 0, integer: true, min: 0, max: 1 };
    const training = /^system\.(skills|tools)\.([\w-]+)\.value$/.exec(key);
    if (training) {
        const labels: Readonly<Record<string, string>> = training[1] === 'skills' ? SKILL_LABELS : TOOL_LABELS_606;
        if (training[1] === 'skills' && !Object.hasOwn(labels, training[2])) return null;
        return { label: `${Object.hasOwn(labels, training[2]) ? labels[training[2]] : training[2]} training`, initial: 0, min: 0, max: 2, step: 0.5 };
    }
    return null;
}

/** Native CONFIG.characterFlags Number entries, initialized by _prepareFlagChange. */
export const numericFlagTarget=(key:string)=>/^flags\.dnd5e\.(?:weaponCriticalThreshold|spellCriticalThreshold|meleeCriticalDamageDice)$/.test(key);

/** Same scalar cleaning rules for every mapped NumberField; no writes to source. */
export function cleanNumeric(value: number, target: NumericTarget): number | null {
    if (!Number.isFinite(value)) return null;
    if (target.integer) value = Math.round(value);
    value = Math.max(target.min, value);
    if (target.step) value = target.min + Math.round((value - target.min) / target.step) * target.step;
    if (target.max !== undefined) value = Math.min(target.max, value);
    if (target.choices && !target.choices.includes(value)) return null;
    return value;
}
