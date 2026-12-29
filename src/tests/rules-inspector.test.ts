import spellNative from '../../docs/audits/evidence/2026-12-01-spell-details.json';
import {spellDetailCells} from '../rules/spells/details';
import {itemSchemaField} from '../rules/effects/item-activity';
import contextPreparation from '../../docs/audits/evidence/2026-12-01-context-preparation.json';
import assert from 'node:assert/strict';
import { evaluateCharacter } from '../rules/evaluate';
import { sheetHealthPresentation } from '../rules/shared/presentation';

const effect = (id: string, name: string) => ({_id:id, name, disabled:false, transfer:false, system:{changes:[{key:'system.abilities.str.value', type:'add', value:'1', phase:'initial'}]}});
const item = (id: string, identified = true) => ({_id:id, name:'Matching name', type:'weapon', system:{identified, quantity:1, description:{value:'Known description'}, activities:{attack:{type:'attack', attack:{type:{value:'melee',classification:'weapon'}}}}}, effects:[effect('effect', id+' effect')]});
const actor = {_id:'character',name:'Inspector',type:'character',system:{abilities:{str:{value:16}},attributes:{hp:{value:5}}},items:[item('first'),item('second'),item('hidden',false)],effects:[effect('actor-effect','Character effect')]};
const original=structuredClone(actor), model=evaluateCharacter(actor);
const inventory=model.groups.find(group=>group.id==='inventory')!.sections;
const first=inventory.find(section=>section.itemId==='first')!, second=inventory.find(section=>section.itemId==='second')!;
assert.deepEqual(first.effects?.map(section=>section.title),['first effect'],'Exact identity, not matching item names, links effects');
assert.deepEqual(second.effects?.map(section=>section.title),['second effect']);
assert.equal(first.effects![0].cells.find(cell=>cell.id==='eligibility')?.value,'Excluded','Non-transferred effects remain excluded, not relabeled active');
assert.ok(first.effects![0].cells.some(cell=>cell.id.startsWith('change-')),'Inspector retains effect changes');
assert.ok(first.cells.some(cell=>cell.edit),'Existing edit descriptors survive');
assert.ok(first.related?.some(section=>section.cells.some(cell=>cell.roll)),'Existing action descriptors survive');
const hidden=inventory.find(section=>section.ruleId==='items/unidentified')!;
assert.equal(hidden.itemId,undefined); assert.equal(hidden.effects,undefined); assert.equal(hidden.related,undefined); assert.equal(hidden.description,undefined);
assert.ok(!JSON.stringify(model).includes('hidden effect'),'Hidden effect content must not leak into any inspector');
assert.ok(!first.effects?.some(section=>section.title==='Character effect'),'Actor effects are not assigned to unrelated items');
assert.deepEqual(actor,original);
assert.doesNotThrow(()=>JSON.stringify(model),'Related effects cannot form cycles');
console.log('Inspector projection: exact item effects, source eligibility, controls, hidden content and immutable source PASS');

assert.equal(sheetHealthPresentation(model.groups).deathSaves,undefined,'Healthy characters have no death-save panel');
for (const hp of [0, null, undefined]) {
    const source = structuredClone(actor);
    Object.assign(source.system.attributes.hp,{value:hp,temp:10});
    const projected = evaluateCharacter(source), health = sheetHealthPresentation(projected.groups);
    assert.equal(!!health.deathSaves,hp===0||hp===null,'Native nullable HP prepares as zero; missing HP stays unknown and temporary HP does not replace current HP');
    if(health.deathSaves) assert.deepEqual(health.deathSaves.cells.map(cell=>cell.id),['death','success','failure']);
    assert.equal(health.concentration?.cells[0]?.id,'concentration','Concentration remains available separately');
}
console.log('Contextual health: positive/zero/unknown HP, temporary HP and separate concentration PASS');

