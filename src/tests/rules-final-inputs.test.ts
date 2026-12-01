import assert from 'node:assert/strict';
import { evaluateCharacter, prepareCharacterContext } from '../rules/evaluate';
import { findRoll, rollFormula } from '../rules/shared/rolls';
import { hitDiePlan } from '../rules/shared/hit-die';
import { planConsumption } from '../rules/activities/consumption';
import { planRecovery } from '../rules/shared/recovery';

// Native6.1.2 Common.prepareAbilities caches Proficiency objects; Creature skill/tool
// rolls recalculate from effectValue + current attributes.prof. Item.prepareFinalAttributes
// caches item.prof and activity DC before actor final changes. Actor roll methods read
// current ability.mod, except initiative's cached init.mod. No browser/runtime dependency.
const options = { rulesVersion: 'modern' as const, proficiencyMode: 'bonus' as const,
    initiativeScore: 'none' as const, initiativeTiebreaker: true, manualDailyRecovery: true };
const change = (key: string, value: unknown) => ({ key: `system.${key}`, value, type: 'add', phase: 'final' });
const actor: any = { type: 'character', name: 'Final inputs', system: {
    abilities: Object.fromEntries(['str', 'dex', 'con', 'int', 'wis', 'cha'].map(key => [key, { value: 14, mod: 99, proficient: key === 'wis' ? 1 : 0 }])),
    attributes: { hp: { max: 20, value: 5 }, ac: {}, prof: 99 },
    skills: { prc: { value: 1 } }, tools: { thief: { ability: 'wis', value: 1 } },
}, items: [
    { _id: 'fighter', type: 'class', name: 'Fighter', system: { identifier: 'fighter', levels: 3, hd: { denomination: 'd10', spent: 0 } } },
    { _id: 'focus', name: 'Focus', type: 'feat', system: {
        uses: { max: '@prof + 10', spent: 8, recovery: [{ period: 'lr', type: 'formula', formula: '@prof' }] },
        activities: {
            attack: { type: 'attack', attack: { ability: 'wis' }, damage: { parts: [{ custom: { enabled: true, formula: '1d6 + @mod' }, types: ['force'] }] },
                consumption: { targets: [{ type: 'itemUses', value: '@prof' }] } },
            save: { type: 'save', save: { ability: ['dex'], dc: { calculation: 'wis' } } },
        },
    } },
], effects: [{ name: 'Late inputs', system: { changes: [
    change('abilities.dex.value', 6), change('abilities.wis.mod', 3), change('abilities.con.mod', 1),
    change('attributes.prof', 2),
] } }] };
const original = JSON.stringify(actor), model = evaluateCharacter(actor, options);
const cell = (section: string, id: string) => model.groups[0].sections.find(s => s.ruleId === `character/${section}`)!.cells.find(c => c.id === id)!;
assert.deepEqual(model.calculation?.issues, []);
assert.equal(cell('abilities', 'dex').value, 20);
assert.equal(cell('abilities', 'dex-mod').value, 2, 'Final score does not rederive modifier');
assert.equal(cell('abilities', 'wis-mod').value, 5);
assert.equal(cell('checks', 'baseProficiency').value, 4);
assert.equal(cell('health', 'baseMax').value, 20);
assert.equal(cell('defenses', 'baseAC').value, 12);
assert.equal(cell('saves', 'wis').value, 4);
assert.equal(cell('skills', 'prc').value, 4);
assert.equal(cell('passive', 'prc').value, 14);
assert.equal(rollFormula(findRoll(model, 'save:wis')!), '1d20+7', 'Current modifier plus cached save proficiency');
assert.equal(rollFormula(findRoll(model, 'skill:prc')!), '1d20+9', 'Skill recalculates current proficiency');
assert.equal(rollFormula(findRoll(model, 'tool:thief')!), '1d20+9');
assert.equal(rollFormula(findRoll(model, 'initiative:initiative')!), '1d20+2+0.2', 'Prepared init modifier; current score tiebreaker');
assert.equal(rollFormula(findRoll(model, 'attack:focus:attack')!), '1d20+7', 'Item proficiency was cached before final actor pass');
const activities = model.groups.find(g => g.id === 'activities')!.sections;
assert.equal(activities.find(s => s.cells.some(c => c.roll?.key === 'attack:focus:attack'))!.cells.find(c => c.formulaRoll)?.formulaRoll?.formula, '1d6 + (5)');
assert.equal(activities.flatMap(s => s.cells).find(c => c.id === 'dc')?.value, 12, 'Activity DC remains prepared');
const prepared = prepareCharacterContext(actor, options);
assert.equal(hitDiePlan(prepared.context, 'fighter').plan?.formula, 'max(1,1d10+(3))');
const spend = planConsumption(prepared.context, prepared.sourceContext, 'focus', 'attack', '', prepared.actorIssues);
assert.deepEqual(spend.issues, []);
assert.equal(spend.changes.find(c => c.path === 'system.uses.spent')?.after, 12, 'Current cost4; prepared maximum12');
const rest = planRecovery(actor, options, 'long', true);
assert.equal(rest.changes.find(c => c.itemId === 'focus' && c.path === 'system.uses.spent')?.after, 4, 'Recovery formula sees current proficiency');
assert.equal(JSON.stringify(actor), original);
const dice = evaluateCharacter(actor, { ...options, proficiencyMode: 'dice' });
assert.equal(rollFormula(findRoll(dice, 'save:wis')!), '1d20+5+1d4');
assert.equal(rollFormula(findRoll(dice, 'skill:prc')!), '1d20+5+1d8');
assert.equal(rollFormula(findRoll(dice, 'attack:focus:attack')!), '1d20+5+1d4');

