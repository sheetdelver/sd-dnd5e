import assert from 'node:assert/strict';
import { evaluateCharacter } from '../rules/evaluate';
import { findRoll, rollFormula } from '../rules/shared/rolls';
import { DnD5eAdapter } from '../logic/adapter';
const actor = { type: 'character', system: { abilities: { str: { value: 18 }, dex: { value: 14 }, wis: { value: 12 } }, skills: { ath: { value: 1 } } },
    items: [{ type: 'class', system: { identifier: 'fighter', levels: 5 } }],
    effects: [{ type: 'condition', name: 'Poisoned', statuses: ['poisoned'], system: { type: 'poisoned' } }] };
const model = evaluateCharacter(actor, { rulesVersion: 'modern', proficiencyMode: 'bonus' });
const ath = findRoll(model, 'skill:ath')!;
assert.equal(rollFormula(ath), '2d20kl1+7');
assert.equal(rollFormula(ath, { advantage: 'adv', situationalBonus: '2' }), '2d20kh1+7+(2)');
assert.equal(rollFormula(ath, { formula: '100d20' }), null, 'Caller formula is never accepted');
assert.equal(rollFormula(ath, { ability: 'int' }), null, 'Unmapped ability swaps are not silently accepted');
const reliable = evaluateCharacter({ ...actor, flags: { dnd5e: { reliableTalent: true } } }, { proficiencyMode: 'bonus', initiativeScore: 'none', initiativeTiebreaker: false });
assert.equal(rollFormula(findRoll(reliable, 'skill:ath')!, { advantage: 'normal' }), '1d20min10+7');
assert.equal(rollFormula(findRoll(reliable, 'skill:ath')!), '2d20kl1min10+7', 'Reliable Talent applies after selecting the challenge die');
const adapter = new DnD5eAdapter();
const prepared = { system: {}, derived: { lifecycle: {status: 'supported'}, catalogCharacter: model } } as any;
assert.equal(adapter.getRollData(prepared, 'catalog-check', 'skill:ath')?.formula, '2d20kl1+7');
prepared.derived.catalogCharacter = evaluateCharacter({ ...actor, system: { ...actor.system, abilities: { ...actor.system.abilities, str: { value: 12 } } } }, { proficiencyMode: 'bonus', initiativeScore: 'none', initiativeTiebreaker: false });
assert.equal(adapter.getRollData(prepared, 'catalog-check', 'skill:ath')?.formula, '2d20kl1+4', 'Current prepared actor wins over client preview');
assert.equal(adapter.getRollData(prepared, 'catalog-check', '__proto__'), null);
assert.deepEqual(adapter.getRollData(prepared, 'catalog-check', 'skill:ath', { manualValue: 19, rollMode: 'selfroll' }),
    { formula: '19', label: 'Strength (Athletics) Check (Manual total)', flags: { dnd5e: { isManual: true } } }, 'Manual totals do not add the modifier again');
for (const manualValue of [null, undefined, '19', '', NaN, Infinity, {}, Number.MAX_SAFE_INTEGER + 1])
    assert.equal(adapter.getRollData(prepared, 'catalog-check', 'skill:ath', { manualValue }), null, 'Manual input must be a bounded finite number');
assert.equal(adapter.getRollData(prepared, 'catalog-check', 'skill:ath', { manualValue: 0 })?.formula, '0');
assert.equal(adapter.getRollData(prepared, 'catalog-check', 'skill:ath', { manualValue: -2 })?.formula, '-2');
for (const options of [{ formula: '100d20' }, { ability: 'invalid' }, { advantage: 'adv' }, { situationalBonus: '2' }])
    assert.equal(adapter.getRollData(prepared, 'catalog-check', 'skill:ath', { ...options, manualValue: 19 }), null);
assert.equal(adapter.getRollData(prepared, 'catalog-check', 'missing', { manualValue: 19 }), null);
assert.equal(adapter.getRollData(prepared, 'death-save', 'death', { manualValue: 20 }), null, 'A total cannot stand in for a natural death-save die');
const manualDamageActor = { derived: { lifecycle: { status: 'supported' }, catalogCharacter: { groups: [{ sections: [{ cells: [
    { formulaRoll: { key: 'damage', label: 'Damage', formula: '1d8+3', critical: '2d8+3' } },
    { formulaRoll: { key: 'unavailable', label: 'Unknown damage', formula: null } }
] }] }] } } } as any;
assert.equal(adapter.getRollData(manualDamageActor, 'catalog-formula', 'damage', { manualValue: 12, damageMode: 'critical' })?.formula, '12');
assert.equal(adapter.getRollData(manualDamageActor, 'catalog-formula', 'unavailable', { manualValue: 12 }), null, 'Manual input does not unlock unsupported rolls');
manualDamageActor.derived.lifecycle.status = 'unavailable';
assert.equal(adapter.getRollData(manualDamageActor, 'catalog-formula', 'damage', { manualValue: 12 }), null);

assert.equal(adapter.getInitiativeFormula(prepared), '1d20+2', 'HUD uses the shared initiative descriptor');
const bounded = structuredClone(actor) as any; bounded.system.attributes = { init: { roll: { min: 10 } } };
prepared.derived.catalogCharacter = evaluateCharacter(bounded, { proficiencyMode: 'bonus', initiativeScore: 'none', initiativeTiebreaker: false });
assert.throws(() => adapter.getInitiativeFormula(prepared), /die bounds/, 'Formula-only HUD cannot advertise unsupported bounded advantage');
assert.equal(rollFormula(findRoll(evaluateCharacter(actor), 'skill:ath')!), null, 'Missing setting is explicit');
console.log('Shared check actions: displayed totals, mode choices, range rules, current server model and rejected formula injection PASS');

const initActor: any = structuredClone(actor); initActor.effects = [];
initActor.system.abilities.dex.check = { roll: { mode: 1, min: 5 } };
let init = findRoll(evaluateCharacter(initActor, { proficiencyMode: 'bonus', initiativeScore: 'none', initiativeTiebreaker: true }), 'initiative:initiative')!;
assert.equal(rollFormula(init, { advantage: 'normal' }), '1d20min5+2+0.14', 'Initiative combines ability scope and tie-breaker');
init = findRoll(evaluateCharacter(initActor, { proficiencyMode: 'bonus', initiativeScore: 'all' }), 'initiative:initiative')!;
assert.equal(rollFormula(init), '12', 'Fixed score excludes ability-wide advantage and tie-breaker');
assert.equal(rollFormula(init, { advantage: 'adv' }), null);
console.log('Shared initiative settings: tie-breaker, ability scopes and fixed score PASS');
