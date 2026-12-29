import assert from 'node:assert/strict';
import { evaluateCharacter } from '../rules/evaluate';
import {prepareCharacterContext} from '../rules/evaluate';
const physical = (actor: unknown, options = {}) => evaluateCharacter(actor, { metricWeight: false, currencyWeight: true, encumbrance: 'variant', ...options }).groups[0].sections.find(s => s.ruleId === 'character/carrying')!.cells;
const actor: any = { type: 'character', system: { abilities: { str: { value: 16 } }, traits: { size: 'med' }, currency: { gp: 100 }, attributes: { encumbrance: { value: 999, multipliers: { overall: '999' } } } },
    flags: { dnd5e: { powerfulBuild: true } }, items: [
        { _id: 'bag', type: 'container', name: 'Bag', system: { weight: { value: 2, units: 'lb' }, quantity: 1, currency: { cp: 50 } } },
        { _id: 'gear', type: 'loot', system: { container: 'bag', weight: { value: 4, units: 'lb' }, quantity: 3 } },
    ] };
const get = (cells: ReturnType<typeof physical>, key: string) => cells.find(c => c.id === key)!.value;
const before = JSON.stringify(actor), cells = physical(actor);
assert.equal(get(cells, 'weight'), '17 lb', 'Bag2 + contents12 + container coins1 + actor coins2, no double-count');
assert.equal(get(cells, 'capacity'), '480 lb', 'Powerful Build size multiplier; poisoned prepared values ignored');
actor.items[0].system.properties = ['weightlessContents'];
assert.equal(get(physical(actor), 'weight'), '4 lb');
delete actor.items[0].system.properties;
assert.equal(get(physical(actor, { metricWeight: true, currencyWeight: false }), 'weight'), '5.6 kg', 'Native simplified weight conversion');
actor.items[0].system.container = 'bag';
assert.equal(get(physical(actor), 'weight'), null, 'Recursive containers stay unresolved');
delete actor.items[0].system.container;
assert.equal(JSON.stringify(actor), before);

const sized:any={type:'character',system:{abilities:{str:{value:16}},traits:{size:'med'}},items:[],effects:[{system:{changes:[{key:'system.traits.size',type:'add',value:'1'}]}}]};
assert.equal(get(physical(sized),'capacity'),'480 lb','Initial size steps change prepared carrying capacity');
assert.deepEqual(prepareCharacterContext(sized).actorIssues,[]);
sized.effects[0].system.changes[0].phase='final';
assert.equal(get(physical(sized),'capacity'),'240 lb','Late size does not repeat capacity preparation');
assert.equal(get(physical(sized),'size'),'Large');
assert.equal(sized.system.traits.size,'med');
const container = (source: unknown, id = 'bag') => evaluateCharacter(source, {metricWeight:false, currencyWeight:true}).groups.find(group => group.id === 'inventory')!.sections.find(section => section.id.startsWith(`${id}-`))!.cells;
actor.items[0].system.capacity = {weight:{value:8, units:'kg'}};
assert.equal(get(container(actor), 'container-capacity'), '5.2 / 8 kg', 'Contents converted into capacity units, not container weight units');
actor.items[0].system.capacity.count = 2;
assert.equal(get(container(actor), 'container-capacity'), '3 / 2 items', 'Count takes precedence over weight');
assert.equal(get(container(actor), 'container-load'), '100%');
assert.equal(container(actor).find(cell => cell.id === 'container-load')?.note, 'Over capacity by 1 items.');
actor.items.push({_id:'pouch', type:'container', name:'Pouch', system:{container:'bag', quantity:99, weight:{value:1,units:'lb'}}},
    {_id:'small', type:'loot', system:{container:'pouch', quantity:2, weight:{value:1, units:'lb'}}});
assert.equal(get(container(actor), 'contents-count'), 6, 'Native container quantity is one; all nested item quantities count');
assert.equal(get(container(actor), 'contents-weight'), '16 lb');
assert.equal(get(container(actor,'pouch'), 'container-capacity'), 'No configured limit');
actor.items[0].system.properties = ['weightlessContents'];
assert.equal(get(container(actor), 'contents-weight'), '16 lb', 'Weightless carrying does not erase contents capacity');
actor.items[0].system.capacity = {type:'items', value:7};
assert.equal(get(container(actor), 'container-capacity'), '6 / 7 items', 'Legacy capacity migrates in the private source clone');
assert.equal(actor.items[0].system.capacity.type, 'items');
assert.equal(actor.items[2].system.quantity, 99, 'Normalization does not mutate source quantity');
actor.items[0].system.identified = false;
assert.ok(!container(actor).some(cell => cell.id === 'contents-count'), 'Unidentified container details stay hidden');
const list = evaluateCharacter(actor, {metricWeight:false, currencyWeight:true}).groups.find(group => group.id === 'inventory')!.sections;
assert.equal(list.find(section => section.id.startsWith('bag-'))?.inventoryCategory, undefined, 'Hidden item details are not exposed by compact inventory');
const gear = list.find(section => section.id.startsWith('gear-'))!;
assert.equal(gear.inventoryCategory, 'Loot');
assert.equal(gear.containerLabel, 'Unidentified item', 'Container labels preserve hidden identities');
assert.equal(gear.cells.find(cell => cell.id === 'weight')?.value, '12 lb', 'Stack summary reuses the physical calculator');
console.log('Physical rules: nested/currency/weightless weight, capacity units/count priority, normalization and invalid graph PASS');

