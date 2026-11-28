import assert from 'node:assert/strict';
import { evaluateCharacter } from '../rules/evaluate';
import { findRoll, rollFormula } from '../rules/shared/rolls';
const actor: any = { type: 'character', system: { abilities: { str: { value: 12 }, dex: { value: 18 }, int: { value: 16 } }, traits: { weaponProf: { value: ['mar'] } }, rolls: { attack: { bonus: '1' }, damage: { mwak: { bonus: '2' } } } },
    items: [{ _id: 'wizard', type: 'class', name: 'Wizard', system: { identifier: 'wizard', levels: 5, spellcasting: { progression: 'full', ability: 'int' } } },
        { _id: 'rapier', name: 'Rapier +1', type: 'weapon', system: { type: { value: 'martialM', baseItem: 'rapier' }, properties: ['fin', 'mgc'], magicalBonus: '1', damage: { base: { number: 1, denomination: 8, types: ['piercing'] } }, activities: { stab: { type: 'attack', attack: {}, damage: { includeBase: true } } } } },
        { _id: 'bolt', name: 'Fire Bolt', type: 'spell', system: { level: 0, sourceItem: 'wizard', method: 'spell', activities: { cast: { type: 'attack', attack: { type: { classification: 'spell', value: 'ranged' } } } } } }] };
const model = evaluateCharacter(actor, { rulesVersion: 'modern', proficiencyMode: 'bonus' });
assert.equal(rollFormula(findRoll(model, 'attack:rapier:stab')!), '1d20+9', 'DEX4 + trained3 + magic1 + global1');
assert.equal(rollFormula(findRoll(model, 'attack:bolt:cast')!), '1d20+7', 'INT3 + trained3 + global1');
const section = model.groups.find(g => g.id === 'activities')!.sections[0];
assert.equal(section.cells.find(c => c.id === 'damage-0')!.value, '1d8+(4)+(1)+(2)');
const untrained = structuredClone(actor); untrained.items[1].system.proficient = 0;
assert.equal(rollFormula(findRoll(evaluateCharacter(untrained, { proficiencyMode: 'bonus' }), 'attack:rapier:stab')!), '1d20+6');
const poisoned = evaluateCharacter({ ...actor, effects: [{ type: 'condition', name: 'Poisoned', statuses: ['poisoned'] }] }, { proficiencyMode: 'bonus' });
assert.equal(rollFormula(findRoll(poisoned, 'attack:rapier:stab')!), '2d20kl1+9');
assert.equal(actor.items[1].system.activities.stab.attack.bonus, undefined, 'No source mutation');
console.log('Shared attacks: finesse, weapon training, magical/global bonuses, spell origin and condition modes PASS');
