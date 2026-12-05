import assert from 'node:assert/strict';
import { evaluateCharacter, prepareCharacterContext } from '../rules/evaluate';
import { findRoll, rollFormula } from '../rules/shared/rolls';
import { planDamage } from '../rules/shared/damage';
import { hitDiePlan } from '../rules/shared/hit-die';

// Native6.1.2 FormulaField retains expressions until consumption. Prepared
// Common/Creature/Attributes caches precede final changes; rollD20Test,
// AttackData.getAttackData and calculateDamage read current formula fields.
const change = (key: string, value: unknown, type = 'add', extra = {}) => ({ key: `system.${key}`, value, type, phase: 'final', ...extra });
const actor: any = { type: 'character', system: {
    abilities: Object.fromEntries(['str', 'dex', 'con', 'int', 'wis', 'cha'].map(key => [key, { value: 14 }])),
    attributes: { hp: { value: 5, max: 20 }, init: { roll: { bonus: '2' } } },
    skills: { prc: { value: 1 } }, tools: { thief: { ability: 'wis', value: 1 } },
    rolls: { ability: { check: { bonus: '1' } } },
}, items: [
    { _id: 'class', type: 'class', system: { identifier: 'fighter', levels: 5, hd: { denomination: 'd10', spent: 0 } } },
    { _id: 'focus', type: 'feat', name: 'Focus', system: { activities: {
        hit: { type: 'attack', attack: { ability: 'wis' }, damage: { parts: [{ custom: { enabled: true, formula: '1d6 + @mod' }, types: ['force'] }] } },
    } } },
], effects: [{ name: 'Late formula package', system: { changes: [
    change('abilities.wis.mod', 1), change('attributes.prof', 1),
    change('rolls.ability.check.bonus', '@prof'), change('skills.prc.roll.bonus', 2),
    change('tools.thief.roll.bonus', '@abilities.wis.mod'),
    change('rolls.ability.save.bonus', '1d4 + @prof'), change('attributes.concentration.roll.bonus', 2),
    change('attributes.init.roll.bonus', 2, 'multiply'),
    change('rolls.attack.bonus', '@prof'), change('rolls.damage.mwak.bonus', '@prof'),
    change('traits.dm.amount.healing', '@prof'),
] } }] };
const options = { rulesVersion: 'modern' as const, proficiencyMode: 'bonus' as const, initiativeScore: 'none' as const, initiativeTiebreaker: false };
const original = JSON.stringify(actor), model = evaluateCharacter(actor, options);
const cell = (section: string, id: string) => model.groups[0].sections.find(s => s.ruleId === `character/${section}`)!.cells.find(c => c.id === id)!;
const roll = (key: string) => rollFormula(findRoll(model, key)!);
assert.deepEqual(model.calculation?.issues, []);
assert.equal(cell('ability-checks', 'wis').value, 3);
assert.equal(cell('skills', 'prc').value, 6);
assert.equal(cell('passive', 'prc').value, 16);
assert.equal(cell('defenses', 'baseInitiative').value, 5);
assert.equal(roll('ability:wis'), '1d20+8');
assert.equal(roll('skill:prc'), '1d20+14');
assert.equal(roll('tool:thief'), '1d20+15');
assert.equal(roll('initiative:initiative'), '1d20+11');
assert.equal(roll('save:con'), '1d20+2+((1d4 + (4)))');
assert.equal(roll('session:concentration'), '1d20+4+(((1d4 + (4))))');
assert.equal(roll('attack:focus:hit'), '1d20+10');
const damage = model.groups.find(g => g.id === 'activities')!.sections.flatMap(s => s.cells).find(c => c.id === 'damage-0')!;
assert.equal(damage.formulaRoll?.formula, '1d6 + (3)+((4))');
const ready = prepareCharacterContext(actor, options);
assert.equal(planDamage(ready.context, ready.sourceContext, [{ type: 'healing', amount: 2, properties: [] }], 1, ready.actorIssues).hp, 11);
assert.equal(hitDiePlan(ready.context, 'class').plan?.healingBonus, 4);
assert.equal(rollFormula(findRoll(evaluateCharacter(actor, { ...options, initiativeScore: 'all' }), 'initiative:initiative')!), '15');
assert.equal(JSON.stringify(actor), original);

const bad = structuredClone(actor);
bad.effects = [{ system: { changes: [change('skills.prc.roll.bonus', '3', 'unsupported'), change('rolls.damage.mwak.bonus', {}, 'add')] } }];
const pending = evaluateCharacter(bad, options);
assert.equal(rollFormula(findRoll(pending, 'skill:prc')!), null, 'Invalid final formula must not disappear or reuse old bonus');
assert.equal(rollFormula(findRoll(pending, 'save:con')!), '1d20+2', 'Unrelated category remains available');
assert.equal(pending.groups[0].sections.find(s => s.ruleId === 'character/passive')!.cells[0].value, 16);
assert.equal(pending.groups.find(g => g.id === 'activities')!.sections.flatMap(s => s.cells).find(c => c.id === 'damage-0')!.value, null);
assert.ok(pending.calculation?.issues.some(issue => issue.includes('Formula operation')));

const conditional = structuredClone(actor);
conditional.effects = [{ system: { changes: [change('attributes.prof', 1),
    change('rolls.ability.save.bonus', '@prof', 'add', { conditions: JSON.stringify({ k: 'attributes.prof', o: 'exact', v: 3 }) }),
    change('rolls.ability.save.bonus', 99, 'add', { conditions: JSON.stringify({ k: 'attributes.prof', o: 'exact', v: 4 }) }),
] } }];
assert.equal(rollFormula(findRoll(evaluateCharacter(conditional, options), 'save:con')!), '1d20+6', 'Predicate uses entry prof3; expression later reads current prof4');
console.log('Final formulas: phase-entry conditions, execution expressions, cached totals, scoped failures and source preservation PASS');
