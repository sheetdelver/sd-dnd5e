import {separateWeaponUses} from './activities/weapon-use';
import {addWeaponSpellChoices} from './activities/weapon-spell';
import {prepareLevel} from './shared/level';
import {effectApplicationProbe} from './effects/application-state';
import {prepareSpeciesAttributes} from './shared/species-attributes';
import {prepareExperience,bindExperience} from './shared/experience';
import {prepareCreatureType} from './shared/creature-type';
import {prepareCurrency} from './shared/currency';
import {prepareAttunement} from './shared/attunement';
import {applyScaleText} from './effects/scale-text';
import {rebuildDiceScale,type ScaleResult} from './shared/progression';
import { attachReadableDescriptions } from './shared/description';
import { characterNarrative } from './shared/narrative';
import {weaponMasteryCells} from './items/weapons';
import { actionContextCells } from './shared/action-context';
import { attachListPresentation } from './shared/presentation';
import {inventoryChoices} from './shared/inventory';
import {collectRollRules} from './effects/roll-rules';
import { evaluatePhysical } from './shared/physical';
import { sessionSections } from './shared/session';
import { projectItemEnchantments } from './effects/items';
import { normalizeCharacterSource } from './shared/normalize';
import { classes, species, items as itemTables, characterTables, genericClass, genericSpecies } from './catalog';
import subclassTable from './subclasses';
import backgroundTable from './backgrounds';
import featureTable from './feats';
import spellTable from './spells';
import {spellDetailCells,spellSchools} from './spells/details';
import effectTable from './effects';
import activityTable from './activities';
import resourceTable from './resources';
import type { CharacterRulesModel, RuleSection, RuleTable, CatalogOptions } from './model';
import { itemName, pending, record, text, pathValue } from './shared/source';
import { applyScaleEffects, diceScale, numericScale, buildRulesContext, type RulesContext } from './shared/context';
import { evaluateField } from './shared/operations';
import { checkSections, initiativeCell } from './shared/checks';
import { armorClassCell, movementSection } from './shared/defenses';
import { evaluateCasting } from './shared/casting';
import { traitSections, sensesSection } from './shared/traits';
import { sourceEffects, conditionSection } from './effects/source';
import { planEffects } from './effects/plan';
import { numericEffectSection } from './effects/numeric';
import { evaluateActivities } from './activities/evaluate';
import { featureFilterTag, inventoryFilterTags, INVENTORY_CATEGORIES } from './shared/section-filters';
import { spellQuickConsumption } from './activities/consumption';
import { projectEffects } from './effects/project';
import { effectiveMaximumHP, hitDicePools } from './shared/health';
import { attachSourceControls, itemControls } from './shared/controls';
import { attachCheckRolls } from './shared/rolls';
import { prepareConditions, conditionFormulaBindings } from './shared/conditions';
import { cachedFormulaTarget, retainedFormulas } from './effects/final-formulas';
import { projectFinalNumbers } from './effects/final';
import { finalCell } from './shared/phase-values';

function section(table: RuleTable, source: unknown, context: RulesContext, id = table.id, title = table.label, activities?: readonly RuleSection[]): RuleSection {
    const item = record(source), data = record(item.system);
    const result: RuleSection = { id, title, ruleId: table.id, img: text(item.img) ?? undefined,
        description: text(record(data.description).value) ?? undefined, related: activities ? [...activities] : undefined, cells: table.fields.map(field => evaluateField(source, field, context, activities)) };
    if (context.owned.includes(item)) {
        result.itemId = text(item._id) ?? undefined;
        itemControls(item, result, context);
    }
    return result;
}

