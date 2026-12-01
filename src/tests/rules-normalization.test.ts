import scaleMigrationNative from '../../docs/audits/evidence/2026-12-01-scale-migration.json';
import {resolveScales} from '../rules/shared/progression';
import activityLevelNative from '../../docs/audits/evidence/2026-12-01-activity-class-level.json';
import {activityRelevantLevel} from '../rules/activities/relevant-level';
import {activityUnavailable} from '../rules/activities/availability';
import assert from 'node:assert/strict';
import {findRoll, rollFormula} from '../rules/shared/rolls';
import { evaluateCharacter } from '../rules/evaluate';
import {normalizeCharacterSource} from '../rules/shared/normalize';
import {activityResponsePlan} from '../rules/activities/response-plan';
import {prepareCharacterContext} from '../rules/evaluate';
import {evaluateCasting} from '../rules/shared/casting';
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
    source.system.skills={inv:{value:0}};
    source.items[0].system.activities.save.check={ability:'dex',associated:'inv'};
    assert.equal((normalizeCharacterSource(source) as any).items[0].system.activities.save.check.ability,'dex','Check abilities remain scalar');
    assert.deepEqual((normalizeCharacterSource(source) as any).items[0].system.activities.save.check.associated,['inv']);
    assert.equal(rollFormula(activityResponsePlan(source,source,{rulesVersion:'modern',proficiencyMode:'bonus'},'bearings','save').rolls[0]),'1d20+2','A scalar associated skill still uses the explicit check ability');
}

// SpellData's5.1 preparation /5.3 sourceClass migrations still apply to current
// pack data. All consumers must see one canonical source, not separate fallbacks.
{
 const source:any={_id:'hero',type:'character',system:{abilities:{int:{value:18},cha:{value:12}},attributes:{spellcasting:'cha'}},items:[
  {_id:'wizard',name:'Wizard',type:'class',system:{identifier:'wizard',levels:5,spellcasting:{progression:'full',ability:'int',preparation:{formula:'4'}}}},
  {_id:'spell',name:'Prepared spell',type:'spell',system:{level:1,sourceClass:'wizard',preparation:{mode:'prepared',prepared:true},activities:{save:{type:'save',save:{ability:'dex',dc:{calculation:'spellcasting'}}}}}},
 ]};
 const before=structuredClone(source),normalized=normalizeCharacterSource(source) as any;
 assert.equal(normalized.items[1].system.method,'spell');assert.equal(normalized.items[1].system.prepared,1);
 assert.equal(normalized.items[1].system.sourceItem,'class:wizard');
 assert.ok(!('preparation' in normalized.items[1].system));assert.ok(!('sourceClass' in normalized.items[1].system));
 const prepared=prepareCharacterContext(source,{rulesVersion:'modern',proficiencyMode:'bonus'}),casting=evaluateCasting(prepared.context);
 assert.equal(casting.activityAbilities.get(prepared.context.owned[1]),'int');
 assert.equal(casting.sections.find(s=>s.ruleId==='character/casting-class')!.cells.find(c=>c.id==='preparedCount')!.value,1);
 assert.equal(activityResponsePlan(source,source,{rulesVersion:'modern',proficiencyMode:'bonus'},'spell','save').dc,15);
 assert.deepEqual(source,before);
 for(const [mode,method,count]of [['always','spell',2],['pact','pact',1],['innate','innate',1]]){
  source.items[1].system.preparation.mode=mode;
  const data=(normalizeCharacterSource(source) as any).items[1].system;
  assert.equal(data.method,method);assert.equal(data.prepared,count);
 }
 source.items[1].system.method='atwill';source.items[1].system.prepared=0;
 const current=(normalizeCharacterSource(source) as any).items[1].system;
 assert.equal(current.method,'atwill');assert.equal(current.prepared,0,'Explicit current preparation fields win over legacy fields');
}

{
 const source:any={type:'character',system:{},items:[
  {_id:'fighter',type:'class',system:{identifier:'fighter',levels:10}},
  {_id:'druid',type:'class',system:{identifier:'druid',levels:2}},
  {_id:'shape',type:'feat',name:'Wild Shape',system:{activities:{shape:{type:'transform',transform:{identifier:'druid'},profiles:[
   {_id:'low',name:'Low-level beast',cr:'0.25',level:{max:3}},
   {_id:'high',name:'Higher-level beast',cr:'0.5',level:{min:4}}
  ]}}}}
 ]};
 const before=structuredClone(source),model=evaluateCharacter(source),cells=model.groups.find(g=>g.id==='activities')!.sections.find(s=>s.itemId==='shape')!.cells;
 assert.ok(cells.some(c=>c.id==='creature-profile-0'&&c.label==='Low-level beast'));
 assert.ok(!cells.some(c=>c.id==='creature-profile-1'),'Multiclass total must not unlock higher Druid profiles');
 const normalized:any=normalizeCharacterSource(source),activity=normalized.items[2].system.activities.shape;
 assert.equal(activity.visibility.identifier,'druid');assert.ok(!('identifier' in activity.transform));
 assert.deepEqual(source,before);
 for(const type of ['summon','enchant','transform']){
  const candidate={type:'character',items:[{type:'feat',system:{activities:{one:{type,[type]:{identifier:'druid'},visibility:{identifier:'fighter',requireMagic:true}}}}}]};
  const normalized:any=normalizeCharacterSource(candidate),data=normalized.items[0].system.activities.one;
  assert.equal(data.visibility.identifier,'druid','Native truthy legacy selector overwrites its migrated destination');
  assert.equal(data.visibility.requireMagic,true);assert.ok(!('identifier'in data[type]));
 }
}
console.log('Legacy activity selectors: native migration and multiclass creature profile limits PASS');

