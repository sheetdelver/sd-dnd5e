import {prepareRestSelection, type RestChoices, type RestSelection} from './rest-hit-dice';
import {itemFormulaContext} from './item-proficiency';
import {ownedItemDependency} from '../effects/dependency';
import {preparedActivityContext} from '../activities/context';
import {preparedResourceBindings,resourceMaximum} from './resources';
import {executionPeriods,executionExpressions} from './phase-values';
import {exhaustionCondition} from './conditions';
import {ownedEffectRemoval,restExpiry} from './rest-expiry';
import { executionBindings } from './phase-values';
import {alterDiceExpression,diceExtreme} from './dice-expression';
import type {DocumentDeletion,DocumentEffectChange,DocumentEffectDeletion,DocumentActivityDeletion} from './changes';
import type { CatalogOptions } from '../model';
import { prepareCharacterContext } from '../evaluate';
import { classHitDice,baseMaximumHP,effectiveMaximumHP } from './health';
import { evaluateCasting } from './casting';
import { number, record, text, itemName, pathValue } from './source';
import { deterministicFormula606 as formula } from '../../logic/preparation/deterministic-formula';
import {boundFormula, simpleRollFormula} from '../activities/formulas';

export interface RecoveryChange { itemId: string | null; path: string; before: unknown; after: number; label: string }
export interface RecoveryRoll { destroyOnDepletion?:boolean;itemId: string; path: string; before: unknown; spent: number; maximum: number; label: string; formula: string; total?: number}
export interface RecoveryPlan { rest?:RestSelection; effectChanges?:DocumentEffectChange[]; expiryOrder?: {kind:'delete-effect'|'delete-item'|'delete-activity';summary:string}[]; type: 'short' | 'long'; newDay: boolean; effectDeletions?:DocumentEffectDeletion[];activityDeletions?:DocumentActivityDeletion[]; deletions?:DocumentDeletion[]; changes: RecoveryChange[]; exclusions: string[]; rolls?: RecoveryRoll[] }
const valid = (n: number | null): n is number => n !== null && Number.isSafeInteger(n) && n >= 0 && n <= 1e9;

export function rolledRecoveryChange(roll: RecoveryRoll, total: number): RecoveryChange {
    if (!Number.isSafeInteger(total) || Math.abs(total) > 1e9) throw new Error('Recovery total requires manual interpretation');
    return {itemId:roll.itemId, path:roll.path, before:roll.before, label:roll.label,
        after:Math.max(0, Math.min(roll.maximum, roll.spent - total))};
}

