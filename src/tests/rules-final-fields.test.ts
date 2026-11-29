import assert from 'node:assert/strict';
import { evaluateCharacter, prepareCharacterContext } from '../rules/evaluate';
import { baseMaximumHP, effectiveMaximumHP } from '../rules/shared/health';
import { findRoll, rollFormula } from '../rules/shared/rolls';
import { planDamage } from '../rules/shared/damage';
import { planRecovery } from '../rules/shared/recovery';

// Native6.1.2: AttributesFields.prepareHitPoints/prepareArmorClass/prepareInitiative,
// Common.prepareAbilities, Creature.prepareSkill run before Actor.applyActiveEffects(final).
// rollD20Test constructs new parts; applyDamage reads cached hp.damage/value directly.
const actor: any = { type: 'character', system: {
    abilities: Object.fromEntries(['str', 'dex', 'con', 'int', 'wis', 'cha'].map(key => [key, { value: 14 }])),
    attributes: { hp: { value: 12, max: 20 }, ac: {}, movement: { speeds: { walk: '30' }, units: 'ft' } },
    skills: { prc: { value: 1 } }, tools: {},
}, items: [{ _id: 'f', type: 'class', system: { identifier: 'fighter', levels: 3 } }], effects: [] };
const options = { rulesVersion: 'modern' as const, proficiencyMode: 'bonus' as const, initiativeScore: 'none' as const, initiativeTiebreaker: false };
const change = (key: string, value: unknown, type = 'add', extra = {}) => ({ key: `system.${key}`, value, type, phase: 'final', ...extra });
actor.effects = [{ name: 'Final numbers', system: { changes: [
    change('attributes.hp.max', 10), change('attributes.hp.tempmax', -4),
    change('attributes.ac.value', '@attributes.hp.max / 10'),
    change('abilities.wis.save.value', 10), change('skills.prc.total', 10),
    change('attributes.init.total', 10),
] } }];
const original = JSON.stringify(actor), model = evaluateCharacter(actor, options);
const value = (section: string, id: string) => model.groups[0].sections.find(s => s.ruleId === `character/${section}`)!.cells.find(c => c.id === id)!.value;
assert.equal(value('health', 'baseMax'), 30);
assert.equal(value('health', 'max'), 20, 'Final maximum/tempmax changes do not recalculate effectiveMax');
assert.equal(value('health', 'hp'), 12);
assert.equal(value('defenses', 'baseAC'), 14, 'Formula reads phase-entry max20, not earlier final max30');
assert.equal(value('saves', 'wis'), 12);
assert.equal(value('skills', 'prc'), 14);
assert.equal(value('passive', 'prc'), 14, 'Final skill total does not recalculate passive');
assert.equal(rollFormula(findRoll(model, 'save:wis')!), '1d20+2', 'Cached save total is not a fresh roll input');
assert.equal(rollFormula(findRoll(model, 'skill:prc')!), '1d20+4');
assert.equal(value('defenses', 'baseInitiative'), 12);
assert.equal(rollFormula(findRoll(model, 'initiative:initiative')!), '1d20+2');
const fixed = evaluateCharacter(actor, { ...options, initiativeScore: 'all' });
assert.equal(rollFormula(findRoll(fixed, 'initiative:initiative')!), '12', 'Fixed score stays cached separately from final total');
assert.deepEqual(model.calculation?.issues, []);
assert.equal(JSON.stringify(actor), original, 'Authorized source remains immutable');
const prepared = prepareCharacterContext(actor, options);
assert.equal(baseMaximumHP(prepared.context).value, 30);
assert.equal(effectiveMaximumHP(prepared.context).value, 20);
const heal = planDamage(prepared.context, prepared.sourceContext, [{ type: 'healing', amount: 99, properties: [] }], 1, prepared.actorIssues);
assert.deepEqual(heal.issues, []);
assert.equal(heal.hp, 20, 'Healing uses cached damage8, not a rederived maximum');
assert.equal(planRecovery(actor, options, 'long', true).changes.find(c => c.path === 'system.attributes.hp.value')?.after, 30, 'Native rest uses current max, not effectiveMax');

const late = structuredClone(actor);
late.effects = [{ system: { conditions: JSON.stringify({ k: 'attributes.hp.damage', o: 'gte', v: 8 }), changes: [
    change('attributes.hp.value', 25, 'override'), change('attributes.hp.damage', 3, 'override'),
    change('attributes.hp.temp', 4),
] } }];
const current = prepareCharacterContext(late, options);
assert.deepEqual(current.actorIssues, []);
assert.equal(current.context.finalNumbers!['system.attributes.hp.value'].value, 25, 'Final current HP is not reclamped');
const damage = planDamage(current.context, current.sourceContext, [{ type: 'untyped', amount: 6, properties: [] }], 1, current.actorIssues);
assert.equal(damage.hp, 23); assert.equal(damage.temp, 0);
const finalHealing = planDamage(current.context, current.sourceContext, [{ type: 'healing', amount: 10, properties: [] }], 1, current.actorIssues);
assert.equal(finalHealing.hp, 28, 'Native healing uses final cached damage3 even above effectiveMax');

const missing = structuredClone(actor);
missing.effects = [{ system: { changes: [change('attributes.ac.value', '@origin.level')] } }];
const unresolved = evaluateCharacter(missing, options);
assert.equal(unresolved.groups[0].sections.find(s => s.ruleId === 'character/defenses')!.cells.find(c => c.id === 'baseAC')!.value, null);
assert.ok(unresolved.calculation?.issues.some(issue => issue.includes('unavailable context')));
assert.equal(unresolved.groups[0].sections.find(s => s.ruleId === 'character/passive')!.cells[0].value, 14, 'An unresolved AC change does not hide unrelated values');
console.log('Final fields: phase-entry references, cached outputs, health operations, fixed initiative and immutable source PASS');
