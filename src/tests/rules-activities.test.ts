import assert from 'node:assert/strict';
import { evaluateCharacter } from '../rules/evaluate';

// One composed character verifies shared feature/spell contexts, without executing actions.
const actor = { name: 'Activity preview', system: {
    abilities: { str: { value: 16 }, con: { value: 14 }, int: { value: 18 }, wis: { value: 12 } },
    bonuses: { spell: { dc: '1' } },
}, items: [
    { _id: 'fighter', name: 'Fighter', type: 'class', system: { identifier: 'fighter', levels: 2, spellcasting: { progression: 'none' } } },
    { _id: 'wizard', name: 'Wizard', type: 'class', system: { identifier: 'wizard', levels: 3, spellcasting: { progression: 'full', ability: 'int' } } },
    { _id: 'wind', name: 'Second Wind', type: 'feat', system: { identifier: 'second-wind', uses: { max: '@prof', spent: 1 }, activities: {
        heal: { name: 'Recover', type: 'heal', activation: { type: 'bonus', value: 1 }, consumption: { targets: [{ type: 'itemUses', value: '1' }] },
            healing: { number: 1, denomination: 10, bonus: '@classes.fighter.levels', types: ['healing'] } },
    } } },
    { _id: 'breath', name: 'Breath', type: 'feat', system: { activities: {
        save: { type: 'save', save: { ability: ['dex'], dc: { calculation: 'con' } }, uses: { max: '@prof', spent: 0, recovery: [{}] },
            consumption: { targets: [{ type: 'activityUses', value: '1' }] }, damage: { parts: [{ number: 2, denomination: 6, types: ['fire'] }] } },
        check: { type: 'check', check: { ability: 'str', dc: { calculation: '', formula: '0' } } },
    } } },
    { _id: 'spell', name: 'Burst', type: 'spell', system: { sourceItem: 'class:wizard', level: 1, activation: { type: 'action', value: 1 }, activities: {
        save: { type: 'save', save: { ability: ['dex'] }, activation: { type: 'bonus', value: 1 }, consumption: { spellSlot: false },
            damage: { parts: [{ number: 1, denomination: 6, bonus: '@mod', types: ['fire'] }] } },
    } } },
    { _id: 'utility', name: 'Utility', type: 'feat', system: { activities: {
        roll: { type: 'utility', roll: { formula: '@details.level + @prof' }, consumption: { targets: [{ type: 'itemUses', target: 'feat:second-wind' }] } },
        unknown: { type: 'utility', roll: { formula: '@unknown.value + 1' }, consumption: { targets: [{ type: 'itemUses', target: 'missing' }] } },
    } } },
    { _id: 'secret', name: 'Hidden power', type: 'equipment', system: { identified: false, activities: { secret: { type: 'utility' } } } },
] };
const before = JSON.stringify(actor), model = evaluateCharacter(actor);
const sections = model.groups.find(g => g.id === 'activities')!.sections;
const cell = (title: string, id: string) => sections.find(s => s.title === title)!.cells.find(c => c.id === id)!;
assert.equal(cell('Second Wind · Recover', 'damage-0').value, '1d10 + (2)');
assert.equal(cell('Second Wind · Recover', 'cost-0').detail, 'Pool: 2 / 3');
assert.equal(cell('Breath · save', 'dc').value, 14, 'CON2 + proficiency3 + global DC1 + 8');
assert.equal(cell('Breath · save', 'uses').value, '3 / 3');
assert.equal(cell('Breath · save', 'recovery').value, 'Long rest: all uses');
assert.equal(cell('Breath · check', 'dc').value, 'No DC configured');
assert.equal(cell('Burst · save', 'dc').value, 16, 'Native initial spell DC uses linked class INT');
assert.equal(cell('Burst · save', 'damage-0').value, '1d6 + (4)');
assert.equal(cell('Burst · save', 'activation').value, '1 action', 'Spell activity inherits activation without override');
assert.equal(cell('Burst · save', 'spellSlot').value, false);
assert.equal(cell('Utility · utility', 'roll').value, '8');
assert.equal(cell('Utility · utility', 'cost-0').detail, 'Pool: 2 / 3');
assert.equal(sections.filter(s => s.title === 'Utility · utility')[1].cells.find(c => c.id === 'roll')?.state, 'pending');
assert.equal(sections.filter(s => s.title === 'Utility · utility')[1].cells.find(c => c.id === 'cost-0')?.state, 'pending');
assert.ok(!JSON.stringify(sections).includes('Hidden power'));
assert.equal(JSON.stringify(actor), before);
const spellRow = model.groups.find(group => group.id === 'spells')!.sections.find(section => section.title === 'Burst')!;
assert.equal(spellRow.list?.group, 'Level 1');
assert.equal(spellRow.related?.[0], sections.find(section => section.title === 'Burst · save'), 'Spell dialog reuses the same evaluated activity and operation descriptors');
assert.equal(spellRow.related?.[0].cells.find(cell => cell.id === 'damage-0')?.formulaRoll?.key, 'activity:spell:save:damage-0');
const featureRow = model.groups.find(group => group.id === 'features')!.sections.find(section => section.title === 'Second Wind')!;
assert.equal(featureRow.related?.[0], sections.find(section => section.title === 'Second Wind · Recover'));
assert.equal(featureRow.related?.[0].list?.group, 'Bonus action');
assert.ok(!model.groups.find(group => group.id === 'inventory')!.sections.find(section => section.ruleId === 'items/unidentified')?.related, 'Hidden item actions stay hidden in detail dialogs');