const unknown = structuredClone(actor);
unknown.effects[0].system.changes = [change('abilities.wis.mod', '@origin.level')];
const missing = evaluateCharacter(unknown, options);
assert.equal(findRoll(missing, 'save:wis')?.check.formula, null);
assert.equal(findRoll(missing, 'skill:prc')?.check.formula, null);
assert.equal(missing.groups.find(g => g.id === 'activities')!.sections.flatMap(s => s.cells).find(c => c.id === 'damage-0')?.value, null);
assert.equal(missing.groups[0].sections.find(s => s.ruleId === 'character/passive')!.cells[0].value, 14);
console.log('Final inputs: current rolls/formulas, cached proficiency/DC/resources, dice mode and unresolved references PASS');

// An ordinary transferred proficiency effect changes preparation first; final
// proficiency is a separate later adjustment, never an extra grant from the name.
const stone = structuredClone(actor);
stone.effects = [{ system: { changes: [change('attributes.prof', 2)] } }];
stone.items.push({ _id: 'stone', type: 'equipment', name: 'Renamed mastery item', system: {
    type: { value: 'wondrous' }, equipped: true, attunement: 'required', attuned: true, properties: ['mgc'],
}, effects: [{ transfer: true, type: 'base', system: { changes: [
    { key: 'system.attributes.prof', type: 'add', value: 1, phase: 'initial' },
] } }] });
const mapped = evaluateCharacter(stone, options);
assert.deepEqual(mapped.calculation?.issues, []);
const mappedValue = (section: string, id: string) => mapped.groups[0].sections.find(s => s.ruleId === `character/${section}`)!.cells.find(c => c.id === id)!.value;
assert.equal(mappedValue('checks', 'baseProficiency'), 5, 'Class2 + initial1 + final2, ignoring persisted99');
assert.equal(mappedValue('saves', 'wis'), 5, 'Preparation uses proficiency3');
assert.equal(mapped.groups.find(g => g.id === 'features')!.sections.find(s => s.title === 'Focus')!.cells.find(c => c.id === 'uses')?.value, '5 / 13', 'Prepared resource limit uses proficiency3, not final5');
assert.equal(rollFormula(findRoll(mapped, 'save:wis')!), '1d20+5');
assert.equal(rollFormula(findRoll(mapped, 'skill:prc')!), '1d20+7');
assert.equal(rollFormula(findRoll(mapped, 'attack:focus:attack')!), '1d20+5');
assert.equal(mapped.groups.find(g => g.id === 'activities')!.sections.flatMap(s => s.cells).find(c => c.id === 'dc')?.value, 13);
stone.items.at(-1).system.attuned = false;
const suppressed = evaluateCharacter(stone, options);
assert.equal(rollFormula(findRoll(suppressed, 'save:wis')!), '1d20+4', 'Unattuned transfer contributes nothing');
assert.equal(rollFormula(findRoll(suppressed, 'skill:prc')!), '1d20+6');
console.log('Initial proficiency: class-derived base, transferred eligibility, prepared caches and final separation PASS');

