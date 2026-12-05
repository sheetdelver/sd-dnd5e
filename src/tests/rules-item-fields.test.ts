import nativeLegacy from '../../docs/audits/evidence/2026-12-01-legacy-operations.json';
import {deterministicFormula606} from '../logic/preparation/deterministic-formula';
import assert from 'node:assert/strict';
import {prepareCharacterContext,evaluateCharacter} from '../rules/evaluate';
import {diceExtreme} from '../rules/shared/dice-expression';
import {findRoll,rollFormula} from '../rules/shared/rolls';

// Native6.1.2 EnchantmentData / ActiveEffect5e field types. These are private
// projections: source counters and unenchanted items must remain untouched.
const change=(key:string,value:unknown,type='override')=>({key,value,type});
const weapon:any={_id:'w',name:'Blade',type:'weapon',system:{type:{value:'simpleM'},properties:['mgc'],proficient:1,weight:{value:4,units:'lb'},price:{value:20,denomination:'gp'},uses:{max:'2',spent:0},activities:{hit:{type:'attack',attack:{type:{value:'melee',classification:'weapon'},bonus:'',flat:false}},save:{type:'save',save:{dc:{calculation:'str'}}}}},effects:[{_id:'e',type:'enchantment',transfer:true,system:{changes:[
    change('name','{} of Frost'),change('system.attunement','required'),change('system.weight.value',.5,'multiply'),change('system.price.denomination','pp'),
    change('system.uses.max','2','add'),change('activities[attack].attack.flat',true),change('activities[attack].attack.bonus','7'),
    change('activities[save].save.dc.calculation',''),change('activities[save].save.dc.formula','15'),
]}}]};
const actor:any={type:'character',system:{abilities:{str:{value:16}}},items:[{_id:'c',type:'class',system:{identifier:'fighter',levels:5}},weapon]};
const before=JSON.stringify(actor),{context}=prepareCharacterContext(actor,{}),item:any=context.owned.find(i=>i._id==='w');
assert.equal(item.name,'Blade of Frost');assert.equal(item.system.attunement,'required');assert.equal(item.system.weight.value,2);assert.equal(item.system.price.denomination,'pp');assert.equal(item.system.uses.max,'2 + 2');
const model=evaluateCharacter(actor,{proficiencyMode:'bonus'});
assert.equal(rollFormula(findRoll(model,'attack:w:hit')!),'1d20+7','A flat enchanted attack excludes ability/training');
assert.ok(model.groups.flatMap(g=>g.sections).flatMap(s=>s.cells).some(c=>c.label.includes('DC')&&c.value===15));
assert.deepEqual(model.calculation?.issues,[]);assert.equal(JSON.stringify(actor),before);
const spell=structuredClone(actor);
spell.system.abilities.int={value:18};spell.items[1].type='spell';spell.items[1].system.level=1;spell.items[1].system.ability='int';
spell.items[1].effects[0].system.changes.find((change:any)=>change.key==='activities[save].save.dc.formula').value='19';
const spellModel=evaluateCharacter(spell,{});
assert.ok(spellModel.groups.flatMap(g=>g.sections).flatMap(s=>s.cells).some(c=>c.label.includes('DC')&&c.value===19),'An explicitly empty spell DC calculation means fixed formula, not the missing-field default');
weapon.effects[0].system.changes.push(change('system.unknownNativeField','3'));
assert.ok(evaluateCharacter(actor,{}).calculation?.issues.some(issue=>issue.includes('unknownNativeField')),'Unknown field remains explicit');
console.log('Item enchantments: attunement, prices, weight, uses, flat attacks, save DCs and immutable source PASS');