// Contextual rows share named actions rather than losing variant identity.
const { listActionCells } = await import('../rules/shared/presentation');
const { actionContextCells } = await import('../rules/shared/action-context');
const shortcuts=listActionCells(first);
assert.ok(shortcuts[0].label.startsWith('Attack · '));
assert.strictEqual(shortcuts[0].cell,first.related![0].cells.find(cell=>cell.roll));
const spell={type:'spell',system:{activation:{type:'bonus'},range:{value:60,units:'ft'},target:{affects:{count:'3',type:'creature'}},duration:{value:'@mod',units:'minute'}}};
assert.equal(actionContextCells(spell,{range:{override:false,value:10,units:'ft'}}).find(cell=>cell.id==='range')?.value,'60 ft');
assert.equal(actionContextCells(spell,{range:{override:true,value:10,units:'ft'}}).find(cell=>cell.id==='range')?.value,'10 ft');
assert.equal(actionContextCells(spell).find(cell=>cell.id==='duration')?.state,'pending','Unresolved formulas are not advertised as computed');
const scaledContext:any={type:'character',system:{abilities:{wis:{value:16}},attributes:{spellcasting:'wis'}},items:[
    {_id:'c',type:'class',system:{identifier:'cleric',levels:5}},
    {_id:'cantrip',type:'spell',system:{level:0,ability:'wis',range:{value:'15 * pow(2, @scaling.increase)',units:'ft'},target:{affects:{count:'@attributes.spell.mod',type:'object'}},activities:{heal:{type:'heal',healing:{bonus:'1'}}}}},
]};
const scaledModel=evaluateCharacter(scaledContext);
const scaledSection=scaledModel.groups.flatMap(g=>g.sections).find(s=>s.itemId==='cantrip'&&s.activityId==='heal')!;
assert.equal(scaledSection.cells.find(c=>c.id==='range')?.value,'30 ft');
assert.equal(scaledSection.cells.find(c=>c.id==='target')?.value,'3 object');
assert.equal(actionContextCells({type:'spell',system:{level:1,range:{value:'15 * pow(2, @missing)',units:'ft'}}}).find(c=>c.id==='range')?.state,'pending');
scaledContext.effects=[{system:{changes:[{key:'system.abilities.wis.mod',type:'override',value:8,phase:'final'}]}}];
const lateTarget=()=>evaluateCharacter(scaledContext).groups.flatMap(g=>g.sections).find(s=>s.itemId==='cantrip'&&s.activityId==='heal')!.cells.find(c=>c.id==='target')?.value;
assert.equal(lateTarget(),'3 object','Prepared spell modifier is not recomputed from final ability inputs');
scaledContext.effects[0].system.changes.push({key:'system.attributes.spell.mod',type:'override',value:4,phase:'final'});
assert.equal(lateTarget(),'4 object','An explicit final spell modifier reaches fresh context');
const enchanted=structuredClone(actor); Object.assign(enchanted.items[0].effects[0],{type:'enchantment'});
const shown=evaluateCharacter(enchanted).groups.find(group=>group.id==='effects')!.sections.find(section=>section.itemId==='first')!;
assert.ok(shown.list?.cells.includes('scope'));assert.ok(!shown.list?.cells.includes('eligibility'));
assert.ok(shown.cells.some(cell=>cell.id==='eligibility'),'Full character eligibility remains inspectable');
console.log('Contextual rows: named descriptors, inherited/overridden context, and enchantment scope PASS');

const annotatedActor:any={type:'character',system:{abilities:{str:{value:16}}},items:[
 {_id:'weather',name:'Control Weather',type:'spell',system:{level:8,activities:{time:{type:'utility',roll:{formula:'10 * 1d4[minutes]'}}}}},
 {_id:'blade',name:'Life Stealing Sword',type:'weapon',system:{type:{value:'martialM'},damage:{base:{number:1,denomination:8}},activities:{attack:{type:'attack',damage:{includeBase:true,critical:{bonus:'15[necrotic]'}}}}}},
]};
const annotatedSource=structuredClone(annotatedActor);
const annotatedModel=evaluateCharacter(annotatedActor,{criticalMultiplyNumeric:false,powerfulCritical:false});
const annotatedCells=annotatedModel.groups.flatMap(g=>g.sections).flatMap(s=>s.cells);
const timeRoll=annotatedCells.find(c=>c.formulaRoll?.key==='activity:weather:time:roll')!.formulaRoll!;
assert.equal(timeRoll.formula,'10 * 1d4');assert.match(timeRoll.label,/minutes/);
const swordRoll=annotatedCells.find(c=>c.formulaRoll?.key==='activity:blade:attack:damage-0')!.formulaRoll!;
assert.equal(swordRoll.formula,'1d8+(3)');assert.equal(swordRoll.critical,'2d8+3+(15)');
assert.match(swordRoll.label,/Formula labels: necrotic/,'Annotation remains metadata, not a claim that all sword damage is necrotic');
assert.deepEqual(annotatedActor,annotatedSource);
console.log('Annotated native activities: displayed units, executable critical bonus, preserved source PASS');