const reference = structuredClone(actor);
reference.effects = [{ system: { changes: [
    { key: 'system.attributes.prof', type: 'add', value: '@prof', phase: 'initial' },
    { key: 'system.abilities.str.value', type: 'add', value: '@attributes.prof', phase: 'initial' },
] } }];
const baseReferences = prepareCharacterContext(reference, options);
assert.equal(baseReferences.context.proficiency, 4);
assert.equal(baseReferences.context.bindings['abilities.str.value'], 16, 'Initial references use class proficiency2, not earlier adjusted4');
reference.items = [];
const noClass = prepareCharacterContext(reference, options);
assert.equal(noClass.context.proficiency, null, 'Missing class context never promotes persisted prof99');
assert.ok(noClass.actorIssues.length);

// Native UsesField prepares item counters before activity counters, before final
// actor effects. Fresh formulas may read both counters without rebuilding them.
{
 const source=structuredClone(actor),feature=source.items[1];
 feature.system.activities.attack.uses={max:'@item.uses.max + @mod',spent:3,recovery:[{period:'lr',type:'loseAll'}]};
 feature.system.activities.attack.consumption={targets:[{type:'activityUses',value:'2'}]};
 feature.system.activities.attack.attack.bonus='@item.uses.value + @activity.uses.value';
 feature.system.activities.attack.damage.parts[0].custom.formula='1d6 + @activity.uses.value + @prof + @mod';
 feature.system.activities.utility={type:'utility',uses:{max:'@item.uses.max + 1',spent:2},roll:{formula:'@activity.uses.value + @item.uses.value + @prof'}};
 const before=structuredClone(source),model=evaluateCharacter(source,options);
 assert.equal(rollFormula(findRoll(model,'attack:focus:attack')!),'1d20+22','Prepared item4/activity11, current modifier5, cached item proficiency2');
 const {findFormulaRoll,formulaRoll}=await import('../rules/activities/formulas');
 assert.equal(formulaRoll(findFormulaRoll(model,'activity:focus:attack:damage-0')!),'1d6 + (11) + (4) + (5)');
 assert.equal(formulaRoll(findFormulaRoll(model,'activity:focus:utility:roll')!),'19');
 const prepared=prepareCharacterContext(source,options);
 const spend=planConsumption(prepared.context,prepared.sourceContext,'focus','attack','',prepared.actorIssues);
 assert.deepEqual(spend.issues,[]);
 assert.equal(spend.changes.find(c=>c.path==='system.activities.attack.uses.spent')?.after,5);
 const rest=planRecovery(source,options,'long',true);
 assert.equal(rest.changes.find(c=>c.path==='system.activities.attack.uses.spent')?.after,14,'Rest uses the same prepared activity limit');
 assert.deepEqual(source,before);
 feature.system.activities.attack.uses.max='@unknown';
 assert.equal(rollFormula(findRoll(evaluateCharacter(source,options),'attack:focus:attack')!),null,'Unmapped capacity never falls back to a persisted counter');
}

