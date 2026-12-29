import assert from 'node:assert/strict';
import type { FoundryActor } from '@sheet-delver/sdk';
import { DnD5eAdapter } from '../logic/adapter';
import { skillContext } from './fixtures/skill-scenarios';
import type { CharacterRulesModel } from '../rules/model';

const adapter = new DnD5eAdapter();
const source = {
    _id: 'host-summary', name: 'Shared character', type: 'character', img: '',
    _stats: { systemId: 'dnd5e' },
    system: { abilities: { dex: { value: 14 }, con: { value: 14 } },
        attributes: { hp: { value: 40, max: 30, tempmax: -5 }, ac: { value: 99 }, prof: 99 },
        details: { level: 99 }, traits: {} },
    items: [
        { _id: 'f', name: 'Fighter', type: 'class', system: { identifier: 'fighter', levels: 3, hd: { denomination: 'd10', spent: 1 } } },
        { _id: 'w', name: 'Wizard', type: 'class', system: { identifier: 'wizard', levels: 2, hd: { denomination: 'd6', spent: 1 } } },
        { _id: 'elf', name: 'Elf', type: 'race', system: { identifier: 'elf' } },
    ],
    effects: [{ name: 'Final armor adjustment', system: { changes: [{ key: 'system.attributes.ac.value', phase: 'final', type: 'override', value: 17 }] } }],
} as unknown as FoundryActor;
const original = structuredClone(source), prepared = adapter.prepareActorData(source, skillContext());
const model = prepared.derived.catalogCharacter as CharacterRulesModel;
const hp = model.groups[0].sections.find(section => section.ruleId === 'character/health')!;
assert.equal(hp.cells.find(cell => cell.id === 'hp')!.value, 25);
assert.equal(hp.cells.find(cell => cell.id === 'max')!.value, 25);
assert.deepEqual(model.combatStats, { hp: { value: 25, max: 25 }, hitDice: { value: 3, max: 5 } });
assert.deepEqual(prepared.derived.combatStats, model.combatStats);

// Poison the old private projections after preparation. Active host consumers
// must still use the catalog, not re-run or fall back to the former engine.
Object.assign(prepared.derived, { hp: { value: 999, effectiveMax: 999 }, armorClass: { value: 999 },
    characterFacts: { level: { value: 999, display: '999' }, proficiency: { value: 999, display: '+999' } } });
const card = adapter.getActorCardData(prepared), block = (title: string) => card.blocks!.find(block => block.title === title)!;
assert.equal(card.name, 'Shared character');
assert.equal(card.subtext, 'Level 5 • Elf • Fighter 3 / Wizard 2');
assert.equal(block('HP').value, 25); assert.equal(block('HP').subValue, '/ 25');
assert.equal(block('AC').value, 17); assert.equal(block('Level').value, 5); assert.equal(block('Prof').value, '+3');
assert.deepEqual(source, original);

// Dashboard summaries must not remove sheet coverage or imply empty defenses
// when some values are unresolved.
assert.equal(card.blocks!.some(block => ['Training', 'Defenses'].includes(block.title)), false);
const defended = structuredClone(source);
(defended.system as any).traits = {
    dr: { value: ['cold'] }, di: { value: ['poison'] },
    armorProf: { value: ['lgt', 'med', 'hvy', 'shl'] }, languages: { value: ['common', 'elvish'] },
};
const defendedActor = adapter.prepareActorData(defended, skillContext());
const defendedModel = defendedActor.derived.catalogCharacter as CharacterRulesModel;
const beforeCard = JSON.stringify(defendedModel);
const defendedCard = adapter.getActorCardData(defendedActor);
assert.deepEqual(defendedCard.statuses!.map(row => [row.label, row.icon, row.color, row.display]), [
    ['Cold resistance', 'snowflake', 'blue', 'indicator'], ['Poison immunity', 'droplet', 'purple', 'indicator'],
]);
assert.equal(defendedCard.blocks!.some(block => block.title === 'Training'), false);
assert.ok(defendedCard.statuses!.every(row => row.section === 'Defenses'), 'Defense icons belong in the bottom Defenses block');
assert.equal(JSON.stringify(defendedModel), beforeCard, 'Formatting cards leaves the complete sheet model intact');
assert.ok(defendedModel.groups[0].sections.find(section => section.ruleId === 'character/training')!.cells.some(cell => String(cell.value).includes('Common')));
const {dashboardDefenses} = await import('../logic/catalog-presentation');
assert.equal(dashboardDefenses([{id:'dr',label:'Resistance',state:'pending',value:null}])[0].label, 'Some defenses unavailable — see sheet');
assert.equal(dashboardDefenses([{id:'dr',label:'Resistance',state:'source',value:'Bludgeoning (physical damage bypassed by magical weapons and silvered weapons)'}])[0].label, 'Additional defenses — see sheet', 'Never shorten away a defense qualifier');
const many = dashboardDefenses([{id:'dr',label:'Resistance',state:'source',value:'Cold; Fire; Acid; Lightning'}], 3);
assert.equal(many.length, 3);
assert.equal(many[2].id, 'defense-more');
assert.equal(dashboardDefenses([{id:'dr',label:'Resistance',state:'source',value:'Cold'}], 0).length, 0, 'Defense indicators never displace existing conditions');


