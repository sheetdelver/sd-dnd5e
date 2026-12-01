import {actorResourceField,actorResourceNumbers,actorResourceParents,actorResourceValues} from '../shared/actor-resources';
import {levelTarget,characterTier} from '../shared/level';
import {prepareClassCasting,classPreparedAliases} from '../shared/class-casting';
import {experienceTarget,experienceNumbers} from '../shared/experience';
import {currencyNumbers,currencyTarget} from '../shared/currency';
import {itemProficiency} from '../shared/item-proficiency';
import {rollBonus} from '../shared/bonus';
import {preparedProficiencyValues} from '../shared/proficiency-values';
import {rollAbilityTarget} from './actor-strings';
import {classHitDice} from '../shared/health';
import {preparedHitDiceNumbers} from '../shared/hit-dice-values';
import {communicationNumbers,communicationTarget} from '../shared/communication';
import {evaluatePhysical} from '../shared/physical';
import {exhaustionCondition} from '../shared/conditions';
import {preparedAbilityCombat} from '../shared/ability-combat';
import {evaluateCasting,classPreparationCounts} from '../shared/casting';
import {composeFinalArmor,finalArmorTarget,type FinalArmorResult} from './final-armor';
import {composeScaleText,scaleTextTarget,applyScaleText} from './scale-text';
import {composeFinalFlags,finalFlagTarget,type FinalFlagResult} from './final-flags';
import { composeFinalTraits, finalTraitTarget, type FinalTraitResult } from './final-traits';
import { sensesSection } from '../shared/traits';
import { damageDefenses } from '../shared/damage';
import { composeFinalModes, type FinalModeResult } from './final-modes';
import { rollModeTarget, rollBoundTarget } from './roll-targets';
import { composeFinalFormulas, cachedFormulaTarget, preparedFormulaTarget, finalFormulaTarget, type FinalFormulaResult } from './final-formulas';
import {diceScale,numericScale, type RulesContext} from '../shared/context';
import { number, pathValue } from '../shared/source';
import { baseMaximumHP, effectiveMaximumHP } from '../shared/health';
import { armorFormulaCandidates, armorClassCell, preparedMovement } from '../shared/defenses';
import { checkSections, initiativeCell, initiativeMode } from '../shared/checks';
import { cachedCheckPath } from '../shared/phase-values';
import { numericTarget, numericFlagTarget, type NumericTarget } from './numeric-targets';
import { composeNumericEffects, type NumericEffectResult } from './numeric';
import { planEffects, type EffectPlan } from './plan';
import { setProjectedValue, validProjectionParents } from './project';
import { normalizedTarget } from '../shared/normalize';
import { isRollRule } from './roll-rules';

/** Native6.1.2 Common/Creature/Attributes preparation finishes before final AEs.
 * A small registry of completed numeric outputs, not another calculation engine.
 * Proficiency objects and other unqualified targets remain explicit.
 */
export const finalTrainingTarget = (key: string) => /^system\.(?:abilities\.(?:str|dex|con|int|wis|cha)\.proficient|(?:skills|tools)\.[\w-]+\.value|rolls\.ability\.(?:check|save|skill|tool)\.proficiency)$/.test(key);

