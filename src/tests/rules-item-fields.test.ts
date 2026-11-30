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
