import { classes } from './classes';
import { species } from './species';
import { items } from './items';
import { characterTables } from './shared/character';
import { classTable } from './classes/shared';
import { speciesTable } from './species/shared';
import type { RuleTable } from './model';
import subclasses from './subclasses';
import backgrounds from './backgrounds';
import feats from './feats';
import spells from './spells';
import effects from './effects';
import activities from './activities';
import resources from './resources';

export { classes, species, items, characterTables };
export const genericClass = classTable('custom', 'Custom class');
export const genericSpecies = speciesTable('custom', 'Custom species');
export const catalog: readonly RuleTable[] = [...characterTables, ...classes, ...species, ...items,
    subclasses, backgrounds, feats, spells, effects, activities, resources];