export function finalNumericTarget(key: string, context?:RulesContext): NumericTarget | null {
    if(context&&(numericScale(context,key)||diceScale(context,key)))return numericTarget(key,context);
    if(levelTarget(key))return numericTarget(key,context);
    if(key==='system.details.tier')return {label:'Character tier',initial:null,min:-Infinity};
    if(experienceTarget(key))return numericTarget(key,context);
    if(actorResourceField(key)==='number')return numericTarget(key);
    if(currencyTarget(key))return numericTarget(key);
    if(communicationTarget(key)==='value')return numericTarget(key);
    if(numericFlagTarget(key))return numericTarget(key);
    if (finalTrainingTarget(key) || rollBoundTarget(key)) return numericTarget(key);
    if (/^system\.abilities\.(str|dex|con|int|wis|cha)\.(value|max)$/.test(key)) return numericTarget(key);
    if (/^system\.attributes\.(?:ac\.(?:flat|override|cover)|movement\.multiplier|attunement\.(?:max|value)|concentration\.limit|senses\.ranges\.(?:blindsight|darkvision|tremorsense|truesight))$/.test(key)) return numericTarget(key);
    if(/^system\.spells\.(?:spell[1-9]|pact)\.(?:value|override)$/.test(key))return numericTarget(key);
    if(/^system\.spells\.(?:spell[1-9]|pact)\.max$/.test(key))return {label:'Prepared spell slot maximum',initial:null,min:-Infinity};
    if(/^system\.attributes\.(?:init\.mod|concentration\.save)$/.test(key))return {label:key.slice(7),initial:null,min:-Infinity};
    if(key==='system.attributes.exhaustion')return numericTarget(key);
    if(/^system\.attributes\.encumbrance\.(?:value|max|mod|pct|thresholds\.(?:encumbered|heavilyEncumbered|maximum)|stops\.(?:encumbered|heavilyEncumbered))$/.test(key))return {label:key.slice(7),initial:null,min:-Infinity};
    if (key === 'system.attributes.prof') return numericTarget(key);
    if(/^system\.attributes\.spell\.(?:mod|attack|dc)$/.test(key))return {label:`Prepared spell ${key.split('.').at(-1)}`,initial:null,integer:true,min:-Infinity};
    if (/^system\.abilities\.(str|dex|con|int|wis|cha)\.(?:mod|dc|attack\.bonus)$/.test(key))
        return { label: key.slice(7), initial: null, min: -Infinity };
    if (/^system\.attributes\.(?:hp\.(max|tempmax|dt)|death\.(success|failure))$/.test(key)) return numericTarget(key);
    if (/^system\.attributes\.hp\.(value|temp)$/.test(key))
        return { label: key.endsWith('.value') ? 'Current HP' : 'Temporary HP', initial: null, integer: true, min: 0 };
    if (/^system\.abilities\.(str|dex|con|int|wis|cha)\.(check|save|attack)\.value$/.test(key))
        return { label: key.slice(7), initial: null, integer: true, min: -Infinity };
    if (/^system\.(?:attributes\.(?:hp\.(?:effectiveMax|damage|pct)|ac\.(?:value|base|armor|shield|dex|clamped\.(?:str|dex|con|int|wis|cha))|movement\.max|init\.(?:total|score))|(?:skills|tools)\.[\w-]+\.total|skills\.[\w-]+\.passive)$/.test(key))
        return { label: key.slice(7), initial: null, min: -Infinity };
    return null;
}

/** Only current, privately calculated fields enter this snapshot. Persisted cached
 * numbers are never promoted to prepared values. No new source or world reads. */
