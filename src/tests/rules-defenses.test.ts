import assert from 'node:assert/strict';
import { evaluateCharacter } from '../rules/evaluate';
import { buildRulesContext } from '../rules/shared/context';
import { armorClassCell, movementSection } from '../rules/shared/defenses';

const armor = (type: string, value: number, dex: number | null = null) => ({ type: 'equipment', system: {
    type: { value: type }, equipped: true, armor: { value, dex, magicalBonus: '1' }, properties: ['mgc'], strength: 15,
    attunement: 'required', attuned: false,
} });
const actor = { system: { abilities: { str: { value: 12 }, dex: { value: 16 }, con: { value: 14 }, wis: { value: 18 } },
    attributes: { ac: {}, movement: { speeds: { walk: '' }, bonus: '5', units: 'ft' } } }, items: [
    { type: 'race', system: { movement: { speeds: { walk: '30', fly: '60' }, units: 'ft' } } },
    armor('heavy', 18), armor('shield', 2),
] };
const original = JSON.stringify(actor);
const getAC = (source: unknown) => armorClassCell(buildRulesContext(source));
const getMove = (source: unknown, key = 'walk') => movementSection(buildRulesContext(source)).cells.find(cell => cell.id === key)!;
assert.equal(getAC(actor).value, 20, 'Heavy armor excludes DEX; unattuned magical bonuses excluded');
assert.equal(getMove(actor).value, '25 ft', 'Species30 - armor strength10 + bonus5');
assert.equal(getMove(actor, 'fly').value, '55 ft');
assert.equal(getMove(actor, 'swim').value, '0 ft', 'Bonus never grants a missing movement mode');
const medium = { ...actor, items: [armor('medium', 14, 2), armor('shield', 2)] };
assert.equal(getAC(medium).value, 18, 'Medium armor caps Dexterity to2');
medium.items[0].system.attuned = true;
assert.equal(getAC(medium).value, 19, 'Attuned magical armor adds1');
const unarmored = { ...actor, items: [], system: { ...actor.system, attributes: { ...actor.system.attributes, ac: { calcs: ['unarmored', 'unarmoredMonk'] } } } };
assert.equal(getAC(unarmored).value, 17, 'Select maximum eligible formula, without a named-class inference');
assert.equal(getAC({ ...unarmored, items: [armor('shield', 2)] }).value, 15, 'Monk formula is ineligible with a shield');
const custom = { ...actor, system: { ...actor.system, attributes: { ac: { calcs: [], formulas: [{ formula: '12 + @abilities.con.mod', armored: true }], bonus: '1', min: '18' } } } };
assert.equal(getAC(custom).value, 18, 'Custom14 + shield2 + bonus1 respects minimum18');
assert.equal(getAC({ ...custom, system: { attributes: { ac: { override: 11, calcs: ['unknown'] } } } }).value, 11, 'Override bypasses unresolved formula dependencies');
assert.equal(getAC({ ...custom, system: { attributes: { ac: { formulas: [{ formula: '@unmapped' }] } } } }).state, 'pending');
assert.equal(getAC({ ...actor, items: [{ ...armor('heavy', 18), system: { ...armor('heavy', 18).system, identified: false } }] }).state, 'pending', 'Concealed armor mechanics are not exposed');
const metric = { ...actor, system: { ...actor.system, attributes: { movement: { speeds: { walk: '9' }, units: 'm' } } } };
assert.equal(getMove(metric).value, '6 m', 'Native simplified ten-foot reduction equals3m');
assert.equal(getMove({ ...metric, flags: { dnd5e: { ignoreArmorSpeedReduction: true } } }).value, '9 m');
assert.equal(getMove({ ...actor, system: { ...actor.system, attributes: { movement: { speeds: { walk: '@unmapped', fly: '40' }, units: 'ft' } } } }).state, 'pending');
assert.equal(getMove({ ...actor, system: { ...actor.system, attributes: { movement: { speeds: { walk: '@unmapped', fly: '40' }, units: 'ft' } } } }, 'fly').value, '30 ft', 'One unresolved speed leaves other modes intact');
const model = evaluateCharacter(actor);
assert.equal(model.groups[0].sections.find(s => s.ruleId === 'character/defenses')?.cells.find(c => c.id === 'baseAC')?.value, 20);
assert.equal(JSON.stringify(actor), original, 'Source and equipped items remain immutable');
console.log('D&D base defenses: armor, formula selection, attunement, movement inheritance and units PASS');
