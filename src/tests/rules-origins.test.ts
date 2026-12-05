import assert from 'node:assert/strict';
import {evaluateCharacter,prepareCharacterContext} from '../rules/evaluate';
const actor:any={type:'character',system:{abilities:{int:{value:16},str:{value:14}},details:{originalClass:'fighter'}},items:[
    {_id:'fighter',name:'Renamed fighter',type:'class',system:{identifier:'fighter',levels:5,spellcasting:{progression:'none'}}},
    {_id:'wizard',name:'Wizard',type:'class',system:{identifier:'wizard',levels:2,spellcasting:{progression:'full',ability:'int'}}},
    {_id:'subclass',name:'Eldritch Knight',type:'subclass',system:{classIdentifier:'fighter',identifier:'eldritch-knight',spellcasting:{progression:'third',ability:'int'},advancement:[
        {type:'ItemGrant',value:{added:{feature:'Compendium.example.feature'}}},
    ]}},
    {_id:'background',name:'Sage',type:'background',system:{source:{rules:'2024'},advancement:[
        {type:'ItemGrant',value:{added:{backgroundFeature:'Compendium.example.feature'}}},
        {type:'AbilityScoreImprovement',name:'Background abilities',value:{assignments:{int:2}}},
        {type:'Trait',name:'Training',value:{chosen:['skills:arc','languages:elvish']}},
    ]}},
    {_id:'feature',name:'Arcane feature',type:'feat',flags:{dnd5e:{advancementOrigin:'subclass.grant'}},system:{uses:{max:'@prof',spent:1}}},
    {_id:'backgroundFeature',name:'Research',type:'feat',system:{uses:{max:'2',spent:0}}},
    {_id:'spell',name:'Spell',type:'spell',system:{level:1,sourceItem:'subclass:eldritch-knight',method:'spell'}},
]};
const before=JSON.stringify(actor),model=evaluateCharacter(actor,{rulesVersion:'modern'});
const section=(group:string,rule:string)=>model.groups.find(g=>g.id===group)!.sections.find(s=>s.ruleId===rule)!;
const subclass=section('classes','subclasses/shared'),background=section('features','backgrounds/shared');
const value=(s:typeof subclass,id:string)=>s.cells.find(c=>c.id===id)!.value;
assert.equal(value(subclass,'parent'),'Renamed fighter');
assert.equal(value(subclass,'grants'),'Arcane feature','Advancement/flag links are deduplicated');
assert.equal(value(subclass,'resources'),'Arcane feature: 2 / 3');
assert.equal(value(background,'grants'),'Research');
assert.equal(value(background,'resources'),'Research: 2 / 2');
assert.match(String(value(background,'choices')),/INT \+2/);
assert.match(String(value(background,'choices')),/skills:arc, languages:elvish/);
assert.equal(section('overview','character/abilities').cells.find(c=>c.id==='int')!.value,16,'Recorded advancement choices are not added twice');
const prepared=prepareCharacterContext(actor,{rulesVersion:'modern'}).context;
assert.equal(prepared.classOwners.get(prepared.owned.find(i=>i._id==='feature')!)?._id,'fighter','The same owner map supports linked feature and spell context');
assert.equal(JSON.stringify(actor),before);

const ambiguous=structuredClone(actor);
ambiguous.items.push({...ambiguous.items[0],_id:'duplicate'});
const unresolved=evaluateCharacter(ambiguous,{rulesVersion:'modern'}).groups.find(g=>g.id==='classes')!.sections.find(s=>s.ruleId==='subclasses/shared')!;
assert.equal(unresolved.cells.find(c=>c.id==='parent')!.state,'pending');
const hidden=structuredClone(actor);
hidden.items[5].system.identified=false;
const concealed=evaluateCharacter(hidden,{rulesVersion:'modern'}).groups.find(g=>g.id==='features')!.sections.find(s=>s.ruleId==='backgrounds/shared')!;
assert.ok(!JSON.stringify(concealed).includes('Research'),'Concealed grants do not leak names through background summaries');
console.log('Origins: shared subclass owner, background/grant/choice/resource maps, ambiguity, privacy and no duplicate grants PASS');