export function finalPhaseContext(context: RulesContext): RulesContext {
    const actor = structuredClone(context.actor), phaseNumbers: Record<string, number | null> = Object.create(null),expressions={...context.expressions};
    const put = (key: string, value: number | null) => {
        if (!validProjectionParents(actor, key)) { phaseNumbers[key.slice(7)] = null; return; }
        phaseNumbers[key.slice(7)] = value;
        setProjectedValue(actor, key, value);
    };
    put('system.details.level',context.level);put('system.details.tier',characterTier(context.level));
    for(const [key,value]of Object.entries(experienceNumbers(context)))put(`system.${key}`,value);
    for(const [key,value]of Object.entries(currencyNumbers(context.actor)))put(`system.${key}`,value);
    for(const [key,value]of Object.entries(actorResourceNumbers(context.actor))){
        if(value===null&&pathValue(context.actor,`system.${key}`)!=null)phaseNumbers[key]=null;
        else if(actorResourceParents(context.actor,`system.${key}`))put(`system.${key}`,value);
    }
    const putProficiency=(prefix:string,coefficient:number|null|undefined,roundUp=false)=>{
        const profile=preparedProficiencyValues(context.proficiency,coefficient,roundUp,context.options.proficiencyMode);
        if(validProjectionParents(actor,prefix))setProjectedValue(actor,prefix,profile??{});
        for(const key of ['flat','multiplier'] as const)put(`${prefix}.${key}`,profile?.[key]??null);
        // Native object/string getters stringify to a term. Keep aliases out of
        // the object projection so an alias never erases its own child fields.
        for(const [suffix,value]of [['',profile?.term],['.term',profile?.term],['.dice',profile?.dice]] as const){
            const key=prefix.slice(7)+suffix;
            const numeric=value==null||value.trim()===''?NaN:Number(value);
            phaseNumbers[key]=Number.isFinite(numeric)?numeric:null;
            if(value==null)delete expressions[key];else expressions[key]=value;
        }
    };
    for(const pool of evaluateCasting(context).slots){
        put(`system.spells.${pool.key}.max`,pool.maximum);
        put(`system.spells.${pool.key}.value`,pool.current);
        put(`system.spells.${pool.key}.level`,pool.level);
    }
    for(const [key,value]of Object.entries(communicationNumbers(context.actor))){
        // Preserve malformed leaves: nullable arithmetic must not turn them into zero.
        if(value===null&&pathValue(context.actor,key)!=null)phaseNumbers[key.slice(7)]=null;else put(key,value);
    }
    put('system.attributes.prof', context.proficiency);
    for(const field of ['value','max'])put(`system.attributes.attunement.${field}`,number(pathValue(context.actor,`system.attributes.attunement.${field}`)??(field==='max'?3:null)));
    put('system.attributes.exhaustion',exhaustionCondition(context.actor).level);
    put('system.attributes.spell.mod',context.bindings['attributes.spell.mod']??null);
    const combat=Object.fromEntries(['str','dex','con','int','wis','cha'].map(ability=>[ability,preparedAbilityCombat(context,ability)]));
    for(const [ability,values] of Object.entries(combat)){
        put(`system.abilities.${ability}.attack.bonus`,values.attackBonus);
        put(`system.abilities.${ability}.attack.value`,values.attack);
        put(`system.abilities.${ability}.dc`,values.dc);
    }
    const configured=pathValue(context.actor,'system.attributes.spellcasting'),selected=typeof configured==='string'?combat[configured]:undefined;
    put('system.attributes.spell.attack',selected?selected.attack:context.proficiency);
    put('system.attributes.spell.dc',selected?selected.dc:context.proficiency===null?null:8+context.proficiency);
    for (const kind of ['check', 'save', 'skill', 'tool']) put(`system.rolls.ability.${kind}.proficiency`, number(pathValue(context.actor, `system.rolls.ability.${kind}.proficiency`) ?? 0));
    for (const ability of ['str', 'dex', 'con', 'int', 'wis', 'cha']) for (const field of ['value', 'mod', 'max'])
        put(`system.abilities.${ability}.${field}`, context.bindings[`abilities.${ability}.${field}`] ?? null);
    const hp = 'system.attributes.hp.', maximum = baseMaximumHP(context), effective = effectiveMaximumHP(context);
    const rawCurrent=pathValue(context.actor,hp+'value');
    const current = rawCurrent===null?0:number(rawCurrent);
    const prepared = current === 0 ? 0 : current === null || effective.value === null ? null : Math.min(current, effective.value);
    put(hp + 'max', maximum.value); put(hp + 'effectiveMax', effective.value); put(hp + 'value', prepared);
    put(hp + 'damage', prepared === null || effective.value === null ? null : effective.value - prepared);
    put(hp + 'pct', prepared === null || effective.value === null ? null : Math.max(0, Math.min(100, effective.value ? prepared / effective.value * 100 : 0)));
    for(const key of ['success','failure'])put(`system.attributes.death.${key}`,number(pathValue(context.actor,`system.attributes.death.${key}`)??0));
    for (const key of ['temp', 'tempmax', 'dt']) put(hp + key, number(pathValue(context.actor, hp + key) ?? 0));
    for(const [key,value]of Object.entries(evaluatePhysical(context).numbers))put(`system.${key}`,value);
    const armorSnapshot:Record<string,number|null> = {};
    put('system.attributes.ac.value', number(armorClassCell(context,armorSnapshot).value));
    for (const [key,value] of Object.entries(armorSnapshot)) put(`system.${key}`,value);
    const senses:Record<string,number|null> = {}; sensesSection(context,senses);
    for(const [key,value] of Object.entries(senses)) put(`system.${key}`,value);
    const movement = preparedMovement(context);
    setProjectedValue(actor,'system.attributes.movement.hover',movement.hover);
    for (const [key,value] of Object.entries(movement.values)) put(`system.attributes.movement.speeds.${key}`,value);
    put('system.attributes.movement.max',Object.values(movement.values).some(v=>v===null)?null:Math.max(0,...Object.values(movement.values) as number[]));
    const initiativeAbility=String(pathValue(context.actor,'system.attributes.init.ability')||'dex');
    put('system.attributes.init.mod',context.bindings[`abilities.${initiativeAbility}.mod`]??null);
    const initiativeRow=initiativeCell(context),initiative = number(initiativeRow.value);
    putProficiency('system.attributes.init.prof',initiativeRow.checkContext?.training,initiativeRow.checkContext?.roundUp);
    const mode = initiativeMode(context, String(pathValue(context.actor, 'system.attributes.init.ability') || 'dex'), true);
    put('system.attributes.init.total', initiative);
    put('system.attributes.init.score', initiative === null || mode === null ? null : 10 + initiative + mode * 5);
    for (const section of checkSections(context)) for (const cell of section.cells) {
        const profPath=section.ruleId==='character/ability-checks'?`system.abilities.${cell.id}.check.prof`
            :section.ruleId==='character/saves'?`system.abilities.${cell.id}.save.prof`
            :section.ruleId==='character/skills'?`system.skills.${cell.id}.prof`
            :section.ruleId==='character/tools'?`system.tools.${cell.id}.prof`:null;
        if(profPath)putProficiency(profPath,cell.checkContext?.training,cell.checkContext?.roundUp);
        const key = cachedCheckPath(section.ruleId, cell.id);
        if (key) put(key, number(cell.value));
        const training = section.ruleId === 'character/saves' ? `system.abilities.${cell.id}.proficient`
            : section.ruleId === 'character/skills' ? `system.skills.${cell.id}.value`
            : section.ruleId === 'character/tools' ? `system.tools.${cell.id}.value` : null;
        if (training) put(training, cell.checkContext?.training ?? null);
    }
    // Native concentration.save is cached after ability/skill/tool and armor
    // preparation, before initiative, movement and HP. Random bonuses add zero
    // to that cache; fresh concentration rolls retain the complete expression.
    const concentrationAbility=String(pathValue(context.actor,'system.attributes.concentration.ability')||'con');
    const beforeConcentration=(key:string)=>/^(?:abilities\.|skills\.|tools\.|attributes\.ac\.)/.test(key);
    const concentrationInputs={bindings:{...context.bindings},expressions:Object.fromEntries(Object.entries(expressions).filter(([key])=>!key.startsWith('attributes.init.')))};
    for(const [key,value]of Object.entries(phaseNumbers))if(beforeConcentration(key)){
        if(value===null)delete concentrationInputs.bindings[key];else concentrationInputs.bindings[key]=value;
    }
    const save=phaseNumbers[`abilities.${concentrationAbility}.save.value`];
    const concentrationBonus=rollBonus(pathValue(context.actor,'system.attributes.concentration.roll.bonus'),concentrationInputs);
    put('system.attributes.concentration.save',save==null||concentrationBonus.flat===null?null:save+concentrationBonus.flat);
    // Native trait preparation precedes final effects and their predicates.
    const defenses = damageDefenses(context);
    for (const [key, trait] of Object.entries(defenses.traits)) {
        for (const field of key === 'dm' ? ['bypasses'] as const : ['value', 'bypasses'] as const)
            setProjectedValue(actor, `system.traits.${key}.${field}`, defenses.issues.length ? { unavailableTrait: defenses.issues.join(' ') } : trait[field]);
    }
    setProjectedValue(actor,'system.attributes.ac.formulas',armorFormulaCandidates(context));
    const acCalcs=pathValue(actor,'system.attributes.ac.calcs') ?? ['unarmored','armored'];
    const legacyCalc=pathValue(actor,'system.attributes.ac.calc');
    setProjectedValue(actor,'system.attributes.ac.calcs',Array.isArray(acCalcs)?[...new Set([...acCalcs,...(typeof legacyCalc==='string' && ['unarmored','armored','natural','mage','draconic','unarmoredMonk','unarmoredBarb'].includes(legacyCalc)?[legacyCalc]:[])])]:acCalcs);
    const ci = pathValue(actor, 'system.traits.ci.value');
    if (ci === undefined || Array.isArray(ci)) setProjectedValue(actor, 'system.traits.ci.value',
        [...new Set([...(Array.isArray(ci) ? ci : []), ...(context.conditions?.statuses.has('petrified') ? ['poisoned', 'diseased'] : [])])]);
    const bindings = { ...context.bindings };
    for (const [key, value] of Object.entries(phaseNumbers)) {if(value===null)delete bindings[key];else bindings[key]=value;}
    return { ...context, actor, phaseNumbers, bindings,expressions };
}

