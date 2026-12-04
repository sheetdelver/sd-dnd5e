import {constantFilter606} from '../../logic/preparation/constant-filters';
import {conditionEffectId,CONDITION_STATUS_LABELS_606} from '../../logic/native/6.0.6/condition-identities';
import type { EffectPlan } from '../effects/plan';
import type { RulesContext } from './context';
import { number, record } from './source';

/** Native6.1.2 condition families. The legacy edition adds graded exhaustion. */
const NO_MOVEMENT = ['grappled', 'paralyzed', 'petrified', 'restrained', 'unconscious'];
export interface ConditionState {
    statuses: Set<string>; concentration:number|null; levels:Record<string,number>; exhaustion: number; rollReduction: number; speedReduction: number;
    noMovement: boolean; crawl: boolean; halfMovement: boolean; halfHealth: boolean; cover: number;
    checkDisadvantage: boolean; saveDisadvantage: boolean; physicalDisadvantage: boolean;
    dexSaveAdvantage: boolean; dexSaveDisadvantage: boolean; initiativeAdvantage: boolean; initiativeDisadvantage: boolean;
    issues: string[];
}
/** Native ConditionData.prepareDerivedData clamps the leveled condition and
 * adds its granted statuses before actor preparation, independent of automation. */
export function exhaustionLevel(effect:Record<string,unknown>):number|null {
    if(effect.type!=='condition'||record(effect.system).type!=='exhaustion')return null;
    const raw=record(effect.system).level,value=raw==null?1:number(raw);
    return value!==null&&Number.isInteger(value)&&value>=1?Math.min(6,value):null;
}
/** Native Actor.prepareExhaustionLevel reads this exact condition identity,
 * independently of its active status or the automation setting. */
export function exhaustionCondition(actor:Record<string,unknown>):{effect:Record<string,unknown>|null;level:number|null}{
    const candidates=(Array.isArray(actor.effects)?actor.effects:[]).map(record).filter(effect=>effect._id===conditionEffectId('exhaustion'));
    if(!candidates.length)return {effect:null,level:0};
    if(candidates.length!==1)return {effect:null,level:null};
    const effect=candidates[0];
    return {effect,level:record(effect.system).isConcealed===true?null:exhaustionLevel(effect)};
}
export function preparedConditionStatuses(effect:Record<string,unknown>):string[]{
    const statuses=Array.isArray(effect.statuses)?effect.statuses.filter((value):value is string=>typeof value==='string'):[];
    return exhaustionLevel(effect)===6?[...new Set([...statuses,'dead'])]:statuses;
}
/** No actor-owned provider can become active when capacity changes. Inspect
 * all source effects, including disabled/concealed ones, not only active entries. */
export function hasNoConcentrationSources(actor:Record<string,unknown>):boolean {
    if(actor.effects!==undefined&&!Array.isArray(actor.effects))return false;
    return (Array.isArray(actor.effects)?actor.effects:[]).every(raw=>{
        if(!raw||typeof raw!=='object'||Array.isArray(raw))return false;
        const statuses=record(raw).statuses;
        return statuses===undefined||Array.isArray(statuses)&&statuses.every(value=>typeof value==='string'&&value!=='concentrating');
    });
}
/** Native Actor.concentration counts active actor effects and caches that result.
 * Qualify static local providers only: changing limits or conditional providers
 * can initialize the lazy getter at different preparation phases. */
function concentrationCount(context:RulesContext,plan:EffectPlan):number|null {
    if(plan.issues.length)return null;
    if(hasNoConcentrationSources(context.actor))return 0;
    const entries=plan.entries.filter(entry=>entry.source.disabled!==true);
    if(entries.some(entry=>entry.eligibility!=='excluded'&&entry.changes.some(change=>change.key==='system.attributes.concentration.limit')))return null;
    const providers=entries.filter(entry=>!entry.item&&entry.statuses.includes('concentrating'));
    if(providers.some(entry=>entry.eligibility==='pending'||constantFilter606(record(entry.source.system).conditions).status!=='ready'))return null;
    const raw=record(record(record(context.actor.system).attributes).concentration).limit;
    const limit=number(raw===undefined?1:raw===null?0:raw);
    if(limit===null||!Number.isInteger(limit)||limit<0)return null;
    return limit?providers.filter(entry=>entry.eligibility==='eligible').length:0;
}