// Native RollConfigField ability selections: late choices affect fresh rolls,
// but cached skill totals, passives and initiative modifier stay prepared once.
{
    const source:any=structuredClone(actor);
    source.system.abilities.str.value=18;source.system.abilities.dex.value=12;source.system.abilities.cha.value=20;
    source.system.skills={acr:{ability:'dex',value:0}};source.system.tools={smith:{ability:'int',value:0}};
    source.system.attributes.init={ability:'dex'};source.system.attributes.concentration={ability:''};
    source.effects=[{system:{changes:[
        {key:'system.skills.acr.ability',value:'cha',type:'override',phase:'final'},
        {key:'system.tools.smith.ability',value:'str',type:'override',phase:'final'},
        {key:'system.attributes.concentration.ability',value:'cha',type:'override',phase:'final'},
        {key:'system.attributes.init.ability',value:'str',type:'override',phase:'final'},
        {key:'system.abilities.str.check.roll.bonus',value:'2',type:'add',phase:'final'},
    ]}}];
    const before=structuredClone(source),model=evaluateCharacter(source,options);
    assert.deepEqual(model.calculation?.issues,[]);
    assert.equal(findRoll(model,'skill:acr')?.check.ability,'cha');
    assert.equal(rollFormula(findRoll(model,'skill:acr')!),'1d20+5');
    assert.equal(findRoll(model,'tool:smith')?.check.ability,'str');
    assert.equal(rollFormula(findRoll(model,'tool:smith')!),'1d20+6');
    assert.equal(findRoll(model,'session:concentration')?.check.ability,'cha');
    assert.equal(rollFormula(findRoll(model,'session:concentration')!),'1d20+5');
    assert.equal(findRoll(model,'initiative:initiative')?.check.ability,'str');
    assert.equal(rollFormula(findRoll(model,'initiative:initiative')!),'1d20+3+0.18','Cached Dex+1 and fresh Str check bonus+2; current Str tie-breaker');
    const skills=model.groups[0].sections.find(section=>section.ruleId==='character/skills')!;
    assert.equal(skills.cells.find(cell=>cell.id==='acr')?.value,1,'Displayed cached total is not recalculated');
    assert.deepEqual(source,before);
    source.effects[0].system.changes[0].phase='initial';
    assert.equal(evaluateCharacter(source,options).groups[0].sections.find(section=>section.ruleId==='character/skills')!.cells.find(cell=>cell.id==='acr')?.value,5,'Initial selection feeds the prepared total');
}

{
    const source:any=structuredClone(actor);
    source.effects=[{system:{changes:[{key:'system.attributes.concentration.ability',value:'@{origin.ability}',type:'override',phase:'final'},
        {key:'system.attributes.init.ability',value:'@{origin.ability}',type:'override',phase:'final'}]}}];
    const model=evaluateCharacter(source,options);
    assert.equal(rollFormula(findRoll(model,'session:concentration')!),null,'Unknown effect selection must not silently revert to Constitution');
    assert.equal(rollFormula(findRoll(model,'initiative:initiative')!),null,'Unknown effect selection must not silently revert to Dexterity');
}
console.log('Roll ability selectors: both phases, fresh defaults, cached totals and unavailable references PASS');