const unknown = structuredClone(source);
(unknown.effects![0] as any).system.changes[0].value = '@origin.level';
const unresolved = adapter.prepareActorData(unknown, skillContext());
assert.equal(adapter.getActorCardData(unresolved).blocks!.find(block => block.title === 'AC')!.value, '—', 'Unresolved catalog AC cannot fall back to old AC99');
assert.deepEqual((unresolved.derived as any).combatStats.hp, { value: 25, max: 25 }, 'Unrelated health remains available');
console.log('Host presentation: shared sheet/card/HUD totals, multiclass hit dice, final effects and no old-value fallback PASS');

// Native HitDice getters aggregate completed class pools, never persisted totals.
const {prepareCharacterContext}=await import('../rules/evaluate');
const {executionBindings}=await import('../rules/shared/phase-values');
const {baseHitDice}=await import('../rules/shared/health');
const diceSource:any=structuredClone(source);
diceSource.system.attributes.hd={value:999,max:999,pct:999,bySize:{d20:999}};
diceSource.items[0].system.hd.additional='@abilities.con.mod';
diceSource.items[1].system.hd.spent=2;
diceSource.effects=[{system:{changes:[
    {key:'system.attributes.hp.temp',type:'override',phase:'final',value:'@attributes.hd.max'},
    {key:'system.abilities.con.value',type:'override',phase:'final',value:'22'},
]}}];
const diceOriginal=structuredClone(diceSource),diceContext=prepareCharacterContext(diceSource).context;
const diceBindings=executionBindings(diceContext);
assert.equal(diceBindings['attributes.hd.max'],7);
assert.equal(diceBindings['attributes.hd.value'],4);
assert.equal(diceBindings['attributes.hd'],4,'Native root alias stringifies to remaining dice');
assert.equal(diceBindings['attributes.hd.pct'],4/7*100);
assert.equal(diceBindings['attributes.hd.bySize.d10'],4);
assert.equal(diceBindings['attributes.hd.bySize.d6'],0);
assert.equal(diceBindings['attributes.hd.bySize.d20'],undefined,'Persisted aggregate caches never supply values');
assert.equal(diceBindings['attributes.hd.smallestFace'],6);
assert.equal(diceBindings['attributes.hd.largestFace'],10);
assert.equal(diceBindings['attributes.hp.temp'],7);
assert.equal(baseHitDice(diceContext),'4 / 5 d10; 0 / 2 d6','Late Constitution must not change earlier class capacity');
assert.deepEqual(diceSource,diceOriginal);
const unknownDice=structuredClone(diceSource);unknownDice.items[0].system.hd.additional='@attributes.hd.max';
const unknownDiceContext=prepareCharacterContext(unknownDice);
assert.equal(executionBindings(unknownDiceContext.context)['attributes.hd.max'],undefined,'Earlier self-referential pool calculation remains unknown');
assert.ok(unknownDiceContext.actorIssues.length,'A final formula cannot consume an unknown aggregate');
const duplicateDice=structuredClone(diceSource);duplicateDice.items[1].system.identifier='fighter';
assert.equal(executionBindings(prepareCharacterContext(duplicateDice).context)['attributes.hd.max'],undefined,'Ambiguous native class lookup does not double count');
const emptyDice=structuredClone(diceSource);emptyDice.items=[];emptyDice.effects=[];
const emptyDiceBindings=executionBindings(prepareCharacterContext(emptyDice).context);
assert.deepEqual(['value','max','pct','smallestFace','largestFace'].map(key=>emptyDiceBindings[`attributes.hd.${key}`]),[0,0,0,0,0]);
console.log('Aggregate hit dice: native getters, late formulas, immutable capacities and unknown boundaries PASS');