/** Reads immutable, authorized source documents. Does not use legacy prepared totals or apply grants. */
export function evaluateCharacter(source: unknown, options: CatalogOptions = {}): CharacterRulesModel {
    const { context, sourceContext, sourceEffectsPlan, effects, projection, final, actorIssues } = prepareCharacterContext(source, options);
    const { actor, owned } = context;
    const overview = characterTables.map(table => section(table, actor, context));
    const health = overview.find(entry => entry.ruleId === 'character/health');
    if (health) {
        const maximum = effectiveMaximumHP(context), index = health.cells.findIndex(cell => cell.id === 'max');
        const temporary = health.cells.find(cell => cell.id === 'temp');
        if (temporary?.value === null && !context.finalNumbers && record(record(record(actor.system).attributes).hp).temp == null) { temporary.value = 0; temporary.state = 'base'; }
        const current = health.cells.find(cell => cell.id === 'hp');
        if (current && typeof current.value === 'number' && maximum.value !== null && !context.finalNumbers) current.value = Math.min(current.value, maximum.value);
        health.cells[index] = { id: 'max', label: 'Maximum HP with temporary adjustment', state: maximum.value === null ? 'pending' : 'calculated', value: maximum.value, note: maximum.reason ?? 'Mapped maximum plus the recorded temporary maximum adjustment.' };
        health.cells = health.cells.map(cell => cell.id === 'hp' || cell.id === 'temp'
            ? finalCell(context, `system.attributes.hp.${cell.id === 'hp' ? 'value' : 'temp'}`, cell) : cell);
    }
    const movement = movementSection(context);
    const casting = evaluateCasting(context);
    const physical = evaluatePhysical(context);
    const activities = evaluateActivities(context, casting);
    separateWeaponUses(sourceContext,context,sourceEffectsPlan,activities,actor=>prepareCharacterContext(actor,options).context);
    addWeaponSpellChoices(sourceContext,context,activities,actor=>prepareCharacterContext(actor,options).context);
    overview.push(...physical.sections, ...sessionSections(context), ...checkSections(context), movement, ...casting.sections, ...traitSections(context), sensesSection(context), conditionSection(effects, context.conditions));
    const defense = overview.find(entry => entry.ruleId === 'character/defenses');
    if (defense) defense.cells.splice(1, 0, initiativeCell(context), armorClassCell(context), { ...movement.cells[0], id: 'baseSpeed' });

    const groups: CharacterRulesModel['groups'] = [
        { id: 'overview', title: 'Overview', sections: overview },
        { id: 'classes', title: 'Classes', sections: [] },
        { id: 'species', title: 'Species', sections: [] },
        { id: 'inventory', title: 'Inventory', sections: [] },
        { id: 'spells', title: 'Spells', sections: [] },
        { id: 'features', title: 'Features', sections: [] },
        { id: 'effects', title: 'Effects and actions', sections: [...sourceEffects(sourceContext, sourceEffectsPlan, context, effects), numericEffectSection(projection.numeric), section(effectTable, actor, context), section(activityTable, actor, context), section(resourceTable, actor, context)] },
        { id: 'activities', title: 'Activity previews', sections: activities.sections },
    ];
    if (final?.numeric.length) groups.find(group => group.id === 'effects')!.sections.push({
        ...numericEffectSection(final.numeric), id: 'effect-final-numbers', title: 'Final numeric contributions', ruleId: 'effects/final-numeric',
        cells: final.numeric.map(result => ({ id: result.key, label: result.label, value: result.value,
            state: result.reason ? 'pending' : 'calculated', detail: `Prepared: ${result.before ?? 'unresolved'}`,
            note: result.reason ?? `${result.contributions.map(change => `${change.effect}: ${change.before} → ${change.after}`).join('; ')}. Final changes do not recalculate earlier totals.`,
        })),
    });
    if(final?.armor)groups.find(group=>group.id==='effects')!.sections.push({
        id:'effect-final-armor',title:'Final AC formulas',ruleId:'effects/final-armor',
        cells:final.armor.value?.map((value,index)=>({id:`formula-${index}`,label:value.label??value.id??'AC formula',value:value.formula,state:'calculated',
            detail:[value.armored===undefined?'':value.armored?'Requires armor':'Without armor',value.shielded===undefined?'':value.shielded?'Requires shield':'Without shield'].filter(Boolean).join(' · '),
            note:'Final formula list; the already-calculated AC stays unchanged.'}))??[{id:'unresolved',label:'AC formulas',value:null,state:'pending',note:final.armor.reason}],
    });
    if (final?.formulas.length) groups.find(group => group.id === 'effects')!.sections.push({
        id: 'effect-final-formulas', title: 'Final formula contributions', ruleId: 'effects/final-formulas',
        cells: final.formulas.map(result => ({ id: result.key, label: result.key.slice(7), value: result.value,
            state: result.reason ? 'pending' : 'calculated', note: result.reason ?? (cachedFormulaTarget(result.key) ? 'Current expression for new references; already-prepared HP, speed, capacity or DC stays unchanged.' : 'Composed formula for fresh actions; earlier prepared totals stay unchanged.'),
        })),
    });
    if(final?.flags.length)groups.find(group=>group.id==='effects')!.sections.push({id:'effect-final-flags',title:'Final feature flags',ruleId:'effects/final-flags',cells:final.flags.map(result=>({id:result.key,label:result.key.slice(12),value:result.value,state:result.reason?'pending':'calculated',note:result.reason??'Current feature flag; already prepared totals remain unchanged.'}))});
    if (final?.traits.length) groups.find(group => group.id === 'effects')!.sections.push({
        id: 'effect-final-traits', title: 'Final trait contributions', ruleId: 'effects/final-traits',
        cells: final.traits.map(result => ({ id: result.key, label: result.key.slice(7),
            value: Array.isArray(result.value) ? result.value.join(', ') || 'None' : result.value,
            state: result.reason ? 'pending' : 'calculated', note: result.reason ?? 'Late trait changes do not repeat condition or derived preparation.',
        })),
    });
    if (final?.modes.length) groups.find(group => group.id === 'effects')!.sections.push({
        id: 'effect-final-modes', title: 'Final roll modes', ruleId: 'effects/final-modes',
        cells: final.modes.map(result => ({ id: result.key, label: result.key.slice(7), value: result.value,
            state: result.reason ? 'pending' : 'calculated', note: result.reason ?? 'Fresh rolls use current counts; prepared passives remain unchanged.',
        })),
    });
    for (const [index, item] of owned.entries()) {
        const data = record(item.system), identifier = text(data.identifier);
        const id = `${text(item._id) ?? 'item'}-${index}`, title = itemName(item);
        // Do not expose hidden edition/progression/properties in the new projection.
        if (data.identified === false) {
            groups[3].sections.push({ id, title, ruleId: 'items/unidentified', cells: [
                { id: 'identified', label: 'Identification', value: 'Unidentified', state: 'source' },
            ] });
            continue;
        }
        if (item.type === 'class') {
            const table = classes.find(entry => entry.identifiers.includes(identifier ?? '')) ?? genericClass;
            const result = section(table, item, context, id, title);
            result.cells.push(...(context.scales.get(item) ?? []).map(scale => scale.cell));
            result.filterTags = ['class'];
            groups[1].sections.push(result);
        } else if (item.type === 'subclass') {
            const result = section(subclassTable, item, context, id, title);
            result.cells.push(...(context.scales.get(item) ?? []).map(scale => scale.cell));
            result.filterTags = ['class'];
            groups[1].sections.push(result);
        } else if (item.type === 'race' || item.type === 'species') {
            const table = species.find(entry => entry.identifiers.includes(identifier ?? '')) ?? genericSpecies;
            groups[2].sections.push({...section(table, item, context, id, title), filterTags:['species']});
        } else if (item.type === 'spell') {
            const spell = section(spellTable, item, context, id, title, activities.byItem.get(item));
            for (const action of spell.related ?? []) if (action.consumption) {
                action.consumption.quick = spellQuickConsumption(context, sourceContext, item, action.consumption, actorIssues);
            }
            spell.cells.push(...(casting.spells.get(item) ?? []), ...actionContextCells(item, undefined, context), ...spellDetailCells(item));
            const school=spell.cells.find(cell=>cell.id==='school');
            if(school&&typeof school.value==='string')school.displayValue=spellSchools[school.value]??school.value;
            groups[4].sections.push(spell);
        } else if (item.type === 'background' || item.type === 'feat') {
            const result = section(item.type === 'background' ? backgroundTable : featureTable, item, context, id, title, activities.byItem.get(item));
            result.cells.push(...(context.scales.get(item) ?? []).map(scale => scale.cell));
            result.filterTags = [item.type === 'background' ? 'background' : featureFilterTag(item, context)];
            groups[5].sections.push(result);
        } else {
            const armorType = text(record(data.type).value);
            const key = item.type === 'equipment' && ['light', 'medium', 'heavy', 'shield'].includes(armorType ?? '') ? 'armor' : item.type;
            const table = itemTables.find(entry => entry.identifiers.includes(String(key)));
            const result: RuleSection = table ? section(table, item, context, id, title, activities.byItem.get(item)) : {
                id, title, ruleId: 'items/custom', cells: [pending('rules', 'Item rules', 'This item type is not mapped yet.')],
            };
            result.inventoryCategory = Object.hasOwn(INVENTORY_CATEGORIES, String(key)) ? INVENTORY_CATEGORIES[String(key)] : INVENTORY_CATEGORIES.other;
            const parent = owned.find(entry => entry._id === data.container && entry.type === 'container');
            if (parent) result.containerLabel = itemName(parent);
            const weight = physical.itemWeights.get(String(item._id));
            if (weight) result.cells.push(weight);
            result.cells.push(...weaponMasteryCells(context,item));
            result.cells.push(...(physical.containers.get(String(item._id)) ?? []));
            groups[3].sections.push(result);
        }
    }
    if (!groups[2].sections.length) groups[2].sections.push({
        id: 'species-unresolved', title: 'Species', ruleId: genericSpecies.id, filterTags:['species'],
        cells: [{ id: 'identity', label: 'Species', state: 'missing', value: null, note: 'No owned species document is available. Source IDs are not used as names.' }],
    });
    attachCheckRolls(context, groups);
    attachSourceControls(sourceContext, groups);
    if (projection.applied || (context.conditions?.statuses.size ?? 0)) for (const group of groups.filter(group => group.id !== 'effects')) for (const section of group.sections) {
        section.title = section.title.replace(/ \(base\)/g, '');
        const changedTraits = ['character/traits', 'character/training'].includes(section.ruleId) && projection.paths.some(path => path.startsWith('system.traits.'));
        if (changedTraits) section.title = section.title.replace(/ \(recorded\)/g, '');
        for (const cell of section.cells) {
            const changedAbility = section.ruleId === 'character/abilities' && projection.paths.includes(`system.abilities.${cell.id}.value`);
            if (cell.state === 'base' || changedAbility || changedTraits && cell.state === 'source') {
                cell.state = 'calculated'; cell.label = cell.label.replace(/ \(base(?: score)?\)/g, '');
                cell.note = 'Calculated from recorded data, mapped effects and conditions. Remaining rules are listed in calculation details.';
            }
        }
    }
    for (const item of groups[3].sections) item.filterTags = inventoryFilterTags(item);
    attachListPresentation(groups);
    attachReadableDescriptions(groups);
    const hpValue = health?.cells.find(cell => cell.id === 'hp')?.value, hpMaximum = health?.cells.find(cell => cell.id === 'max')?.value;
    const pools = hitDicePools(context);
    const combatStats = {
        hp: typeof hpValue === 'number' && typeof hpMaximum === 'number' ? { value: hpValue, max: hpMaximum } : null,
        hitDice: pools ? [...pools.values()].reduce((total, pool) => ({ value: total.value + pool.remaining, max: total.max + pool.max }), { value: 0, max: 0 }) : null,
    };
    const conditions = context.conditions && !context.conditions.issues.length && !effects.issues.length ? context.conditions : null;
    return { schema: 1, statusIds: conditions ? [...conditions.statuses] : undefined,
        statusLevels: conditions ? { ...conditions.levels } : undefined,
        narrative: characterNarrative(sourceContext.actor), combatStats, inventory:inventoryChoices(sourceContext.actor), name: text(actor.name) ?? 'Unnamed character', img: text(actor.img) ?? '', groups,
        calculation: { appliedEffects: projection.applied, appliedConditions: (context.conditions?.statuses.size ?? 0), issues: [...new Set(projection.issues)] } };
}

