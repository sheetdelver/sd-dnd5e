import {additionalDamageAlternatives} from './additional-damage';
import {fixedSpellLevel} from '../shared/fixed-spell-level';
import {itemFormulaContext} from '../shared/item-proficiency';
import {classHitDice} from '../shared/health';
import {activityFormulaBindings,preparedActivityContext} from './context';
import {executionPeriods,executionExpressions} from '../shared/phase-values';
import {resourceScaling, formulaScaling, scalingBindings} from './scaling';
import {preparedResourceBindings,resourceMaximum} from '../shared/resources';
import {activityUnavailable} from './availability';
import {linkedSpell,linkedResourceCauses,itemRollLevel} from './linked-spell';
import {resolveForward} from './forward';
import {boundFormula,simpleRollFormula} from './formulas';
import {alterDiceExpression,diceAtoms} from '../shared/dice-expression';
import { weaponRollChoices } from './weapon-modes';
import type { RuleConsumption } from '../model';
import type { RulesContext } from '../shared/context';
import type { DocumentChanges } from '../shared/changes';
import { evaluateCasting, type CastingResult } from '../shared/casting';
import { itemName, number, pathValue, record, text } from '../shared/source';
import { deterministicFormula606 as formula } from '../../logic/preparation/deterministic-formula';

export interface ConsumptionRoll {key:string;formula:string;label:string;total?:number}
export interface EffectUseChoices {slot:string;castLevel:string;scaling:string;cause:string;weaponChoice:string}
export interface ConsumptionPlan extends DocumentChanges { followThrough?: import('./use-follow-through').UseFollowThrough; slotCost?: boolean; cause?:string; castLevel?: string; scaling?: string; rolls:ConsumptionRoll[]; targets:(string|null)[]; weaponChoice:string; label: string; issues: string[]; itemId: string; activityId: string; slot: string }
const safeId = (id: unknown): id is string => typeof id === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(id);
const valid = (n: number | null): n is number => n !== null && Number.isSafeInteger(n) && n >= 0 && n <= 1e9;
const METHODS = new Set(['', 'spell', 'pact', 'innate', 'atwill', 'ritual']);
// Empty is the native schema default, not evidence of slot-based casting.
const spellMethod = (data: Record<string, unknown>) => typeof data.method === 'string' ? data.method :
    text(record(data.preparation).mode) === 'prepared' ? 'spell' : text(record(data.preparation).mode) ?? '';

/** Native ConsumptionTargetData._resolveScaledRoll: alter top-level terms, not
 * the final arithmetic result. Parenthetical rolls remain whole terms. */
export function scaledConsumptionFormula(value:unknown,scalingFormula:unknown,steps:number,bindings:Record<string,number>,expressions:Record<string,string>={}):string|null {
    if(!Number.isSafeInteger(steps)||steps<0||steps>100)return null;
    const bind=(raw:unknown)=>typeof raw==='number'?String(raw):typeof raw==='string'?boundFormula(raw||'0',bindings,expressions,true):null;
    let base=bind(value??'0');if(!base||!simpleRollFormula(base))return null;
    if(!steps)return base;
    if(text(scalingFormula)){
        const additional=bind(scalingFormula),scaled=additional&&alterDiceExpression(additional,steps);
        return scaled&&simpleRollFormula(scaled)?`${base}+${scaled}`:null;
    }
    const atoms=diceAtoms(base);if(!atoms)return null;
    base=atoms.map(atom=>atom.kind==='number'?String(Number(atom.source)+Math.sign(Number(atom.source))*steps):atom.kind==='dice'
        ?atom.source.replace(/^(\d*)d/i,(_,n)=>`${Number(n||1)+steps}d`):atom.source).join('');
    return simpleRollFormula(base)?base:null;
}
export function scaledConsumptionValue(value:unknown,scalingFormula:unknown,steps:number,bindings:Record<string,number>):number|null {
    const expression=scaledConsumptionFormula(value,scalingFormula,steps,bindings);
    return expression===null?null:formula(expression,{});
}