// Native AttackData.attack.abilities is non-persisted. Enchantments seed it;
// final activity preparation also adds its ordinary weapon/spell abilities.
{
    const actor:any={type:'character',system:{abilities:{str:{value:12},int:{value:18}}},items:[
        {_id:'c',type:'class',system:{identifier:'fighter',levels:5}},
        {_id:'blade',type:'weapon',system:{type:{value:'simpleM'},proficient:1,activities:{hit:{type:'attack',attack:{type:{classification:'weapon',value:'melee'},abilities:['cha']}}}},effects:[
            {_id:'intelligence',type:'enchantment',transfer:true,system:{changes:[{key:'activities[attack].attack.abilities',type:'add',value:'int'}]}}
        ]}
    ]};
    const before=JSON.stringify(actor);
    assert.equal(rollFormula(findRoll(evaluateCharacter(actor,{proficiencyMode:'bonus'}),'attack:blade:hit')!),'1d20+7');
    actor.system.abilities.str.value=20;
    assert.equal(rollFormula(findRoll(evaluateCharacter(actor,{proficiencyMode:'bonus'}),'attack:blade:hit')!),'1d20+8','Native final defaults are added to the seeded set; the higher ability wins');
    actor.system.abilities.str.value=12;
    actor.items[1].effects[0].system.changes[0]={key:'system.ability',type:'override',value:'int'};
    assert.equal(rollFormula(findRoll(evaluateCharacter(actor,{proficiencyMode:'bonus'}),'attack:blade:hit')!),'1d20+7','Legacy non-spell ability enchantment maps to attack abilities');
    actor.items[1].effects=[];actor.system.abilities.cha={value:30};
    assert.equal(rollFormula(findRoll(evaluateCharacter(actor,{proficiencyMode:'bonus'}),'attack:blade:hit')!),'1d20+4','Persisted derived ability sets are not native prepared data');
    assert.ok(before.includes('cha'));
}
console.log('Native enchanted attack ability sets: seed/default composition, legacy alias and stale-source exclusion PASS');

{
    const item=structuredClone(weapon);
    item.system.description={value:'Weapon description'};
    item.system.activities.hit.description={value:'Attack instructions',chatFlavor:'Original note.'};
    item.effects[0].system.changes=[change('activities[attack].description.chatFlavor','{} On Hit: Use <em>Poison Save</em> activity.'),change('system.unidentified.name','Ordinary Blade')];
    const source:any={type:'character',system:{abilities:{str:{value:16}}},items:[item]};
    const before=structuredClone(source),prepared=prepareCharacterContext(source),model=evaluateCharacter(source);
    assert.deepEqual(prepared.context.itemIssues,{});
    const action=model.groups.flatMap(g=>g.sections).find(s=>s.itemId==='w'&&s.activityId==='hit')!;
    assert.match(action.description!,/Weapon description.*Attack instructions.*Original note\. On Hit: Use <em>Poison Save<\/em>/);
    assert.ok(!action.description!.includes('Ordinary Blade'),'Unidentified fields are not added to public activity descriptions');
    assert.deepEqual(source,before);
}

// Named field families actually used by the installed6.1.2 class catalog:
// Disciple of Life, Agonizing Blast, Signature Spells and Martial Arts.
{
    const actor:any={type:'character',system:{abilities:{wis:{value:18},cha:{value:16}}},items:[
        {_id:'c',type:'class',system:{identifier:'cleric',levels:5}},
        {_id:'spell',type:'spell',system:{level:1,ability:'wis',range:{value:'60',units:'ft'},activities:{heal:{type:'heal',healing:{number:1,denomination:8,bonus:'@mod',scaling:{mode:'whole',number:1}}}}},effects:[
            {_id:'e',type:'enchantment',transfer:true,system:{changes:[
                change('activities[heal].healing.bonus','2 + @item.level','add'),change('system.damage.bonus','@abilities.cha.mod','add'),change('system.prepared',2),change('system.range.value','30','add')
            ]}}
        ]},
        {_id:'weapon',type:'weapon',system:{type:{value:'simpleM'},damage:{base:{number:1,denomination:4}},activities:{}},effects:[
            {_id:'e',type:'enchantment',transfer:true,system:{changes:[change('system.damage.base.custom.enabled',true),change('system.damage.base.custom.formula','1d6 + @mod'),change('system.proficient',1)]}}
        ]}
    ]};
    const before=JSON.stringify(actor),{context}=prepareCharacterContext(actor,{}),spell:any=context.owned[1],weapon:any=context.owned[2];
    assert.equal(spell.system.activities.heal.healing.bonus,'@mod + 2 + @item.level');
    assert.equal(spell.system.damage.bonus,'@abilities.cha.mod');assert.equal(spell.system.prepared,2);assert.equal(spell.system.range.value,'60 + 30');
    assert.equal(weapon.system.proficient,1);assert.equal(weapon.system.damage.base.custom.enabled,true);assert.equal(weapon.system.damage.base.custom.formula,'1d6 + @mod');
    const model=evaluateCharacter(actor,{}),healing=model.groups.flatMap(g=>g.sections).flatMap(s=>s.cells).find(c=>c.formulaRoll?.key==='activity:spell:heal:damage-0');
    assert.equal(diceExtreme(healing?.formulaRoll?.formula ?? '', true),18,'1d8 + WIS4 + Disciple3 + item bonus3 reaches the shared healing roll');
    assert.equal(JSON.stringify(actor),before);
}
console.log('Class enchantment field families: healing, item damage, preparation, range and weapon custom damage PASS');

