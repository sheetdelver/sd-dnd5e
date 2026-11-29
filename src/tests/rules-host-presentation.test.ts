import assert from 'node:assert/strict';
import type { FoundryActor } from '@sheet-delver/sdk';
import { DnD5eAdapter } from '../logic/adapter';
import { skillContext } from './fixtures/skill-scenarios';
import type { CharacterRulesModel } from '../rules/model';

const adapter = new DnD5eAdapter();
const source = {
    _id: 'host-summary', name: 'Shared character', type: 'character', img: '',
    _stats: { systemId: 'dnd5e' },
    system: { abilities: { dex: { value: 14 }, con: { value: 14 } },
        attributes: { hp: { value: 40, max: 30, tempmax: -5 }, ac: { value: 99 }, prof: 99 },
        details: { level: 99 }, traits: {} },
    items: [
        { _id: 'f', name: 'Fighter', type: 'class', system: { identifier: 'fighter', levels: 3, hd: { denomination: 'd10', spent: 1 } } },
        { _id: 'w', name: 'Wizard', type: 'class', system: { identifier: 'wizard', levels: 2, hd: { denomination: 'd6', spent: 1 } } },
        { _id: 'elf', name: 'Elf', type: 'race', system: { identifier: 'elf' } },
    ],
    effects: [{ name: 'Final armor adjustment', system: { changes: [{ key: 'system.attributes.ac.value', phase: 'final', type: 'override', value: 17 }] } }],
} as unknown as FoundryActor;
const original = structuredClone(source), prepared = adapter.prepareActorData(source, skillContext());
const model = prepared.derived.catalogCharacter as CharacterRulesModel;
const hp = model.groups[0].sections.find(section => section.ruleId === 'character/health')!;
assert.equal(hp.cells.find(cell => cell.id === 'hp')!.value, 25);
assert.equal(hp.cells.find(cell => cell.id === 'max')!.value, 25);
assert.deepEqual(model.combatStats, { hp: { value: 25, max: 25 }, hitDice: { value: 3, max: 5 } });
assert.deepEqual(prepared.derived.combatStats, model.combatStats);

// Poison the old private projections after preparation. Active host consumers
// must still use the catalog, not re-run or fall back to the former engine.
Object.assign(prepared.derived, { hp: { value: 999, effectiveMax: 999 }, armorClass: { value: 999 },
    characterFacts: { level: { value: 999, display: '999' }, proficiency: { value: 999, display: '+999' } } });
const card = adapter.getActorCardData(prepared), block = (title: string) => card.blocks!.find(block => block.title === title)!;
assert.equal(card.name, 'Shared character');
assert.equal(card.subtext, 'Level 5 • Elf • Fighter 3 / Wizard 2');
assert.equal(block('HP').value, 25); assert.equal(block('HP').subValue, '/ 25');
assert.equal(block('AC').value, 17); assert.equal(block('Level').value, 5); assert.equal(block('Prof').value, '+3');
assert.deepEqual(source, original);

const unknown = structuredClone(source);
(unknown.effects![0] as any).system.changes[0].value = '@origin.level';
const unresolved = adapter.prepareActorData(unknown, skillContext());
assert.equal(adapter.getActorCardData(unresolved).blocks!.find(block => block.title === 'AC')!.value, '—', 'Unresolved catalog AC cannot fall back to old AC99');
assert.deepEqual((unresolved.derived as any).combatStats.hp, { value: 25, max: 25 }, 'Unrelated health remains available');
console.log('Host presentation: shared sheet/card/HUD totals, multiclass hit dice, final effects and no old-value fallback PASS');