export function consumptionDescriptor(context: RulesContext, item: Record<string, unknown>, activity: Record<string, unknown>, activityId: string, casting?: CastingResult): RuleConsumption | undefined {
    if (activityUnavailable(context, item, activityId)) return;
    const resolved=resolveForward(item,activity);if(resolved.reason)return;activity=resolved.activity;
    const data = record(item.system), consume = record(activity.consumption), level = number(data.level) ?? 0;
    const method = spellMethod(data), linked = linkedSpell(context, item);
    const weaponChoices=activity.type==='attack'?weaponRollChoices(context,item):[];
    const hasWeaponCost=weaponChoices.some(choice=>choice.ammunition||choice.mode.startsWith('thrown'));
    const requiresSlot = !linked.linked && item.type === 'spell' && level > 0 && ['spell', 'pact'].includes(method) && consume.spellSlot !== false;
    if (!safeId(item._id) || !safeId(activityId) || data.identified === false || !linked.linked && !hasWeaponCost && !requiresSlot && !(Array.isArray(consume.targets) && consume.targets.length) && !(item.type === 'spell' && !METHODS.has(method))) return;
    const slots = requiresSlot ? (casting ?? evaluateCasting(context)).slots.filter(pool => pool.level >= level && pool.maximum !== null && pool.maximum > 0)
        .map(pool => ({ value: pool.key, label: `${pool.label} · ${pool.current ?? '?'} remaining` })) : [];
    const scaling = resourceScaling(context, item, activity, linked);
    const causes=linkedResourceCauses(context,item,activity,linked);
    return { ...(causes.length?{causes:[{value:'',label:text(linked.activity?.name)??'Standard casting',fixed:false},...causes]}:{}), ...(scaling && !scaling.unavailable ? {scaling: {values: scaling.values, initialValue:scaling.initialValue, note: scaling.note}} : {}), ...(linked.levels ? {castLevels: linked.levels.map(level => ({value: String(level), label: `Level ${level}`})), defaultCastLevel: String(linked.level)} : {}),
        ...(hasWeaponCost?{weaponChoices:weaponChoices.map(({value,label})=>({value,label})),defaultWeaponChoice:weaponChoices[0]?.value}:{}),itemId: item._id, activityId, label: `${itemName(item)} · ${text(activity.name) ?? text(activity.type) ?? 'Activity'}`, requiresSlot, slots,
        defaultSlot: slots.find(pool => pool.value === (method === 'pact' ? 'pact' : `spell${level}`))?.value ?? slots[0]?.value ?? '' };
}

/** Evaluate the row shortcut through the same cost planner as server review.
 * Ordinary casting stays at its own level (or its pact pool). Deliberate
 * upcasting remains in the inspector; exhaustion never selects another pool.
 * Linked spells inherit their configured grant costs, not their origin's name. */
export function spellQuickConsumption(context: RulesContext, source: RulesContext, item: Record<string, unknown>, descriptor: RuleConsumption, actorIssues: string[]): NonNullable<RuleConsumption['quick']> {
    const data = record(item.system);
    const slot = descriptor.requiresSlot ? spellMethod(data) === 'pact' ? 'pact' : `spell${number(data.level) ?? 0}` : '';
    const plan = planConsumption(context, source, descriptor.itemId, descriptor.activityId, slot, actorIssues,
        descriptor.defaultWeaponChoice ?? '', {}, descriptor.defaultCastLevel ?? '',
        String(descriptor.scaling?.initialValue ?? descriptor.scaling?.values[0] ?? ''));
    const alternatives=additionalDamageAlternatives(context,item,descriptor.activityId);
    return {...(alternatives?{group:alternatives.map(row=>row.id).sort().join(':')} : {}),label: plan.slotCost ? 'Cast' : 'Use', slot, available: !plan.issues.length,
        ...(plan.issues.length ? {reason: plan.issues.join(' ')} : {})};
}