export function prepareConditions(context: RulesContext, plan: EffectPlan): ConditionState {
    const rawImmunities = record(record(record(context.actor.system).traits).ci).value;
    const immune = new Set(Array.isArray(rawImmunities) ? rawImmunities : []);
    const statuses = new Set<string>(), issues: string[] = [];
    let level = 0;
    for (const entry of plan.entries) {
        if (entry.eligibility === 'pending' && entry.statuses.length) issues.push(`${entry.name}: condition applicability needs evaluation.`);
        if (entry.eligibility !== 'eligible') continue;
        for (const status of entry.statuses) if (!immune.has(status) && !immune.has('ALL')) statuses.add(status);
        if (entry.source.type === 'condition' && record(entry.source.system).type === 'exhaustion' && !immune.has('exhaustion')) {
            const value = exhaustionLevel(entry.source);
            if (value !== null) level = value;
            else issues.push(`${entry.name}: exhaustion level must be a positive integer.`);
        }
    }
    const legacy = context.options.rulesVersion === 'legacy';
    const editionNeeded = ['exhaustion', 'stunned', 'invisible', 'incapacitated', 'surprised'].some(status => statuses.has(status));
    if (editionNeeded && !context.options.rulesVersion) issues.push('World rules edition is needed for condition differences.');
    const exhaustionPresent = statuses.has('exhaustion');
    if (exhaustionPresent && context.options.disableExhaustion === undefined) issues.push('Exhaustion automation setting is unavailable.');
    const exhaustion = exhaustionPresent && context.options.disableExhaustion === false && context.options.rulesVersion ? level : 0;
    const noMovement = NO_MOVEMENT.some(status => statuses.has(status)) || legacy && (statuses.has('stunned') || exhaustion >= 5);
    return { statuses, concentration:concentrationCount(context,plan), levels:level?{exhaustion:level}:{}, exhaustion, issues, noMovement, crawl: statuses.has('prone') || statuses.has('exceedingCarryingCapacity'),
        rollReduction: legacy ? 0 : -2 * exhaustion, speedReduction: legacy ? 0 : 5 * exhaustion,
        halfMovement: legacy && exhaustion >= 2, halfHealth: legacy && exhaustion >= 4,
        cover: statuses.has('coverThreeQuarters') ? 5 : statuses.has('coverHalf') ? 2 : 0,
        checkDisadvantage: statuses.has('poisoned') || legacy && exhaustion >= 1,
        saveDisadvantage: legacy && exhaustion >= 3, physicalDisadvantage: statuses.has('heavilyEncumbered'),
        dexSaveAdvantage: statuses.has('dodging') && !statuses.has('incapacitated') && !noMovement,
        dexSaveDisadvantage: statuses.has('restrained'),
        initiativeAdvantage: !legacy && !!context.options.rulesVersion && statuses.has('invisible'),
        initiativeDisadvantage: !legacy && !!context.options.rulesVersion && (statuses.has('incapacitated') || statuses.has('surprised')) };
}

/** Any advantage and disadvantage cancel, regardless of the number of sources. */
export function combinedMode(values: unknown[]): -1 | 0 | 1 | null {
    if (values.some(value => value !== undefined && value !== null && ![-1, 0, 1].includes(value as number))) return null;
    return values.includes(1) === values.includes(-1) ? 0 : values.includes(1) ? 1 : -1;
}
export function conditionCheckModes(context: RulesContext, kind: 'check' | 'save' | 'skill' | 'tool', ability: string): number[] {
    const state = context.conditions;
    if (!state) return [];
    const physical = ['str', 'dex', 'con'].includes(ability);
    return kind === 'save'
        ? [state.saveDisadvantage || physical && state.physicalDisadvantage || ability === 'dex' && state.dexSaveDisadvantage ? -1 : 0, ability === 'dex' && state.dexSaveAdvantage ? 1 : 0]
        : [state.checkDisadvantage || physical && state.physicalDisadvantage ? -1 : 0];
}

/** Native Actor.getRollData status values. Absence is an undefined property,
 * not a fabricated zero. Unknown/timed providers and conditional concentration
 * counts stay unresolved; qualified static concentration sources are local. */
const ROLL_STATUS_IDS=[...new Set([...Object.keys(CONDITION_STATUS_LABELS_606),
    'antimagic','burrowing','concentrating','coverHalf','coverThreeQuarters','coverTotal',
    'ethereal','flying','hiding','hovering','marked','sleeping','stable','bloodied',
    'encumbered','heavilyEncumbered','exceedingCarryingCapacity'])];
export function conditionRollValues(context:RulesContext):Record<string,number|undefined|null>{
    const state=context.conditions;
    return Object.fromEntries(ROLL_STATUS_IDS.map(status=>{
        const key=`statuses.${status}`;
        if(!state||state.issues.length)return [key,null];
        if(status==='concentrating'&&state.concentration===null)return [key,null];
        return [key,!state.statuses.has(status)?undefined:status==='exhaustion'?state.levels.exhaustion??null:status==='concentrating'?state.concentration:1];
    }));
}
export function conditionFormulaBindings(context:RulesContext):Record<string,number>{
    return Object.fromEntries(Object.entries(conditionRollValues(context)).filter((row):row is [string,number]=>typeof row[1]==='number'));
}
