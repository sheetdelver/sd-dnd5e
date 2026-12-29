import assert from 'node:assert/strict';
import { evaluateCharacter, prepareCharacterContext } from '../rules/evaluate';
import { damageDefenses, planDamage } from '../rules/shared/damage';
import { findRoll, rollFormula } from '../rules/shared/rolls';
import { composeFinalTraits } from '../rules/effects/final-traits';
import { planEffects } from '../rules/effects/plan';
import { buildRulesContext } from '../rules/shared/context';

// Native6.1.2 Traits.prepareResistImmune runs before final AEs. Foundry14.371
// SetField compares literal deltas before StringField cleaning; it does not
// re-normalize immunity/resistance sets or recalculate conditions afterward.
const change = (key: string, value: unknown, type = 'add', extra = {}) => ({ key: `system.traits.${key}`, value, type, phase: 'final', ...extra });
const actor: any = { type: 'character', system: {
    abilities: Object.fromEntries(['str','dex','con','int','wis','cha'].map(key => [key, { value: 14 }])),
    attributes: { hp: { value: 20, max: 20, temp: 0 } },
    traits: { dr: { value: ['fire', 'cold'], bypasses: [] }, di: { value: ['fire'] },
        languages: { value: ['common'], custom: 'Reads runes' }, armorProf: { value: ['lgt'] } },
}, items: [{ _id: 'class', type: 'class', system: { identifier: 'fighter', levels: 3 } }], effects: [
    { _id: 'poison', name: 'Poisoned', type: 'condition', statuses: ['poisoned'], system: { type: 'poisoned' } },
    { name: 'Late traits', system: { changes: [
        change('di.value', 'fire', 'subtract'), change('dr.value', '["fire","slashing"]'),
        change('dr.bypasses', 'mgc'), change('ci.value', 'poisoned'),
        change('languages.value', '["elvish","dwarvish"]'), change('languages.custom', '; Speaks softly'),
        change('armorProf.value', 'med'),
    ] } },
] };
const before = structuredClone(actor), options = { rulesVersion: 'modern' as const, proficiencyMode: 'bonus' as const };
const prepared = prepareCharacterContext(actor, options), model = evaluateCharacter(actor, options);
assert.deepEqual(actor, before, 'Preparation must not mutate authorized source');
assert.deepEqual(prepared.actorIssues, []);
const defense = damageDefenses(prepared.context);
assert.deepEqual(defense.traits.di.value, []);
assert.deepEqual(defense.traits.dr.value, ['cold', 'fire', 'slashing']);
assert.deepEqual(defense.traits.dr.bypasses, ['mgc']);
assert.equal(prepared.context.conditions?.statuses.has('poisoned'), true, 'Late immunity does not repeat condition removal');
assert.match(rollFormula(findRoll(model, 'ability:str')!, {})!, /2d20kl/, 'Existing poison still affects checks');
const section = (id: string) => model.groups.flatMap(g => g.sections).find(s => s.ruleId === id)!;
assert.match(String(section('character/training').cells.find(c => c.id === 'languages')?.value), /Elvish.*Dwarvish.*Reads runes; Speaks softly/);
assert.equal(section('character/training').cells.find(c => c.id === 'armor')?.state, 'calculated');
assert.match(String(section('character/traits').cells.find(c => c.id === 'ci')?.value), /Poisoned/);
const damage = (type: string, properties: string[] = []) => planDamage(prepared.context, prepared.sourceContext, [{ type, amount: 8, properties }], 1, prepared.actorIssues);
assert.equal(damage('fire').amount, 4);
assert.equal(damage('slashing', ['mgc']).amount, 8);
assert.equal(damage('slashing').amount, 4);

