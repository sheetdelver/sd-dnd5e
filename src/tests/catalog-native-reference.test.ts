import assert from 'node:assert/strict';
import { DnD5eAdapter } from '../logic/adapter';
import { baseProficiencyCases, baseProficiencySource, baseProficiencyContext } from './fixtures/base-proficiency-scenarios';
import type { CharacterRulesModel } from '../rules/model';

// Keep a bounded bridge to independently captured native6.0.6 expectations.
// All six operations, both phases and both reference types; training/dice edge
// cases live in rules-proficiency-bonuses/d20/final-inputs rather than a product
// of every item type, UI mode, context failure and training multiplier.
const cases = baseProficiencyCases.filter(row => row.raw === 1 && row.coefficient === 1);
assert.equal(cases.length, 24, 'A changed reference fixture requires deliberate review');
const adapter = new DnD5eAdapter();
for (const row of cases) {
    const source = baseProficiencySource(row), before = structuredClone(source);
    const prepared = adapter.prepareActorData(source, baseProficiencyContext());
    const label = `${row.phase}/${row.type}/${row.bonus}`;
    for (const [kind, key, value] of [
        ['skill', 'prc', row.expected.current], ['tool', 'thief', row.expected.tool],
        ['ability', 'wis', row.expected.ability], ['save', 'wis', row.expected.save],
    ] as const) {
        assert.equal(adapter.getRollData(prepared, kind, key)?.formula, `1d20+${value}`, label);
        assert.deepEqual(adapter.getRollData(prepared, kind, key),
            adapter.getRollData(prepared, 'catalog-check', `${kind}:${key}`), 'Public aliases consume the catalog');
    }
    const model = prepared.derived.catalogCharacter as CharacterRulesModel;
    const passive = model.groups[0].sections.find(section => section.ruleId === 'character/passive')!.cells.find(cell => cell.id === 'prc')!;
    assert.equal(passive.value, row.expected.passive, `${label}: passive stays prepared`);
    assert.deepEqual(source, before);
}
console.log('24 native reference profiles: current catalog rolls, cached passives and immutable source PASS');
