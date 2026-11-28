import assert from 'node:assert/strict';
import { buildRulesContext } from '../rules/shared/context';
import { sensesSection, traitSections } from '../rules/shared/traits';
const actor = { system: { attributes: { senses: { ranges: { darkvision: null, blindsight: 0 }, special: 'Keen hearing' } }, traits: {
    armorProf: { value: ['lgt', 'med'], custom: 'Ceremonial armor' }, weaponProf: { value: ['sim'] },
    languages: { value: ['common', 'ignan'], custom: 'Local dialect', communication: { telepathy: { value: 30, units: 'ft' } } },
    dr: { value: ['fire', 'slashing'], bypasses: ['mgc'], custom: 'While sheltered' }, di: { value: ['poison'] }, ci: { value: ['charmed'] },
} }, items: [{ type: 'race', system: { senses: { ranges: { darkvision: 120, blindsight: 10 }, units: 'ft', special: 'Ancestral sense' } } }] };
const before = JSON.stringify(actor), context = buildRulesContext(actor), senses = sensesSection(context), traits = traitSections(context);
const cell = (section: typeof senses, id: string) => section.cells.find(c => c.id === id)!;
assert.equal(cell(senses, 'darkvision').value, '120 ft');
assert.equal(cell(senses, 'blindsight').value, '0 ft', 'Explicit zero suppresses species fallback');
assert.equal(cell(senses, 'special').value, 'Keen hearing; Ancestral sense');
assert.equal(cell(traits[0], 'armor').value, 'Light; Medium; Ceremonial armor');
assert.equal(cell(traits[0], 'languages').value, 'Common; Ignan; Local dialect');
assert.equal(cell(traits[0], 'communication-telepathy').value, '30 ft');
assert.equal(cell(traits[1], 'dr').value, 'Fire; Slashing (physical damage bypassed by Magical); While sheltered');
assert.equal(cell(traits[1], 'ci').value, 'Charmed');
const duplicate = buildRulesContext({ ...actor, items: [...actor.items, ...actor.items] });
assert.equal(cell(sensesSection(duplicate), 'darkvision').state, 'pending');
assert.equal(cell(sensesSection(duplicate), 'blindsight').value, 0, 'Explicit range remains known despite species ambiguity, with unknown units');
assert.equal(JSON.stringify(actor), before);
console.log('D&D traits/senses: recorded grants, labels, bypasses, species inheritance and explicit zero PASS');
