import assert from 'node:assert/strict';
import {findRoll, rollFormula} from '../rules/shared/rolls';
import { evaluateCharacter } from '../rules/evaluate';
import {normalizeCharacterSource} from '../rules/shared/normalize';
import {activityResponsePlan} from '../rules/activities/response-plan';
const actor: any = { type: 'character', system: { details:{race:'r'}, abilities: { str: { value: 16 }, dex: { value: 14 }, wis: { value: 14 } }, attributes: { ac: { calc: 'default', flat: null }, movement: { units: null } }, bonuses: { abilities: { check: '1' } } },
    items: [{ _id: 'f', type: 'class', system: { identifier: 'fighter', levels: 5 } }, { _id: 'r', type: 'race', system: { movement: { walk: '30', units: null } } },
        { _id: 's', name: 'Shield', type: 'equipment', system: { equipped: true, type: { value: 'shield' }, properties: [], armor: { value: 2 } }, effects: [{ type: 'enchantment', transfer: true, system: { changes: [
            { key: 'system.properties', value: 'mgc', type: 'add' }, { key: 'system.armor.magicalBonus', value: 1, type: 'upgrade' }, { key: 'name', value: '{} +1', type: 'override' },
        ] } }] }], effects: [{ name: 'Contributions', system: { changes: [
            { key: 'flags.dnd5e.initiativeAlert', value: true, type: 'add' }, { key: 'system.attributes.ac.calc', value: 'unarmoredMonk', type: 'override' },
            { key: 'system.abilities.str.save.roll.mode', value: 1, type: 'add' }, { key: 'system.abilities.str.save.roll.mode', value: -1, type: 'add' },
            { key: 'system.rolls.ability.save.mode', value: -1, type: 'add' },
        ] } }] };
const before = JSON.stringify(actor), model = evaluateCharacter(actor, { rulesVersion: 'modern', proficiencyMode: 'bonus', distanceUnit: 'ft' });
const section = (id: string) => model.groups[0].sections.find(s => s.ruleId === `character/${id}`)!;
const get = (s: string, id: string) => section(s).cells.find(c => c.id === id)!;
assert.equal(get('defenses', 'baseAC').value, 15, 'Monk formula unavailable with shield; normal12 + magical shield3');
assert.equal(get('defenses', 'baseSpeed').value, '30 ft', 'Legacy species speed normalized, native world units used');
assert.equal(get('defenses', 'baseInitiative').value, 6, 'DEX2 + modern Alert proficiency3 + migrated global check1');
assert.equal(get('saves', 'str').rollMode, 0, 'One advantage and two disadvantages cancel across field scopes');
assert.equal(model.groups.find(g => g.id === 'inventory')!.sections[0].title, 'Shield +1');
assert.deepEqual(model.calculation?.issues, []);
const bare = structuredClone(actor); bare.items = bare.items.filter((i: any) => i._id !== 's');
assert.equal(evaluateCharacter(bare).groups[0].sections.find(s => s.ruleId === 'character/defenses')!.cells.find(c => c.id === 'baseAC')!.value, 14, 'Legacy Monk selection effect is supported');
assert.equal(JSON.stringify(actor), before);
console.log('Source normalization: old AC/speed/bonuses, Boolean flags, cross-scope modes and permanent shield enchantment PASS');

const timed = structuredClone(actor); timed.items[2].effects[0].duration = { seconds: 60 };
const timedModel = evaluateCharacter(timed, { rulesVersion: 'modern' });
assert.equal(timedModel.groups[0].sections.find(s => s.ruleId === 'character/defenses')!.cells.find(c => c.id === 'baseAC')!.value, null, 'Timed shield cannot advertise complete AC without clock context');
assert.equal(timedModel.groups[0].sections.find(s => s.ruleId === 'character/defenses')!.cells.find(c => c.id === 'baseInitiative')!.value, 6, 'Unrelated calculations remain available');

const strayVehicle = structuredClone(actor); strayVehicle.system.attributes.quality={value:99};
const vehicleBefore=JSON.stringify(strayVehicle);
const cleanModel=evaluateCharacter(strayVehicle,{rulesVersion:'modern',proficiencyMode:'bonus',initiativeScore:'none',initiativeTiebreaker:false});
assert.equal(cleanModel.groups[0].sections.find(s=>s.ruleId==='character/defenses')!.cells.find(c=>c.id==='baseInitiative')!.value,6);
assert.equal(rollFormula(findRoll(cleanModel,'initiative:initiative')!),'1d20+6','Vehicle-only quality cannot inflate character initiative');
assert.equal(JSON.stringify(strayVehicle),vehicleBefore,'Normalization does not change source documents');

// Native BaseSaveActivityData.migrateData wraps the older scalar ability. These
// shapes still occur in installed6.1.2 packs (including Ball Bearings and Oil).
{
    const source:any={_id:'hero',type:'character',system:{abilities:{dex:{value:14}}},items:[
        {_id:'bearings',name:'Ball Bearings',type:'consumable',system:{activities:{save:{type:'save',save:{ability:'dex',dc:{calculation:'',formula:'10'}}}}}},
    ]};
    const before=structuredClone(source),normalized=normalizeCharacterSource(source) as any;
    assert.deepEqual(normalized.items[0].system.activities.save.save.ability,['dex']);
    const plan=activityResponsePlan(source,source,{rulesVersion:'modern',proficiencyMode:'bonus'},'bearings','save');
    assert.equal(plan.dc,10);assert.equal(rollFormula(plan.rolls[0]),'1d20+2');
    assert.deepEqual(source,before,'Response preparation must not persist a source migration');
    for(const [ability,expected]of [['',[]],[['dex','wis'],['dex','wis']],['unknown',['unknown']],[17,17]]){
        source.items[0].system.activities.save.save.ability=ability;
        assert.deepEqual((normalizeCharacterSource(source) as any).items[0].system.activities.save.save.ability,expected);
        if(ability==='unknown'||ability===17)assert.throws(()=>activityResponsePlan(source,source,{},'bearings','save'),/unavailable|response|resolved/i);
    }
    source.items[0].system.activities.save.type='check';
    source.items[0].system.activities.save.check={ability:'dex'};
    assert.equal((normalizeCharacterSource(source) as any).items[0].system.activities.save.check.ability,'dex','Check abilities remain scalar');
}
