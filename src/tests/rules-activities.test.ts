import criticalNative from '../../docs/audits/evidence/2026-12-01-damage-critical.json';
import summonNative from '../../docs/audits/evidence/2026-12-01-summon-matching.json';
import {boundFormula} from '../rules/activities/formulas';
import {activityOriginAbility,preparedActivityContext} from '../rules/activities/context';
import creatureNative from '../../docs/audits/evidence/2026-12-01-creature-fields.json';
import assert from 'node:assert/strict';
import { evaluateCharacter, prepareCharacterContext } from '../rules/evaluate';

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
            ],flat:{attack:999,save:999},match:{ability:'wis',attacks:true,proficiency:true},bonuses:{hp:'5 * @classes.druid.levels + @mod',ac:'@summon.attributes.prof',attackDamage:'1d6'},tempHP:'@prof',creatureSizes:['sm','med']},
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
    assert.equal(summon.cells.some(c=>c.id==='creature-match-attack'),false,'Persisted flat attack cache is discarded');
    assert.equal(cell('creature-match-melee').value,'6','Matched melee attack uses summoner ability plus proficiency');
    assert.equal(cell('creature-match-ranged').value,'6');
    assert.equal(cell('creature-match-proficiency').value,3);
    const prepared=prepareCharacterContext(source,{}).context,feature=prepared.owned.find(i=>i._id==='feature')!;
    assert.equal(preparedActivityContext(prepared,feature,(feature.system as any).activities.summon).bindings.mod,3,'Resource formulas share the explicit summon ability');

    const transform=sections.find(s=>s.itemId==='feature'&&s.activityId==='transform')!;
    assert.ok(String(transform.cells.find(c=>c.id==='creature-profile-0')!.value).includes('No CR limit'));
    assert.ok(String(transform.cells.find(c=>c.id==='creature-profile-0')!.value).includes('Excluded movement: Fly'));
    assert.equal(JSON.stringify(source),original);
    const matching=structuredClone(source);
    matching.system.rolls={attack:{bonus:'99',msak:{bonus:'@attributes.prof'},rsak:{bonus:'1d4'}}};
    matching.items[2].system.activities.summon.match.saves=true;
    const native=summonNative.rows[0],nativeChange=(item:number,key:string)=>native.actorUpdates.items[item].effects[0].system.changes.find(c=>c.key===key)!.value;
    const matchingBefore=JSON.stringify(matching);
    const matchedCells=evaluateCharacter(matching,{}).groups.flatMap(g=>g.sections).find(s=>s.activityId==='summon')!.cells;
    const matched=(id:string)=>matchedCells.find(c=>c.id===id)?.value;
    assert.equal(matched('creature-match-melee'),boundFormula(String(nativeChange(0,'activities[attack].attack.bonus')),{}),'Native matching excludes the generic attack bonus');
    assert.equal(String(matched('creature-match-ranged')).replace(/[()]/g,''),boundFormula(String(nativeChange(1,'activities[attack].attack.bonus')),{}),'Dice bonuses remain formulas, not sampled numbers');
    assert.equal(matched('creature-match-save'),nativeChange(0,'activities[save].save.dc.formula'));
    assert.equal(matched('creature-match-proficiency'),native.actorUpdates.effects[0].system.changes[0].value);
    assert.equal(JSON.stringify(matching),matchingBefore);
    for(const row of summonNative.rows){
        const input=row.input as any,item={type:input.isSpell?'spell':'tool',system:{ability:input.itemAbility??'int'}};
        assert.equal(activityOriginAbility(item,{type:'summon',match:input.match},input.spellcastingAbility??'int'),row.ability);
    }
    assert.equal(activityOriginAbility({type:'feat',system:{ability:'str'}},{type:'summon'},'wis'),'wis','Obsolete feature ability is not the native item ability getter');
    assert.equal(activityOriginAbility({type:'weapon',system:{type:{value:'simpleM'},properties:['fin']}},{type:'summon'},'int',{'abilities.str.mod':2,'abilities.dex.mod':4}),'dex','Finesse weapon ability precedes actor casting fallback');
    const unknownMatch=structuredClone(matching);
    unknownMatch.system.rolls.attack.msak.bonus='@summon.attributes.prof';
    const uc=evaluateCharacter(unknownMatch,{}).groups.flatMap(g=>g.sections).find(s=>s.activityId==='summon')!.cells;
    assert.equal(uc.find(c=>c.id==='creature-match-melee')!.value,null,'Missing target references remain unavailable');
    assert.equal(uc.find(c=>c.id==='creature-match-ranged')!.value,matched('creature-match-ranged'));
    const late=structuredClone(matching);
    late.effects=[{system:{changes:[{key:'system.attributes.prof',type:'add',value:2,phase:'final'},{key:'system.abilities.wis.mod',type:'add',value:1,phase:'final'}]}}];
    const lc=evaluateCharacter(late,{}).groups.flatMap(g=>g.sections).find(s=>s.activityId==='summon')!.cells;
    assert.equal(lc.find(c=>c.id==='creature-match-melee')!.value,'14','Fresh modifier4/proficiency5/bonus5');
    assert.equal(lc.find(c=>c.id==='creature-match-save')!.value,14,'Prepared ability DC is not rebuilt from fresh modifier/proficiency');
    const enchanted=structuredClone(source);
    enchanted.items[2].effects=[{_id:'creature-fields',type:'enchantment',system:{changes:[
        {key:'activities[summon].profiles.0.count',type:'add',value:'2'},
        {key:'activities[summon].profiles.0.cr',type:'multiply',value:'2'},
        {key:'activities[summon].profiles.1.level.min',type:'downgrade',value:'3'},
        {key:'activities[summon].profiles.0.types',type:'add',value:'fey'},
        {key:'activities[summon].bonuses.hp',type:'add',value:'5'},
        {key:'activities[summon].creatureSizes',type:'add',value:'lg'},
        {key:'activities[summon].tempHP',type:'add',value:'2'},
        {key:'activities[summon].match.saves',type:'override',value:true},
        {key:'activities[summon].flat.attack',type:'override',value:'7.5'},
        {key:'activities[summon].flat.save',type:'override',value:'13'},
        {key:'activities[transform].profiles.0.movement',type:'subtract',value:'fly'},
    ]}}];
    const enchantedBefore=JSON.stringify(enchanted),ep=prepareCharacterContext(enchanted,{});
    assert.deepEqual(ep.context.itemIssues?.feature??[],[],'Native creature profile fields are shared enchantment inputs');
    const es=evaluateCharacter(enchanted,{}).groups.flatMap(g=>g.sections);
    const summ=es.find(s=>s.activityId==='summon')!,read=(id:string)=>summ.cells.find(c=>c.id===id)?.value;
    assert.equal(read('creature-profile-0'),'Count: 6 · Maximum CR: 1 · Types: Beast, Fey');
    assert.deepEqual(['ordinary','later'].filter((_,index)=>read(`creature-profile-${index}`)),creatureNative.eligibility[0].after,'Installed getter admits both profiles after the gate change');
    assert.equal(read('creature-bonus-hp'),'23');assert.equal(read('creature-temporary-hp'),'5');
    assert.equal(read('creature-creatureSizes'),'Small, Medium, Large');assert.match(String(read('creature-match')),/Saves/);
    assert.doesNotMatch(String(es.find(s=>s.activityId==='transform')!.cells.find(c=>c.id==='creature-profile-0')!.value),/Excluded movement/);
    assert.equal(read('creature-match-attack'),7.5);assert.equal(read('creature-match-save'),13,'Typed overrides reach the shared preview');
    assert.equal(JSON.stringify(enchanted),enchantedBefore);
    for(const key of ['profiles.2.count','profiles.00.count','profiles.0.uuid','profiles.0.__proto__.count']){
        const invalid=structuredClone(enchanted);invalid.items[2].effects[0].system.changes=[{key:'activities[summon].'+key,type:'override',value:'3'}];
        assert.ok(prepareCharacterContext(invalid,{}).context.itemIssues?.feature?.length,'No new profile, alias index or redirected creature');
    }
    for(const malformed of [null,[],42]){
        const invalid=structuredClone(enchanted);invalid.items[2].system.activities.summon.profiles[0].level=malformed;
        invalid.items[2].effects[0].system.changes=[{key:'activities[summon].profiles.0.level.max',type:'override',value:'3'}];
        assert.ok(prepareCharacterContext(invalid,{}).context.itemIssues?.feature?.length,'Malformed nested parents are not repaired');
    }
    const capped=structuredClone(enchanted);capped.items[2].effects[0].system.changes=[{key:'activities[summon].profiles.0.level.max',type:'override',value:'2.4'}];
    const cs=evaluateCharacter(capped,{}).groups.flatMap(g=>g.sections).find(s=>s.activityId==='summon')!;
    assert.equal(cs.cells.some(c=>c.id==='creature-profile-0'),false,'Native integer bounds round before profile eligibility');
    source.items[2].system.activities.summon.visibility.identifier='missing';
    const unknown=evaluateCharacter(source,{}).groups.flatMap(g=>g.sections).find(s=>s.itemId==='feature'&&s.activityId==='summon')!;
    assert.equal(unknown.cells.find(c=>c.id==='creature-profile-0'),undefined);
    assert.ok(unknown.cells.find(c=>c.id==='creature-none'),'A qualified absent class is native relevantLevel zero');
    source.items[2].system.activities.summon.visibility.identifier='druid';
    source.items[0].system.levels='unreadable';
    const malformed=evaluateCharacter(source,{}).groups.flatMap(g=>g.sections).find(s=>s.itemId==='feature'&&s.activityId==='summon')!;
    assert.equal(malformed.cells.find(c=>c.id==='creature-profile-0')!.state,'pending');
    assert.equal(malformed.cells.find(c=>c.id==='creature-none'),undefined,'Unreadable class data is not absence');
}
console.log('Creature profiles: class gates, count/CR/bonus formulas, transform exclusions and unknown target context PASS');