export function projectFinalNumbers(context: RulesContext): {
    phaseContext: RulesContext; plan: EffectPlan; armor?:FinalArmorResult; numeric: NumericEffectResult[]; formulas: FinalFormulaResult[]; modes: FinalModeResult[]; traits: FinalTraitResult[]; flags: FinalFlagResult[]; issues: string[]; applied: number;
} {
    const phaseContext = finalPhaseContext(context);
    context.preparedActorResources=actorResourceValues(phaseContext.actor);
    phaseContext.preparedActorResources=context.preparedActorResources;
    context.preparedFormulaInputs={bindings:{...phaseContext.bindings},expressions:{...phaseContext.expressions}};
    context.expressions={...phaseContext.expressions};
    phaseContext.preparedFormulaInputs=context.preparedFormulaInputs;
    // Class capacities use the completed pre-final actor snapshot above. Native
    // HitDice getters become available afterward; never feed them back into a
    // class additional-dice formula or trust a persisted hd aggregate.
    if(validProjectionParents(phaseContext.actor,'system.attributes.hd'))setProjectedValue(phaseContext.actor,'system.attributes.hd',{});
    for(const [key,value]of Object.entries(preparedHitDiceNumbers(phaseContext))){
        phaseContext.phaseNumbers![key]=value;
        if(value===null)delete phaseContext.bindings[key];else phaseContext.bindings[key]=value;
        if(key!=='attributes.hd'&&validProjectionParents(phaseContext.actor,`system.${key}`))setProjectedValue(phaseContext.actor,`system.${key}`,value);
    }
    context.preparedItemProficiencies=new Map(context.owned.map(item=>[item,itemProficiency(phaseContext,item)]));
    phaseContext.preparedItemProficiencies=context.preparedItemProficiencies;
    context.preparedClassHitDice=new Map(context.owned.filter(item=>item.type==='class').map(item=>[item,classHitDice(phaseContext,item)]));
    phaseContext.preparedClassHitDice=context.preparedClassHitDice;
    context.preparedClassCasting=prepareClassCasting(phaseContext);
    const preparationCounts=classPreparationCounts(phaseContext);
    for(const [item,fields]of context.preparedClassCasting)fields['preparation.value']=preparationCounts.get(item)??null;
    phaseContext.preparedClassCasting=context.preparedClassCasting;
    // Completed class fields are available to final effects and fresh formulas;
    // the earlier class capacity snapshot must not read its own completed cache.
    for(const [key,value]of Object.entries(classPreparedAliases(phaseContext))){
        if(typeof value==='number'){phaseContext.bindings[key]=value;context.bindings[key]=value;}
        else if(key.endsWith('.hd.denomination')||key.endsWith('.hitDice')){phaseContext.expressions[key]=value;context.expressions[key]=value;}
    }
    const plan = planEffects(phaseContext), issues = [...plan.issues];
    const numericPlan: EffectPlan = { ...plan, entries: plan.entries.map(entry => ({ ...entry,
        changes: entry.changes.map(change => ({ ...change, key: normalizedTarget(change.key) }))
            .filter(change => change.phase === 'final' && finalNumericTarget(change.key,phaseContext)),
    })) };
    const numeric = composeNumericEffects(phaseContext, numericPlan, {
        phase: 'final', target: key=>finalNumericTarget(key,phaseContext), bindings: phaseContext.bindings,
    });
    const armor=composeFinalArmor(phaseContext,plan);
    if(armor?.reason)issues.push(`system.attributes.ac.formulas: ${armor.reason}`);
    const scaleText=composeScaleText(phaseContext,plan,'final');
    for(const result of scaleText)if(result.reason)issues.push(`${result.key}: ${result.reason}`);
    const flags = composeFinalFlags(phaseContext,plan);
    for(const result of flags)if(result.reason)issues.push(`${result.key}: ${result.reason}`);
    const traits = composeFinalTraits(phaseContext, plan);
    for (const result of traits) if (result.reason) issues.push(`${result.key}: ${result.reason}`);
    context.finalTraits = Object.fromEntries(traits.map(result => [result.key, { value: result.value, reason: result.reason }]));
    const modes = composeFinalModes(phaseContext, plan);
    for (const result of modes) if (result.reason) issues.push(`${result.key}: ${result.reason}`);
    const formulas = composeFinalFormulas(phaseContext, plan);
    context.finalCachedFormulas = { ...context.finalCachedFormulas, ...Object.fromEntries(Object.entries(phaseContext.phaseNumbers!).filter(([key])=>preparedFormulaTarget(`system.${key}`)).map(([key,value])=>[key,value===null?null:String(value)])), ...Object.fromEntries(formulas.filter(result => cachedFormulaTarget(result.key))
        .map(result => [result.key.slice(7), result.value])) };
    for (const result of formulas) if (result.reason) issues.push(`${result.key}: ${result.reason}`);
    for (const entry of plan.entries) if (entry.eligibility !== 'excluded') {
        if (entry.changesIssue) issues.push(entry.changesIssue);
        for (const change of entry.changes) if (change.phase === 'final' && !isRollRule(change) && !finalNumericTarget(normalizedTarget(change.key),phaseContext) && !finalFormulaTarget(normalizedTarget(change.key)) && !rollModeTarget(normalizedTarget(change.key)) && !finalTraitTarget(normalizedTarget(change.key)) && !finalFlagTarget(change.key)&&!scaleTextTarget(phaseContext,change.key)&&!finalArmorTarget(change.key))
            issues.push(`${change.key}: final phase target is not composed yet.`);
    }
    // Freeze the completed fields together: changing max must not recalculate
    // effectiveMax/damage; changing a check total must not recalculate passives.
    context.finalNumbers = Object.fromEntries(Object.entries(phaseContext.phaseNumbers!).map(([key, value]) =>
        [`system.${key}`, { value, ...(value === null ? { reason: 'Prepared field is unavailable.' } : {}) }]));
    for (const result of numeric) {
        if (result.reason) issues.push(`${result.label}: ${result.reason}`);
        context.finalNumbers[result.key] = { value: result.value, reason: result.reason };
    }
    applyScaleText(context,scaleText,'final');
    // Health workflows read these current fields. Keep private prepared fields
    // separate from sourceContext, used to compare and write authorized edits.
    for (const [key, result] of Object.entries(context.finalNumbers)) if (key.startsWith('system.attributes.hp.')||key.startsWith('system.attributes.death.'))
        setProjectedValue(context.actor, key, result.value);
    // Named resources are live counters, not derived capacities. Rest and costs
    // consume the final private fields; sourceContext remains the write baseline.
    for(const [key,result]of Object.entries(context.finalNumbers))if(actorResourceField(key)==='number'&&actorResourceParents(context.actor,key))setProjectedValue(context.actor,key,result.value);
    for(const result of [...flags,...traits])if(actorResourceField(result.key)&&actorResourceParents(context.actor,result.key))setProjectedValue(context.actor,result.key,result.reason?null:result.value);
    if (traits.some(result=>rollAbilityTarget(result.key)) || armor || flags.length || formulas.length || modes.length || numeric.some(result => finalTrainingTarget(result.key) || rollBoundTarget(result.key) || numericFlagTarget(result.key))) {
        context.executionActor = { ...context.actor, system: structuredClone(context.actor.system), flags: structuredClone(context.actor.flags ?? {}) };
        for(const result of traits)if(rollAbilityTarget(result.key))setProjectedValue(context.executionActor,result.key,result.reason?{unavailableAbility:result.reason}:result.value);
        if(armor)setProjectedValue(context.executionActor,'system.attributes.ac.formulas',armor.value);
        for(const result of flags)setProjectedValue(context.executionActor,result.key,result.reason?{unavailableFlag:result.reason}:result.value);
        for (const [key, result] of Object.entries(context.finalNumbers)) if ((finalTrainingTarget(key) || rollBoundTarget(key) || numericFlagTarget(key)) && validProjectionParents(context.executionActor, key))
            setProjectedValue(context.executionActor, key, result.reason && (rollBoundTarget(key) || numericFlagTarget(key)) ? { unavailableNumeric: result.reason } : result.value);
        context.executionModeStates = structuredClone(context.modeStates ?? {});
        for (const result of modes) {
            if (result.state) context.executionModeStates[result.key] = result.state;
            else delete context.executionModeStates[result.key];
            setProjectedValue(context.executionActor, result.key, result.reason ? { unavailableMode: result.reason } : result.value);
        }
        for (const result of formulas) if (!cachedFormulaTarget(result.key)) setProjectedValue(context.executionActor, result.key,
            result.value === null ? { unavailableFormula: result.reason ?? 'Prepared formula is unavailable.' } : result.value);
    }
    return { phaseContext, plan, armor, numeric, formulas, modes, traits, flags, issues: [...new Set(issues)],
        applied: (armor?.reason?0:armor?.applied??0) + scaleText.filter(result=>!result.reason).reduce((sum,result)=>sum+result.applied,0) + flags.filter(result=>!result.reason).reduce((sum,result)=>sum+result.applied,0) + traits.filter(result => !result.reason).reduce((sum, result) => sum + result.applied, 0) + modes.filter(result => !result.reason).reduce((sum, result) => sum + result.applied, 0) + formulas.filter(result => !result.reason).reduce((sum, result) => sum + result.contributions.length, 0) + numeric.filter(result => !result.reason).reduce((sum, result) => sum + result.contributions.length, 0) };
}
