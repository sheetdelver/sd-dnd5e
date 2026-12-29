import {hasApplicableEffectProfiles} from './effect-application';
import {formChoice} from './forms';
import {itemFormulaContext} from '../shared/item-proficiency';
import {activityFormulaBindings,activityOriginAbility} from './context';
import {executionExpressions} from '../shared/phase-values';
import {formulaAnnotationData} from '../shared/dice-expression';
import {activityResponseCells} from './responses';
import {creatureProfileCells} from './creature-profiles';
import { actionContextCells } from '../shared/action-context';
import {activityUnavailable,isActivityTemplate,activityDependencyState} from './availability';
import {enchantmentChoice} from './enchantment';
import {spellCacheChoice} from './spell-cache';
import {linkedRollLevels,linkedSpell,itemRollLevel} from './linked-spell';
import {activityScaling, formulaScaling, scalingBindings} from './scaling';
import {resolveForward} from './forward';
import { executionBindings, executionContext } from '../shared/phase-values';
import {damageRuleBonuses, type DamageRuleBonus} from './damage-rules';
import { ammunitionDamage } from './ammunition';
import { weaponRollChoices, weaponDamageSource } from './weapon-modes';
import {activityEffectChoice} from './effect-application';
import { consumptionDescriptor,scaledConsumptionFormula } from './consumption';
import { boundFormula, boundConstant, simpleRollFormula, scaledDamageFormula, criticalDamageFormula } from './formulas';
import { resourceEdit } from '../shared/controls';
import { attackCell, attackProfile } from './attack';
import type { RuleCell, RuleSection } from '../model';
import type { RulesContext } from '../shared/context';
import type { CastingResult } from '../shared/casting';
import { record, text, number, itemName } from '../shared/source';
import { preparedActivityResourceBindings, preparedResourceBindings, resourceSummary, recoverySummary } from '../shared/resources';
import { deterministicFormula606 as formula } from '../../logic/preparation/deterministic-formula';
import { prepareActivityDamageSource606,prepareDamageSource606,type DamageSourceFact606 } from '../../logic/preparation/damage-source';

const ABILITIES = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
const NOTE = 'Mapped calculation. Rolling and resource spending are separate; target effects and advanced choices remain manual.';
function resolveItem(target: string, context: RulesContext): Record<string, unknown> | null {
    const direct = context.owned.filter(item => item._id === target);
    const parts = target.split(':'), key = parts.at(-1), type = parts.length === 2 ? parts[0] : null;
    const matches = direct.length ? direct : target.includes('.')
        ? context.owned.filter(item => (record(item._stats).compendiumSource ?? record(record(item.flags).dnd5e).sourceId) === target)
        : parts.length <= 2 ? context.owned.filter(item => (!type || item.type === type) && record(item.system).identifier === key) : [];
    return matches.length === 1 && record(matches[0].system).identified !== false ? matches[0] : null;
}
function costCells(item: Record<string, unknown>, activity: Record<string, unknown>, context: RulesContext, bindings: Record<string, number>): RuleCell[] {
    const consumption = record(activity.consumption), targets = consumption.targets;
    if (targets !== undefined && !Array.isArray(targets)) return [{ id: 'costs', label: 'Resource costs', state: 'pending', value: null, note: 'Malformed consumption targets.' }];
    if(!Array.isArray(targets)||!targets.length)return [];
    bindings=activityFormulaBindings(context,item,activity,bindings);
    return targets.map((raw, index): RuleCell => {
        const row = record(raw), type = text(row.type) ?? 'activityUses', target = text(row.target);
        const expression=scaledConsumptionFormula(row.value??'1','',0,bindings,executionExpressions(context));
        const amount=expression===null?null:formula(expression,{}),rolled=expression!==null&&amount===null;
        const base: RuleCell = { id: `cost-${index}`, label: rolled?'Resource change':amount !== null && amount < 0 ? 'Resource recovery' : 'Resource cost', state: 'pending', value: null,
            note: rolled?'Roll and confirm this amount in resource review. Positive results spend resources; negative results restore them.':NOTE };
        if (expression === null) return { ...base, note: 'Resource cost formula is unresolved.' };
        const quantity = amount===null?expression:Math.abs(amount),state=rolled?'source':'base';
        if (type === 'activityUses') return { ...base, state, value: `${quantity} activity use(s)` };
        if (type === 'itemUses' || type === 'material') {
            const owned = target ? resolveItem(target, context) : item;
            if (!owned) return { ...base, note: 'Referenced resource is missing, ambiguous or concealed. No content lookup or same-name substitution is performed.' };
            const count = type === 'itemUses' ? resourceSummary(record(owned.system).uses,preparedResourceBindings(context,owned),context.expressions).value : number(record(owned.system).quantity);
            return { ...base, state, value: `${quantity} ${type === 'itemUses' ? 'use(s)' : 'item(s)'}: ${itemName(owned)}`, detail: count === null ? 'Pool amount unresolved' : `Pool: ${count}` };
        }
        if (type === 'hitDice') return { ...base, state: 'source', value: `${quantity} hit dice (${target ?? 'no pool selected'})`, note: 'Review resource cost to check remaining hit dice.' };
        if (type === 'spellSlots') return { ...base, state: 'source', value: `${quantity} spell slot(s), level ${target ?? '?'}`, note: 'Review resource cost to check the selected pool.' };
        if (type === 'attribute') return { ...base, state: 'source', value: `${quantity} ${amount===null?'against':amount < 0 ? 'to' : 'from'} ${target ?? 'no counter selected'}`, note: 'Supported source counters are validated when reviewing resource costs.' };
        return { ...base, note: `Consumption type ${type} requires manual resolution.` };
    });
}