// Current-character responses reuse checks; a requested DC never changes who
// is rolled or spends the activity's uses. Native associated abilities use the
// CONFIG default unless the activity explicitly selects another ability.
const responseActor:any={_id:'hero',type:'character',name:'Responder',system:{
 abilities:{str:{value:16},dex:{value:12},con:{value:14},int:{value:18},wis:{value:14,proficient:1}},
 skills:{ath:{value:1,ability:'dex'}},tools:{thief:{value:1,ability:'dex'}},
},flags:{dnd5e:{reliableTalent:true}},items:[
 {_id:'class',type:'class',system:{identifier:'wizard',levels:5,spellcasting:{progression:'full',ability:'int'}}},
 {_id:'challenge',name:'Challenge',type:'feat',system:{uses:{max:'3',spent:0},activities:{
  save:{type:'save',save:{ability:['dex','wis'],bonus:'@mod + 1d4',dc:{calculation:'int'}}},
  climb:{type:'check',check:{associated:['ath'],bonus:'1',dc:{formula:'15'}}},
  endurance:{type:'check',check:{ability:'con',associated:['ath'],bonus:'@mod',dc:{calculation:'int'}}},
  magic:{type:'check',check:{ability:'spellcasting',bonus:'1',dc:{formula:'0'}}},
 }}},
 {_id:'kit',name:'Kit',type:'tool',system:{type:{baseItem:'thief'},ability:'str',bonus:'2',activities:{check:{type:'check',check:{}}}}},
]};
const responseBefore=structuredClone(responseActor),responseOptions={rulesVersion:'modern' as const,proficiencyMode:'bonus' as const};
const {findRoll,rollFormula,rollLabel}=await import('../rules/shared/rolls');
const responseModel=evaluateCharacter(responseActor,responseOptions);
const response=(item:string,id:string,kind:string,key:string)=>findRoll(responseModel,`response:${item}:${id}:${kind}:${key}`)!;
assert.equal(rollFormula(response('challenge','climb','skill','ath')),'1d20min10+7','STR3 + training3 + activity1; native skill default overrides recorded DEX for this activity');
assert.equal(rollFormula(response('challenge','endurance','skill','ath')),'1d20min10+9','CON2 + training3 + origin activity INT4 bonus');
assert.equal(rollFormula(response('challenge','magic','ability','spellcasting')),'1d20+5');
assert.equal(rollFormula(response('challenge','save','save','dex')),'1d20+1+(((4) + 1d4))');
assert.equal(rollFormula(response('challenge','save','save','wis')),'1d20+5+(((4) + 1d4))');
assert.equal(rollFormula(response('kit','check','tool','thief')),'1d20min10+8');
assert.match(rollLabel(response('challenge','climb','skill','ath')),/Challenge.*this character.*DC 15/);
assert.deepEqual(responseActor,responseBefore,'Preparing responses never spends resources or changes source');
responseActor.items[1].system.activities.climb.check.bonus='@missing';
assert.equal(rollFormula(findRoll(evaluateCharacter(responseActor,responseOptions),'response:challenge:climb:skill:ath')!),null);
responseActor.items[1].system.activities.save.visibility={level:{min:10}};
assert.equal(findRoll(evaluateCharacter(responseActor,responseOptions),'response:challenge:save:save:dex'),undefined,'Unavailable activities cannot expose response rolls');
responseActor.items[1].system.identified=false;
assert.equal(findRoll(evaluateCharacter(responseActor,responseOptions),'response:challenge:magic:ability:spellcasting'),undefined,'Concealed source cannot expose responses');
console.log('Activity responses: current character, save/check/skill/tool rules, DC context, bonuses, source integrity and availability PASS');
{
 const scaled=structuredClone(responseBefore);
 scaled.items[0].system.advancement=[{type:'ScaleValue',configuration:{identifier:'dc',type:'string',scale:{1:{value:'12 + 2'}}}}];
 scaled.items[1].system.activities.climb.check.dc.formula='@scale.wizard.dc';
 const model=evaluateCharacter(scaled,responseOptions);
 assert.match(findRoll(model,'response:challenge:climb:skill:ath')!.label,/DC 14/,'DCs share deterministic string-scale binding');
 const {DnD5eAdapter}=await import('../logic/adapter');
 const adapter=new DnD5eAdapter(),prepared:any={...scaled,derived:{catalogCharacter:model,lifecycle:{status:'supported'}}};
 const key='response:challenge:climb:skill:ath';
 assert.equal(adapter.getRollData(prepared,'catalog-check',key)?.formula,'1d20min10+7');
 assert.match(adapter.getRollData(prepared,'catalog-check',key)?.label??'',/this character/);
 assert.equal(adapter.getRollData(prepared,'catalog-check','response:other:climb:skill:ath'),null);
 prepared.derived.lifecycle.status='unsupported';
 assert.equal(adapter.getRollData(prepared,'catalog-check',key),null,'The generic host entry keeps lifecycle admission');
}