{
    const source={type:'spell',system:{level:1,range:{value:'@missing',units:'self'},duration:{value:'99',units:'perm'},target:{affects:{count:'@missing',type:'self'},template:{size:'@missing'}}}};
    const saved=structuredClone(source),cells=actionContextCells(source);
    assert.equal(cells.find(c=>c.id==='range')?.value,'Self','Non-scalar ranges discard unused numeric inputs');
    assert.equal(cells.find(c=>c.id==='duration')?.value,'Permanent');
    assert.equal(cells.find(c=>c.id==='target')?.value,'Self','Self and absent templates do not evaluate unused counts');
    for(const value of ['unknown(2)','1d4','1/0']){
        const invalid=structuredClone(source);invalid.system.range={value,units:'ft'};
        const range=actionContextCells(invalid).find(c=>c.id==='range')!;
        assert.equal(range.state,'pending',value);assert.equal(range.value,null,value);
    }
    for(const units of contextPreparation.scalar.range){
        const input={type:'spell',system:{range:{units,value:'@missing'}}};
        assert.equal(actionContextCells(input).find(c=>c.id==='range')?.state,'pending',units);
    }
    for(const units of contextPreparation.scalar.duration){
        const input={type:'spell',system:{duration:{units,value:'@missing'}}};
        assert.equal(actionContextCells(input).find(c=>c.id==='duration')?.state,'pending',units);
    }
    const counted=structuredClone(source);counted.system.range={value:'15 * 2',units:'ft'};counted.system.duration={value:'2 + 1',units:'round'};
    assert.equal(actionContextCells(counted).find(c=>c.id==='range')?.value,'30 ft');
    assert.equal(actionContextCells(counted).find(c=>c.id==='duration')?.value,'3 round');
    assert.deepEqual(source,saved);
}
console.log('Context formula qualification: non-scalar values ignored, valid counts computed, invalid/random formulas pending PASS');

{
    const source:any={_id:'hero',type:'character',system:{},items:[{_id:'spell',type:'spell',name:'Material spell',system:{
        level:1,school:'abj',properties:['vocal','somatic','material','ritual'],materials:{value:'A pearl',cost:100,supply:2,consumed:false},
        activities:{use:{type:'utility'}}},effects:[{_id:'alter',type:'enchantment',transfer:true,system:{changes:[
            {key:'system.level',type:'override',value:3},
            {key:'system.school',type:'override',value:'div'},
            {key:'system.materials.value',type:'override',value:'A diamond'},
            {key:'system.materials.cost',type:'multiply',value:3},
            {key:'system.materials.supply',type:'add',value:0.5},
            {key:'system.materials.consumed',type:'override',value:true}
        ]}}]}]};
    const before=structuredClone(source),spell=()=>evaluateCharacter(source).groups.find(g=>g.id==='spells')!.sections[0];
    const section=spell(),cell=(id:string)=>section.cells.find(c=>c.id===id);
    assert.equal(cell('components')?.value,'Verbal, Somatic, Material');
    assert.equal(cell('ritual')?.value,true);
    assert.equal(cell('materials')?.value,'A diamond');
    assert.equal(cell('materialCost')?.value,300);
    assert.equal(cell('materialSupply')?.value,2.5);
    assert.equal(cell('materialConsumed')?.value,true);
    assert.equal(cell('school')?.value,'div');assert.equal(cell('school')?.displayValue,'Divination');
    assert.equal(cell('level')?.value,3);assert.equal(section.list?.group,'Level 3');
    assert.deepEqual(source,before,'Prepared metadata does not rewrite persisted spell source');
    source.items[0].effects=[];source.items[0].system.properties=['vocal'];
    assert.ok(!spell().cells.some(c=>c.id==='materials'),'Stale materials are hidden without the material property');
    source.items[0].system.properties=[];
    assert.equal(spell().cells.find(c=>c.id==='components')?.value,'None');
    source.items[0].system.properties=['material'];source.items[0].system.materials.cost=-1;
    assert.equal(spell().cells.find(c=>c.id==='materialCost')?.state,'pending','Malformed cost must not appear usable');
    source.items[0].system.properties={material:true};
    assert.equal(spell().cells.find(c=>c.id==='components')?.state,'pending','Malformed component sets are not no-components spells');
}
console.log('Spell inspection: components, material requirements, enchantment projection and source preservation PASS');