// Native prepareEncumbrance publishes one prepared object. Later numeric changes
// do not recalculate its thresholds, percentages or capacity multiplier.
{
 const {executionBindings}=await import('../rules/shared/phase-values');
 const s:any={type:'character',system:{abilities:{str:{value:16}},traits:{size:'med'},currency:{gp:100}},items:[
  {_id:'gear',type:'loot',system:{weight:{value:4,units:'lb'},quantity:5}}
 ],effects:[]};
 const options={metricWeight:false,currencyWeight:true,encumbrance:'variant' as const};
 const initial=executionBindings(prepareCharacterContext(s,options).context);
 assert.equal(initial['attributes.encumbrance.value'],22);
 assert.equal(initial['attributes.encumbrance.max'],240);
 assert.equal(initial['attributes.encumbrance.thresholds.encumbered'],80);
 assert.equal(initial['attributes.encumbrance.thresholds.heavilyEncumbered'],160);
 assert.equal(initial['attributes.encumbrance.mod'],1);
 assert.equal(initial['attributes.encumbrance.pct'],22*100/240);
 s.effects=[{system:{changes:[
  {key:'system.attributes.encumbrance.value',phase:'final',type:'add',value:'3'},
  {key:'system.attributes.encumbrance.max',phase:'final',type:'add',value:'5'},
  {key:'system.attributes.encumbrance.thresholds.maximum',phase:'final',type:'add',value:'20'}
 ]}}];
 const before=JSON.stringify(s),prepared=prepareCharacterContext(s,options),late=executionBindings(prepared.context);
 assert.deepEqual(prepared.actorIssues,[]);
 assert.equal(late['attributes.encumbrance.value'],25);assert.equal(late['attributes.encumbrance.max'],245);
 assert.equal(late['attributes.encumbrance.thresholds.maximum'],260);
 assert.equal(late['attributes.encumbrance.pct'],initial['attributes.encumbrance.pct']);
 assert.equal(get(physical(s),'weight'),'25 lb');assert.equal(get(physical(s),'capacity'),'245 lb');
 assert.equal(JSON.stringify(s),before);
 s.items[0].system.container='missing';
 const unavailable=executionBindings(prepareCharacterContext(s,options).context);
 assert.equal(unavailable['attributes.encumbrance.value'],undefined);assert.equal(unavailable['attributes.encumbrance.max'],245);
}

// Native EquippableItemTemplate prepares item flags/counts before actor effects.
{
 const a:any={_id:'attuner',type:'character',system:{attributes:{attunement:{value:999,max:4},hp:{value:10,max:10}},abilities:{con:{value:10}}},items:[
  {_id:'weapon',name:'Arcane blade',type:'weapon',system:{properties:['mgc'],attunement:'required',attuned:true,quantity:3}},
  {_id:'bag',name:'Arcane bag',type:'container',system:{properties:['mgc'],attunement:'optional',attuned:true}},
  {_id:'mundane',name:'Ordinary armor',type:'equipment',system:{properties:[],attunement:'required',attuned:true}},
  {_id:'unrequired',type:'tool',system:{properties:['mgc'],attunement:'',attuned:true}},
  {_id:'loot',type:'loot',system:{properties:['mgc'],attunement:'required',attuned:true}},
 ],effects:[{type:'base',system:{changes:[
  {key:'system.attributes.hp.temp',type:'override',value:'@attributes.attunement.value',phase:'initial'},
  {key:'system.attributes.attunement.value',type:'add',value:'1',phase:'initial'},
  {key:'system.attributes.attunement.value',type:'add',value:'2',phase:'final'},
 ]}}]};
 const before=JSON.stringify(a),p=prepareCharacterContext(a,{}).context;
 assert.equal(p.preparedFormulaInputs!.bindings['attributes.attunement.value'],3,'Count attuned documents once, then initial effect');
 assert.equal(p.finalNumbers!['system.attributes.attunement.value'].value,5,'Late count remains independent of item flags');
 assert.equal(p.preparedFormulaInputs!.bindings['attributes.attunement.max'],4);
 assert.equal(p.finalNumbers!['system.attributes.hp.temp'].value,2,'Initial formulas read the pre-change prepared count');
 assert.equal((p.owned[2].system as any).attuned,false);assert.equal((p.owned[2].system as any).attunement,'');
 assert.equal((p.owned[3].system as any).attuned,false);
 const sections=evaluateCharacter(a,{}).groups.flatMap(g=>g.sections);
 assert.ok(sections.find(s=>s.itemId==='weapon')!.cells.find(c=>c.id==='attuned')!.edit);
 assert.equal(sections.find(s=>s.itemId==='mundane')!.cells.find(c=>c.id==='attuned')!.edit,undefined);
 assert.equal(JSON.stringify(a),before,'Prepared flags/counts never overwrite source');
 const hidden=structuredClone(a);hidden.items[0].system.identified=false;hidden.effects=[];
 assert.equal(prepareCharacterContext(hidden,{}).context.finalNumbers!['system.attributes.attunement.value'].value,null);
}
