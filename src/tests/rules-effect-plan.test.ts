import assert from 'node:assert/strict';
import { buildRulesContext } from '../rules/shared/context';
import { planEffects } from '../rules/effects/plan';
import { evaluateCharacter } from '../rules/evaluate';

const bonus = { key: 'system.abilities.str.value', type: 'add', value: 2, phase: 'initial', priority: 20 };
const actor = { type: 'character', system: { traits: { ci: { value: ['poisoned'] } } }, effects: [
    { _id: 'new', name: 'New format', system: { changes: [bonus] }, changes: [{ key: 'ignored-legacy', mode: 2, value: '99' }] },
    { _id: 'old', name: 'Legacy format', changes: [{ key: 'system.abilities.con.value', mode: 5, value: '18' }] },
    { _id: 'disabled', name: 'Disabled', disabled: true, system: { changes: [bonus] } },
    { _id: 'timed', name: 'Timed', duration: { value: 60, expired: false }, system: { changes: [bonus] } },
    { _id: 'permanent', name: 'Permanent', duration: { value: null, expired: true }, system: { changes: [] } },
    { _id: 'condition', name: 'Poisoned', type: 'condition', statuses: ['poisoned'], system: { type: 'poisoned' } },
    { _id: 'antimagic', name: 'Antimagic', statuses: ['antimagic'] },
    { _id: 'magical', name: 'Magic boost', system: { magical: true, changes: [bonus] } },
    { _id: 'conditional', name: 'Conditional', system: { conditions: '{"k":"abilities.str.value","o":"gte","v":12}', changes: [bonus] } },
    { _id: 'false', name: 'False predicate', system: { conditions: '{"o":"OR","v":[]}' } },
    { _id: 'hidden', name: 'Concealed curse', system: { isConcealed: true, changes: [bonus] } },
], items: [
    { _id: 'sword', name: 'Sword', type: 'weapon', system: { equipped: false }, effects: [{ _id: 's', name: 'Weapon bonus' }] },
    { _id: 'feat', name: 'Feature', type: 'feat', system: { activities: { activity: { effects: [{ _id: 'template' }] } } }, effects: [
        { _id: 'feature', name: 'Feature bonus', system: { changes: [bonus] } },
        { _id: 'template', name: 'Activity template', transfer: true },
        { _id: 'local', name: 'Local only', transfer: false },
        { _id: 'enchant', name: 'Enchantment', type: 'enchantment' },
    ] },
    { _id: 'secret', name: 'Secret item', type: 'equipment', system: { identified: false }, effects: [{ name: 'Secret power' }] },
] };
const before = JSON.stringify(actor), plan = planEffects(buildRulesContext(actor));
const get = (name: string) => plan.entries.find(entry => entry.name === name)!;
assert.equal(get('New format').changes.length, 1, 'Modern source wins over legacy shim without double application');
assert.equal(get('New format').changes[0].phase, 'initial');
assert.equal(get('Legacy format').changes[0].operation, 'override');
assert.equal(get('Legacy format').changes[0].phase, 'initial');
assert.equal(get('Disabled').eligibility, 'excluded');
assert.equal(get('Timed').eligibility, 'pending');
assert.equal(get('Permanent').eligibility, 'eligible', 'Persisted expiry is not prepared duration');
assert.equal(get('Poisoned').eligibility, 'excluded');
assert.equal(get('Magic boost').eligibility, 'excluded');
assert.equal(get('Conditional').eligibility, 'excluded', 'Initialized STR10 does not meet STR12 condition');
assert.equal(get('False predicate').eligibility, 'excluded');
assert.equal(get('Weapon bonus').eligibility, 'excluded');
assert.equal(get('Feature bonus').eligibility, 'eligible');
for (const name of ['Activity template', 'Local only', 'Enchantment']) assert.equal(get(name).eligibility, 'excluded', name);
assert.ok(!plan.entries.some(entry => ['Concealed curse', 'Secret power'].includes(entry.name)));
const model = evaluateCharacter(actor), output = JSON.stringify(model);
assert.ok(!output.includes('Concealed curse') && !output.includes('Secret power'));
assert.ok(!output.includes('ignored-legacy'));
assert.ok(model.groups[0].sections.find(s => s.ruleId === 'character/conditions')?.cells.some(c => c.label === 'Poisoned' && c.value === 'Excluded'));
assert.equal(JSON.stringify(actor), before);
console.log('D&D effect plan: modern/legacy changes, source eligibility, templates, conditions and concealment PASS');

// Native6.1.2 dependentOrigin/isConcealed/isSuppressed, existing copied base effect.
{
    const source:any={_id:'hero',type:'character',system:{abilities:{str:{value:10}}},items:[{_id:'ring',name:'Ring',type:'equipment',system:{equipped:true,identified:true,type:{value:'trinket'}},effects:[
        {_id:'parent',type:'enchantment',name:'Parent enchantment',transfer:true,disabled:false,system:{changes:[],magical:false}},
        {_id:'copy',type:'base',name:'Copied boon',transfer:true,flags:{dnd5e:{dependentOn:'parent'}},system:{changes:[{key:'system.abilities.str.value',type:'add',value:'2'}]}},
    ]}]};
    const original=JSON.stringify(source), model=evaluateCharacter(source);
    const strength=(value:any)=>value.groups.flatMap((group:any)=>group.sections).find((section:any)=>section.ruleId==='character/abilities')?.cells.find((cell:any)=>cell.id==='str')?.value;
    assert.equal(strength(model),12,'The copied bonus contributes once');
    assert.ok(planEffects(buildRulesContext(source)).entries.some(entry=>entry.name==='Copied boon'&&entry.eligibility==='eligible'));
    assert.equal(JSON.stringify(source),original);
    source.items[0].effects[0].disabled=true;
    assert.equal(strength(evaluateCharacter(source)),10);
    assert.ok(!JSON.stringify(evaluateCharacter(source)).includes('Copied boon'),'Inactive parent conceals its dependent effect');
    source.items[0].effects[0].disabled=false;source.items[0].effects[0].system.conditions='{"o":"OR","v":[]}';
    assert.equal(strength(evaluateCharacter(source)),10);
    delete source.items[0].effects[0].system.conditions;source.items[0].effects[0].duration={seconds:60};
    assert.ok(planEffects(buildRulesContext(source)).issues.length);assert.ok(!JSON.stringify(evaluateCharacter(source)).includes('Copied boon'));
    delete source.items[0].effects[0].duration;source.items[0].effects[1].flags.dnd5e.dependentOn='Actor.other.ActiveEffect.parent';
    assert.ok(planEffects(buildRulesContext(source)).issues.length,'External graphs remain explicit');
}
console.log('Stored rider effects: permanent local parent, one contribution, suppression/concealment and unresolved dependencies PASS');
