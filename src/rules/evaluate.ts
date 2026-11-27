import { classes, species, items as itemTables, characterTables, genericClass, genericSpecies } from './catalog';
import subclassTable from './subclasses';
import backgroundTable from './backgrounds';
import featureTable from './feats';
import spellTable from './spells';
import effectTable from './effects';
import activityTable from './activities';
import resourceTable from './resources';
import type { CharacterRulesModel, RuleSection, RuleTable } from './model';
import { itemName, number, pending, record, sourceCell, text } from './shared/source';
import { classScales } from './shared/progression';

function section(table: RuleTable, source: unknown, id = table.id, title = table.label): RuleSection {
    return { id, title, ruleId: table.id, cells: table.fields.map(field => sourceCell(source, field)) };
}

/** Reads immutable, authorized source documents. Does not use legacy prepared totals or apply grants. */
export function evaluateCharacter(source: unknown): CharacterRulesModel {
    const actor = record(source), system = record(actor.system);
    const owned = Array.isArray(actor.items) ? actor.items.map(record) : [];
    const classItems = owned.filter(item => item.type === 'class');
    const original = text(record(system.details).originalClass);
    const originalKnown = !!original && classItems.filter(item => item._id === original).length === 1;
    const overview = characterTables.map(table => section(table, actor));

    const groups: CharacterRulesModel['groups'] = [
        { id: 'overview', title: 'Overview', sections: overview },
        { id: 'classes', title: 'Classes', sections: [] },
        { id: 'species', title: 'Species', sections: [] },
        { id: 'inventory', title: 'Inventory', sections: [] },
        { id: 'spells', title: 'Spells', sections: [] },
        { id: 'features', title: 'Features', sections: [] },
        { id: 'effects', title: 'Effects and actions', sections: [section(effectTable, actor), section(activityTable, actor), section(resourceTable, actor)] },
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
            const result = section(table, item, id, title);
            result.cells.push(...classScales(item, number(data.levels), originalKnown ? item._id === original : null));
            groups[1].sections.push(result);
        } else if (item.type === 'subclass') {
            const result = section(subclassTable, item, id, title);
            const parents = classItems.filter(parent => record(parent.system).identifier === data.classIdentifier);
            result.cells.push(...classScales(item, parents.length === 1 ? number(record(parents[0].system).levels) : null,
                originalKnown && parents.length === 1 ? parents[0]._id === original : null));
            groups[1].sections.push(result);
        } else if (item.type === 'race' || item.type === 'species') {
            const table = species.find(entry => entry.identifiers.includes(identifier ?? '')) ?? genericSpecies;
            groups[2].sections.push(section(table, item, id, title));
        } else if (item.type === 'spell') {
            groups[4].sections.push(section(spellTable, item, id, title));
        } else if (item.type === 'background' || item.type === 'feat') {
            groups[5].sections.push(section(item.type === 'background' ? backgroundTable : featureTable, item, id, title));
        } else {
            const armorType = text(record(data.type).value);
            const key = item.type === 'equipment' && ['light', 'medium', 'heavy', 'shield'].includes(armorType ?? '') ? 'armor' : item.type;
            const table = itemTables.find(entry => entry.identifiers.includes(String(key)));
            groups[3].sections.push(table ? section(table, item, id, title) : {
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
