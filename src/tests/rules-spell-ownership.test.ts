import assert from 'node:assert/strict';
import { buildRulesContext } from '../rules/shared/context';
import { evaluateCasting } from '../rules/shared/casting';
import { evaluateCharacter } from '../rules/evaluate';

const spell = (id: string, system: Record<string, unknown> = {}, flags = {}) => ({ _id: id, name: id, type: 'spell', flags, system: { level: 1, prepared: 1, method: 'spell', ...system } });
const actor = { system: { abilities: { int: { value: 18 }, wis: { value: 14 }, cha: { value: 16 } }, attributes: { spellcasting: 'wis' } }, items: [
    { _id: 'fighter', name: 'Fighter', type: 'class', system: { identifier: 'fighter', levels: 5, spellcasting: { progression: 'none' } } },
    { _id: 'sub', name: 'Arcane subclass', type: 'subclass', system: { identifier: 'arcane', classIdentifier: 'fighter', spellcasting: { progression: 'third', ability: 'int' } } },
    { _id: 'race', name: 'Elf', type: 'race', system: { identifier: 'elf' } },
    { _id: 'feat', name: 'Granted lore', type: 'feat', flags: { dnd5e: { advancementOrigin: 'sub.grant' } }, system: { identifier: 'lore' } },
    spell('direct', { sourceItem: 'class:fighter' }), spell('feature', { sourceItem: 'feat:lore' }),
    spell('viaFlags', {}, { dnd5e: { advancementOrigin: 'sub.spells' } }),
    spell('always', { sourceItem: 'subclass:arcane', prepared: 2 }),
    spell('cantrip', { sourceItem: 'class:fighter', level: 0 }),
    spell('innate', { sourceItem: 'race:elf', method: 'innate', ability: 'cha' }),
    spell('independent'),
] };
const before = JSON.stringify(actor), context = buildRulesContext(actor, { rulesVersion: 'modern' }), model = evaluateCasting(context);
const cells = (id: string) => model.spells.get(context.owned.find(item => item._id === id)!)!;
const value = (id: string, key: string) => cells(id).find(cell => cell.id === key)?.value;
assert.equal(value('direct', 'castingClass'), 'Fighter');
assert.equal(value('direct', 'resolvedAbility'), 'INT', 'Subclass casting selected through class ownership');
assert.equal(value('feature', 'castingClass'), 'Fighter');
assert.equal(value('viaFlags', 'castingClass'), 'Fighter');
assert.equal(value('always', 'countsPrepared'), false);
assert.equal(value('cantrip', 'countsPrepared'), false);
assert.equal(value('innate', 'resolvedAbility'), 'CHA');
assert.equal(value('innate', 'castingClass'), 'No class link');
assert.equal(value('innate', 'baseDC'), 14, 'Innate CHA3 + proficiency3 + DC8');
assert.equal(value('independent', 'resolvedAbility'), 'WIS');
assert.equal(model.sections.find(s => s.ruleId === 'character/casting-class')?.cells.find(c => c.id === 'preparedCount')?.value, 3);
const unknown = { ...actor, items: [...actor.items, spell('unknown', { sourceItem: 'class:missing', ability: 'cha' })] };
const unknownContext = buildRulesContext(unknown), uncertain = evaluateCasting(unknownContext);
assert.equal(uncertain.sections.find(s => s.ruleId === 'character/casting-class')?.cells.find(c => c.id === 'preparedCount')?.state, 'pending');
assert.equal(uncertain.spells.get(unknownContext.owned.at(-1)!)?.find(c => c.id === 'baseDC')?.value, 14, 'Explicit ability still works when ownership is unresolved');
assert.equal(evaluateCharacter(actor).groups.find(g => g.id === 'spells')?.sections[0].cells.some(c => c.id === 'baseDC'), true);
assert.equal(JSON.stringify(actor), before);
console.log('D&D spell ownership: typed identifiers, feature/subclass roots, innate overrides and prepared counts PASS');