// Native level precedence, shared by all profile consumers; unknown data is not zero.
{
 const source:any={type:'character',system:{},items:[
  {_id:'fighter',type:'class',system:{identifier:'fighter',levels:10}},
  {_id:'druid',type:'class',system:{identifier:'druid',levels:2}}
 ]};
 const context=prepareCharacterContext(source).context;
 for(const row of activityLevelNative.levels){
  const item:any={type:row.type,system:{level:row.base},flags:{dnd5e:row.id==='upcast'?{scaling:3}:{}}};
  assert.equal(activityRelevantLevel(context,item,{visibility:{identifier:row.selector}}).level,row.level,row.id);
 }
 for(const [type,rows]of Object.entries(activityLevelNative.migrations))for(const row of rows){
  const normalized:any=normalizeCharacterSource({items:[{type:'feat',system:{activities:{one:{type,...structuredClone(row.input)}}}}]});
  assert.deepEqual(normalized.items[0].system.activities.one,{type,...row.output});
 }
 const gated:any={type:'feat',system:{activities:{one:{type:'utility',visibility:{identifier:'druid',level:{min:3}},roll:{formula:'1'}}}}};
 assert.match(activityUnavailable(context,gated,'one')!,/unavailable at/);
 gated.system.activities.one.visibility.level={max:0};gated.system.activities.one.visibility.identifier='wizard';
 assert.equal(activityUnavailable(context,gated,'one'),undefined,'Absent wizard permits a level-zero upper bound');
 for(const modify of [
  (a:any)=>a.items.push(structuredClone(a.items[1])),
  (a:any)=>a.items[1].system.levels='unreadable',
  (a:any)=>a.items[1].system.identified=false,
  (a:any)=>delete a.items,
 ]){
  const invalid=structuredClone(source);modify(invalid);
  const result=activityRelevantLevel(prepareCharacterContext(invalid).context,{type:'feat',system:{}},{visibility:{identifier:'druid'}});
  assert.equal(result.level,null);assert.ok(result.reason);
 }
 for(const identifier of [[],{},12,'__proto__'])assert.ok(activityRelevantLevel(context,{type:'feat',system:{}},{visibility:{identifier}}).reason);
}

// Native ScaleValueTypeDice migrates legacy n/die before progression inheritance.
{
 const source:any={type:'character',system:{},items:[
  {_id:'rogue',type:'class',system:{identifier:'rogue',levels:5,advancement:[
   {_id:'sneak',type:'ScaleValue',configuration:{identifier:'sneak-attack',type:'dice',scale:{1:{n:1,die:6},3:{n:2},5:{n:3}}}},
   {_id:'uses',type:'ScaleValue',configuration:{identifier:'uses',type:'numeric',scale:{1:{value:2}}}}
  ]}},
  {_id:'feature',type:'feat',name:'Sneak Attack',system:{activities:{damage:{type:'damage',damage:{parts:[{custom:{enabled:true,formula:'@scale.rogue.sneak-attack'},types:['piercing']}]}}}}}
 ]};
 const before=structuredClone(source),context=prepareCharacterContext(source).context;
 assert.equal(context.expressions['scale.rogue.sneak-attack'],'3d6');
 assert.equal(context.bindings['scale.rogue.sneak-attack.number'],3);
 const activity=evaluateCharacter(source).groups.flatMap(g=>g.sections).find(s=>s.itemId==='feature'&&s.activityId==='damage')!;
 assert.ok(activity.cells.some(c=>c.formulaRoll?.formula.includes('3d6')),'Migrated class dice reach the action formula');
 assert.deepEqual(source,before);
}

for(const row of scaleMigrationNative.cases){
 const original={type:'class',system:{advancement:[{type:'ScaleValue',configuration:structuredClone(row.input)}]}};
 const normalized:any=normalizeCharacterSource({items:[original]});
 assert.deepEqual(normalized.items[0].system.advancement[0].configuration,row.output);
 for(const expected of row.formulas)assert.equal(resolveScales(normalized.items[0],expected.level,true)[0].expression,expected.formula);
 assert.deepEqual(original.system.advancement[0].configuration,row.input);
}
console.log('Legacy scale migrations: inherited dice, alias precedence, numeric type and shared action formulas PASS');