// Native prepared Proficiency objects remain cached even when final actor
// proficiency changes fresh skill/tool rolls. Explicit flat/term/dice references
// share one registry, independent of persisted object-shaped caches.
{
    const {executionBindings,executionExpressions}=await import('../rules/shared/phase-values');
    const source:any=structuredClone(actor);
    source.items[0].system.levels=5;
    source.flags={dnd5e:{remarkableAthlete:true}};
    source.system.skills={acr:{ability:'dex',value:1,prof:{flat:999,multiplier:9}}};
    source.system.tools={smith:{ability:'int',value:1}};
    source.system.abilities.wis.proficient=1;
    source.effects=[{system:{changes:[
        {key:'system.attributes.prof',type:'add',value:2,phase:'final'},
        {key:'system.attributes.hp.temp',type:'override',value:'@skills.acr.prof.flat + @abilities.wis.save.prof.flat',phase:'final'},
    ]}}];
    const configured={...options,rulesVersion:'legacy' as const},prepared=prepareCharacterContext(source,configured);
    assert.deepEqual(prepared.actorIssues,[]);
    const bindings=executionBindings(prepared.context),expressions=executionExpressions(prepared.context);
    assert.equal(bindings['skills.acr.prof.flat'],3);
    assert.equal(bindings['skills.acr.prof.multiplier'],1);
    assert.equal(bindings['skills.acr.prof'],3);
    assert.equal(bindings['abilities.str.check.prof.flat'],2,'Remarkable Athlete rounds half proficiency up');
    assert.equal(bindings['abilities.wis.save.prof.flat'],3);
    assert.equal(bindings['tools.smith.prof.flat'],3);
    assert.equal(bindings['attributes.init.prof.flat'],2);
    assert.equal(bindings['attributes.hp.temp'],6);
    assert.equal(rollFormula(findRoll(evaluateCharacter(source,configured),'skill:acr')!),'1d20+7','Fresh skill proficiency changes while its prepared object stays cached');
    assert.equal(expressions['skills.acr.prof.dice'],'1d6');
    const dice=prepareCharacterContext(source,{...configured,proficiencyMode:'dice'});
    assert.deepEqual(dice.actorIssues,[]);
    assert.equal(executionExpressions(dice.context)['abilities.str.check.prof'],'ceil(1d6 / 2)');
    assert.equal(executionExpressions(dice.context)['skills.acr.prof.term'],'1d6');
    assert.equal(executionBindings(dice.context)['skills.acr.prof'],undefined,'Dice proficiency is not a deterministic flat alias');
    assert.equal(executionBindings(dice.context)['skills.acr.prof.flat'],3);
    assert.equal((source.system.skills.acr.prof as any).flat,999,'Source cache is untouched');
}

// Native preparation caches concentration.save and initiative.mod independently
// of later ability changes, displayed totals and fresh concentration rolls.
{
    const {executionBindings}=await import('../rules/shared/phase-values');
    const source:any=structuredClone(actor);
    source.system.attributes.init={ability:'dex',mod:999};
    source.system.attributes.concentration={ability:'con',save:999,roll:{bonus:'1d4 + 2'}};
    source.effects=[{system:{changes:[
        {key:'system.attributes.init.mod',type:'override',value:7,phase:'final'},
        {key:'system.attributes.concentration.save',type:'override',value:12,phase:'final'},
        {key:'system.attributes.hp.temp',type:'override',value:'@attributes.init.mod + @attributes.concentration.save',phase:'final'},
        {key:'system.abilities.con.mod',type:'add',value:3,phase:'final'},
    ]}}];
    const original=structuredClone(source),prepared=prepareCharacterContext(source,options);
    assert.deepEqual(prepared.actorIssues,[]);
    const values=executionBindings(prepared.context),model=evaluateCharacter(source,options);
    assert.equal(values['attributes.init.mod'],7);
    assert.equal(values['attributes.concentration.save'],12);
    assert.equal(values['attributes.hp.temp'],4,'Final formulas read the phase-entry caches, not earlier final writes');
    assert.equal(values['attributes.init.total'],2,'Changing the modifier does not repeat prepared totals');
    assert.equal(rollFormula(findRoll(model,'initiative:initiative')!),'1d20+7+0.14');
    assert.match(rollFormula(findRoll(model,'session:concentration')!)!,/^1d20\+5/,'Fresh concentration reads the current ability, not the overridden cached save');
    assert.match(rollFormula(findRoll(model,'session:concentration')!)!,/1d4/);
    assert.deepEqual(source,original);
}

