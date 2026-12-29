import assert from 'node:assert/strict';
import { evaluateCharacter } from '../rules/evaluate';
import { buildRulesContext } from '../rules/shared/context';
import { baseMaximumHP, baseHitDice } from '../rules/shared/health';

const actor = {
    type: 'character', name: 'Base health',
    system: { abilities: { con: { value: 14 }, str: { value: 17 } }, attributes: { hp: { max: null, value: 20, bonuses: { level: '1', overall: '2' } } } },
    items: [{ _id: 'f', name: 'Fighter', type: 'class', system: { identifier: 'fighter', levels: 5,
        hd: { denomination: 'd10', spent: 2, additional: '' }, advancement: [
            { type: 'HitPoints', value: { '1': 'max', '2': 'avg', '3': 'avg', '4': 'avg', '5': 'avg' } },
        ] } }],
    effects: [
        { _id: 'e', name: 'Visible bonus', disabled: false, changes: [{ key: 'system.abilities.str.value', mode: 2, value: '2' }] },
        { _id: 'secret', name: 'Hidden curse', system: { isConcealed: true }, changes: [] },
    ],
};
const before = JSON.stringify(actor), context = buildRulesContext(actor);
assert.equal(context.bindings['abilities.con.mod'], 2);
assert.equal(baseMaximumHP(context).value, 51, '10 + 4*6 + 5*2 + 5*1 + 2');
assert.equal(baseHitDice(context), '3 / 5 d10');
const model = evaluateCharacter(actor);
const health = model.groups[0].sections.find(section => section.ruleId === 'character/health')!;
assert.equal(health.cells.find(cell => cell.id === 'baseMax')?.value, 51);
assert.equal(health.cells.find(cell => cell.id === 'max')?.value, 51, 'Mapped maximum includes the temporary maximum adjustment');
const abilities = model.groups[0].sections.find(section => section.ruleId === 'character/abilities')!;
assert.equal(abilities.cells.find(cell => cell.id === 'str-mod')?.value, 3, 'Raw bonus is shown, not silently applied to base values');
assert.ok(JSON.stringify(model).includes('Visible bonus'));
assert.ok(!JSON.stringify(model).includes('Hidden curse'));
assert.ok(model.calculation?.issues.some(issue=>issue.includes('visibility')), 'Hidden contribution uncertainty stays explicit in calculation details');
assert.equal(JSON.stringify(actor), before);

const missing = structuredClone(actor);
delete (missing.items[0].system.advancement[0].value as Record<string, string>)['4'];
assert.equal(baseMaximumHP(buildRulesContext(missing)).value, null);
const overridden = { ...actor, system: { attributes: { hp: { max: 40, bonuses: { level: '999' } } } } };
assert.equal(baseMaximumHP(buildRulesContext(overridden)).value, 40, 'A stored max override does not add advancement HP again');
const lowCon = structuredClone(actor);
lowCon.system.abilities.con.value = 1;
assert.equal(baseMaximumHP(buildRulesContext(lowCon)).value, 16, 'Native minimum 1 HP per advancement level, plus configured bonuses');
const extraClass = structuredClone(actor);
extraClass.items.push({ ...structuredClone(actor.items[0]), _id: 'other', system: { ...structuredClone(actor.items[0].system), identifier: 'other', hd: { denomination: 'd10', spent: 9, additional: '' } } });
assert.equal(baseHitDice(buildRulesContext(extraClass)), '3 / 10 d10', 'Clamp each class before combining shared denominations');
extraClass.items[1].system.hd.additional = '-10';
assert.equal(baseHitDice(buildRulesContext(extraClass)), '3 / 5 d10', 'Native maximum clamps negative adjusted class pools');
console.log('D&D health/effects table: base HP/HD, modifiers, overrides, missing choices and concealed effects PASS');

// Prepared actor roll references exist without any final-phase active effect.
{
 const {findFormulaRoll,formulaRoll}=await import('../rules/activities/formulas');
 const source:any={_id:'hero',type:'character',system:{abilities:{str:{value:16},dex:{value:12},con:{value:14}},attributes:{hp:{max:30,value:40,temp:3},ac:{override:15}},skills:{ath:{value:1,ability:'str'}}},items:[
  {_id:'fighter',type:'class',system:{identifier:'fighter',levels:5}},
  {_id:'feature',type:'feat',system:{activities:{utility:{type:'utility',roll:{formula:'@attributes.hp.value + @attributes.hp.max + @attributes.ac.value + @skills.ath.total'}}}}}
 ],effects:[]};
 const original=JSON.stringify(source),options={rulesVersion:'modern' as const,proficiencyMode:'bonus' as const};
 const result=()=>{const roll=findFormulaRoll(evaluateCharacter(source,options),'activity:feature:utility:roll');return roll?formulaRoll(roll):null;};
 assert.equal(result(),'81','30 clamped HP +30 maximum +15 AC +6 Athletics');
 assert.equal(JSON.stringify(source),original);
 source.effects=[{system:{changes:[{key:'system.attributes.attunement.max',type:'add',phase:'final',value:'1'}]}}];
 assert.equal(result(),'81','Unrelated final effect does not enable or change prepared references');
 source.effects[0].system.changes.push({key:'system.attributes.hp.max',type:'add',phase:'final',value:'5'});
 assert.equal(result(),'86','Fresh max changes while current HP remains cached at30');
 source.effects[0].system.changes[1].value='@unknown';
 assert.equal(result(),null,'Unresolved final field cannot fall back to prepared maximum');
}

// Current HP/temp and death-counter effects use native NumberField constraints,
// and the prepared health state is shared even without a final-phase change.
{
 const {prepareCharacterContext}=await import('../rules/evaluate');
 const {deathSaveState}=await import('../rules/shared/death-save');
 const {planDamage}=await import('../rules/shared/damage');
 const source:any={_id:'hero',type:'character',system:{attributes:{hp:{max:20,value:30,temp:0},death:{success:0,failure:0}}},items:[],effects:[{system:{changes:[
  {key:'system.attributes.hp.value',type:'add',value:'5'},
  {key:'system.attributes.hp.temp',type:'add',value:'4'},
  {key:'system.attributes.death.failure',type:'add',value:'1'}
 ]}}]};
 const options={rulesVersion:'modern' as const,proficiencyMode:'bonus' as const};
 const original=JSON.stringify(source),prepared=prepareCharacterContext(source,options);
 assert.deepEqual(prepared.actorIssues,[]);
 assert.equal((prepared.context.actor.system as any).attributes.hp.value,20,'Initial current HP clamps to prepared maximum');
 assert.equal(planDamage(prepared.context,prepared.sourceContext,[{type:'untyped',amount:6,properties:[]}],1,prepared.actorIssues).hp,18,'Damage spends four temporary HP then two current HP');
 assert.equal(JSON.stringify(source),original);
 source.system.attributes.hp.max=0;source.effects[0].system.changes.push({key:'system.attributes.death.success',type:'add',phase:'final',value:'1'});
 const zero=prepareCharacterContext(source,options);
 assert.deepEqual(deathSaveState(zero.context),{hp:0,success:1,failure:1});
 source.effects[0].system.changes.at(-1).value='3';
 assert.equal(deathSaveState(prepareCharacterContext(source,options).context),null,'Final counters govern eligibility');
 source.effects=[];source.system.attributes.hp.value=null;
 assert.equal((prepareCharacterContext(source,options).context.actor.system as any).attributes.hp.value,0,'Native nullable current HP prepares as zero');
}
