import type { CatalogOptions } from '../model';
import type { RulesContext } from '../../logic/rules-context';
import { record } from './source';

/** Shared validated world options for preparation and server actions. */
export function catalogOptions(rules: RulesContext): CatalogOptions {
    const catalogRules = rules.settings['dnd5e.rulesVersion'];
    const exhaustion = rules.settings['dnd5e.disableExhaustion'];
    const concentration = rules.settings['dnd5e.disableConcentration'];
    const proficiency = rules.settings['dnd5e.proficiencyModifier'];
    const weight = rules.settings['dnd5e.metricWeightUnits'];
    const coins = rules.settings['dnd5e.currencyWeight'];
    const encumbrance = rules.settings['dnd5e.encumbrance'];
    const metric = rules.settings['dnd5e.metricLengthUnits'];
    const initiativeScore = rules.settings['dnd5e.initiativeScore'];
    const initiativeTie = rules.settings['dnd5e.initiativeDexTiebreaker'];
    const criticalNumeric = rules.settings['dnd5e.criticalDamageModifiers'];
    const criticalMax = rules.settings['dnd5e.criticalDamageMaxDice'];
    const calendar = rules.settings['dnd5e.calendarConfig'];
    const daily = calendar && calendar.status !== 'unavailable' ? record(calendar.value) : null;
    const variant = rules.settings['dnd5e.restVariant'];
    const leveling=rules.settings['dnd5e.levelingMode'];
    return {
        levelingMode: leveling && leveling.status !== 'unavailable' && ['noxp','xp','xpBoons'].includes(String(leveling.value)) ? leveling.value as 'noxp'|'xp'|'xpBoons' : undefined,
        criticalMultiplyNumeric: criticalNumeric && criticalNumeric.status !== 'unavailable' && typeof criticalNumeric.value === 'boolean' ? criticalNumeric.value : undefined,
        powerfulCritical: criticalMax && criticalMax.status !== 'unavailable' && typeof criticalMax.value === 'boolean' ? criticalMax.value : undefined,
        rulesVersion: catalogRules && catalogRules.status !== 'unavailable' && (catalogRules.value === 'modern' || catalogRules.value === 'legacy') ? catalogRules.value : undefined,
        metricWeight: weight && weight.status !== 'unavailable' && typeof weight.value === 'boolean' ? weight.value : undefined,
        currencyWeight: coins && coins.status !== 'unavailable' && typeof coins.value === 'boolean' ? coins.value : undefined,
        encumbrance: encumbrance && encumbrance.status !== 'unavailable' && ['none', 'normal', 'variant'].includes(String(encumbrance.value)) ? encumbrance.value as 'none' | 'normal' | 'variant' : undefined,
        initiativeScore: initiativeScore && initiativeScore.status !== 'unavailable' && ['none', 'npcs', 'all'].includes(String(initiativeScore.value)) ? initiativeScore.value as 'none' | 'npcs' | 'all' : undefined,
        initiativeTiebreaker: initiativeTie && initiativeTie.status !== 'unavailable' && typeof initiativeTie.value === 'boolean' ? initiativeTie.value : undefined,
        distanceUnit: metric && metric.status !== 'unavailable' && typeof metric.value === 'boolean' ? metric.value ? 'm' : 'ft' : undefined,
        proficiencyMode: proficiency && proficiency.status !== 'unavailable' && (proficiency.value === 'bonus' || proficiency.value === 'dice') ? proficiency.value : undefined,
        disableConcentration: concentration && concentration.status !== 'unavailable' && typeof concentration.value === 'boolean' ? concentration.value : undefined,
        disableExhaustion: exhaustion && exhaustion.status !== 'unavailable' && typeof exhaustion.value === 'boolean' ? exhaustion.value : undefined,

        manualDailyRecovery: daily ? daily.dailyRecovery === 'manual' || !daily.dailyRecovery && daily.enabled === false : undefined,
        restVariant: variant && variant.status !== 'unavailable' ? variant.value as CatalogOptions['restVariant'] : undefined,
    };
}
