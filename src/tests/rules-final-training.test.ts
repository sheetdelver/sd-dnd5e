import assert from 'node:assert/strict';
import { evaluateCharacter, prepareCharacterContext } from '../rules/evaluate';
import { findRoll, rollFormula } from '../rules/shared/rolls';

// Native6.1.2 Common.prepareAbilities caches save/check Proficiency objects.
// Creature.prepareSkill/prepareTools stores effectValue BEFORE replacing value
// with the effective coefficient. rollSkillTool uses current value for Reliable
// Talent, but calculateSkillToolProficiency uses effectValue and current globals.
const actor: any = { type: 'character', flags: { dnd5e: { reliableTalent: true } }, system: {
    abilities: Object.fromEntries(['str', 'dex', 'con', 'int', 'wis', 'cha'].map(key => [key, { value: 14, proficient: key === 'wis' ? 1 : 0 }])),
    attributes: { hp: { value: 5, max: 20 } },
    skills: { prc: { value: 1, effectValue: 99 }, arc: { value: 0, effectValue: 99 } },
    tools: { thief: { ability: 'wis', value: 1, effectValue: 99 } },
}, items: [{ _id: 'class', type: 'class', system: { identifier: 'fighter', levels: 5 } }], effects: [] };
const change = (key: string, value: unknown, type = 'override', phase = 'final') => ({ key: `system.${key}`, type, value, phase });
actor.effects = [{ name: 'Late training', system: { changes: [
    change('abilities.wis.proficient', 0), change('rolls.ability.save.proficiency', 1),
    change('rolls.ability.check.proficiency', 1), change('rolls.ability.skill.proficiency', 2),
    change('rolls.ability.tool.proficiency', .5), change('skills.prc.value', 0),
    change('tools.thief.value', '@skills.prc.value', 'add'),
] } }];
const options = { rulesVersion: 'modern' as const, proficiencyMode: 'bonus' as const, initiativeScore: 'none' as const, initiativeTiebreaker: false };
const original = JSON.stringify(actor), model = evaluateCharacter(actor, options);
const cell = (section: string, id: string) => model.groups[0].sections.find(s => s.ruleId === `character/${section}`)!.cells.find(c => c.id === id)!;
const roll = (key: string) => rollFormula(findRoll(model, key)!);
assert.deepEqual(model.calculation?.issues, []);
assert.equal(cell('saves', 'wis').value, 5);
assert.equal(cell('skills', 'prc').value, 5);
assert.equal(cell('skills', 'arc').value, 2);
assert.equal(cell('passive', 'prc').value, 15);
assert.match(cell('skills', 'prc').detail!, /Current training: 0 · Prepared roll training: 1/);
assert.equal(roll('save:wis'), '1d20+5', 'Late individual save training does not replace cached Proficiency');
assert.equal(roll('save:dex'), '1d20+2', 'Late global save training does not rebuild cached save Proficiency');
assert.equal(roll('ability:wis'), '1d20+2', 'Late global check training does not rebuild cached check Proficiency');
assert.equal(roll('skill:prc'), '1d20+8', 'Current global expertise applies, but current value0 disables Reliable Talent');
assert.equal(roll('skill:arc'), '1d20+8', 'Fresh global grants do not rewrite cached value0 or grant Reliable Talent');
assert.equal(roll('tool:thief'), '1d20min10+5', 'Metadata value2 does not replace initial effectValue1');
assert.equal(prepareCharacterContext(actor, options).context.finalNumbers?.['system.tools.thief.value'].value, 2, 'Numeric reference sees entry skill value1, not earlier final0');
assert.equal(JSON.stringify(actor), original);
assert.equal(rollFormula(findRoll(evaluateCharacter(actor, { ...options, proficiencyMode: 'dice' }), 'skill:arc')!), '1d20+2+2d6', 'Dice use fresh expertise rather than cached untrained coefficient');

const rules = structuredClone(actor);
rules.effects.push({ system: { changes: [{ key: 'check', type: 'dnd5e.minimum', value: 8, phase: 'final',
    conditions: JSON.stringify({ o: 'AND', v: [{ k: 'roll.proficient', v: true }, { k: 'roll.type', v: 'skill' }] }),
}] } });
assert.equal(rollFormula(findRoll(evaluateCharacter(rules, options), 'skill:arc')!), '1d20min8+8', 'Configured rule sees fresh training, not cached untrained marker');

const unresolved = structuredClone(actor);
unresolved.effects = [{ system: { changes: [change('skills.prc.value', '@origin.level')] } }];
assert.equal(rollFormula(findRoll(evaluateCharacter(unresolved, options), 'skill:prc')!), null, 'Unknown Reliable Talent eligibility stays pending');
unresolved.flags.dnd5e.reliableTalent = false;
assert.equal(rollFormula(findRoll(evaluateCharacter(unresolved, options), 'skill:prc')!), '1d20+5', 'Metadata-only uncertainty does not erase known fresh roll inputs');

const initial = structuredClone(actor);
initial.effects = [{ system: { changes: [change('rolls.ability.skill.proficiency', 1, 'override', 'initial')] } }];
assert.equal(rollFormula(findRoll(evaluateCharacter(initial, options), 'skill:arc')!), '1d20min10+5', 'Initial global training prepares value1 before Reliable Talent');
console.log('Final training: prepared objects/effectValue, current globals, Reliable Talent, predicates and source preservation PASS');
