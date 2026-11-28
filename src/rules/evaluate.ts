import { classes, species, items as itemTables, characterTables, genericClass, genericSpecies } from './catalog';
import subclassTable from './subclasses';
import backgroundTable from './backgrounds';
import featureTable from './feats';
import spellTable from './spells';
import effectTable from './effects';
import activityTable from './activities';
import resourceTable from './resources';
import type { CharacterRulesModel, RuleSection, RuleTable, CatalogOptions } from './model';
import { itemName, pending, record, text } from './shared/source';
import { buildRulesContext, type RulesContext } from './shared/context';
import { evaluateField } from './shared/operations';
import { checkSections, initiativeCell } from './shared/checks';
import { armorClassCell, movementSection } from './shared/defenses';
import { evaluateCasting } from './shared/casting';
import { traitSections, sensesSection } from './shared/traits';
import { sourceEffects, conditionSection } from './effects/source';
import { planEffects } from './effects/plan';
import { composeNumericEffects, numericEffectSection } from './effects/numeric';
import { activitySections } from './activities/evaluate';

function section(table: RuleTable, source: unknown, context: RulesContext, id = table.id, title = table.label): RuleSection {
    return { id, title, ruleId: table.id, cells: table.fields.map(field => evaluateField(source, field, context)) };
}

/** Reads immutable, authorized source documents. Does not use legacy prepared totals or apply grants. */
export function evaluateCharacter(source: unknown, options: CatalogOptions = {}): CharacterRulesModel {
    const context = buildRulesContext(source, options), { actor, owned } = context;
    const overview = characterTables.map(table => section(table, actor, context));
    const movement = movementSection(context);
    const casting = evaluateCasting(context);
    const effects = planEffects(context);
    overview.push(...checkSections(context), movement, ...casting.sections, ...traitSections(context), sensesSection(context), conditionSection(effects));
    const defense = overview.find(entry => entry.ruleId === 'character/defenses');
    if (defense) defense.cells.splice(1, 0, initiativeCell(context), armorClassCell(context), { ...movement.cells[0], id: 'baseSpeed' });

    const groups: CharacterRulesModel['groups'] = [
        { id: 'overview', title: 'Overview', sections: overview },
        { id: 'classes', title: 'Classes', sections: [] },
        { id: 'species', title: 'Species', sections: [] },
        { id: 'inventory', title: 'Inventory', sections: [] },
        { id: 'spells', title: 'Spells', sections: [] },
        { id: 'features', title: 'Features', sections: [] },
        { id: 'effects', title: 'Effects and actions', sections: [...sourceEffects(context, effects), numericEffectSection(composeNumericEffects(context, effects)), section(effectTable, actor, context), section(activityTable, actor, context), section(resourceTable, actor, context)] },
        { id: 'activities', title: 'Activity previews', sections: activitySections(context, casting) },
    ];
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
            groups[1].sections.push(result);
        } else if (item.type === 'subclass') {
            const result = section(subclassTable, item, context, id, title);
            result.cells.push(...(context.scales.get(item) ?? []).map(scale => scale.cell));
            groups[1].sections.push(result);
        } else if (item.type === 'race' || item.type === 'species') {
            const table = species.find(entry => entry.identifiers.includes(identifier ?? '')) ?? genericSpecies;
            groups[2].sections.push(section(table, item, context, id, title));
        } else if (item.type === 'spell') {
            const spell = section(spellTable, item, context, id, title);
            spell.cells.push(...(casting.spells.get(item) ?? []));
            groups[4].sections.push(spell);
        } else if (item.type === 'background' || item.type === 'feat') {
            const result = section(item.type === 'background' ? backgroundTable : featureTable, item, context, id, title);
            result.cells.push(...(context.scales.get(item) ?? []).map(scale => scale.cell));
            groups[5].sections.push(result);
        } else {
            const armorType = text(record(data.type).value);
            const key = item.type === 'equipment' && ['light', 'medium', 'heavy', 'shield'].includes(armorType ?? '') ? 'armor' : item.type;
            const table = itemTables.find(entry => entry.identifiers.includes(String(key)));
            groups[3].sections.push(table ? section(table, item, context, id, title) : {
                id, title, ruleId: 'items/custom', cells: [pending('rules', 'Item rules', 'This item type is not mapped yet.')],
            });
        }
    }
    if (!groups[2].sections.length) groups[2].sections.push({
        id: 'species-unresolved', title: 'Species', ruleId: genericSpecies.id,
        cells: [{ id: 'identity', label: 'Species', state: 'missing', value: null, note: 'No owned species document is available. Source IDs are not used as names.' }],
    });
    return { schema: 1, name: text(actor.name) ?? 'Unnamed character', img: text(actor.img) ?? '', groups };
}