// Native6.1.2 EnchantmentData._applyLegacy: legacy aliases still appear on
// imported items. Added damage is copied per activity; type changes follow priority.
{
    const actor:any={type:'character',system:{abilities:{str:{value:16},wis:{value:18}}},items:[
        {_id:'class',type:'class',system:{identifier:'cleric',levels:5}},
        {_id:'legacy',type:'weapon',name:'Legacy blade',system:{type:{value:'simpleM'},damage:{base:{number:1,denomination:8,types:['slashing']}},activities:{
            attack:{type:'attack',attack:{type:{value:'melee',classification:'weapon'}},damage:{includeBase:true,parts:[]}},
            save:{type:'save',save:{dc:{calculation:'str'}},damage:{parts:[{number:1,denomination:4,types:['cold']}]}},
            heal:{type:'heal',healing:{number:1,denomination:8,bonus:'2'}},
            custom:{type:'heal',healing:{custom:{enabled:true,formula:'1d6'}}},
        }},effects:[{_id:'old',type:'enchantment',transfer:true,system:{changes:[
            change('system.attack.bonus','9'),change('system.attack.flat',true),
            change('system.save.dc','17'),change('system.save.scaling','flat'),
            {...change('system.damage.parts',JSON.stringify([['1d6','fire'],['9d10','poison']]),'add'),priority:30},
            {...change('system.damage.types','radiant'),priority:40},change('system.damageBonus','1','add'),
        ]}}]},
    ]};
    const before=JSON.stringify(actor),prepared=prepareCharacterContext(actor,{}),item:any=prepared.context.owned[1];
    assert.deepEqual(prepared.context.itemIssues??{},{});
    assert.equal(item.system.activities.attack.damage.parts.length,1,'Legacy tuple alias uses only its first row');
    assert.equal(item.system.activities.save.damage.parts.length,2);
    assert.deepEqual(item.system.damage.base.types,['radiant']);
    assert.deepEqual(item.system.activities.save.damage.parts.map((p:any)=>p.types),[['radiant'],['radiant']]);
    assert.equal(item.system.activities.attack.damage.parts[0].locked,true);
    assert.equal(item.system.activities.heal.healing.bonus,'2 + 1d6');
    assert.equal(item.system.activities.custom.healing.custom.formula,'1d6 + 1d6');
    const model=evaluateCharacter(actor,{proficiencyMode:'bonus'});
    assert.equal(rollFormula(findRoll(model,'attack:legacy:attack')!),'1d20+9');
    assert.ok(model.groups.flatMap(g=>g.sections).flatMap(s=>s.cells).some(c=>c.label.includes('DC')&&c.value===17));
    assert.ok(model.groups.flatMap(g=>g.sections).flatMap(s=>s.cells).some(c=>c.formulaRoll?.key==='activity:legacy:attack:damage-1'&&c.formulaRoll.formula.includes('1d6')));
    assert.equal(JSON.stringify(actor),before,'Projection never migrates the stored enchantment');
    const changes=actor.items[1].effects[0].system.changes;
    changes.find((c:any)=>c.key==='system.damage.parts').value={number:2,denomination:6,types:['fire']};
    changes.find((c:any)=>c.key==='system.damage.parts').type='override';
    assert.equal((prepareCharacterContext(actor,{}).context.owned[1].system as any).activities.save.damage.parts.length,1,'Array override replaces prior additional damage');
    changes.find((c:any)=>c.key==='system.damage.parts').value='{broken';
    assert.ok(prepareCharacterContext(actor,{}).context.itemIssues?.legacy?.some(issue=>issue.includes('malformed')));
    actor.items[1].effects[0].disabled=true;
    assert.equal((prepareCharacterContext(actor,{}).context.owned[1].system as any).activities.attack.damage.parts.length,0,'Disabled legacy enchantments do not contribute');
}
console.log('Legacy enchantment aliases: attack/save, damage append/override/types, healing and immutable source PASS');