// Removing an immunity does NOT resurrect the resistance removed before final.
const removed = structuredClone(actor); removed.effects = [{ system: { changes: [change('di.value', 'fire', 'subtract')] } }];
assert.deepEqual(damageDefenses(prepareCharacterContext(removed).context).traits.dr.value, ['cold']);
// Adding ALL after preparation does NOT erase a late specific entry or resistance.
const all = structuredClone(removed); all.effects[0].system.changes = [change('di.value', 'ALL')];
assert.deepEqual(damageDefenses(prepareCharacterContext(all).context).traits.di.value, ['fire', 'ALL']);
assert.deepEqual(damageDefenses(prepareCharacterContext(all).context).traits.dr.value, ['cold']);
// Petrification grants are prepared once, then a final override can replace them.
const stone = structuredClone(removed); stone.effects.push({ type: 'condition', statuses: ['petrified'], system: { type: 'petrified' } });
stone.effects[0].system.changes = [change('dr.value', '["cold"]', 'override'), change('ci.value', 'poisoned', 'subtract')];
const petrified = prepareCharacterContext(stone);
assert.deepEqual(damageDefenses(petrified.context).traits.dr.value, ['cold']);
assert.equal(petrified.context.conditions?.statuses.has('petrified'), true);
assert.deepEqual(petrified.context.finalTraits?.['system.traits.ci.value'].value, ['diseased']);

// Shared operations, explicit priorities and unsupported operands; no individual
// field tests needed for every path in the registry.
const composed = (changes: any[]) => {
    const source = structuredClone(removed); source.system.traits.languages.value = ['common'];
    source.effects = [{ system: { changes } }];
    const context = buildRulesContext(source);
    return composeFinalTraits(context, planEffects(context));
};
assert.deepEqual(composed([change('languages.value','["common","elvish"]','upgrade'),change('languages.value','common','downgrade',{priority:100})])[0].value, ['common']);
assert.deepEqual(composed([change('languages.value',' common ','subtract')])[0].value, ['common'], 'Compare before trimming');
assert.deepEqual(composed([change('languages.value','-common')])[0].value, [], 'D&D wraps SetField addition with signed member removal');
assert.deepEqual(composed([change('languages.value','elvish','multiply')])[0].value, ['common']);
assert.deepEqual(composed([change('languages.value','elvish','add',{priority:20}),change('languages.value','dwarvish','override',{priority:10})])[0].value, ['dwarvish','elvish']);
assert.ok(composed([change('languages.value','@missing')])[0].reason);
assert.deepEqual(composed([change('languages.value','elvish','add',{replacement:'origin'})])[0].value,['common','elvish']);
assert.ok(composed([change('languages.value','@origin.language','add',{replacement:'origin'})])[0].reason);
assert.ok(composed([change('languages.value','elvish','custom')])[0].reason);
const invalid = structuredClone(actor); invalid.effects[1].system.changes = [change('dr.value','@missing')];
const failed = prepareCharacterContext(invalid), failedModel = evaluateCharacter(invalid);
assert.ok(failed.actorIssues.length);
assert.equal(failedModel.groups.flatMap(g=>g.sections).find(s=>s.ruleId==='character/traits')?.cells.find(c=>c.id==='dr')?.state,'pending');
assert.ok(planDamage(failed.context,failed.sourceContext,[{type:'fire',amount:8,properties:[]}],1,failed.actorIssues).issues.length);
const disabled = structuredClone(invalid); disabled.effects[1].disabled = true;
assert.deepEqual(prepareCharacterContext(disabled).context.finalTraits, {});
// Final predicates read normalized phase-entry traits, never preceding final writes.
const filtered = structuredClone(removed);
filtered.effects[0].system.changes = [change('dr.value','fire'), change('languages.value','elvish','add',
    { conditions: JSON.stringify({ k: 'traits.dr.value', o: 'has', v: 'fire' }) })];
const filteredResult = prepareCharacterContext(filtered);
assert.deepEqual(filteredResult.context.finalTraits?.['system.traits.languages.value'].value, ['common']);
assert.deepEqual(filteredResult.actorIssues, []);
const broken = structuredClone(removed); broken.system.traits.di.value = { unknown: true };
broken.effects[0].system.changes = [change('dr.value','cold')];
assert.ok(prepareCharacterContext(broken).context.finalTraits?.['system.traits.dr.value'].reason);
console.log('Final trait collections: PASS');

// ActiveEffect5e's SetField wrapper treats negative add members as removals in
// both phases. Do not use bare SetField union semantics for the final projection.
for(const phase of ['initial','final']){
 const input=structuredClone(actor);input.effects=[{type:'base',system:{changes:[change('dr.value','["-fire","acid"]','add',{phase})]}}];
 const saved=JSON.stringify(input),result=damageDefenses(prepareCharacterContext(input,options).context);
 assert.deepEqual(result.traits.dr.value,['cold','acid'],`Native signed Set add in ${phase}`);
 assert.equal(JSON.stringify(input),saved);
}