{
    const {formulaRoll}=await import('../rules/activities/formulas');
    const source:any={_id:'hero',type:'character',system:{},items:[{_id:'smite',name:'Critical-capable damage',type:'spell',system:{level:1,activities:{
        damage:{type:'damage',damage:{critical:{allow:true,bonus:'1d4'},parts:[
            {number:2,denomination:8,types:['radiant'],scaling:{mode:'whole',number:1}},
            {number:1,denomination:6,types:['fire']}
        ]}},utility:{type:'utility',roll:{name:'Duration',formula:'1d4'}}
    }}}]};
    const before=structuredClone(source),options={criticalMultiplyNumeric:false,powerfulCritical:false};
    const actions=()=>evaluateCharacter(source,options).groups.find(g=>g.id==='activities')!.sections;
    const roll=()=>actions().find(s=>s.activityId==='damage')!.cells.find(c=>c.id==='damage-0')!.formulaRoll!;
    assert.equal(formulaRoll(roll(),{damageMode:'critical',castLevel:'1'}),'4d8+(1d4)');
    assert.equal(formulaRoll(roll(),{damageMode:'critical',castLevel:'3'}),'8d8+(1d4)','Criticals follow selected cast-level dice');
    const second=actions().find(s=>s.activityId==='damage')!.cells.find(c=>c.id==='damage-1')!.formulaRoll!;
    assert.equal(formulaRoll(second,{damageMode:'critical',castLevel:'1'}),'2d6','Critical-only bonus applies once across parts');
    assert.match(actions().find(s=>s.activityId==='utility')!.cells.find(c=>c.id==='roll')!.formulaRoll!.label,/Duration/);
    assert.deepEqual(source,before);
    assert.equal(criticalNative.cases.find(row=>row.allow)?.config.critical.allow,true);
    assert.equal(criticalNative.cases.find(row=>!row.allow)?.config.critical.allow,false);
    assert.equal(criticalNative.utilityButtons.find(row=>row.name==='Duration')?.buttons[0].label.value,'Duration');
    source.items[0].system.activities.damage.damage.critical.allow=false;
    assert.equal(roll().critical,undefined);assert.equal(formulaRoll(roll(),{damageMode:'critical'}),null,'Cannot inject critical into an ineligible activity');
    source.items[0].effects=[{type:'enchantment',transfer:true,system:{changes:[
        {key:'activities[damage].damage.critical.allow',type:'override',value:true},
        {key:'activities[damage].damage.critical.bonus',type:'override',value:'2'},
        {key:'activities[utility].roll.name',type:'override',value:'Remaining duration'},
        {key:'activities[utility].roll.formula',type:'add',value:'1'}
    ]}}];
    assert.equal(formulaRoll(roll(),{damageMode:'critical',castLevel:'1'}),'4d8+(2)');
    const utility=actions().find(s=>s.activityId==='utility')!.cells.find(c=>c.id==='roll')!.formulaRoll!;
    assert.match(utility.label,/Remaining duration/);assert.ok(formulaRoll(utility)?.includes('1d4'));
    source.items[0].effects=[];source.items[0].system.activities.damage.damage.critical.allow=true;
    source.items[0].system.activities.damage.type='save';
    assert.equal(roll().critical,undefined,'Damage-only permission does not turn saving throws into critical attacks');
}
console.log('Damage-only critical choices: native opt-in, upcasting, bonus allocation, named utility rolls and enchantment projection PASS');