// DamageData enchantments target exact existing damage parts, with shared
// field semantics; they must not turn the parts array into an object.
{
 const actor:any={type:'character',system:{abilities:{str:{value:16}}},items:[
  {_id:'c',type:'class',system:{identifier:'fighter',levels:5}},
  {_id:'blade',name:'Blade',type:'weapon',system:{type:{value:'simpleM'},damage:{base:{number:1,denomination:8,types:['slashing']}},activities:{
   hit:{type:'attack',attack:{type:{classification:'weapon',value:'melee'}},damage:{parts:[{number:1,denomination:6,types:['fire']}]}},
   mend:{type:'heal',healing:{number:1,denomination:4,bonus:'2'}}}},effects:[{_id:'gift',type:'enchantment',transfer:true,system:{changes:[
    change('activities[attack].damage.parts.0.number',1.6,'add'),
    change('activities[attack].damage.parts.0.bonus','3','add'),
    change('activities[attack].damage.parts.0.modifiers','min2','add'),
    change('activities[attack].damage.parts.0.types','cold','add'),
    change('activities[attack].damage.parts.0.types','fire','subtract'),
    change('activities[attack].damage.parts.0.scaling.mode','whole'),
    change('activities[attack].damage.parts.0.scaling.number',2),
    change('activities[heal].healing.denomination',8),
    change('system.damage.base.modifiers','min2','add'),
   ]}}]}
 ]};
 const before=JSON.stringify(actor),p=prepareCharacterContext(actor,{}),item:any=p.context.owned[1];
 assert.equal(item.system.activities.hit.damage.parts[0].number,3,'Native NumberField rounds the resulting count');
 assert.ok(Array.isArray(item.system.activities.hit.damage.parts));
 assert.deepEqual(item.system.activities.hit.damage.parts[0].types,['cold']);
 assert.equal(item.system.activities.hit.damage.parts[0].scaling.number,2);
 assert.equal(item.system.activities.mend.healing.denomination,8);
 assert.deepEqual(item.system.damage.base.modifiers,['min2']);
 assert.deepEqual(p.context.itemIssues?.blade??[],[]);
 const damage=evaluateCharacter(actor,{}).groups.flatMap(g=>g.sections).flatMap(s=>s.cells).find(c=>c.formulaRoll?.key==='activity:blade:hit:damage-1');
 assert.equal(diceExtreme(damage?.formulaRoll?.formula??'',true),21,'Enchanted 3d6min2 +3 reaches the shared roll');
 assert.equal(JSON.stringify(actor),before);
 actor.items[1].effects[0].system.changes.push(change('activities[attack].damage.parts.9.number',1));
 assert.ok(prepareCharacterContext(actor,{}).context.itemIssues?.blade?.some(issue=>issue.includes('existing damage part')));
}
console.log('Enchanted damage fields: indexed parts, native cleaning, modifiers/types, healing and source preservation PASS');
{
 const actor:any={type:'character',system:{},items:[{_id:'empty',type:'weapon',system:{},effects:[{_id:'e',type:'enchantment',transfer:true,system:{changes:[
  change('system.damage.base.number',2,'add'),change('system.damage.base.denomination',6),
  change('system.damage.base.types',['fire'],'override'),change('system.damage.base.types',['fire','cold'],'upgrade'),
  change('system.damage.base.types',['poison'],'downgrade'),change('system.damage.base.types',['cold'],'downgrade'),
 ].map((entry,index)=>({...entry,priority:20+index}))}}]}]};
 const p:any=prepareCharacterContext(actor,{}).context.owned[0].system;
 assert.equal(p.damage.base.number,2,'Schema-default nullable count permits arithmetic');
 assert.equal(p.damage.base.denomination,6);assert.deepEqual(p.damage.base.types,['cold']);
 actor.items[0].effects[0].system.changes=[change('system.damage.base.number',-2,'upgrade')];
 assert.equal((prepareCharacterContext(actor,{}).context.owned[0].system as any).damage.base.number,0,'D&D overrides the empty count before NumberField clamps it');
}

