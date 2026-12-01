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

// Native HitDice getters aggregate completed class pools, never persisted totals.
const {prepareCharacterContext}=await import('../rules/evaluate');
const {executionBindings}=await import('../rules/shared/phase-values');
const {baseHitDice}=await import('../rules/shared/health');
const diceSource:any=structuredClone(source);
diceSource.system.attributes.hd={value:999,max:999,pct:999,bySize:{d20:999}};
diceSource.items[0].system.hd.additional='@abilities.con.mod';
diceSource.items[1].system.hd.spent=2;
diceSource.effects=[{system:{changes:[
    {key:'system.attributes.hp.temp',type:'override',phase:'final',value:'@attributes.hd.max'},
    {key:'system.abilities.con.value',type:'override',phase:'final',value:'22'},
]}}];
const diceOriginal=structuredClone(diceSource),diceContext=prepareCharacterContext(diceSource).context;
const diceBindings=executionBindings(diceContext);
assert.equal(diceBindings['attributes.hd.max'],7);
assert.equal(diceBindings['attributes.hd.value'],4);
assert.equal(diceBindings['attributes.hd'],4,'Native root alias stringifies to remaining dice');
assert.equal(diceBindings['attributes.hd.pct'],4/7*100);
assert.equal(diceBindings['attributes.hd.bySize.d10'],4);
assert.equal(diceBindings['attributes.hd.bySize.d6'],0);
assert.equal(diceBindings['attributes.hd.bySize.d20'],undefined,'Persisted aggregate caches never supply values');
assert.equal(diceBindings['attributes.hd.smallestFace'],6);
assert.equal(diceBindings['attributes.hd.largestFace'],10);
assert.equal(diceBindings['attributes.hp.temp'],7);
assert.equal(baseHitDice(diceContext),'4 / 5 d10; 0 / 2 d6','Late Constitution must not change earlier class capacity');
assert.deepEqual(diceSource,diceOriginal);
const unknownDice=structuredClone(diceSource);unknownDice.items[0].system.hd.additional='@attributes.hd.max';
const unknownDiceContext=prepareCharacterContext(unknownDice);
assert.equal(executionBindings(unknownDiceContext.context)['attributes.hd.max'],undefined,'Earlier self-referential pool calculation remains unknown');
assert.ok(unknownDiceContext.actorIssues.length,'A final formula cannot consume an unknown aggregate');
const duplicateDice=structuredClone(diceSource);duplicateDice.items[1].system.identifier='fighter';
assert.equal(executionBindings(prepareCharacterContext(duplicateDice).context)['attributes.hd.max'],undefined,'Ambiguous native class lookup does not double count');
const emptyDice=structuredClone(diceSource);emptyDice.items=[];emptyDice.effects=[];
const emptyDiceBindings=executionBindings(prepareCharacterContext(emptyDice).context);
assert.deepEqual(['value','max','pct','smallestFace','largestFace'].map(key=>emptyDiceBindings[`attributes.hd.${key}`]),[0,0,0,0,0]);
console.log('Aggregate hit dice: native getters, late formulas, immutable capacities and unknown boundaries PASS');