// Item Proficiency is prepared before final actor effects. Resource formulas
// and fresh item rolls share that object, rather than source caches or final prof.
{
 const source=structuredClone(actor),feature=source.items[1];
 feature.system.prof={flat:999,multiplier:999};
 feature.system.uses={max:'@item.prof.flat + @item.prof.multiplier + 4',spent:1};
 feature.system.activities.utility={type:'utility',uses:{max:'@item.prof + 2',spent:1},roll:{formula:'@item.prof.flat + @item.prof.multiplier + @prof'}};
 const before=structuredClone(source),model=evaluateCharacter(source,options);
 assert.equal(model.groups.find(g=>g.id==='features')!.sections.find(s=>s.title==='Focus')!.cells.find(c=>c.id==='uses')?.value,'6 / 7');
 const {findFormulaRoll,formulaRoll}=await import('../rules/activities/formulas');
 assert.equal(formulaRoll(findFormulaRoll(model,'activity:focus:utility:roll')!),'7','Cached item2, multiplier1, current actor4');
 const prepared=prepareCharacterContext(source,options);
 const {preparedResourceBindings}=await import('../rules/shared/resources');
 const featureItem=prepared.context.owned.find(i=>i._id==='focus')!;
 assert.equal(preparedResourceBindings(prepared.context,featureItem)['item.prof.flat'],2);
 const diceModel=evaluateCharacter(source,{...options,proficiencyMode:'dice'});
 assert.equal(diceModel.groups.find(g=>g.id==='features')!.sections.find(s=>s.title==='Focus')!.cells.find(c=>c.id==='uses')?.value,'6 / 7','Deterministic prepared capacity in dice mode');
 assert.deepEqual(source,before);
 feature.system.activities.utility.roll.formula='1d6 + @item.prof';
 const afterFormulaChange=structuredClone(source);
 assert.match(formulaRoll(findFormulaRoll(evaluateCharacter(source,{...options,proficiencyMode:'dice'}),'activity:focus:utility:roll')!)!,/1d4/,'Fresh item alias retains captured proficiency die');
 assert.deepEqual(source,afterFormulaChange);
}
console.log('Prepared item proficiency: resource capacities, fresh aliases, dice mode and source preservation PASS');

// One shared table exercises native item families, explicit expertise, training
// fallback and final trait changes. The prepared object cannot leak across items.
{
 const source=structuredClone(actor);source.effects=[];
 source.system.traits={weaponProf:{value:['sim']},armorProf:{value:['shl']}};
 source.system.tools={thief:{value:2},art:{value:1}};
 const cases:[string,string,Record<string,unknown>,number|null][]=[
  ['natural','weapon',{type:{value:'natural'}},1],['simple','weapon',{type:{value:'simpleM'}},1],
  ['martial','weapon',{type:{value:'martialM'}},0],['expert','weapon',{proficient:2,type:{value:'martialM'}},2],
  ['shield','equipment',{type:{value:'shield'}},1],['heavy','equipment',{type:{value:'heavy'}},0],
  ['clothes','equipment',{type:{value:'clothing'}},1],['tools','tool',{type:{value:'art',baseItem:'thief'}},2],
  ['feature','feat',{},1],['spell','spell',{level:0},1],['potion','consumable',{},0],
  ['loot','loot',{},null],['invalid','weapon',{proficient:'invalid'},null],
 ];
 source.items.push(...cases.map(([id,type,system])=>({_id:id,name:id,type,system:{...system,prof:{flat:999}}})));
 source.effects=[{name:'Late training',system:{changes:[{key:'system.traits.weaponProf.value',value:'mar',type:'add',phase:'final'},change('attributes.prof',2)]}}];
 const before=structuredClone(source),prepared=prepareCharacterContext(source,options);
 const {itemFormulaContext}=await import('../rules/shared/item-proficiency');
 for(const [id,,_,expected]of cases){
  const item=prepared.context.owned.find(i=>i._id===id)!;
  const scoped=itemFormulaContext(prepared.context,item);
  assert.equal(scoped.bindings['item.prof.multiplier'],expected??undefined,id);
  assert.equal(scoped.bindings['item.prof.flat'],expected===null?undefined:2*expected,id);
 }
 const first=itemFormulaContext(prepared.context,prepared.context.owned.find(i=>i._id==='expert')!);
 const second=itemFormulaContext(first,prepared.context.owned.find(i=>i._id==='loot')!);
 assert.equal(second.bindings['item.prof.flat'],undefined,'No aliases from another item');
 assert.equal(second.expressions['item.prof'],undefined);
 assert.deepEqual(source,before);
}
console.log('Item training table: native families, expertise, cached traits, unavailable input and item isolation PASS');

