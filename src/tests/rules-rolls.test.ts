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
const reliable = evaluateCharacter({ ...actor, flags: { dnd5e: { reliableTalent: true } } }, { proficiencyMode: 'bonus' });
assert.equal(rollFormula(findRoll(reliable, 'skill:ath')!, { advantage: 'normal' }), '1d20min10+7');
assert.equal(rollFormula(findRoll(reliable, 'skill:ath')!), null, 'Unsupported bounded disadvantage is localized');
const adapter = new DnD5eAdapter();
const prepared = { system: {}, derived: { catalogCharacter: model } } as any;
assert.equal(adapter.getRollData(prepared, 'catalog-check', 'skill:ath')?.formula, '2d20kl1+7');
prepared.derived.catalogCharacter = evaluateCharacter({ ...actor, system: { ...actor.system, abilities: { ...actor.system.abilities, str: { value: 12 } } } }, { proficiencyMode: 'bonus' });
assert.equal(adapter.getRollData(prepared, 'catalog-check', 'skill:ath')?.formula, '2d20kl1+4', 'Current prepared actor wins over client preview');
assert.equal(adapter.getRollData(prepared, 'catalog-check', '__proto__'), null);
assert.equal(rollFormula(findRoll(evaluateCharacter(actor), 'skill:ath')!), null, 'Missing setting is explicit');
console.log('Shared check actions: displayed totals, mode choices, range rules, current server model and rejected formula injection PASS');