/** Native6.1.2 ConsumptionTargetData/mixin. Coordinates deterministic source costs only. */
export function planConsumption(context: RulesContext, source: RulesContext, itemId: string, activityId: string, slot: string, actorIssues: string[] = [], weaponChoice = '',resolvedCosts:Record<string,number>={}, requestedLevel = '', requestedScaling = '',cause = ''): ConsumptionPlan {
    const result: ConsumptionPlan = { label: 'Activity resources', cause, itemId, activityId, slot, weaponChoice, castLevel: requestedLevel, scaling: requestedScaling, rolls:[], targets:[], changes: [], deletions: [], issues: [] };
    const issue = (reason: string) => result.issues.push(reason);
    const item = context.owned.find(item => item._id === itemId && record(item.system).identified !== false);
    const forwarded=resolveForward(item??{},record(record(item?.system).activities)[activityId]);
    const activity = forwarded.activity;
    if(forwarded.reason){issue(forwarded.reason);return result;}
    if (!safeId(itemId) || !safeId(activityId) || !item || !Object.keys(activity).length) { issue('The exact owned activity is unavailable.'); return result; }
    context=itemFormulaContext(context,item);
    const unavailable = activityUnavailable(context, item, activityId);
    if (unavailable) {issue(unavailable); return result;}
    const casting = evaluateCasting(context), descriptor = consumptionDescriptor(context, item, activity, activityId, casting), data = record(item.system), consume = record(activity.consumption);
    result.label = descriptor?.label ?? itemName(item);
    result.slotCost = descriptor?.requiresSlot === true;
    if (context.itemIssues?.[itemId]?.length || actorIssues.length) issue('Effects affecting this activity or its resource limits need interpretation.');
    const flags = record(record(item.flags).dnd5e), linked = linkedSpell(context, item);
    if (linked.reason) issue(linked.reason);
    const selectedCause=cause?descriptor?.causes?.find(option=>option.value===cause):undefined;
    if(cause&&!selectedCause)issue('Choose an available linked casting method.');
    if(selectedCause&&requestedScaling&&!selectedCause.scaling)issue('Choose a level supported by this casting method; resource amounts are not available.');
    const grantActivity=selectedCause?record(record(record(linked.item?.system).activities)[cause]):linked.activity;
    const grantActivityId=selectedCause?cause:linked.activityId;

    if (['cast', 'forward'].includes(String(activity.type))) issue('Open the cached spell to review linked activity consumption.');
    const fixed = fixedSpellLevel(item);
    const storedLevel = itemRollLevel(context, item, linked);
    if (storedLevel.reason) issue(storedLevel.reason);
    if (['legendary', 'mythic', 'crew'].includes(String(record(activity.activation).type))) issue('This activation has additional action costs not mapped for character spending.');
    const method = spellMethod(data);
    if (item.type === 'spell' && !METHODS.has(method)) issue('This spellcasting method is not mapped.');
    const selected = descriptor?.requiresSlot ? casting.slots.find(pool => pool.key === slot && descriptor.slots.some(option => option.value === slot)) : null;
    if (descriptor?.requiresSlot && !selected) issue('Choose an available spell-slot pool at or above the spell level.');
    if (!descriptor?.requiresSlot && slot) issue('This activity does not consume a casting slot.');
    const strength: ReturnType<typeof resourceScaling> = selectedCause?selectedCause.scaling:resourceScaling(context, item, activity, linked);
    if (strength?.unavailable) issue(strength.unavailable);
    const scaleValue = requestedScaling ? strength?.values.find(value => String(value) === requestedScaling) : strength?.initialValue ?? strength?.values[0];
    if (requestedScaling && scaleValue === undefined) issue('Choose an allowed resource scaling amount.');
    if (scaleValue !== undefined) result.scaling = String(scaleValue);
    const allowedLevels=selectedCause?selectedCause.castLevels?.map(option=>Number(option.value))??[Number(selectedCause.defaultCastLevel)]:linked.levels;
    const chosenLevel = requestedLevel ? allowedLevels?.find(level => String(level) === requestedLevel) : undefined;
    if (requestedLevel && chosenLevel === undefined) issue('Choose a casting level allowed by the granting item.');
    const bindings = activityFormulaBindings(context,item,activity), baseLevel = number(data.level) ?? 0, castLevel = selected?.level ?? chosenLevel ?? (selectedCause?Number(selectedCause.defaultCastLevel):linked.level) ?? baseLevel, increase = fixed?.increase ?? (scaleValue !== undefined ? scaleValue - 1 : castLevel - baseLevel);
    // Native _prepareUsageScaling replaces the clone flag only for a nonzero
    // usage increase. The retained formula flag does not add cost-scaling steps.
    const formulaFlag = increase || number(flags.scaling) || 0;
    const formulaIncrease = formulaScaling(context, item, formulaFlag || increase);
    if (formulaIncrease !== null) Object.assign(bindings, scalingBindings(formulaIncrease));
    if (allowedLevels) result.castLevel = String(castLevel);
    bindings['item.level'] = fixed?.level ?? (item.type === 'spell' ? (increase ? baseLevel + increase : storedLevel.level ?? baseLevel) : castLevel);
    if (number(data.levels) !== null) bindings['item.levels'] = Number(data.levels);
    const resourceBindings=preparedResourceBindings(context,item,{'item.level':baseLevel},casting.slots);
    for(const [key,value]of Object.entries(resourceBindings))if(key.startsWith('item.uses.')||key.startsWith('spells.'))bindings[key]=value;
    const touch=(id:string|null)=>{if(!result.targets.includes(id))result.targets.push(id);};
    const resolveCost=(key:string,value:unknown,scaling:unknown,steps:number,costBindings=bindings)=>{
        const expression=scaledConsumptionFormula(value,scaling,steps,costBindings,executionExpressions(context));
        if(expression===null)return null;
        const deterministic=formula(expression,{});if(deterministic!==null)return deterministic;
        const total=resolvedCosts[key];
        result.rolls.push({key,formula:expression,label:`${result.label} ${key.endsWith('-level')?'slot level':'resource cost'}`,...(total!==undefined?{total}:{})});
        return total===undefined?0:total;
    };
    const original = (id: string | null) => id ? source.owned.find(item => item._id === id) : source.actor;
    const prepared = (id: string | null) => id ? context.owned.find(item => item._id === id) : context.actor;
    const current = (id: string | null, path: string, fallback?: number) => {
        const changed=result.changes.find(change => change.itemId === id && change.path === path);
        if(changed)return changed.after;
        const slot=id===null?/^system\.spells\.(spell[1-9]|pact)\.value$/.exec(path):null;
        if(slot)return casting.slots.find(pool=>pool.key===slot[1])?.current??null;
        return number(pathValue(prepared(id), path) ?? fallback);
    };
    const write = (id: string | null, path: string, after: number, label: string) => {
        touch(id);
        if (!valid(after)) { issue(`${label}: invalid resulting counter.`); return; }
        const existing = result.changes.find(change => change.itemId === id && change.path === path);
        if (existing) existing.after = after;
        else result.changes.push({ itemId: id, path, before: pathValue(original(id), path) ?? null, after, label });
    };
    const spend = (id: string | null, path: string, cost: number, label: string, fallback?: number) => {
        touch(id);
        const available = current(id, path, fallback);
        if (!valid(available) || available < cost) issue(`${label}: not enough available (${available ?? 'unknown'}; needs ${cost}).`);
        else write(id, path, available - cost, label);
    };
    const ownedTarget = (target: string) => {
        const direct = context.owned.filter(item => item._id === target);
        const [kind, identifier] = target.includes(':') ? target.split(':') : [null, target];
        const matches = direct.length ? direct : target.includes('.') ? context.owned.filter(item => record(item._stats).compendiumSource === target || record(record(item.flags).dnd5e).sourceId === target)
            : context.owned.filter(item => (!kind || item.type === kind) && record(item.system).identifier === identifier);
        return matches.length === 1 && record(matches[0].system).identified !== false && !context.itemIssues?.[String(matches[0]._id)]?.length ? matches[0] : null;
    };
    const deplete = (target: Record<string, unknown>) => {
        const id = String(target._id), quantity = current(id, 'system.quantity');
        if (!valid(quantity)) { issue(`${itemName(target)}: quantity is unavailable.`); return; }
        if (quantity === 0) result.deletions!.push({ itemId: id, label: `Remove depleted ${itemName(target)}` });
    };
    const uses = (target: Record<string, unknown>, path: string, cost: number, label: string) => {
        touch(String(target._id));
        if(!cost)return;
        const id = String(target._id), pool = record(pathValue(target, path)), targetData = record(target.system), poolBindings = preparedResourceBindings(context,target,{},casting.slots);
        for (const key of ['level', 'levels']) if (number(targetData[key]) !== null) poolBindings[`item.${key}`] = Number(targetData[key]);
        const activityId=/^system\.activities\.([^.]+)\.uses$/.exec(path)?.[1];
        const prepared=activityId?preparedActivityContext(context,target,record(record(targetData.activities)[activityId]),casting):null;
        const max = prepared?prepared.reason?null:prepared.bindings['activity.uses.max']??null:resourceMaximum(pool,poolBindings,context.expressions), spent = current(id, `${path}.spent`, 0);
        if (result.deletions!.some(row => row.itemId === id)) { issue('Multiple costs attempt to consume the same depleted item.'); return; }
        const recovery = Array.isArray(pool.recovery) ? pool.recovery.map(record) : [];
        const periods = recovery.map(row => String(row.period ?? 'lr')).map(period => period.startsWith('@') ? executionPeriods(context)[period.slice(1)] : period);
        if (periods.some(period => !period)) { issue(`${label}: recovery timing is unresolved.`); return; }
        if (periods.length && periods.every(period => ['turn', 'turnStart', 'turnEnd'].includes(period))) { issue(`${label}: combat-only spending needs combat context.`); return; }
        if (!valid(max) || !valid(spent) || Math.max(0, max - spent) < cost) { issue(`${label}: insufficient or unresolved uses.`); return; }
        const after = Math.max(0,spent + cost);
        if (cost>0 && path === 'system.uses' && pool.autoDestroy === true && after === max) {
            spend(id, 'system.quantity', 1, `${itemName(target)} quantity`); deplete(target);
            if (!result.deletions!.some(row => row.itemId === id)) write(id, `${path}.spent`, 0, `${label} spent`);
        } else write(id, `${path}.spent`, after, `${label} spent`);
    };
    const groups = selectedCause?[]:[{item, activityId, consume, bindings, prefix: ''}];
    if (linked.item && grantActivity && grantActivityId && consume.spellSlot !== false) {
        const sourceIncrease=number(record(record(linked.item.flags).dnd5e).scaling??0);
        if(sourceIncrease===null||!Number.isSafeInteger(sourceIncrease)||sourceIncrease<0||sourceIncrease>100)issue('The granting item’s preset scaling is unresolved.');
        const sourceBindings: Record<string, number> = {...activityFormulaBindings(context,linked.item,grantActivity), ...scalingBindings(sourceIncrease??0)}, sourceData = record(linked.item.system);
        // Native getLinkedActivity returns the original granting activity.
        // Its formulas keep its own scaling and configured Cast level; only
        // explicit cost-scaling steps inherit the selected usage configuration.
        if(selectedCause){
            if(number(sourceData.level)!==null)sourceBindings['item.level']=Number(sourceData.level);
        }else sourceBindings['item.level'] = linked.level ?? baseLevel;
        if (number(sourceData.levels) !== null) sourceBindings['item.levels'] = Number(sourceData.levels);
        const sourceResources=preparedResourceBindings(context,linked.item,{},casting.slots);
        for(const [key,value]of Object.entries(sourceResources))if(key.startsWith('item.uses.')||key.startsWith('spells.'))sourceBindings[key]=value;
        groups.push({item: linked.item, activityId: grantActivityId, consume: record(grantActivity.consumption), bindings: sourceBindings, prefix: 'linked-'});
        if (['legendary', 'mythic', 'crew'].includes(String(record(grantActivity.activation).type))) issue('The linked source has additional action costs not mapped for character spending.');
    }
    for (const group of groups) {
        const targets = group.consume.targets ?? [];
        if (!Array.isArray(targets)) issue('Consumption targets are malformed.');
        for (const [index,raw] of (Array.isArray(targets) ? targets : []).entries()) {
            const row = record(raw), type = text(row.type) ?? 'activityUses', target = text(row.target) ?? '';
            const scaling = record(row.scaling), mode = text(scaling.mode);
            if (increase && mode && !['amount', 'level'].includes(mode)) { issue('This resource scaling mode is not mapped.'); continue; }
            const costKey=`${group.prefix}cost-${index}`,cost=resolveCost(costKey,row.value??'1',scaling.formula,mode==='amount'?increase:0,group.bindings);
            if (cost===null||!Number.isSafeInteger(cost)||Math.abs(cost)>1e9) { issue('Fractional or unresolved costs require manual resolution.'); continue; }
            if (!cost&&(!result.rolls.some(roll=>roll.key===costKey)||Object.hasOwn(resolvedCosts,costKey))) continue;
            if (type === 'activityUses') uses(group.item, `system.activities.${group.activityId}.uses`, cost, itemName(group.item));
            else if (type === 'itemUses' || type === 'material') {
                const found = !target && type === 'itemUses' ? group.item : ownedTarget(target);
                if (!found || !safeId(found._id)) { issue('A resource item is missing, ambiguous, concealed or has unresolved effects.'); continue; }
                if (result.deletions!.some(row => row.itemId === found._id)) { issue('Multiple costs attempt to consume the same depleted item.'); continue; }
                if (type === 'itemUses') uses(found, 'system.uses', cost, itemName(found));
                else { spend(found._id, 'system.quantity', cost, `${itemName(found)} quantity`); if (cost&&record(record(found.system).uses).autoDestroy === true) deplete(found); }
            } else if (type === 'attribute') {
                // Only resource counters, never arbitrary Actor fields or derived stats.
                if(/^spells\.(?:pact|spell[1-9])\.value$/.test(target)){
                    result.slotCost = cost > 0 || result.rolls.some(roll => roll.key === costKey && roll.total === undefined) || result.slotCost;
                    const pool=casting.slots.find(pool=>pool.key===target.split('.')[1]);
                    if(!pool||pool.maximum===null||pool.current===null)issue('The configured spell-slot pool is unavailable.');
                    else spend(null,`system.${target}`,cost,pool.label,0);
                } else if (!/^(?:resources\.[A-Za-z0-9_-]+\.value|attributes\.hp\.(?:value|temp)|currency\.(?:pp|gp|ep|sp|cp))$/.test(target)) issue('This attribute cost is not a mapped source resource.');
                else spend(null, `system.${target}`, cost, target);
            } else if (type === 'spellSlots') {
                result.slotCost = cost > 0 || result.rolls.some(roll => roll.key === costKey && roll.total === undefined) || result.slotCost;
                touch(null);
                const level = scaledConsumptionValue(target,scaling.formula,mode==='level'?increase:0,group.bindings), key = level === null ? '' : `spell${Math.min(9, Math.max(1, level))}`;
                const pool = casting.slots.find(pool => pool.key === key);
                if (!pool?.maximum) issue('The configured spell-slot pool is unavailable.');
                else spend(null, `system.spells.${key}.value`, cost, pool.label, 0);
            } else if (type === 'hitDice') {
                const classes = context.owned.filter(item => item.type === 'class' && record(item.system).identified !== false && (['smallest', 'largest'].includes(target) || record(record(item.system).hd).denomination === target));
                if (['smallest', 'largest'].includes(target)) classes.sort((a,b) => String(record(record(a.system).hd).denomination).localeCompare(String(record(record(b.system).hd).denomination), 'en', {numeric:true}) * (target === 'largest' ? -1 : 1));
                if(!classes.length)issue('No eligible hit-die class is available.');
                let remaining = cost;
                for (const cls of classes) {
                    touch(String(cls._id));
                    if (context.itemIssues?.[String(cls._id)]?.length) { issue('Effects affecting a hit-die pool need interpretation.'); break; }
                    const pool=classHitDice(context,cls),spent = current(String(cls._id), 'system.hd.spent', 0);
                    if (!pool || !valid(pool.max) || !valid(spent)) { issue('A hit-die pool is unresolved.'); break; }
                    // Native signed costs restore spent dice in the same class order,
                    // stopping at zero rather than creating extra dice.
                    const delta = remaining < 0 ? Math.max(remaining,-spent) : Math.min(remaining, Math.max(0, pool.max - spent)); remaining -= delta;
                    if (delta) write(String(cls._id), 'system.hd.spent', spent + delta, `${itemName(cls)} hit dice spent`);
                }
                if (remaining > 0) issue('Not enough eligible hit dice.');
            } else issue(`Consumption type ${type} is not mapped.`);
        }
    }
    if (linked.item && consume.spellSlot !== false) touch(itemId); // Include possible cache deletion before rolling any cost.
    if (linked.item && result.deletions!.some(row => row.itemId === linked.item!._id)) {
        result.deletions!.push({itemId, label: `Remove linked ${itemName(item)}`});
    }
    if(weaponChoice){
        const choice=activity.type==='attack'?weaponRollChoices(context,item).find(choice=>choice.value===weaponChoice):undefined;
        if(!choice)issue('The selected weapon mode or ammunition is no longer available.');
        else {
            const target=choice.ammunition??(choice.mode.startsWith('thrown')?item:null);
            if(target){
                const targetData=record(target.system),properties=Array.isArray(targetData.properties)?targetData.properties:[];
                if(context.itemIssues?.[String(target._id)]?.length)issue('Ammunition or weapon effects need interpretation.');
                else if(!properties.includes('ret')){
                    if(result.deletions!.some(row=>row.itemId===target._id))issue('The ammunition is already depleted by another cost.');
                    else {spend(String(target._id),'system.quantity',1,`${itemName(target)} quantity`);if(choice.ammunition&&record(targetData.uses).autoDestroy===true)deplete(target);}
                }
            }
        }
    }
    if (selected) spend(null, `system.spells.${selected.key}.value`, 1, selected.label, 0);
    result.issues = [...new Set(result.issues)];
    // Never spend the supported subset when another required cost cannot be paid.
    if (result.issues.length) { result.changes = []; result.deletions = []; }
    else result.changes = result.changes.filter(change => change.before !== change.after && !result.deletions!.some(row => row.itemId === change.itemId));
    return result;
}