const ambiguous = structuredClone(actor);
ambiguous.items.push({ ...ambiguous.items[2], _id: 'duplicate' });
const uncertain = evaluateCharacter(ambiguous).groups.find(g => g.id === 'activities')!.sections;
assert.equal(uncertain.find(s => s.title === 'Utility · utility')!.cells.find(c => c.id === 'cost-0')?.state, 'pending');
assert.equal(uncertain.find(s => s.title === 'Burst · save')!.cells.find(c => c.id === 'dc')?.value, 16);
console.log('D&D activities: shared feature/spell contexts, resource links, formulas and source preservation PASS');

// Native6.1.2 Summon/Transform profile limits and configured calculations.
// No external creature fields are available in this owning-character projection.
{
    const source:any={_id:'hero',type:'character',system:{abilities:{wis:{value:16},int:{value:12}}},items:[
        {_id:'druid',type:'class',system:{identifier:'druid',levels:3,spellcasting:{progression:'full',ability:'wis'}}},
        {_id:'fighter',type:'class',system:{identifier:'fighter',levels:5}},
        {_id:'feature',name:'Creature feature',type:'feat',system:{activities:{
            summon:{type:'summon',visibility:{identifier:'druid'},summon:{mode:'cr'},profiles:[
                {_id:'ordinary',name:'Beasts',count:'1 + @classes.druid.levels',cr:'0.5',level:{min:2,max:3},types:['beast']},
                {_id:'later',name:'Later profile',count:'8',cr:'2',level:{min:4}},
            ],match:{ability:'wis',attacks:true,proficiency:true},bonuses:{hp:'5 * @classes.druid.levels + @mod',ac:'@summon.attributes.prof',attackDamage:'1d6'},tempHP:'@prof',creatureSizes:['sm','med']},
            transform:{type:'transform',visibility:{identifier:'druid'},transform:{mode:'cr'},profiles:[{name:'Wild Shape',cr:'',level:{min:2},movement:['fly'],sizes:['sm','med'],types:['beast']}]},
        }}}
    ]};
    const original=JSON.stringify(source),m=evaluateCharacter(source,{}),sections=m.groups.flatMap(g=>g.sections);
    const summon=sections.find(s=>s.itemId==='feature'&&s.activityId==='summon')!;
    const cell=(id:string)=>summon.cells.find(c=>c.id===id)!;
    assert.equal(cell('creature-profile-0').value,'Count: 4 · Maximum CR: 0.5 · Types: Beast');
    assert.equal(summon.cells.find(c=>c.id==='creature-profile-1'),undefined,'Druid3 owns the gate, not total level8');
    assert.equal(cell('creature-bonus-hp').value,'18');
    assert.equal(cell('creature-bonus-ac').value,null,'Target creature proficiency is not inferred from summoner');
    assert.equal(cell('creature-bonus-attackDamage').value,'1d6');
    assert.equal(cell('creature-temporary-hp').value,'3');
    assert.equal(cell('creature-creatureSizes').value,'Small, Medium');
    const transform=sections.find(s=>s.itemId==='feature'&&s.activityId==='transform')!;
    assert.ok(String(transform.cells.find(c=>c.id==='creature-profile-0')!.value).includes('No CR limit'));
    assert.ok(String(transform.cells.find(c=>c.id==='creature-profile-0')!.value).includes('Excluded movement: Fly'));
    assert.equal(JSON.stringify(source),original);
    source.items[2].system.activities.summon.visibility.identifier='missing';
    const unknown=evaluateCharacter(source,{}).groups.flatMap(g=>g.sections).find(s=>s.itemId==='feature'&&s.activityId==='summon')!;
    assert.equal(unknown.cells.find(c=>c.id==='creature-profile-0')!.state,'pending');
    assert.equal(unknown.cells.find(c=>c.id==='creature-none'),undefined,'Unknown eligibility is not an empty list');
}
console.log('Creature profiles: class gates, count/CR/bonus formulas, transform exclusions and unknown target context PASS');