export function evaluateActivities(context: RulesContext, casting: CastingResult, responder?:RulesContext) {
    const actorContext=context;
    const byItem = new Map<Record<string, unknown>, RuleSection[]>();
    const sections = context.owned.filter(item => record(item.system).identified !== false).flatMap((item, itemIndex) => {
        const context=itemFormulaContext(actorContext,item);
        const data = record(item.system), linked = linkedSpell(context, item), rollLevel=itemRollLevel(context,item,linked), defaultLevel = rollLevel.level ?? 0;
        const entries = Object.entries(record(data.activities)).map(([key, raw]): RuleSection => {
            const unavailable = activityUnavailable(context, item, key);
            const dependency=activityDependencyState(context,item,key);
            const role=isActivityTemplate(item,key)?'template':dependency?.status==='inactive'?'inactive':dependency?.status==='unavailable'?'unresolved':'action';
            const forwarded=resolveForward(item,raw);
            const activity = forwarded.activity, type = text(activity.type) ?? 'unknown', isSpell = item.type === 'spell';
            const rollLevels=linkedRollLevels(context,item,activity,linked,defaultLevel);
            const strength = activityScaling(context, item, activity);
            const castingAbility = isSpell ? casting.activityAbilities.get(item) ?? null : casting.defaultAbility;
            const save = record(type === 'check' ? activity.check : activity.save), dc = record(save.dc);
            let calculation = dc.calculation===''?'':text(dc.calculation) ?? (type === 'save' ? 'initial' : '');
            if (calculation === 'initial') calculation = isSpell ? 'spellcasting' : '';
            const targets = Array.isArray(save.ability) ? save.ability.filter((v): v is string => typeof v === 'string') : [];
            const ability = activityOriginAbility(item,activity,castingAbility,executionBindings(context));
            const profile = type === 'attack' ? attackProfile(context, item, activity, castingAbility) : null;
            const preparedProfile = type === 'attack' ? attackProfile(context, item, activity, castingAbility, '', undefined, 'prepared') : null;
            const bindings: Record<string, number> = { ...context.bindings, ...preparedProfile?.bindings };
            const defaultScaling = rollLevel.increase;
            if (defaultScaling !== null) Object.assign(bindings, scalingBindings(defaultScaling));
            if (!profile && ability && bindings[`abilities.${ability}.mod`] !== undefined) bindings.mod = bindings[`abilities.${ability}.mod`];
            else if (!ability && !profile && !(isSpell || calculation === 'spellcasting')) bindings.mod = 0;
            if (isSpell && number(data.level) !== null) bindings['item.level'] = defaultLevel;
            const level = number(data.levels); if (level !== null) bindings['item.levels'] = level;
            Object.assign(bindings,preparedResourceBindings(context,item,Object.fromEntries(Object.entries(bindings).filter(([key])=>key.startsWith('item.')||key.startsWith('scaling'))),casting.slots),preparedActivityResourceBindings(context,item,activity,bindings,preparedProfile?.ability??ability));
            const field = (id: string, label: string, value: RuleCell['value'], note = NOTE, state: RuleCell['state'] = 'base'): RuleCell => ({ id, label, value, state: value === null ? 'pending' : state, note });
            const cells: RuleCell[] = [field('type', 'Activity type', record(raw).type==='forward'?`Forward → ${type}`:type, 'Recorded activity definition.', 'source')];
            if (linked.linked) cells.push(field('linked-source', 'Cast from', linked.reason ? null : itemName(linked.item!), linked.reason ?? `Configured cast level ${defaultLevel}. Review resources to spend the granting item’s costs; no automatic caster slot.`));
            if(forwarded.reason)cells.push(field('forward-target','Forwarded action',null,forwarded.reason));
            const activation = record(isSpell && record(activity.activation).override !== true ? data.activation : activity.activation);
            cells.push(...actionContextCells(item, activity, context, executionBindings(context,bindings)));
            cells.push(field('activation', 'Activation (source)', [activation.value, activation.type, activation.condition].filter(v => v !== undefined && v !== null && v !== '').join(' ') || 'Not configured', 'Stored activation; availability is not evaluated.', 'source'));
            cells.push({ id: 'uses', label: 'Activity uses', ...resourceSummary(activity.uses, bindings,context.expressions), edit: resourceEdit(item, `system.activities.${key}.uses`, activity.uses, bindings, 'Activity uses remaining',context.expressions) },
                { id: 'recovery', label: 'Activity recovery', ...recoverySummary(activity.uses, bindings, context.periods) }, ...costCells(item, activity, context, executionBindings(context, bindings, profile?.ability ?? ability)));
            if (isSpell) cells.push(field('spellSlot', 'Spell-slot consumption enabled', record(activity.consumption).spellSlot !== false, 'Casting method and spell level determine whether a slot is required. Use Review resources to inspect and apply the changes.', 'source'));
            if (type === 'save' || type === 'check') {
                let value: number | null;
                if (!calculation) value = boundConstant(dc.formula ?? '', bindings,context.expressions);
                else if (ABILITIES.includes(calculation) || calculation === 'spellcasting') {
                    const mod = ability ? bindings[`abilities.${ability}.mod`] : 0;
                    const bonus = ability ? boundConstant(record(record(record(context.actor.system).bonuses).spell).dc ?? '', bindings,context.expressions) : 0;
                    value = mod === undefined || context.proficiency === null || bonus === null || calculation === 'spellcasting' && !castingAbility ? null : 8 + mod + context.proficiency + bonus;
                } else value = null;
                const extra = type === 'save' ? boundConstant(dc.bonus ?? '', bindings,context.expressions) : 0;
                const total = value === null || extra === null ? null : value + extra;
                cells.push(field('dc', `${type === 'save' ? 'Save' : 'Check'} DC (base)`, type === 'check' && total === 0 ? 'No DC configured' : total));
                cells.push(field('targets', 'Target abilities (source)', type === 'save' ? targets.join(', ').toUpperCase() || 'Not configured' : text(save.ability)?.toUpperCase() ?? 'Not configured', 'Configured target; no roll is executed.', 'source'));
                cells.push(...activityResponseCells(context,item,activity,key,executionBindings(context,bindings,ability),casting.defaultAbility,type==='check'&&total===0?null:total,responder));
            }
            if (type === 'attack') cells.push(attackCell(context, item, activity, key, castingAbility));
            const damage = prepareActivityDamageSource606(activity, item);
            if (damage?.status === 'unavailable') cells.push(field('damage-status', 'Damage mapping', null, damage.reason));
            const modes = type === 'attack' ? weaponRollChoices(context,item) : [];
            const initialAmount=String((defaultScaling??0)+1);
            const scalingIssue = strength?.unavailable ?? (strength&&!strength.values.includes(Number(initialAmount))?'The stored scaling amount exceeds the available roll choices.':undefined) ?? (strength && modes.length * strength.values.length > 512 ? 'This activity exceeds the combined weapon and amount choice limit; resolve its damage in Foundry.' : undefined);
            const damageParts:Array<{key:string;role:string;fact:DamageSourceFact606}>=[...(damage?.parts??[])];
            const baseIndex=damageParts.findIndex(part=>part.role==='base');
            const hasAmmunition=modes.some(mode=>mode.ammunition);
            if(hasAmmunition)damageParts.splice(baseIndex+1,0,{key:'ammunition',role:'ammunition',fact:prepareDamageSource606(undefined)});
            const ruleVariants=new Map<string,DamageRuleBonus[]>();
            const bonusesFor=(castLevel:number,mode:string,isCritical:boolean,increase = castLevel===defaultLevel?defaultScaling??0:castLevel - (number(data.level) ?? 0)) => {
                const variant=JSON.stringify([castLevel,mode,isCritical,increase]);
                const cached=ruleVariants.get(variant); if(cached)return cached;
                const choice=modes.find(choice=>choice.value===mode),attackMode=choice?.mode??mode;
                const selected=profile?attackProfile(context,item,activity,castingAbility,attackMode,choice?.ammunition):null;
                const ammo=ammunitionDamage(context,choice?.ammunition),replace=record(record(choice?.ammunition?.system).damage).replace===true&&baseIndex!==-1;
                const formulaIncrease=formulaScaling(context,item,increase);
                const ruleBindings={...executionBindings(context, bindings, selected?.ability ?? ability),...selected?.bindings,...(formulaIncrease===null?{}:scalingBindings(formulaIncrease)),...(isSpell?{'item.level':castLevel}:{})};
                const parts=damageParts.map((part,index)=>{
                    const base=replace&&ammo.value?.formula?ammo.value:part.fact.value;
                    const source=part.role==='base'?weaponDamageSource(item,base,attackMode):part.role==='ammunition'?ammo.value:part.fact.value;
                    const types=source?.types.length?source.types:item.type==='weapon'&&type!=='heal'?prepareDamageSource606(record(data.damage).base).value?.types??[]:[];
                    const last=record(record(record(record(item.flags).dnd5e).last)[key]);
                    const lastType=record(last.damageType)[String(index)];
                    const damageType=typeof lastType==='string'&&types.includes(lastType)?lastType:types[0];
                    return {bindings:ruleBindings,roll:{...(selected?{ability:selected.ability,type:'attack',attack:{
                        classification:selected.classification,type:selected.attackType,mode:attackMode||undefined,
                    }}:{}),...(type!=='heal'?{isCritical,properties:[...(Array.isArray(data.properties)?data.properties:[]),...(Array.isArray(record(choice?.ammunition?.system).properties)?record(choice?.ammunition?.system).properties as unknown[]:[])].filter((v):v is string=>['ada','mgc','sil'].includes(String(v)))}:{}),damage:{type:damageType}}};
                });
                // Absent/replaced ammunition is not a native damage part and must not consume a bonus.
                const active=parts.map((part,index)=>({part,index})).filter(({index})=>damageParts[index].role!=='ammunition'||!!ammo.value?.formula&&!replace);
                const results=damageRuleBonuses(context,type==='heal'?'healing':'damage',active.map(entry=>entry.part),item);
                const all:DamageRuleBonus[]=parts.map(()=>({formula:''}));
                active.forEach((entry,index)=>{all[entry.index]=results[index];});
                ruleVariants.set(variant,all);return all;
            };
            for (const [index, part] of damageParts.entries()) {
                const scaling = defaultScaling;
                const annotations=new Set<string>();
                const rememberAnnotations=(value:unknown)=>{if(typeof value==='string')for(const label of formulaAnnotationData(value)?.labels??[])annotations.add(label);};
                const build = (increase: number | null, castLevel = defaultLevel, mode = modes[0]?.value ?? '', isCritical=false) => {
                    const choice=modes.find(choice=>choice.value===mode),attackMode=choice?.mode??mode;
                    const selectedProfile = profile ? attackProfile(context,item,activity,castingAbility,attackMode,choice?.ammunition) : null;
                    const ammo=ammunitionDamage(context,choice?.ammunition),replace=record(record(choice?.ammunition?.system).damage).replace===true&&baseIndex!==-1;
                    if(choice?.ammunition&&ammo.status==='unavailable')return null;
                    if(part.role==='ammunition'&&(!ammo.value?.formula||replace))return '0';
                    const base=replace&&ammo.value?.formula?ammo.value:part.fact.value;
                    const source = part.role === 'base' ? weaponDamageSource(item,base,attackMode) : part.role==='ammunition'?ammo.value:part.fact.value;
                    rememberAnnotations(source?.scaling.formula);
                    let rawFormula = scaledDamageFormula(source, increase);
                    const ruleBonus=bonusesFor(castLevel,mode,isCritical,increase ?? undefined)[index];
                    if(ruleBonus.formula===null)return null;
                    if(rawFormula!==undefined&&ruleBonus.formula)rawFormula=rawFormula?`${rawFormula} + ${ruleBonus.formula}`:ruleBonus.formula;
                    if (rawFormula && part.role === 'base' && item.type === 'weapon' && profile) {
                        if ((!attackMode.endsWith('offhand') || (selectedProfile?.bindings.mod ?? 0) < 0) && /\d*d\d+/i.test(rawFormula) && !rawFormula.includes('@mod') && !(record(record(data.type)).value === 'natural' && profile.actionType.endsWith('sak'))) rawFormula += '+@mod';
                        if (selectedProfile?.magicalBonus === null) rawFormula = undefined;
                        else if (selectedProfile?.magicalBonus) rawFormula += `+(${selectedProfile.magicalBonus})`;
                    }
                    const firstIndex=baseIndex!==-1||hasAmmunition&&ammo.value?.formula&&!replace?0:hasAmmunition?1:0;
                    if (rawFormula && index === firstIndex) {
                        const actionType = selectedProfile?.actionType ?? (type === 'heal' ? 'heal' : type === 'save' ? 'save' : 'other');
                        const bonus = record(record(record(executionContext(context).actor.system).rolls).damage)[actionType];
                        for (const value of [record(bonus).bonus, record(data.damage).bonus]) {
                            if (value === undefined || value === null || value === '') continue;
                            if (typeof value !== 'string' && typeof value !== 'number') { rawFormula = undefined; break; }
                            rawFormula += `+(${value})`;
                        }
                    }
                    const formulaIncrease=increase===null?null:formulaScaling(context,item,increase);
                    const currentBindings = { ...executionBindings(context, bindings, selectedProfile?.ability ?? ability), ...selectedProfile?.bindings, ...(formulaIncrease === null ? {} : scalingBindings(formulaIncrease)) };
                    rememberAnnotations(rawFormula);
                    return rawFormula === undefined ? null : boundFormula(rawFormula, { ...currentBindings, ...(isSpell ? { 'item.level': castLevel } : {}) }, executionExpressions(context));
                };
                const value = build(scaling);
                const cell = field(part.role==='ammunition'?'damage-ammunition':`damage-${damage?.parts.findIndex(original=>original.key===part.key)??index}`,  part.role === 'healing' ? (part.fact.value?.types.includes('temphp') ? 'Temporary HP formula (base)' : 'Healing formula (base)') : part.role==='ammunition'?'Ammunition damage (roll separately)':'Damage formula (base)', value,
                    bonusesFor(defaultLevel,modes[0]?.value??'',false)[index].reason ?? 'Mapped damage and scaling. Rolling does not spend a slot; weapon modes and critical choices are available; ammunition spending is separate.');
                if (typeof value === 'string' && simpleRollFormula(value) && text(item._id)) {
                    cell.formulaRoll = { key: `activity:${item._id}:${key}:${cell.id}`, label: `${itemName(item)} · ${cell.label.replace(/ \(base\)/, '')}`, formula: value };
                    const spellLevel = number(data.level);
                    if (isSpell && (!linked.linked || rollLevels) && spellLevel !== null && Number.isInteger(spellLevel) && spellLevel >= 1 && spellLevel <= 9) cell.formulaRoll.choices = {
                        key: 'castLevel', label: 'Cast level (roll only)', initialValue: String(defaultLevel),
                        options: (rollLevels ?? Array.from({length: 10 - spellLevel}, (_, i) => spellLevel + i))
                            .map(level => ({value: String(level), label: `Level ${level}`, formula: build(level===defaultLevel?defaultScaling:level - spellLevel, level)})),
                    };
                    else if (strength && !scalingIssue && modes.length > 1) cell.formulaRoll.contexts = {
                        fields:[{key:'attackMode',label:'Weapon setup',initialValue:modes[0].value,options:modes.map(({value,label})=>({value,label}))},
                            {key:'scaling',label:'Amount (roll only)',initialValue:initialAmount,options:strength.values.map(amount=>({value:String(amount),label:String(amount)}))}],
                        profiles:Object.fromEntries(modes.flatMap(mode=>strength.values.map(amount=>[JSON.stringify([mode.value,String(amount)]),{formula:build(amount-1,defaultLevel,mode.value)}]))),
                    };
                    else if (strength && !scalingIssue) cell.formulaRoll.choices = {
                        key: 'scaling', label: 'Amount (roll only)', initialValue: initialAmount, options: strength.values.map(amount => ({value: String(amount), label: String(amount), formula: build(amount - 1)})),
                    };
                    else if (modes.length>1) cell.formulaRoll.choices={key:'attackMode',label:'Weapon setup',initialValue:modes[0].value,options:modes.map(mode=>({value:mode.value,label:mode.label,formula:build(scaling,0,mode.value)}))};
                }
                if (cell.formulaRoll && (type === 'attack' || type === 'damage' && record(record(activity.damage).critical).allow === true)) {
                    const flags = record(record(executionContext(context).actor.flags).dnd5e);
                    const critical = (_value: string | null, castLevel = defaultLevel, mode = modes[0]?.value ?? '', amount?: number) => {
                        const increase = amount !== undefined ? amount - 1 : isSpell && castLevel!==defaultLevel && (number(data.level)??0)>0 ? castLevel-Number(data.level) : scaling;
                        const value=build(increase,castLevel,mode,true);
                        const choice=modes.find(choice=>choice.value===mode);
                        const selectedProfile=profile ? attackProfile(context,item,activity,castingAbility,choice?.mode??mode,choice?.ammunition) : null;
                        const bonusDice = part.role === 'base' && selectedProfile?.actionType === 'mwak' ? number(flags.meleeCriticalDamageDice ?? 0) : 0;
                        const ammo=ammunitionDamage(context,choice?.ammunition),replace=record(record(choice?.ammunition?.system).damage).replace===true&&baseIndex!==-1;
                        if(part.role==='ammunition'&&(!ammo.value?.formula||replace))return '0';
                        const firstIndex=baseIndex!==-1||hasAmmunition&&ammo.value?.formula&&!replace?0:hasAmmunition?1:0;
                        const criticalBonus=index===firstIndex?text(record(record(activity.damage).critical).bonus):null;
                        const formulaIncrease=increase===null?null:formulaScaling(context,item,increase);
                        const bonusDamage = criticalBonus ? boundFormula(criticalBonus, { ...bindings, ...(formulaIncrease === null ? {} : scalingBindings(formulaIncrease)), ...(isSpell ? { 'item.level': castLevel } : {}) }, executionExpressions(context)) : '';
                        return value && bonusDamage !== null ? criticalDamageFormula(value, context.options, bonusDice, bonusDamage) : null;
                    };
                    cell.formulaRoll.critical = critical(cell.formulaRoll.formula);
                    for (const option of cell.formulaRoll.choices?.options ?? []) option.critical = critical(option.formula, isSpell ? Number(option.value) : defaultLevel, cell.formulaRoll.choices?.key==='attackMode' ? option.value : modes[0]?.value ?? '', cell.formulaRoll.choices?.key === 'scaling' ? Number(option.value) : undefined);
                    for(const [key,variant] of Object.entries(cell.formulaRoll.contexts?.profiles??{})){
                        const [mode,amount]=JSON.parse(key) as string[];
                        variant.critical=critical(variant.formula,defaultLevel,mode,Number(amount));
                    }
                    rememberAnnotations(record(record(activity.damage).critical).bonus);
                    cell.note = 'Mapped damage and cast-level/critical choices. Rolling does not spend resources; target effects remain manual.';
                }
                if(annotations.size){
                    const labels=[...annotations].join(', ');cell.note=`${cell.note??''} Formula annotations: ${labels}.`;
                    if(cell.formulaRoll)cell.formulaRoll.label+=` · Formula labels: ${labels}`;
                }
                cells.push(cell);
            }
            if (type === 'utility') {
                const roll = text(record(activity.roll).formula);
                if (roll) {
                    const build = (amount: number) => {
                        const increase = strength?formulaScaling(context,item,amount-1):defaultScaling;
                        return boundFormula(roll, {...executionBindings(context, bindings), ...(increase === null ? {} : scalingBindings(increase))}, executionExpressions(context));
                    };
                    const labels=formulaAnnotationData(roll)?.labels??[];
                    const cell = field('roll', `${text(record(activity.roll).name) ?? 'Utility formula'}${labels.length?` · ${labels.join(', ')}`:''} (base)`, build(Number(initialAmount)),labels.length?`Formula annotations: ${labels.join(', ')}.`:undefined);
                    if (strength && !scalingIssue && typeof cell.value === 'string' && simpleRollFormula(cell.value)) cell.formulaRoll = {
                        key: `activity:${item._id}:${key}:roll`, label: `${itemName(item)} · ${cell.label.replace(/ \(base\)/, '')}`, formula: cell.value,
                        choices: {key: 'scaling', label: 'Amount (roll only)', initialValue: initialAmount, options: strength.values.map(amount => ({value: String(amount), label: String(amount), formula: build(amount)}))},
                    };
                    cells.push(cell);
                }
            }
            for (const cell of cells.filter(cell => cell.id.startsWith('damage-') || cell.id === 'roll')) {
                if (!cell.formulaRoll && typeof cell.value === 'string' && simpleRollFormula(cell.value) && text(item._id)) cell.formulaRoll = { key: `activity:${item._id}:${key}:${cell.id}`, label: `${itemName(item)} · ${cell.label.replace(/ \(base\)/, '')}`, formula: cell.value };
            }
            if(type==='summon'||type==='transform'){
                const matchAbility=type==='summon'?ability:castingAbility;
                const creatureBindings=executionBindings(context,bindings,matchAbility);
                if(!matchAbility)delete creatureBindings.mod;
                cells.push(...creatureProfileCells(context,item,activity,creatureBindings,matchAbility));
            }
            cells.push(field('application', 'Automatic use effects', null, 'Rolls and reviewed costs are available separately. Target effects and advanced scaling remain manual.'));
            const itemIssues = [...(unavailable ? [unavailable] : []), ...(context.itemIssues?.[String(item._id)] ?? []), ...(rollLevel.reason ? [rollLevel.reason] : []), ...(scalingIssue ? [scalingIssue] : [])];
            if (itemIssues?.length) for (const cell of cells.filter(cell => cell.roll || cell.formulaRoll)) {
                delete cell.roll; delete cell.formulaRoll; cell.state = 'pending'; cell.value = null; cell.note = `This item's rules need interpretation: ${itemIssues.join(' ')}`;
            }
            for (const cell of cells) cell.summary = ['time', 'range', 'target', 'attack', 'dc', 'targets', 'roll'].includes(cell.id) || cell.id.startsWith('damage-') || !!cell.edit;
            if (unavailable) cells.unshift({id: 'availability', label: 'Activity unavailable', state: 'pending', value: null, note: unavailable, summary: true});
            // The existing shared rich-text renderer sanitizes these source notes.
            // Conditional instructions remain prose, not automatic extra damage.
            const description=[text(record(data.description).value),text(record(activity.description).value),text(record(activity.description).chatFlavor)].filter(Boolean).join('<hr>')||undefined;
            const consumption = consumptionDescriptor(context, item, activity, key, casting);
            // A supported utility effect is the result of this use. Choose its
            // recipient/profile before spending; do not turn target saves or
            // timed/scene effects into mandatory caster-side steps.
            if(consumption&&type==='utility'&&hasApplicableEffectProfiles(item,key))try{
                const application=activityEffectChoice(context,context,String(item._id),key);
                if(!application.unavailable&&application.profiles.some(row=>!row.unavailable))consumption.application={itemId:String(item._id),activityId:key,label:`${itemName(item)} · ${text(activity.name)??type}`};
            }catch{/* Preserve ordinary table-resolved casting for unmapped applications. */}

            const filterTags = [typeof activation.type === 'string' && ['action','bonus','reaction'].includes(activation.type) ? activation.type : 'other'];
            if (type === 'attack') filterTags.push('attack');
            const configuredCosts = [record(activity.consumption), record(linked.activity?.consumption)].some(cost => Array.isArray(cost.targets) && cost.targets.length > 0);
            const limitedPool = [activity.uses, data.uses, record(linked.item?.system).uses].some(pool => { const max=record(pool).max; return max !== undefined && max !== null && max !== '' && max !== 0 && max !== '0'; });
            if (consumption?.requiresSlot || configuredCosts || limitedPool) filterTags.push('limited');
            return { activityPresentation:{role,source:isSpell?'spell':'item',type,...(role==='inactive'||role==='unresolved'?{reason:dependency?.reason}:{})}, response: !itemIssues.length && cells.some(cell=>cell.roll?.key.startsWith('response:')) ? {itemId:String(item._id),activityId:key,label:`${itemName(item)} · ${text(activity.name)??type}`} : undefined, itemId: text(item._id) ?? undefined, activityId: key, description, effectApplication: hasApplicableEffectProfiles(item,key)?{itemId:String(item._id),activityId:key,label:`${itemName(item)} · ${text(activity.name)??type}`}:undefined, form: formChoice(context, item, key), enchantment: enchantmentChoice(context, item, key), spellCache: spellCacheChoice(context, item, forwarded.targetId && record(record(data.activities)[forwarded.targetId]).type==='cast'?forwarded.targetId:key), consumption, filterTags, presentation: 'compact', img: text(item.img) ?? undefined, id: `activity-${itemIndex}-${key}`, title: `${itemName(item)} · ${text(activity.name) ?? type}`, ruleId: `activities/${record(raw).type==='forward'?'forward':type}`, cells };
        });
        byItem.set(item, entries);
        return entries;
    });
    return { sections, byItem };
}