// Currency fields accept fractions in effects, round during preparation, and
// retain final fractions without recomputing already-prepared encumbrance.
{
 const source=structuredClone(actor);source.effects=[];source.items=source.items.slice(0,1);
 source.system.currency={gp:10.8,sp:2};
 source.effects=[{name:'Coin effects',system:{changes:[
  {key:'system.currency.gp',type:'add',value:'1.7',phase:'initial'},
  {key:'system.currency.sp',type:'add',value:'@currency.gp',phase:'initial'},
  {key:'system.currency.gp',type:'add',value:50.5,phase:'final'},
  {key:'system.attributes.hp.temp',type:'override',value:'@currency.gp + @currency.sp',phase:'final'},
 ]}}];
 const before=structuredClone(source),opts={...options,metricWeight:false,currencyWeight:true,encumbranceMode:'variant' as const};
 const prepared=prepareCharacterContext(source,opts),model=evaluateCharacter(source,opts);
 const currency=model.groups[0].sections.find(s=>s.ruleId==='character/currency')!;
 assert.equal(currency.cells.find(c=>c.id==='gp')?.value,62.5);
 assert.equal(currency.cells.find(c=>c.id==='sp')?.value,12,'Initial references see10.8, then floor12.8');
 assert.equal(currency.cells.find(c=>c.id==='gp')?.edit?.value,10.8,'Control retains source value');
 const {executionBindings}=await import('../rules/shared/phase-values');
 const bindings=executionBindings(prepared.context);
 assert.equal(bindings['currency.gp'],62.5);
 assert.equal(bindings['attributes.hp.temp'],24,'Same-phase references see prepared12+12');
 assert.equal(bindings['attributes.encumbrance.value'],0.5,'Final coins do not change cached weight rounded to tenths');
 assert.deepEqual(source,before);
}
console.log('Currency rule family: effect phases, rounding, weight cache, formula references and source controls PASS');
{
 const source=structuredClone(actor);source.effects=[];source.system.currency={cp:1,sp:2,ep:3,gp:4,pp:5};
 source.effects=[{system:{changes:[
  {key:'system.currency.cp',type:'subtract',value:10,phase:'initial'},
  {key:'system.currency.pp',type:'override',value:1.25,phase:'final'},
 ]}}];
 const {executionBindings}=await import('../rules/shared/phase-values');
 const values=executionBindings(prepareCharacterContext(source,options).context);
 assert.deepEqual(['cp','sp','ep','gp','pp'].map(key=>values['currency.'+key]),[0,2,3,4,1.25]);
 source.system.currency='malformed';
 const before=structuredClone(source),prepared=prepareCharacterContext(source,options);
 assert.equal(executionBindings(prepared.context)['currency.cp'],undefined,'Malformed parent cannot become a zero balance');
 assert.ok(prepared.actorIssues.some(issue=>/currency/i.test(issue)));
 assert.deepEqual(source,before);
}
