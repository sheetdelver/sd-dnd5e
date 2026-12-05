import assert from 'node:assert/strict';
import { buildRulesContext } from '../rules/shared/context';
import { planEffects } from '../rules/effects/plan';
import { composeNumericEffects } from '../rules/effects/numeric';
import { evaluateCharacter } from '../rules/evaluate';

const change = (key: string, type: string, value: unknown, extra = {}) => ({ key: `system.${key}`, type, value, ...extra });
const actor = { type: 'character', system: {
    abilities: { str: { value: 16 }, dex: { value: 10 }, con: { value: 14 }, int: { value: 12 }, wis: { value: 8 } },
    skills: { ath: { value: 0 } },
}, effects: [{ name: 'Numeric package', system: { changes: [
    change('abilities.str.value', 'add', '4 <= 20'),
    change('abilities.str.value', 'multiply', '1.5'),
    change('abilities.str.value', 'downgrade', 22),
    change('abilities.str.value', 'upgrade', 21),
    change('abilities.int.value', 'add', 4),
    change('abilities.dex.value', 'override', '@abilities.int.value'),
    change('abilities.dex.value', 'add', 2, { priority: 100 }),
    change('abilities.con.value', 'subtract', '4 >= 12'),
    change('abilities.wis.value', 'override', '1.6'),
    change('abilities.wis.proficient', 'override', 5),
    change('skills.ath.value', 'add', 0.74),
    change('skills.ath.value', 'add', 1.6),
    change('abilities.str.value', 'override', 99, { phase: 'final' }),
] } }] };
const before = JSON.stringify(actor), context = buildRulesContext(actor);
const results = composeNumericEffects(context, planEffects(context));
const result = (key: string) => results.find(r => r.key === `system.${key}`)!;
assert.equal(result('abilities.str.value').value, 22, 'Multiply precedes add; bounded add cannot reduce an over-limit score');
assert.deepEqual(result('abilities.str.value').contributions.map(c => c.after), [24, 24, 22, 22]);
assert.equal(result('abilities.int.value').value, 16);
assert.equal(result('abilities.dex.value').value, 14, 'Reference uses phase-entry INT12, then explicit later priority adds2');
assert.equal(result('abilities.con.value').value, 12);
assert.equal(result('abilities.wis.value').value, 2, 'Integer field cleaning rounds');
assert.equal(result('abilities.wis.proficient').value, 1, 'Save training clamps to schema maximum');
assert.deepEqual(result('skills.ath.value').contributions.map(c => c.after), [.5, 2]);
assert.equal(JSON.stringify(actor), before);
const model = evaluateCharacter(actor);
assert.equal(model.groups.find(g => g.id === 'effects')!.sections.find(s => s.ruleId === 'effects/numeric')!.cells[0].value, 22);
assert.equal(model.groups[0].sections.find(s => s.ruleId === 'character/abilities')!.cells.find(c => c.id === 'str')!.value, 99, 'Mapped final score overlays the prepared score');
assert.equal(model.groups[0].sections.find(s => s.ruleId === 'character/abilities')!.cells.find(c => c.id === 'str-mod')!.value, 6, 'Final score keeps the modifier prepared from22');
assert.ok(!model.calculation?.issues.some(issue => issue.includes('final phase')), 'Final score changes are mapped');

const unresolved = structuredClone(actor);
unresolved.effects.push({ name: 'Unresolved', system: { changes: [
    change('abilities.dex.value', 'add', '@origin.level'),
    change('abilities.con.value', 'toString', 2),
    change('attributes.ac.value', 'add', 2),
    change('skills.nonexistent.value', 'add', 1),
] } });
const unknownContext = buildRulesContext(unresolved), unknown = composeNumericEffects(unknownContext, planEffects(unknownContext));
assert.equal(unknown.find(r => r.key === 'system.abilities.str.value')?.value, 22, 'Unsupported target does not block unrelated composition');
for (const key of ['abilities.dex.value', 'abilities.con.value', 'attributes.ac.value', 'skills.nonexistent.value'])
    assert.equal(unknown.find(r => r.key === `system.${key}`)?.value, null, key);
console.log('D&D numeric effects: stable priority, bounded arithmetic, schema cleaning, snapshot references and local gaps PASS');
