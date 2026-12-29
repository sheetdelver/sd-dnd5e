import {prepareCharacterContext} from '../rules/evaluate';
import {executionContext} from '../rules/shared/phase-values';
import assert from 'node:assert/strict';
import { evaluateCharacter } from '../rules/evaluate';
import { buildRulesContext } from '../rules/shared/context';
import { armorClassCell, movementSection } from '../rules/shared/defenses';

const armor = (type: string, value: number, dex: number | null = null) => ({ type: 'equipment', system: {
    type: { value: type }, equipped: true, armor: { value, dex, magicalBonus: '1' }, properties: ['mgc'], strength: 15,
    attunement: 'required', attuned: false,
} });
const actor = { system: { details:{race:'species'}, abilities: { str: { value: 12 }, dex: { value: 16 }, con: { value: 14 }, wis: { value: 18 } },
    attributes: { ac: {}, movement: { speeds: { walk: '' }, bonus: '5', units: 'ft' } } }, items: [
    { _id:'species',type: 'race', system: { movement: { speeds: { walk: '30', fly: '60' }, units: 'ft' } } },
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
const draconic:any={type:'character',system:{abilities:{dex:{value:16},cha:{value:18}}},items:[],effects:[{name:'Draconic Resilience',system:{changes:[{
    key:'system.attributes.ac.formulas',type:'add',value:{formula:'10 + @abilities.dex.mod + @abilities.cha.mod',armored:false},
}]}}]};
const grantedAC=(source:unknown)=>evaluateCharacter(source).groups[0].sections.find(s=>s.ruleId==='character/defenses')!.cells.find(c=>c.id==='baseAC')!.value;
const draconicBefore=JSON.stringify(draconic);
assert.equal(grantedAC(draconic),17,'Native object-valued formula grant reaches shared AC selection');
assert.deepEqual(evaluateCharacter(draconic).calculation?.issues,[]);
assert.equal(grantedAC({...draconic,items:[armor('heavy',18)]}),18,'Wearing armor makes the unarmored grant ineligible');
assert.equal(grantedAC({...draconic,items:[armor('shield',2)]}),19,'Unrestricted shield use is retained');
assert.equal(JSON.stringify(draconic),draconicBefore);
draconic.effects[0].disabled=true;
assert.equal(grantedAC(draconic),13);
draconic.effects[0].disabled=false;
draconic.effects[0].system.changes[0].value='15 + @abilities.dex.mod';
assert.equal(grantedAC(draconic),18,'Native string additions become formula entries');
draconic.effects[0].system.changes[0].value={formula:'19',armored:'yes'};
assert.ok(evaluateCharacter(draconic).calculation?.issues.some(issue=>issue.includes('AC formula grant')));
console.log('D&D base defenses: armor, formula selection, attunement, movement inheritance and units PASS');


// Native AC preparation inserts selected base formulas before the final phase.
// Late list edits are inspectable, but cannot retroactively change cached AC.
{
    const source:any={...unarmored,effects:[{name:'Initial formula',system:{changes:[
        {key:'system.attributes.ac.formulas',type:'add',value:{formula:'19',armored:false}},
    ]}},{name:'Late formula',system:{changes:[
        {key:'system.attributes.ac.formulas',type:'add',value:'25',phase:'final'},
    ]}}]};
    const original=JSON.stringify(source),p=prepareCharacterContext(source);
    assert.deepEqual(p.projection.issues,[]);
    assert.equal(armorClassCell(p.context).value,19);
    assert.equal(p.final?.armor?.value?.at(-1)?.formula,'25');
    assert.deepEqual(p.final?.armor?.value?.slice(0,2).map(f=>f.id),['unarmored','unarmoredMonk']);
    assert.equal((executionContext(p.context).actor.system as any).attributes.ac.formulas.at(-1).label,'Late formula');
    assert.ok(evaluateCharacter(source).groups.find(g=>g.id==='effects')?.sections.some(s=>s.ruleId==='effects/final-armor'));
    assert.equal(JSON.stringify(source),original);
    source.effects[1].system.changes[0]={key:'system.attributes.ac.formulas',type:'override',value:[{formula:'30',shielded:false}],phase:'final'};
    const replaced=prepareCharacterContext(source);
    assert.equal(replaced.final?.armor?.value?.length,1);
    assert.equal(armorClassCell(replaced.context).value,19);
    source.effects[1].system.changes[0].value=[{formula:'30',shielded:'maybe'}];
    const malformed=prepareCharacterContext(source);
    assert.ok(malformed.projection.issues.some(issue=>issue.includes('AC formula change')));
    assert.equal(armorClassCell(malformed.context).value,19,'Malformed late metadata does not erase a known earlier total');
}
console.log('Final AC formula arrays: prepared defaults, initial/final order, inspection, cached AC and source preservation PASS');