/** Same preparation stages for read models and reviewed operations. */
export function prepareCharacterContext(source: unknown, options: CatalogOptions = {}) {
    const normalized=normalizeCharacterSource(source),creatureTypePrepared=prepareCreatureType(normalized);
    const sourceContext = buildRulesContext(normalized, options);
    sourceContext.creatureTypePrepared=creatureTypePrepared;
    prepareLevel(sourceContext);
    prepareExperience(sourceContext);
    const sourceEffectsPlan = planEffects(sourceContext);
    const enchanted = projectItemEnchantments(sourceContext, sourceEffectsPlan);
    prepareAttunement(enchanted.actor,enchanted.unresolvedItems);
    const initialTypePrepared=prepareCreatureType(enchanted.actor);
    const speciesAttributesPrepared=prepareSpeciesAttributes(enchanted.actor,options.distanceUnit);
    const initialContext = buildRulesContext(enchanted.actor, options);
    initialContext.creatureTypePrepared=initialTypePrepared;
    initialContext.speciesAttributesPrepared=speciesAttributesPrepared;
    initialContext.experiencePrepared=sourceContext.experiencePrepared;bindExperience(initialContext);
    const effects = planEffects(initialContext), projection = projectEffects(initialContext, effects);
    const actorIssues = [...projection.issues];
    projection.applied += enchanted.applied; projection.issues.push(...enchanted.issues);
    prepareCurrency(projection.actor);
    const preparedProficiency = projection.numeric.find(result => result.key === 'system.attributes.prof');
    const context = buildRulesContext(projection.actor, options, preparedProficiency?.value, projection.numeric.find(result=>result.key==='system.details.level')?.value);
    prepareLevel(context);
    context.creatureTypePrepared=initialTypePrepared;
    context.speciesAttributesPrepared=speciesAttributesPrepared;
    context.experiencePrepared=initialContext.experiencePrepared;bindExperience(context);
    context.preparedHover = pathValue(projection.actor,'system.attributes.movement.hover') === true ? true
        : pathValue(projection.actor,'system.attributes.movement.hover') === false ? false : null;
    const specialSenses=pathValue(projection.actor,'system.attributes.senses.special');
    context.preparedSpecialSenses=typeof specialSenses==='string'?specialSenses:null;
    applyScaleEffects(context,projection.numeric.filter(result=>result.key.startsWith('system.scale.')));
    applyScaleText(context,projection.scaleText,'initial');
    context.rollRules = collectRollRules(effects, { entries: [], issues: [] });
    context.itemRollRules = enchanted.rollRules;
    context.itemIssues = enchanted.unresolvedItems;
    context.modeStates = projection.modeStates;
    context.conditions = prepareConditions(context, effects);
    Object.assign(context.bindings,conditionFormulaBindings(context));
    // Native prepareSpellcastingAbility caches the configured actor ability
    // modifier before final effects. Do not recalculate it after a late score change.
    const spellAbility=text(record(record(context.actor.system).attributes).spellcasting);
    const spellModifier=spellAbility?context.bindings[`abilities.${spellAbility}.mod`]:0;
    if(spellModifier!==undefined)context.bindings['attributes.spell.mod']=spellModifier;
    for(const pool of evaluateCasting(context).slots){
        for(const [field,value]of [['max',pool.maximum],['value',pool.current],['level',pool.level]] as const)
            if(value!==null)context.bindings[`spells.${pool.key}.${field}`]=value;
    }
    context.finalCachedFormulas = retainedFormulas(context.actor);
    projection.issues.push(...context.conditions.issues);
    actorIssues.push(...context.conditions.issues);
    const final = projectFinalNumbers(context,effects);
    context.rollRules = collectRollRules(effects, final?.plan ?? planEffects(context));
    if (final) {
        const dice=new Map<ScaleResult,{path:string;changes:typeof final.numeric}>();
        for(const result of final.numeric){
            const scale=diceScale(context,result.key);if(!scale)continue;
            const row=dice.get(scale)??{path:result.key.slice(7,result.key.lastIndexOf('.')),changes:[]};
            row.changes.push(result);dice.set(scale,row);
        }
        context.finalScaleExpressions??={};
        for(const [scale,row]of dice){
            if(Object.hasOwn(context.finalScaleExpressions,row.path))continue;
            const fresh=structuredClone(scale);rebuildDiceScale(fresh,row.changes);
            scale.cell=fresh.cell;
            for(const field of ['','die','denom']){
                const key=field?`${row.path}.${field}`:row.path;
                const value=field?fresh.fields?.[field]:fresh.expression;
                context.finalScaleExpressions[key]=typeof value==='string'?value:null;
            }
        }
        for(const result of final.numeric){
            const scale=numericScale(context,result.key);if(!scale)continue;
            scale.cell={...scale.cell,value:result.value,state:result.reason?'pending':'calculated',
                note:result.reason??'Owned advancement with initial and final effect adjustments.'};
        }
        projection.applied += final.applied;
        projection.paths.push(...final.traits.filter(result => !result.reason && result.applied).map(result => result.key));
        projection.paths.push(...final.modes.filter(result => !result.reason && result.applied).map(result => result.key));
        projection.paths.push(...final.formulas.filter(result => !result.reason && result.contributions.length).map(result => result.key));
        projection.paths.push(...final.numeric.filter(result => !result.reason && result.contributions.length).map(result => result.key));
        projection.issues.push(...final.issues); actorIssues.push(...final.issues);
    }
    projection.applied += context.rollRules.snapshot.execution.length;
    const rollIssues = Object.entries(context.rollRules.issues).flatMap(([category,reasons])=>reasons.map(reason=>`${category}: ${reason}`));
    projection.issues.push(...rollIssues); actorIssues.push(...rollIssues);
    context.effectApplicationState=effectApplicationProbe(source,actor=>prepareCharacterContext(actor,options));
    return { context, sourceContext, sourceEffectsPlan, effects, projection, actorIssues, final };
}