/** Native 6.1.2 rest defaults and UsesField recovery. Pure plans; the SDK rolls during execution. */
export function planRecovery(source: unknown, options: CatalogOptions, type: 'short' | 'long', newDay: boolean, choices?:RestChoices): RecoveryPlan {
    const { context, sourceContext, actorIssues } = prepareCharacterContext(source, options);
    const original = sourceContext.actor, system = record(context.actor.system), attrs = record(system.attributes);
    const result: RecoveryPlan = { type, newDay, changes: [], deletions:[], exclusions: [], rolls:[] };
    const excluded = (label: string, reason: string) => result.exclusions.push(`${label}: ${reason}`);
    const add = (label: string, path: string, after: number | null, itemId: string | null = null) => {
        const document = itemId ? sourceContext.owned.find(item => item._id === itemId) : original;
        if (!document || !valid(after)) { excluded(label, 'the recovery value needs interpretation.'); return; }
        const before = pathValue(document, path) ?? null;
        if (before !== after) result.changes.push({ itemId, path, before, after, label });
    };
    const unresolved = actorIssues.length > 0;
    const selected=choices?prepareRestSelection(context,sourceContext,type,choices,unresolved):undefined;
    if(selected)result.rest=selected;
    const resetMaximum=choices?.resetMaximum??type==='long';
    if(type==='short' && selected){
        if(resetMaximum && selected.canResetMaximum){
            add('Maximum HP adjustment','system.attributes.hp.tempmax',0);
            const maximum=baseMaximumHP(context).value,hp=number(record(attrs.hp).value);
            if(maximum!==null && hp!==null && hp>maximum)add('Hit points','system.attributes.hp.value',maximum);
        }
        for(const row of selected.choices.hitDice){
            const die=selected.rolls.find(die=>die.classId===row.classId)!;
            add(`${selected.pools.find(pool=>pool.classId===row.classId)!.label} hit dice spent`,'system.hd.spent',die.spent+row.count,row.classId);
        }
        if(choices?.onlyHitDice)return result;
    }
    if (type === 'long') {
        // Native conditionEffects maps these properties to status IDs; the property
        // names themselves are not stored statuses.
        const blocked = ['malnutrition', 'dehydration'].some(status => context.conditions?.statuses.has(status));
        if (unresolved) excluded('Exhaustion', 'unmapped effects may change exhaustion recovery.');
        else if (blocked) excluded('Exhaustion', 'malnourished or dehydrated.');
        else {
            // Native Actor.prepareExhaustionLevel and ConditionData._applyDelta use
            // staticID("dnd5eexhaustion"), not the stored actor proxy or name.
            const {effect,level}=exhaustionCondition(original);
            if(level===null) excluded('Exhaustion','the exact condition level is unavailable.');
            else if(effect && level!==null){
                const uuid=`Actor.${original._id}.ActiveEffect.${effect._id}`;
                if(level>1)result.effectChanges=[{itemId:null,effectId:String(effect._id),uuid,path:'system.level',before:record(effect.system).level??null,after:level-1,label:'Exhaustion'}];
                else {
                    const removal=ownedEffectRemoval(original,uuid);
                    result.effectDeletions=removal.deletions;result.activityDeletions=removal.activityDeletions;
                    result.deletions=removal.itemDeletions;result.expiryOrder=removal.order;
                    result.exclusions.push(...removal.exclusions);
                }
            } else if(number(attrs.exhaustion)) excluded('Exhaustion','the stored actor value has no matching native condition effect.');
        }
        if (unresolved) excluded('Hit points', 'unmapped effects may change the recovery maximum.');
        else {
            // Native computes HP recovery from the pre-rest actor, before exhaustion updates.
            const maximum = (resetMaximum?baseMaximumHP(context):effectiveMaximumHP(context)).value;
            add('Hit points', 'system.attributes.hp.value', maximum);
            if (number(record(attrs.hp).value) === 0 && valid(maximum) && maximum > 0) {
                add('Death successes', 'system.attributes.death.success', 0);
                add('Death failures', 'system.attributes.death.failure', 0);
            }
        }
        add('Temporary HP', 'system.attributes.hp.temp', 0);
        if(resetMaximum)add('Temporary maximum HP', 'system.attributes.hp.tempmax', 0);
        const classes = context.owned.filter(item => item.type === 'class' && record(item.system).identified !== false);
        const pools = classes.map(item => {
            const pool=classHitDice(context,item);
            return {item,max:pool?.max??null,spent:pool?.spent??null,die:pool?Number(pool.die.slice(1)):null};
        });
        if (unresolved || !options.rulesVersion || !pools.length || pools.some(pool => !valid(pool.max) || !valid(pool.spent) || !valid(pool.die))) excluded('Hit dice', 'class pools, edition or effects need interpretation.');
        else {
            let remaining = Math.max(1, Math.floor(pools.reduce((sum, pool) => sum + pool.max!, 0) * (options.rulesVersion === 'modern' ? 1 : .5)));
            for (const pool of pools.sort((a, b) => b.die! - a.die!)) {
                const recovered = Math.min(pool.spent!, remaining); remaining -= recovered;
                if (recovered && text(pool.item._id)) add(`${itemName(pool.item)} hit dice spent`, 'system.hd.spent', pool.spent! - recovered, String(pool.item._id));
            }
        }
    } else if(!selected)excluded('Hit-die healing', 'roll and apply healing separately; this recovery does not spend hit dice.');

    for (const cell of evaluateCasting(context).sections.find(section => section.ruleId === 'character/casting-slots')?.cells ?? []) {
        if (type === 'short' && cell.id !== 'pact' || !cell.edit?.max) continue;
        if (unresolved) excluded(cell.label, 'unmapped effects may change slot capacity.');
        else add(cell.label, cell.edit.path, cell.edit.max);
    }
    for (const [key, raw] of Object.entries(record(system.resources))) {
        const resource = record(raw);
        if (/^[a-zA-Z0-9_-]+$/.test(key) && resource[type === 'long' ? 'lr' : 'sr'] === true){
            if(unresolved)excluded(text(resource.label)??key,'unmapped effects may change resource recovery.');
            else add(text(resource.label) ?? key, `system.resources.${key}.value`, number(resource.max));
        }
    }
    const periods = type === 'long' ? ['lr', 'sr'] : ['sr'];
    if (newDay && options.manualDailyRecovery === true) periods.unshift('day', 'dawn', 'dusk');
    if (newDay && options.manualDailyRecovery === undefined) excluded('Daily recovery', 'calendar recovery settings are unavailable.');
    else if (newDay && options.manualDailyRecovery === false) excluded('Daily recovery', 'managed by the Foundry calendar.');
    const casting=evaluateCasting(context);
    const actorContext=context;
    for (const item of actorContext.owned) {
        const context=itemFormulaContext(actorContext,item);
        const data = record(item.system), id = text(item._id);
        if (!id || data.identified === false) continue;
        const dependency=ownedItemDependency(context,item);
        if(dependency&&dependency.status!=='active'){excluded(itemName(item),dependency.reason);continue;}
        const bindings = preparedResourceBindings(context,item);
        const pools = [{ name: itemName(item), path: 'system.uses', uses: record(data.uses), activity:undefined as Record<string,unknown>|undefined }, ...Object.entries(record(data.activities)).map(([key, value]) => ({ name: `${itemName(item)} · ${text(record(value).name) ?? key}`, path: `system.activities.${key}.uses`, uses: record(record(value).uses), activity:record(value) }))];
        for (const pool of pools) {
            const rows = Array.isArray(pool.uses.recovery) ? pool.uses.recovery.map(record) : [];
            const periodOf = (row: Record<string, unknown>) => { const p = text(row.period) ?? 'lr'; return p.startsWith('@scale.') ? executionPeriods(context)[p.slice(1)] : p; };
            if (rows.some(row => !periodOf(row))) { excluded(pool.name, 'recovery period needs a resolved class scale.'); continue; }
            if(selected && options.manualDailyRecovery===true && (number(pool.uses.spent??0)??0)>0 && rows.some(row=>['day','dawn','dusk'].includes(periodOf(row)??'')))selected.canRecoverDaily=true;
            const period = periods.find(p => rows.some(row => periodOf(row) === p));
            const row = rows.find(row => periodOf(row) === period);
            if (!period || !row || !/^[\w.-]+$/.test(pool.path)) continue;
            const prepared=pool.activity?preparedActivityContext(context,item,pool.activity,casting):null;
            const maximum = prepared?prepared.reason?null:prepared.bindings['activity.uses.max']??null:resourceMaximum(pool.uses, bindings,context.expressions), spent = number(pool.uses.spent ?? 0);
            if (unresolved || context.itemIssues?.[id]?.length || !valid(maximum) || !valid(spent)) { excluded(pool.name, 'use limits or effects need interpretation.'); continue; }
            const recoveryType = text(row.type) ?? 'recoverAll';
            const destroys=pool.path==='system.uses'&&pool.uses.autoDestroy===true&&rows.some(row=>row.type==='loseAll');
            const finish=(after:number)=>{
                if(destroys&&after>=maximum&&after!==spent)result.deletions!.push({itemId:id,label:`Remove depleted ${pool.name}`});
                else add(`${pool.name} uses spent`,`${pool.path}.spent`,after,id);
            };
            if (recoveryType === 'recoverAll') add(`${pool.name} uses spent`, `${pool.path}.spent`, 0, id);
            else if (recoveryType === 'loseAll') {
                finish(maximum);
            } else if (recoveryType === 'formula') {
                let expression=typeof row.formula==='string'?boundFormula(row.formula,executionBindings(context,bindings),executionExpressions(context),true):typeof row.formula==='number'?String(row.formula):null;
                if(newDay&&type==='long'&&['day','dawn','dusk'].includes(period)&&options.restVariant==='gritty'&&expression){
                    const minimum=diceExtreme(expression,false);
                    const count=minimum===null?null:Math.min(7,Math.ceil(maximum/(minimum||1)));
                    expression=count===0?'0':count===null?null:alterDiceExpression(expression,count);
                }
                const delta=expression===null?null:formula(expression,{});
                if(expression===null||!simpleRollFormula(expression))excluded(pool.name,'recovery formula requires manual resolution.');
                else if(delta===null)result.rolls!.push({itemId:id,path:`${pool.path}.spent`,before:pathValue(sourceContext.owned.find(item=>item._id===id),`${pool.path}.spent`)??null,
                    spent,maximum,formula:expression,label:`${pool.name} uses spent`,...(destroys?{destroyOnDepletion:true}:{})});
                else if(!Number.isSafeInteger(delta))excluded(pool.name,'fractional recovery requires manual resolution.');
                else finish(Math.max(0,Math.min(maximum,spent-delta)));
            } else excluded(pool.name, 'unknown recovery type.');
        }
    }
    const expiry=restExpiry(original,type);
    for(const row of expiry.itemDeletions)if(!result.deletions!.some(item=>item.itemId===row.itemId))result.deletions!.push(row);
    result.activityDeletions=[...(result.activityDeletions??[]),...expiry.activityDeletions].filter(row=>!result.deletions!.some(item=>item.itemId===row.itemId));
    result.effectDeletions=[...(result.effectDeletions??[]),...expiry.deletions].filter(row=>!result.deletions!.some(item=>item.itemId===row.itemId));
    result.expiryOrder=[...(result.expiryOrder??[]),...expiry.order].filter((step,index,all)=>all.findIndex(row=>row.kind===step.kind&&row.summary===step.summary)===index);
    result.effectChanges=(result.effectChanges??[]).filter(change=>!result.effectDeletions?.some(row=>row.uuid===change.uuid));
    result.exclusions.push(...expiry.exclusions);
    result.changes=result.changes.filter(change=>!result.deletions!.some(row=>row.itemId===change.itemId));
    result.rolls=result.rolls?.filter(roll=>!result.deletions!.some(row=>row.itemId===roll.itemId));
    if(selected?.rolls.some(die=>result.deletions?.some(item=>item.itemId===die.classId)))throw Error('A selected class would be removed by this rest');
    result.exclusions = [...new Set(result.exclusions)];
    return result;
}

export function applyRolledRecovery(plan:Pick<RecoveryPlan,'changes'|'deletions'>,roll:RecoveryRoll,total:number) {
    const change=rolledRecoveryChange(roll,total);
    if(roll.destroyOnDepletion&&change.after>=roll.maximum&&change.after!==roll.spent){
        (plan.deletions??=[]).push({itemId:roll.itemId,label:`Remove depleted ${roll.label.replace(/ uses spent$/,'')}`});
        plan.changes=plan.changes.filter(row=>row.itemId!==roll.itemId);
    } else if(change.after!==roll.spent&&!plan.deletions?.some(row=>row.itemId===roll.itemId))plan.changes.push(change);
}
