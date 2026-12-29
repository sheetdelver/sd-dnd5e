import {activityEffectRoutes} from '../src/server/routes/activity-effects';
import {formRoutes} from '../src/server/routes/forms';
import {activityResponseRoutes} from '../src/server/routes/activity-response';
import {enchantmentRoutes} from '../src/server/routes/enchantment';
import {spellCacheRoutes} from '../src/server/routes/spell-cache';
import {inventoryRoutes} from '../src/server/routes/inventory';
import type { ModuleRouteTable } from '@sheet-delver/sdk/server';
import { contentRoutes } from '../src/server/routes/content';
import { commandRoutes } from '../src/server/routes/commands';
import {healthRoutes} from '../src/server/routes/health';
import { damageRoutes } from '../src/server/routes/damage';
import { deathSaveRoutes } from '../src/server/routes/death-save';
import { hitDieRoutes } from '../src/server/routes/hit-die';
import { consumptionRoutes } from '../src/server/routes/consumption';
import { recoveryRoutes } from '../src/server/routes/recovery';

/** Caller-bound content, journal inspection and bounded reviewed health edits. */
export const apiRoutes: ModuleRouteTable = { ...activityEffectRoutes, ...formRoutes, ...activityResponseRoutes, ...enchantmentRoutes, ...spellCacheRoutes, ...inventoryRoutes, ...contentRoutes, ...commandRoutes, ...healthRoutes, ...recoveryRoutes, ...consumptionRoutes, ...hitDieRoutes, ...deathSaveRoutes, ...damageRoutes };