for(const row of spellNative.cases){
    const cells=spellDetailCells({type:'spell',system:{properties:row.properties,materials:{value:'A pearl',cost:100,supply:2,consumed:false}}});
    assert.equal(cells.find(c=>c.id==='materials')?.value??null,row.materials,row.id);
    assert.equal(cells.find(c=>c.id==='concentrationRequired')?.value,row.concentration,row.id);
    const keys={vocal:'Verbal',somatic:'Somatic',material:'Material'};
    const expected=row.vsm.split(', ').filter(Boolean).map(key=>({'DND5E.ComponentVerbalAbbr':keys.vocal,'DND5E.ComponentSomaticAbbr':keys.somatic,'DND5E.ComponentMaterialAbbr':keys.material} as Record<string,string>)[key]).join(', ')||'None';
    assert.equal(cells.find(c=>c.id==='components')?.value,expected,row.id);
}
for(const key of ['level','school','materials.value','materials.cost','materials.supply','materials.consumed']){
    const field=itemSchemaField({type:'spell'},`system.${key}`)!;
    const native=spellNative.schema[key as keyof typeof spellNative.schema] as {kind:string;options:{min?:number;integer?:boolean}};
    assert.equal(field.kind,native.kind,key);
    if(field.kind==='number')assert.deepEqual(field.numeric,{min:native.options.min,integer:native.options.integer??false},key);
    assert.equal(itemSchemaField({type:'weapon'},`system.${key}`),undefined,'Spell schema is not applied to weapons');
}
console.log('Spell details match installed native property preparation and declared field constraints PASS');


// Presentation keeps exact activities/cells, numeric detail and unresolved conditions.
{
    const {primaryActionPresentation,conditionPreview,inspectorSummary}=await import('../rules/shared/presentation');
    const attack=first.related![0];
    const other={...attack,id:'variant',title:'Different variant',cells:[{id:'dc',label:'Save DC',value:null,state:'pending' as const}]};
    const parent={...first,related:[attack,other]};
    const primary=primaryActionPresentation(parent);
    assert.ok(primary.entries.every(entry=>entry.action===attack));
    assert.equal(primary.more,true);
    const saveAction={...attack,cells:[
        {id:'dc',label:'Save DC',value:15,state:'calculated' as const},
        {...attack.cells.find(cell=>cell.roll)!,id:'response'},
        {id:'damage-0',label:'Damage',value:'8d6',state:'calculated' as const,formulaRoll:{key:'damage',label:'Damage',formula:'8d6'}}
    ]};
    const saveSummary=primaryActionPresentation({...first,related:[saveAction]});
    assert.deepEqual(saveSummary.entries.map(entry=>entry.cell.id),['dc','damage-0'],'Save DC and damage precede the optional self-response shortcut');
    assert.equal(saveSummary.more,true,'Self-response remains available in Actions');
    assert.ok(inspectorSummary(parent).some(entry=>entry.cell===attack.cells.find(cell=>cell.roll)));
    assert.ok(!inspectorSummary(hidden).some(entry=>entry.key.includes('attack')),'Unidentified content stays hidden');
    const conditions={id:'conditions',title:'Conditions',ruleId:'character/conditions',cells:[
        {id:'off',label:'Disabled effect',value:'Excluded',state:'source' as const},
        {id:'on',label:'Exhaustion',value:'Active',detail:'Level 2',state:'source' as const},
        {id:'unknown',label:'Unknown',value:'Needs evaluation',state:'source' as const},
    ]};
    assert.deepEqual(conditionPreview(conditions).map(cell=>cell.id),['on','unknown']);
    assert.equal(conditionPreview(conditions)[0].detail,'Level 2');
    assert.equal(conditions.cells.length,3,'Preview cannot remove inspectable source entries');
}
console.log('Play presentation retains action identity, unknown states and condition levels PASS');

// A stored enchantment is not a cast receipt. Inspect current applicability while
// keeping flags/raw patches available only as technical cells.
{
 const source:any={_id:'effectOwner',type:'character',system:{abilities:{str:{value:16}}},items:[{_id:'weapon',name:'Weapon',type:'weapon',system:{type:{value:'simpleM'},activities:{}},effects:[{_id:'e',name:'Infusion',type:'enchantment',transfer:true,disabled:false,system:{changes:[]}}]}]};
 const inspect=()=>evaluateCharacter(source).groups.find(g=>g.id==='effects')!.sections.find(s=>s.itemId==='weapon')!;
 const state=()=>inspect().cells.find(c=>c.id==='status')!.value;
 assert.equal(state(),'Active');
 source.items[0].effects[0].duration={turns:1};assert.equal(state(),'Unresolved');
 source.items[0].effects[0].disabled=true;assert.equal(state(),'Inactive');
 source.items[0].effects[0].disabled=false;source.items[0].effects[0].transfer=false;assert.equal(state(),'Not applied');
 source.items[0].system.activities={enchant:{type:'enchant',effects:[{_id:'e'}]}};assert.equal(state(),'Stored definition');
 assert.ok(inspect().cells.filter(c=>['state','type','eligibility'].includes(c.id)).every(c=>c.technical));
 assert.ok(!inspect().list?.cells.includes('state'));
 assert.ok(inspect().list?.cells.includes('status'));
}
console.log('Effect inspection distinguishes definitions, inactive, unapplied and unknown timing without cast-history claims PASS');
