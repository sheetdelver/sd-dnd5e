import assert from 'node:assert/strict';
import { evaluateCharacter } from '../rules/evaluate';
const physical = (actor: unknown, options = {}) => evaluateCharacter(actor, { metricWeight: false, currencyWeight: true, encumbrance: 'variant', ...options }).groups[0].sections.find(s => s.ruleId === 'character/carrying')!.cells;
const actor: any = { type: 'character', system: { abilities: { str: { value: 16 } }, traits: { size: 'med' }, currency: { gp: 100 }, attributes: { encumbrance: { value: 999, multipliers: { overall: '999' } } } },
    flags: { dnd5e: { powerfulBuild: true } }, items: [
        { _id: 'bag', type: 'container', name: 'Bag', system: { weight: { value: 2, units: 'lb' }, quantity: 1, currency: { cp: 50 } } },
        { _id: 'gear', type: 'loot', system: { container: 'bag', weight: { value: 4, units: 'lb' }, quantity: 3 } },
    ] };
const get = (cells: ReturnType<typeof physical>, key: string) => cells.find(c => c.id === key)!.value;
const before = JSON.stringify(actor), cells = physical(actor);
assert.equal(get(cells, 'weight'), '17 lb', 'Bag2 + contents12 + container coins1 + actor coins2, no double-count');
assert.equal(get(cells, 'capacity'), '480 lb', 'Powerful Build size multiplier; poisoned prepared values ignored');
actor.items[0].system.properties = ['weightlessContents'];
assert.equal(get(physical(actor), 'weight'), '4 lb');
delete actor.items[0].system.properties;
assert.equal(get(physical(actor, { metricWeight: true, currencyWeight: false }), 'weight'), '5.6 kg', 'Native simplified weight conversion');
actor.items[0].system.container = 'bag';
assert.equal(get(physical(actor), 'weight'), null, 'Recursive containers stay unresolved');
delete actor.items[0].system.container;
assert.equal(JSON.stringify(actor), before);
console.log('Physical rules: nested/currency/weightless weight, size capacity, unit conversion and invalid graph PASS');
