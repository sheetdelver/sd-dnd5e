import assert from 'node:assert/strict';
import { evaluateCharacter } from '../rules/evaluate';
import { buildRulesContext } from '../rules/shared/context';
import { baseCheck, initiativeCell } from '../rules/shared/checks';

const actor = {
    type: 'character', name: 'Shared checks', flags: { dnd5e: {} as Record<string, boolean> },
    system: {
        abilities: { str: { value: 16, proficient: 1 }, dex: { value: 14 }, con: { value: 12 }, int: { value: 10 }, wis: { value: 15 }, cha: { value: 8 } },
        skills: { ath: { value: 1 }, ste: { value: 2 }, prc: { value: 1, roll: { mode: 1, bonus: '1' }, bonuses: { passive: '2' } }, inv: { value: .5 } },
        tools: { thief: { ability: 'dex', value: 1, roll: { bonus: '1' } } },
        rolls: { ability: { check: { bonus: '1', mode: -1 }, skill: { bonus: '2' }, save: { bonus: '1' } } },
        attributes: { init: { roll: { bonus: '2' } } },
    },
    items: [{ type: 'class', system: { identifier: 'fighter', levels: 5 } }],
};
const before = JSON.stringify(actor);
const model = evaluateCharacter(actor, { rulesVersion: 'modern' });
const sections = model.groups[0].sections;
const value = (section: string, id: string) => sections.find(s => s.ruleId === `character/${section}`)?.cells.find(c => c.id === id)?.value;
assert.equal(value('skills', 'ath'), 9, 'STR3 + proficiency3 + global check1 + global skill2');
assert.equal(value('skills', 'ste'), 11, 'DEX2 + expertise6 + global bonuses3');
assert.equal(value('skills', 'inv'), 4, 'Half proficiency rounds down: INT0 + 1 + bonuses3');
assert.equal(value('saves', 'str'), 7);
assert.equal(value('saves', 'dex'), 3);
assert.equal(value('tools', 'thief'), 7);
assert.equal(value('passive', 'prc'), 21, '10 + WIS2 + proficiency3 + bonuses4 + passive2; advantage and disadvantage cancel');
assert.equal(value('defenses', 'baseInitiative'), 5);
assert.equal(sections.find(s => s.ruleId === 'character/skills')?.cells.length, 18);
assert.equal(JSON.stringify(actor), before);

const flagged = structuredClone(actor);
flagged.flags.dnd5e = { jackOfAllTrades: true, initiativeAlert: true, toolExpertise: true, diamondSoul: true, observantFeat: true };
const modern = buildRulesContext(flagged, { rulesVersion: 'modern' });
const legacy = buildRulesContext(flagged, { rulesVersion: 'legacy' });
assert.equal(baseCheck(modern, 'check', 'dex', {}).total, 3, 'Modern Jack does not affect raw ability checks');
assert.equal(baseCheck(legacy, 'check', 'dex', {}).total, 4, 'Legacy Jack adds half proficiency');
assert.equal(baseCheck(modern, 'skill', 'dex', {}).total, 6, 'Modern Jack applies to untrained skill');
assert.equal(baseCheck(modern, 'tool', 'dex', flagged.system.tools.thief).total, 10);
assert.equal(baseCheck(modern, 'save', 'dex', {}).total, 6);
assert.equal(initiativeCell(modern).value, 8, 'Modern Alert adds proficiency');
assert.equal(initiativeCell(legacy).value, 11, 'Legacy Alert5 and Jack1');
assert.equal(initiativeCell(buildRulesContext(flagged)).state, 'pending', 'Missing edition blocks only dependent calculations');
assert.equal(evaluateCharacter(flagged, { rulesVersion: 'modern' }).groups[0].sections.find(s => s.ruleId === 'character/passive')?.cells[0].value, 26);
const athlete = structuredClone(actor);athlete.flags.dnd5e = { remarkableAthlete: true };
assert.equal(baseCheck(buildRulesContext(athlete, { rulesVersion: 'legacy' }), 'check', 'str', {}).total, 6, 'Legacy athlete rounds half proficiency up');
const dice = structuredClone(actor);dice.system.skills.prc.roll.bonus = '1d4';
const diceModel = evaluateCharacter(dice);
assert.equal(diceModel.groups[0].sections.find(s => s.ruleId === 'character/skills')?.cells.find(c => c.id === 'prc')?.state, 'pending');
assert.equal(diceModel.groups[0].sections.find(s => s.ruleId === 'character/skills')?.cells.find(c => c.id === 'ath')?.value, 9, 'One unresolved bonus does not block other rows');
console.log('D&D shared checks: training, expertise, global bonuses, passives, edition flags, initiative and source preservation PASS');
