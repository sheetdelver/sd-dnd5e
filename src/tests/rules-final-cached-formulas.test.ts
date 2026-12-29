import assert from 'node:assert/strict';
import { prepareCharacterContext, evaluateCharacter } from '../rules/evaluate';
import { executionBindings } from '../rules/shared/phase-values';
import { findFormulaRoll } from '../rules/activities/formulas';

// Native6.1.2 Character/Attributes/Common prepare HP, speed, encumbrance and DC
// before final effects; these input FormulaFields retain their expressions.
const change = (key: string, value: unknown, type = 'add', phase = 'final') => ({ key: `system.${key}`, value, type, phase });
const actor: any = { type: 'character', system: {
    abilities: Object.fromEntries(['str','dex','con','int','wis','cha'].map(key => [key, { value: 14 }])),
    attributes: { hp: { value: 20, bonuses: { level: '1', overall: '2' } }, movement: { speeds: { walk: '30' }, bonus: '5', units: 'ft' } },
    traits: { size: 'med' }, bonuses: { spell: { dc: '3' } }, currency: {},
}, items: [
    { _id: 'class', name: 'Wizard', type: 'class', system: { identifier: 'wizard', levels: 5, hd: { denomination: 'd6' },
        spellcasting: { progression: 'full', ability: 'int' }, advancement: [{ type: 'HitPoints', value: { 1:'max',2:'avg',3:'avg',4:'avg',5:'avg' } }] } },
    { _id: 'feature', type: 'feat', system: { activities: { heal: { type: 'heal', healing: {
        custom: { enabled: true, formula: '@attributes.hp.bonuses.overall + @attributes.encumbrance.multipliers.maximum' }, types: ['healing'],
    } } } } },
], effects: [{ name:'Initial capacity', system:{changes:[change('attributes.encumbrance.bonuses.maximum','10','add','initial')]} }] };
const options = { rulesVersion:'modern' as const, proficiencyMode:'bonus' as const, distanceUnit:'ft' as const, metricWeight:false, currencyWeight:false, encumbrance:'none' as const };
const baseline = evaluateCharacter(actor,options);
actor.effects.push({name:'Late retained formulas',system:{changes:[
    change('attributes.hp.bonuses.level','5'), change('attributes.hp.bonuses.overall','8'),
    change('attributes.movement.bonus','100'), change('attributes.encumbrance.bonuses.maximum','1000'),
    change('attributes.encumbrance.multipliers.maximum','2','multiply'), change('bonuses.spell.dc','4'),
]}});
const original=structuredClone(actor), prepared=prepareCharacterContext(actor,options), model=evaluateCharacter(actor,options);
assert.deepEqual(actor,original);
assert.deepEqual(prepared.actorIssues,[]);
const section=(m:typeof model,id:string)=>m.groups.flatMap(g=>g.sections).find(s=>s.ruleId===id)!;
for(const id of ['character/health','character/movement','character/carrying','character/casting-class']) {
    assert.ok(section(model,id),id);
    assert.deepEqual(section(model,id).cells.map(c=>c.value),section(baseline,id).cells.map(c=>c.value),`${id}: final inputs do not reprepare cached outputs`);
}
assert.equal(section(model,'character/health').cells.find(c=>c.id==='baseMax')?.value,39);
assert.equal(section(model,'character/carrying').cells.find(c=>c.id==='capacity')?.value,'220 lb');
assert.equal(section(model,'character/casting-class').cells.find(c=>c.id==='saveDC')?.value,16);
const bindings=executionBindings(prepared.context);
assert.equal(bindings['attributes.hp.bonuses.level'],6);
assert.equal(bindings['attributes.hp.bonuses.overall'],10);
assert.equal(bindings['attributes.encumbrance.bonuses.maximum'],1010);
assert.equal(bindings['attributes.encumbrance.multipliers.maximum'],2,'Default multiplier is one');
assert.equal(bindings['bonuses.spell.dc'],7);
assert.equal(findFormulaRoll(model,'activity:feature:heal:damage-0')?.formula,'12','Fresh activity references use final expressions');

const unchangedReference=structuredClone(actor);
unchangedReference.effects[1].system.changes=[change('attributes.hp.bonuses.overall','@attributes.hp.bonuses.level + 8','override')];
assert.equal(executionBindings(prepareCharacterContext(unchangedReference,options).context)['attributes.hp.bonuses.overall'],9,'Unchanged registered fields remain referenceable');
assert.equal(findFormulaRoll(baseline,'activity:feature:heal:damage-0')?.formula,'3','The same field registry serves base expressions');
const linked=structuredClone(actor);
linked.effects[1].system.changes=[change('attributes.hp.bonuses.overall','@attributes.hp.bonuses.level + @prof','override'),
    change('attributes.hp.bonuses.level','@abilities.con.mod + 1','override'),change('attributes.prof',1)];
const current=prepareCharacterContext(linked,options);
assert.equal(executionBindings(current.context)['attributes.hp.bonuses.overall'],7,'Forward dependencies use current numeric bindings');
const cycle=structuredClone(linked);cycle.effects[1].system.changes=[
    change('attributes.hp.bonuses.level','@attributes.hp.bonuses.overall','override'),
    change('attributes.hp.bonuses.overall','@attributes.hp.bonuses.level','override')];
const cyclic=prepareCharacterContext(cycle,options);
assert.equal(executionBindings(cyclic.context)['attributes.hp.bonuses.overall'],undefined);
assert.equal(findFormulaRoll(evaluateCharacter(cycle,options),'activity:feature:heal:damage-0'),undefined);
assert.equal(section(evaluateCharacter(cycle,options),'activities/heal').cells.find(c=>c.id==='damage-0')?.state,'pending');
const unknown=structuredClone(actor);unknown.effects[1].system.changes=[change('attributes.hp.bonuses.overall','@unknown','override')];
assert.equal(executionBindings(prepareCharacterContext(unknown,options).context)['attributes.hp.bonuses.overall'],undefined);
assert.equal(section(evaluateCharacter(unknown,options),'character/health').cells.find(c=>c.id==='baseMax')?.value,
    section(baseline,'character/health').cells.find(c=>c.id==='baseMax')?.value,'An unknown later expression does not invalidate cached HP');
console.log('Final retained formulas: cached outputs, current references, defaults, dependencies and cycles PASS');

const late = structuredClone(actor);
late.effects[1].system.changes = [change('attributes.ac.bonus','3'),change('attributes.ac.min','20','override'),
 change('attributes.movement.speeds.walk','10'),change('attributes.movement.multiplier',3),
 change('attributes.ac.calcs','mage','add'),change('attributes.senses.ranges.darkvision',90,'override')];
const result = prepareCharacterContext(late,options), lateModel=evaluateCharacter(late,options), refs=executionBindings(result.context);
assert.deepEqual(result.actorIssues,[]);
assert.equal(refs['attributes.ac.bonus'],3);
assert.equal(refs['attributes.ac.min'],20);
assert.equal(refs['attributes.ac.value'],12,'Late AC bonus and calculation list do not rebuild AC');
assert.equal(refs['attributes.movement.speeds.walk'],45,'Speed starts from prepared35');
assert.equal(refs['attributes.movement.max'],35,'Max speed remains a prepared cache');
assert.equal(section(lateModel,'character/movement').cells[0].value,'45 ft');
assert.equal(section(lateModel,'character/senses').cells[0].value,'90 ft');
assert.ok(result.context.finalTraits?.['system.attributes.ac.calcs'].value?.includes('mage'));