// Native StringField operations apply across item names, descriptions and unit
// labels. Interpolation reads the phase-entry item, not a preceding rename.
{
    const source:any=structuredClone(actor),item=source.items.find((item:any)=>item._id==='w');
    item.name='Old Blade';item.system.description={value:'Old instructions. Keep these.'};
    item.system.quantity=2;
    item.effects[0].system.changes=[
        change('name','Old ','subtract'),
        change('system.description.value','Old instructions. ','subtract'),
        change('system.description.value',' Count: @{item.quantity}; owner item: @{item.name}.','add'),
        change('system.weight.units','kilograms','upgrade'),
        change('system.activities.hit.description.chatFlavor','{} @UUID[Item.reference] @{item.quantity}','override'),
    ];
    const original=structuredClone(source),prepared=prepareCharacterContext(source),result:any=prepared.context.owned.find(item=>item._id==='w');
    assert.deepEqual(prepared.context.itemIssues,{});
    assert.equal(result.name,'Blade');
    assert.equal(result.system.description.value,'Keep these. Count: 2; owner item: Old Blade.');
    assert.equal(result.system.weight.units,'lb','String upgrade is a native no-op');
    assert.equal(result.system.activities.hit.description.chatFlavor,'@UUID[Item.reference] 2');
    assert.deepEqual(source,original);
    item.effects[0].system.changes=[change('name','@{target.name}')];
    assert.ok(prepareCharacterContext(source).context.itemIssues?.w?.length,'Unavailable explicit interpolation does not become a literal item name');
}

{
    const {itemStringChange}=await import('../rules/effects/item-strings');
    const source:any={name:'@{item.name}',system:{quantity:2}},context=prepareCharacterContext(actor).context;
    assert.equal(itemStringChange(context,source,'Blade','override','@{item.name}'),null,'Recursive explicit placeholders stay unresolved after the native recursion bound');
    assert.equal(itemStringChange(context,source,'Blade','override','@{constructor.name}'),null);
    assert.equal(itemStringChange(context,source,'Blade','add','@{item.quantity}'.repeat(300)),null,'Interpolation work is bounded');
    assert.equal(itemStringChange(context,source,'Blade','override','@flavor'), '@flavor','Unresolved unbraced text is retained natively');
}
console.log('Enchanted text fields: native operations, phase-entry interpolation, links and bounded unknowns PASS');

// Legacy array operations retain native identity semantics; healing is a formula.
for(const row of nativeLegacy.rows){
 const actor:any={type:'character',system:{abilities:{str:{value:16}}},items:[
  {_id:'class',type:'class',system:{identifier:'fighter',levels:5}},
  {_id:'legacy',type:'weapon',system:{type:{value:'simpleM'},activities:{
   attack:{type:'attack',damage:{includeBase:false,parts:[{custom:{enabled:true,formula:'3'}}]}},
   heal:{type:'heal',healing:{bonus:'2',custom:{enabled:false}}},
  }},effects:[{_id:'old',type:'enchantment',system:{changes:[change('system.damage.parts',{custom:{enabled:true,formula:'3'}},row.operation)]}}]},
 ]};
 const before=structuredClone(actor),prepared=prepareCharacterContext(actor,{}),item:any=prepared.context.owned[1];
 assert.deepEqual(prepared.context.itemIssues??{},{},row.operation);
 assert.equal(item.system.activities.attack.damage.parts.length,row.parts,row.operation);
 assert.equal(deterministicFormula606(item.system.activities.heal.healing.bonus,{}),deterministicFormula606(row.healing,{}),row.operation);
 assert.deepEqual(actor,before);
}
console.log('Legacy damage operations: native array identity/no-ops and healing formula composition PASS');

// Item enchantments use the same D&D Set wrapper, including JSON lists. A
// literal subtract operand is not interpreted as the signed-add shorthand.
for(const [type,value,expected] of [['add','["-mgc","fin"]',['fin']],['subtract','-mgc',['mgc']]] as const){
 const source=structuredClone(actor);source.items[1].effects[0].system.changes=[change('system.properties',value,type)];
 const before=JSON.stringify(source),prepared=prepareCharacterContext(source,{});
 assert.deepEqual((prepared.context.owned.find(i=>i._id==='w')!.system as any).properties,expected);
 assert.equal(JSON.stringify(source),before);
}