// Sheet filters classify source semantics once, without hiding unsupported rows
// from All or exposing unidentified item properties.
{
    const {evaluateCharacter}=await import('../rules/evaluate');
    const {matchesSectionFilter,narrativeFilterTag}=await import('../rules/shared/section-filters');
    const actor:any={_id:'facets',type:'character',system:{details:{biography:{value:'Biography'},trait:'Patient',eyes:'Blue'}},items:[
        {_id:'fighter',type:'class',system:{identifier:'fighter',levels:3}},
        {_id:'elf',type:'race',system:{identifier:'elf'}},
        {_id:'talent',type:'feat',name:'A chosen feat',flags:{dnd5e:{advancementOrigin:'fighter.levelFeat'}},system:{type:{value:'feat'},sourceItem:'class:fighter'}},
        {_id:'classFeature',type:'feat',name:'Class feature',system:{type:{value:'class'}}},
        {_id:'racial',type:'feat',name:'Species feature',system:{type:{value:'race'}}},
        {_id:'legacy',type:'feat',name:'Older class feature',flags:{dnd5e:{advancementOrigin:'fighter.levelFeature'}},system:{sourceItem:'class:fighter'}},
        {_id:'sword',type:'weapon',name:'Sword',system:{equipped:true,activities:{
            hit:{type:'attack',activation:{type:'action'}},
            quick:{type:'attack',activation:{type:'bonus'}},
            react:{type:'utility',activation:{type:'reaction'},uses:{max:'1',spent:1}},
            other:{type:'utility',activation:{type:'minute',value:1}}
        }}},
        {_id:'armor',type:'equipment',name:'Chain mail',system:{type:{value:'heavy'}}},
        {_id:'bag',type:'container',name:'Backpack',system:{equipped:false}},
        {_id:'gem',type:'loot',name:'Gem',system:{container:'bag',quantity:1}},
        {_id:'ring',type:'equipment',name:'Ring',system:{equipped:false,attunement:'required',attuned:false,properties:['mgc']}},
        {_id:'mystery',type:'equipment',name:'Mystery',system:{identified:false,equipped:true,attunement:'required',properties:['mgc']}},
        {_id:'custom',type:'custom',name:'Custom',system:{}}
    ]};
    const original=structuredClone(actor),model=evaluateCharacter(actor);
    const rows=(id:string)=>model.groups.find(g=>g.id===id)!.sections;
    const filtered=(id:string,filter:string)=>rows(id).filter(s=>matchesSectionFilter(s,filter));
    assert.deepEqual(filtered('activities','attack').map(s=>s.activityId),['hit','quick']);
    assert.deepEqual(filtered('activities','action').map(s=>s.activityId),['hit']);
    assert.deepEqual(filtered('activities','bonus').map(s=>s.activityId),['quick']);
    assert.deepEqual(filtered('activities','reaction').map(s=>s.activityId),['react']);
    assert.deepEqual(filtered('activities','other').map(s=>s.activityId),['other']);
    assert.deepEqual(filtered('activities','limited').map(s=>s.activityId),['react'],'Spent uses stay discoverable');
    assert.deepEqual(filtered('features','class').map(s=>s.itemId),['classFeature','legacy']);
    assert.deepEqual(filtered('features','species').map(s=>s.itemId),['racial']);
    assert.deepEqual(filtered('features','feat').map(s=>s.itemId),['talent'],'Explicit feats remain feats even when granted by a class');
    assert.deepEqual(filtered('inventory','weapon').map(s=>s.title),['Sword']);
    assert.deepEqual(filtered('inventory','armor').map(s=>s.title),['Chain mail']);
    assert.deepEqual(filtered('inventory','container').map(s=>s.title),['Backpack']);
    assert.deepEqual(filtered('inventory','loot').map(s=>s.title),['Gem']);
    assert.deepEqual(filtered('inventory','equipment').map(s=>s.title),['Ring'],'Equipment follows item category, regardless of equipped/attuned state');
    assert.deepEqual(filtered('inventory','other').map(s=>s.title),['Unidentified item','Custom']);
    assert.equal(filtered('inventory','all').length,7);
    assert.deepEqual(model.narrative!.filter(n=>narrativeFilterTag(n)==='background').map(n=>n.id),['biography']);
    assert.deepEqual(model.narrative!.filter(n=>narrativeFilterTag(n)==='characteristics').map(n=>n.id),['trait','ideal','bond','flaw','alignment','faith']);
    assert.deepEqual(model.narrative!.filter(n=>narrativeFilterTag(n)==='appearance').map(n=>n.id),['eyes','height','hair','weight','gender','skin','age']);
    assert.deepEqual(model.narrative!.filter(n=>n.group==='notes').map(narrativeFilterTag),['orgs','allies','enemies','backstory','other']);
    assert.deepEqual(actor,original,'Filters do not mutate character source');
    console.log('Sheet facets: action economy, limited uses, feature origins, inventory privacy and narrative categories PASS');
}
