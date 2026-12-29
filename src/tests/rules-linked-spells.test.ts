import activityLimitNative from '../../docs/audits/evidence/2026-12-01-activity-scaling-limits.json';
import assert from 'node:assert/strict';
import {evaluateCharacter, prepareCharacterContext} from '../rules/evaluate';
import {CAST_ENCHANTMENT_ID} from '../rules/activities/spell-cache';
import {linkedSpell} from '../rules/activities/linked-spell';
import {planConsumption, consumptionDescriptor} from '../rules/activities/consumption';
import {findFormulaRoll, formulaRoll} from '../rules/activities/formulas';
import {findRoll, rollFormula} from '../rules/shared/rolls';
import {record} from '../rules/shared/source';
import {ConsumptionCommands} from '../server/commands/consumption';
import {CommandJournal} from '../server/commands/journal';
import {temporaryHpRuntime} from './fixtures/temporary-hp-runtime';
import {setProjectedValue} from '../rules/effects/project';
import {simpleSlotCast,simpleLimitedUse} from '../rules/shared/quick-cast';

// Native6.1.2 CastActivity cache shape and ActivityMixin consumption semantics.
// These fixtures model an already-created cache, not a native use-hook execution.
const actor: any = {_id: 'hero', type: 'character', system: {abilities: {int: {value: 16}}, attributes: {spellcasting: 'int'}, spells: {spell1: {value: 4}}}, items: [
    {_id: 'wizard', type: 'class', system: {identifier: 'wizard', levels: 3, spellcasting: {progression: 'full', ability: 'int'}}},
    {_id: 'wand', name: 'Wand', type: 'equipment', system: {identifier: 'wand', properties: ['mgc'], quantity: 1, uses: {max: '7', spent: 0}, activities: {
        cast: {_id: 'cast', type: 'cast', spell: {uuid: 'Compendium.test.spells.Item.bolt', level: 2, properties: ['material'], challenge: {override: true, attack: '7'}}, activation: {override: true, type: 'bonus', value: 1, condition: ''}, range: {override: true, value: '30', units: 'ft', special: ''}, consumption: {targets: [{type: 'itemUses', value: '1', scaling: {mode: 'amount'}}]}}
    }}},
    {_id: 'cache', name: 'Bolt', type: 'spell', _stats: {compendiumSource: 'Compendium.test.spells.Item.bolt'}, flags: {dnd5e: {cachedFor: '.Item.wand.Activity.cast'}}, system: {
        level: 1, method: 'spell', ability: 'int', sourceItem: 'equipment:wand', properties: ['vocal', 'somatic', 'material'], activities: {
            attack: {type: 'attack', attack: {type: {classification: 'spell', value: 'ranged'}}, consumption: {spellSlot: true, targets: [{type: 'itemUses', target: 'wand', value: '1'}]}, damage: {parts: [{number: 2, denomination: 6, scaling: {mode: 'whole', number: 1}}]}}
        }
    }, effects: [{_id: CAST_ENCHANTMENT_ID, type: 'enchantment', transfer: true, system: {changes: [
        {key: 'system.method', type: 'override', value: 'spell'},
        {key: 'system.activation', type: 'override', value: '{"type":"bonus","value":1,"condition":""}'},
        {key: 'system.range', type: 'override', value: '{"value":"30","units":"ft","special":""}'},
        {key: 'system.properties', type: 'add', value: '-material'},
        {key: 'activities[attack].attack.bonus', type: 'override', value: '7'},
        {key: 'activities[attack].attack.flat', type: 'override', value: true},
        {key: 'activities[summon].flat.attack', type: 'override', value: '7'}
    ]}}]}
]};
const options = {proficiencyMode: 'bonus' as const, rulesVersion: 'modern' as const, criticalMultiplyNumeric: false, powerfulCritical: false};
const plan = (source = actor, costs = {}, level = '') => {
    const p = prepareCharacterContext(source, options);
    return planConsumption(p.context, p.sourceContext, 'cache', 'attack', '', p.actorIssues, '', costs, level);
};
const before = JSON.stringify(actor), p = prepareCharacterContext(actor, options), cache = p.context.owned[2];
assert.deepEqual(p.actorIssues, []);
assert.equal(linkedSpell(p.context, cache).level, 2);
assert.equal(record(record(cache.system).activation).type, 'bonus');
assert.equal(record(record(cache.system).range).value, '30');
assert.deepEqual(record(cache.system).properties, ['vocal', 'somatic']);
const descriptor = consumptionDescriptor(p.context, cache, record(record(record(cache.system).activities).attack), 'attack')!;
assert.equal(descriptor.requiresSlot, false); assert.deepEqual(descriptor.slots, []);
const costs = plan();
assert.deepEqual(costs.issues, []);
assert.deepEqual(costs.changes.map(row => [row.itemId, row.path, row.after]), [['wand', 'system.uses.spent', 3]], 'Own one-charge cost and linked upcast two-charge cost share one pool; no caster slot');
const model = evaluateCharacter(actor, options), damage = findFormulaRoll(model, 'activity:cache:attack:damage-0')!;
assert.equal(formulaRoll(damage), '3d6'); assert.equal(formulaRoll(damage, {damageMode: 'critical'}), '6d6');
assert.equal(damage.choices, undefined, 'Use the granting activity level; do not offer unrelated caster levels');
assert.equal(rollFormula(findRoll(model, 'attack:cache:attack')!), '1d20+7');
assert.equal(JSON.stringify(actor), before, 'Calculations and review preserve all native source');

// A native cached spell uses the granting activity's daily counter. Its own
// method remains "spell"; that is not permission to charge a caster slot.
{
    const a=structuredClone(actor),grant=a.items[1],spell=a.items[2];
    grant.type='feat';grant.name='Magic Initiate';spell.name='Cure Wounds';spell.system.sourceItem='feat:wand';
    grant.system.activities.cast.spell.level=1;
    grant.system.activities.cast.consumption={targets:[{type:'itemUses',value:'1'}]};
    grant.system.uses={max:'1',spent:0,recovery:[{period:'lr'}]};
    spell.system.activities.attack.consumption.targets=[];
    const quick=()=>evaluateCharacter(a,options).groups.find(g=>g.id==='spells')!.sections.find(s=>s.itemId==='cache')!.related!.find(s=>s.consumption)!.consumption!.quick!;
    assert.deepEqual(quick(),{label:'Use',slot:'',available:true});
    assert.deepEqual(plan(a).changes.map(c=>[c.itemId,c.path,c.after]),[['wand','system.uses.spent',1]]);
    assert.equal(simpleLimitedUse(plan(a)),true);
    grant.system.uses.spent=1;
    assert.equal(quick().available,false);assert.equal(quick().label,'Use');
    assert.deepEqual(plan(a).changes,[]);
    grant.system.activities.cast.consumption={targets:[{type:'spellSlots',target:'1',value:'1'}]};
    assert.deepEqual(quick(),{label:'Cast',slot:'',available:true});
    assert.equal(simpleSlotCast(plan(a)),true,'A grant may explicitly cost a slot without a selectable slot field');
    assert.deepEqual(plan(a).changes.map(c=>[c.itemId,c.path,c.after]),[[null,'system.spells.spell1.value',3]]);
    a.system.spells.spell1.value=0;
    assert.equal(quick().available,false);assert.equal(quick().label,'Cast');
}

// Native linked consumption resolves the granting activity itself, not a scaled
// clone of the spell. Its roll data and configured Cast level stay source-owned;
// selected config.scaling still multiplies its explicitly scalable costs.
{
    const a=structuredClone(actor);
    a.items[0].system.levels=11;
    a.items[1].system.uses.max='10';
    a.items[1].system.activities.cast.spell.level=0;
    a.items[1].system.activities.cast.consumption={scaling:{allowed:true,max:'4'},targets:[{type:'itemUses',value:'@scaling + @item.level',scaling:{mode:'amount',formula:'1'}}]};
    a.items[2].system.level=0;
    a.items[2].system.activities.attack.consumption.targets=[{type:'itemUses',target:'wand',value:'@scaling'}];
    const p=prepareCharacterContext(a,options), own=p.context.owned[2], activity=record(record(record(own.system).activities).attack);
    assert.deepEqual(consumptionDescriptor(p.context,own,activity,'attack')?.scaling?.values,[1,2,3,4]);
    const result=planConsumption(p.context,p.sourceContext,'cache','attack','',p.actorIssues,'',{},'','3');
    assert.deepEqual(result.issues,[]);
    assert.equal(result.changes[0].after,6,'Spell formula3 + grant formula1 + selected cost increase2');
    assert.equal(result.changes.length,1);
    assert.equal(formulaRoll(findFormulaRoll(evaluateCharacter(a,options),'activity:cache:attack:damage-0')!),'4d6','Cantrip damage remains automatically level-scaled');
    a.items[1].system.activities.cast.spell.level=2;
    const configured=prepareCharacterContext(a,options), configuredSpell=configured.context.owned[2];
    assert.equal(consumptionDescriptor(configured.context,configuredSpell,record(record(record(configuredSpell.system).activities).attack),'attack')?.scaling?.initialValue,3);
    assert.equal(planConsumption(configured.context,configured.sourceContext,'cache','attack','',configured.actorIssues).changes[0].after,8,'Configured increase2 initializes amount3 and retains the source Cast level2');
    a.items[1].system.activities.cast.consumption.scaling.max='@unknown';
    const broken=prepareCharacterContext(a,options);
    assert.deepEqual(planConsumption(broken.context,broken.sourceContext,'cache','attack','',broken.actorIssues,'',{},'','3').changes,[]);
}

// Native6.1.2 ActivityUsageDialog: maximum level = configured minimum + max - 1.
// Independent expectations: base1, configured2, three choices => levels2/3/4;
// 2d6 + one die per level above1 => 5d6 at4; linked charge1 scales to4, plus own1.
{
    const changed = structuredClone(actor);
    changed.items[1].system.activities.cast.consumption.scaling = {allowed: true, max: '3'};
    const original = JSON.stringify(changed), prepared = prepareCharacterContext(changed, options);
    const linked = linkedSpell(prepared.context, prepared.context.owned[2]);
    assert.deepEqual(linked.levels, [2, 3, 4]);
    const profile = findFormulaRoll(evaluateCharacter(changed, options), 'activity:cache:attack:damage-0')!;
    assert.deepEqual(profile.choices?.options.map(option=>option.value), ['2', '3', '4']);
    assert.equal(formulaRoll(profile, {castLevel: '4'}), '5d6');
    assert.equal(formulaRoll(profile, {castLevel: '4', damageMode: 'critical'}), '10d6');
    assert.equal(formulaRoll(profile, {castLevel: '5'}), null);
    assert.equal(plan(changed, {}, '4').changes[0].after, 5);
    assert.equal(plan(changed, {}, '4').castLevel, '4');
    assert.ok(plan(changed, {}, '4').changes.every(row=>row.itemId === 'wand'));
    for (const level of ['1', '5', '10', '3.5', '04', '-1']) assert.deepEqual(plan(changed, {}, level).changes, []);
    assert.equal(JSON.stringify(changed), original);
    assert.deepEqual(plan(actor, {}, '3').changes, [], 'Fixed-level items reject forged upcasting');
    changed.items[1].system.activities.cast.consumption.scaling.max = '';
    assert.equal(plan(changed, {}, '9').issues.some(issue=>issue.includes('insufficient')), true, 'Unlimited level choices still check resources');
    changed.items[1].system.activities.cast.consumption.scaling.max = '@item.level + 1';
    assert.deepEqual(linkedSpell(prepareCharacterContext(changed, options).context, prepared.context.owned[2]).levels, [2,3,4]);
    changed.items[1].system.activities.cast.consumption.scaling.max = '@unknown';
    assert.ok(plan(changed).issues.some(issue=>issue.includes('scaling limit')));
    assert.deepEqual(plan(changed).changes, []);
}

// Installed native oracle: selected damage strength and Item roll-data scaling
// are separate. A configured linked level outranks the selected clone flag only
// for formula references; ordinary upcast dice still use the selected strength.
{
    const a=structuredClone(actor),grant=a.items[1],spell=a.items[2];
    grant.system.uses.max='20';
    grant.system.activities.cast.consumption.scaling={allowed:true,max:'4'};
    spell.system.damage={bonus:'@scaling'};
    spell.system.activities.attack.damage.critical={bonus:'@scaling.increase'};
    spell.system.activities.attack.consumption.targets=[{type:'itemUses',target:'wand',value:'@scaling'}];
    const original=JSON.stringify(a);
    const profile=findFormulaRoll(evaluateCharacter(a,options),'activity:cache:attack:damage-0')!;
    assert.equal(formulaRoll(profile,{castLevel:'4'}),'5d6+((2))','Selected three-step damage, configured one-step formula scaling');
    assert.equal(plan(a,{},'4').changes[0].after,6,'Own formula2 plus grant cost4');
    assert.equal(formulaRoll(profile,{castLevel:'4',damageMode:'critical'}),'10d6+2+(1)','Critical extra formula uses the configured increase');
    const filtered=structuredClone(a);
    filtered.effects=[{system:{changes:[{key:'damage',type:'dnd5e.bonus',value:'7',conditions:JSON.stringify({k:'roll.scaling.increase',v:1})}]}}];
    assert.equal(formulaRoll(findFormulaRoll(evaluateCharacter(filtered,options),'activity:cache:attack:damage-0')!,{castLevel:'4'}),'5d6 + (7)+((2))','Damage predicates use the same roll-data scaling');
    assert.equal(JSON.stringify(a),original);
    grant.system.activities.cast.spell.level=1;
    const ordinary=findFormulaRoll(evaluateCharacter(a,options),'activity:cache:attack:damage-0')!;
    assert.equal(formulaRoll(ordinary,{castLevel:'4'}),'5d6+((4))','Without a higher configured level, selected scaling supplies formulas');
    assert.equal(plan(a,{},'4').changes[0].after,8);
    // Zero usage scaling retains an existing item-level flag.
    spell.system.activities.attack.consumption.spellSlot=false;
    spell.system.activities.attack.consumption.targets=[{type:'itemUses',target:'wand',value:'@item.level'}];
    grant.system.activities.cast.spell.level=1;
    spell.flags.dnd5e.scaling=2;
    assert.equal(plan(a).changes[0].after,3,'Zero usage increase retains preset item level');
}

for (const mutate of [
    (a: any) => {a.items[1].system.uses.spent = 6;},
    (a: any) => {a.items[1].system.activities.cast.spell.uuid = 'Compendium.test.spells.Item.changed';},
    (a: any) => {a.items[1].system.identified = false;},
    (a: any) => {a.items[1].system.properties = [];},
    (a: any) => {a.items[1].system.attunement = 'required'; a.items[1].system.attuned = false;},
    (a: any) => {a.items[2].flags.dnd5e.cachedFor = 'Actor.someoneElse.Item.wand.Activity.cast';},
    (a: any) => {a.items.push({...structuredClone(a.items[2]), _id: 'duplicate'});},
]) {
    const changed = structuredClone(actor); mutate(changed);
    assert.ok(plan(changed).issues.length); assert.deepEqual(plan(changed).changes, [], 'Invalid linkage or unaffordable combined costs cannot partially spend');
}
{
    const changed = structuredClone(actor); changed.items[2].system.activities.attack.consumption.spellSlot = false;
    assert.equal(plan(changed).changes[0].after, 1, 'Native spellSlot=false skips linked costs but keeps the spell activity’s own costs');
}
{
    const changed = structuredClone(actor); changed.items[2].system.activities.attack.consumption.targets = [];
    changed.items[1].system.uses = {max: '2', spent: 0, autoDestroy: true};
    assert.deepEqual(plan(changed).deletions?.map(row => row.itemId), ['wand', 'cache'], 'Depleted linked consumable removes its cached spell too');
    assert.ok(plan(changed).targets.includes('cache'), 'Deletion participates in the journal, including when a cost is rolled');
    changed.items[1].system.activities.cast.consumption.targets[0] = {type: 'itemUses', value: '1d2'};
    const review = plan(changed), resolved = plan(changed, {'linked-cost-0': 2});
    assert.equal(review.rolls[0].key, 'linked-cost-0');
    assert.deepEqual(resolved.issues, []); assert.deepEqual(resolved.deletions?.map(row => row.itemId), ['wand', 'cache']);
    assert.ok(resolved.targets.every(id => review.targets.includes(id)));
}
{
    const changed = structuredClone(actor); changed.items[1].system.activities.cast.consumption.targets = [{type: 'activityUses', value: '1'}];
    changed.items[1].system.activities.cast.uses = {max: '2', spent: 0};
    const result = plan(changed);
    assert.deepEqual(result.issues, []);
    assert.ok(result.changes.some(row => row.itemId === 'wand' && row.path === 'system.activities.cast.uses.spent' && row.after === 1));
}
{
    const f = temporaryHpRuntime(); Object.assign(f.actor(), structuredClone(actor)); let writes = 0;
    f.req.runtime.documents.items = {create: async () => {throw Error('No creation expected');}, delete: async () => {throw Error('No deletion expected');},
        update: async (_parent, id, patch) => {writes++; const item = record(f.actor().items!.find(item => item._id === id)); for (const [path, value] of Object.entries(patch)) setProjectedValue(item, path, value); return structuredClone(item);}};
    const c = new ConsumptionCommands(new CommandJournal()), review = await c.review(f.req, 'hero', 'cache', 'attack', '');
    assert.equal(review.phase, 'reviewed');
    assert.equal((await c.execute(f.req, 'hero', review.operationId!)).phase, 'confirmed');
    await c.execute(f.req, 'hero', review.operationId!); assert.equal(writes, 1, 'Linked costs use the existing no-replay command journal');
    const second = await c.review(f.req, 'hero', 'cache', 'attack', '');
    (f.actor().items![2] as any)._stats.compendiumSource = 'Compendium.test.spells.Item.other';
    assert.equal((await c.execute(f.req, 'hero', second.operationId!)).phase, 'rejected-zero-write');
    assert.equal(writes, 1, 'Changing source identity invalidates the reviewed link even though timestamps are ignored');
}
{
    const f = temporaryHpRuntime(); Object.assign(f.actor(), structuredClone(actor)); let deletes = 0;
    const items = f.actor().items as any[];
    items[2].system.activities.attack.consumption.targets = [];
    items[1].system.uses = {max: '2', spent: 0, autoDestroy: true};
    f.req.runtime.documents.items = {create: async () => {throw Error('No creation expected');}, update: async () => {throw Error('No update expected');},
        delete: async (_parent, id) => {deletes++; f.actor().items = f.actor().items!.filter(item => item._id !== id);}};
    const c = new ConsumptionCommands(new CommandJournal()), review = await c.review(f.req, 'hero', 'cache', 'attack', '');
    assert.equal((await c.execute(f.req, 'hero', review.operationId!)).phase, 'confirmed');
    assert.equal(deletes, 2); assert.deepEqual(f.actor().items!.map(item => item._id), ['wizard']);
}
console.log('Cached Cast spells: exact source, native overrides, level, combined costs, depletion and journal PASS');

{
    const f = temporaryHpRuntime(); Object.assign(f.actor(), structuredClone(actor)); let writes = 0;
    const items = f.actor().items as any[];
    items[1].system.activities.cast.consumption.scaling = {allowed: true, max: '3'};
    items[1].system.activities.cast.consumption.targets[0] = {type: 'itemUses', value: '1d2', scaling: {mode: 'amount'}};
    f.req.runtime.rolls = {roll: async (formula: string) => ({formula, total: 4})} as any;
    f.req.runtime.documents.items = {create: async () => {throw Error('No creation expected');}, delete: async () => {throw Error('No deletion expected');},
        update: async (_parent, id, patch) => {writes++; const item = record(f.actor().items!.find(item => item._id === id)); for (const [path, value] of Object.entries(patch)) setProjectedValue(item, path, value); return structuredClone(item);}};
    const c = new ConsumptionCommands(new CommandJournal()), review = await c.review(f.req, 'hero', 'cache', 'attack', '', '', '4');
    assert.equal(review.phase, 'reviewed'); assert.equal(review.preview.rolls[0].formula, '4d2');
    const executed = await c.execute(f.req, 'hero', review.operationId!);
    assert.equal(executed.phase, 'confirmed'); assert.equal(executed.preview.castLevel, '4');
    assert.equal(items[1].system.uses.spent, 5, 'Random cost rebuilding retains the selected upcast level');
    await c.execute(f.req, 'hero', review.operationId!); assert.equal(writes, 1);
}

// Native6.1.2 ForwardActivity.use -> CastActivity.use keeps one cache, while
// ActivityMixin uses the forwarding cause instead of spell/Cast resource costs.
{
    const a=structuredClone(actor),grant=a.items[1],cached=a.items[2];
    grant.system.activities.cast.spell.level=1;
    grant.system.activities.cast.consumption={scaling:{allowed:true,max:'3'},targets:[{type:'spellSlots',target:'1',value:'1',scaling:{mode:'level'}}]};
    grant.system.activities.alternate={_id:'alternate',type:'forward',name:'Cast with Wild Shape',activity:{id:'cast'},consumption:{scaling:{allowed:false},targets:[{type:'itemUses',target:'feat:wild-shape',value:'1'}]}};
    a.items.push({_id:'wild',type:'feat',name:'Wild Shape',system:{identifier:'wild-shape',uses:{max:'2',spent:0}}});
    const original=JSON.stringify(a),p=prepareCharacterContext(a,options);
    const descriptor=consumptionDescriptor(p.context,p.context.owned[2],cached.system.activities.attack,'attack')!;
    assert.deepEqual(descriptor.causes?.map(c=>c.value),['','alternate']);
    const result=planConsumption(p.context,p.sourceContext,'cache','attack','',p.actorIssues,'',{},'','','alternate');
    assert.deepEqual(result.issues,[]);
    assert.deepEqual(result.changes.map(c=>[c.itemId,c.path,c.after]),[['wild','system.uses.spent',1]],'Only alternate cause cost is paid; neither spell charge nor Cast slot');
    assert.equal(result.cause,'alternate');assert.equal(result.castLevel,'1');
    const alternate=evaluateCharacter(a,options).groups.flatMap(g=>g.sections).find(s=>s.itemId==='wand'&&s.activityId==='alternate')!;
    assert.equal(alternate.spellCache?.activityId,'cast','Forward action opens the canonical Cast cache');
    assert.equal(alternate.spellCache?.cached,true);
    assert.equal(JSON.stringify(a),original);
    for(const cause of ['missing','cast','alternate.Activity.other'])assert.ok(planConsumption(p.context,p.sourceContext,'cache','attack','',p.actorIssues,'',{},'','',cause).issues.length);
    assert.ok(planConsumption(p.context,p.sourceContext,'cache','attack','',p.actorIssues,'',{},'2','','alternate').issues.length,'Fixed alternate cannot take ordinary upcast choices');
    const f=temporaryHpRuntime();Object.assign(f.actor(),structuredClone(a));let writes=0;
    f.req.runtime.documents.items={create:async()=>{throw Error('Unexpected cache create');},delete:async()=>{throw Error('Unexpected delete');},update:async(_parent,id,patch)=>{
        writes++;const item=record(f.actor().items!.find(i=>i._id===id));for(const [path,value]of Object.entries(patch))setProjectedValue(item,path,value);return structuredClone(item);
    }};
    const commands=new ConsumptionCommands(new CommandJournal());
    const review=await commands.review(f.req,'hero','cache','attack','','','','','alternate');
    assert.equal(review.phase,'reviewed');assert.equal((await commands.execute(f.req,'hero',review.operationId!)).phase,'confirmed');
    await commands.execute(f.req,'hero',review.operationId!);assert.equal(writes,1);
    assert.equal(record(record(f.actor().items!.at(-1)!.system).uses).spent,1);
    assert.equal(record(record(f.actor().system.spells).spell1).value,4);
    grant.system.activities.alternate.visibility={level:{min:20}};
    const hidden=prepareCharacterContext(a,options);
    assert.equal(consumptionDescriptor(hidden.context,hidden.context.owned[2],cached.system.activities.attack,'attack')!.causes,undefined);
    grant.system.activities.alternate.visibility={};grant.system.activities.alternate.consumption.scaling.allowed=true;
    const scaled=prepareCharacterContext(a,options);
    assert.deepEqual(consumptionDescriptor(scaled.context,scaled.context.owned[2],cached.system.activities.attack,'attack')!.causes?.[1].castLevels?.map(c=>c.value),['1','2','3','4','5','6','7','8','9'],'Unbounded source scaling is limited by native spell levels');
}
console.log('Linked fixed Forward causes: canonical cache, alternate-only costs, level gates, invalid choices and journal replay PASS');


// A chain charges only its outer forwarding cause. Its own scaling range may
// differ from the canonical Cast and must be revalidated on the server.
{
    const a=structuredClone(actor),grant=a.items[1],cached=a.items[2];
    grant.system.activities.cast.spell.level=1;
    grant.system.activities.cast.consumption.scaling={allowed:true,max:'2'};
    grant.system.activities.inner={type:'forward',name:'Inner',activity:{id:'cast'},consumption:{targets:[{type:'itemUses',value:'5'}]}};
    grant.system.activities.outer={type:'forward',name:'Charged casting',activity:{id:'inner'},consumption:{scaling:{allowed:true,max:'3'},targets:[{type:'itemUses',value:'1',scaling:{mode:'amount'}}]}};
    const original=JSON.stringify(a),p=prepareCharacterContext(a,options);
    const choices=consumptionDescriptor(p.context,p.context.owned[2],cached.system.activities.attack,'attack')!.causes!;
    assert.deepEqual(choices.map(c=>c.value),['','inner','outer']);
    assert.deepEqual(choices[2].castLevels?.map(c=>c.value),['1','2','3']);
    const cost=planConsumption(p.context,p.sourceContext,'cache','attack','',p.actorIssues,'',{},'3','','outer');
    assert.deepEqual(cost.issues,[]);
    assert.deepEqual(cost.changes.map(c=>[c.itemId,c.path,c.after]),[['wand','system.uses.spent',3]],'Outer scaled cost replaces both intermediate and canonical costs');
    assert.equal(cost.castLevel,'3');
    assert.ok(planConsumption(p.context,p.sourceContext,'cache','attack','',p.actorIssues,'',{},'4','','outer').issues.length);
    assert.ok(planConsumption(p.context,p.sourceContext,'cache','attack','',p.actorIssues,'',{},'3').issues.length,'Alternate range does not widen the standard resource choice');
    const model=evaluateCharacter(a,options),damage=findFormulaRoll(model,'activity:cache:attack:damage-0')!;
    assert.ok(damage.choices?.options.some(option=>option.value==='3'),'Fresh roll can select alternate-supported level');
    assert.equal(formulaRoll(damage,{castLevel:'3'}),'4d6');
    assert.equal(JSON.stringify(a),original);
    grant.system.activities.inner.visibility={level:{min:20}};
    const hidden=prepareCharacterContext(a,options);
    assert.equal(consumptionDescriptor(hidden.context,hidden.context.owned[2],cached.system.activities.attack,'attack')!.causes,undefined,'Intermediate eligibility is enforced');
    delete grant.system.activities.inner.visibility;
    grant.system.activities.inner.activity.id='outer';
    const cyclic=prepareCharacterContext(a,options);
    assert.equal(consumptionDescriptor(cyclic.context,cyclic.context.owned[2],cached.system.activities.attack,'attack')!.causes,undefined);
}
console.log('Chained/scaled Cast causes: outer costs, per-method levels, fresh roll choices, intermediate gates and cycles PASS');


// An explicit Forward cause supplies the spell's base-level casting method,
// even when the canonical Cast was configured to upcast it automatically.
{
    const a=structuredClone(actor),grant=a.items[1];
    grant.system.activities.alternate={type:'forward',name:'Base-level cast',activity:{id:'cast'},consumption:{targets:[{type:'itemUses',value:'1',scaling:{mode:'amount'}}]}};
    const p=prepareCharacterContext(a,options);
    const cost=planConsumption(p.context,p.sourceContext,'cache','attack','',p.actorIssues,'',{},'','','alternate');
    assert.deepEqual(cost.issues,[]);assert.equal(cost.castLevel,'1');
    assert.equal(cost.changes.find(c=>c.itemId==='wand')?.after,1,'Canonical level2 does not increase the alternate cost');
    const replay=planConsumption(p.context,p.sourceContext,'cache','attack','',p.actorIssues,'',{},cost.castLevel,'',cost.cause);
    assert.deepEqual(replay.issues,[]);assert.deepEqual(replay.changes,cost.changes);
    const damage=findFormulaRoll(evaluateCharacter(a,options),'activity:cache:attack:damage-0')!;
    assert.deepEqual(damage.choices?.options.map(c=>c.value),['1','2']);
    assert.equal(damage.choices?.initialValue,'2');
    assert.equal(formulaRoll(damage,{castLevel:'1'}),'2d6');
    assert.equal(formulaRoll(damage,{castLevel:'2'}),'3d6');
}
console.log('Pre-upcast Cast alternatives: base-level cause, matching costs/formulas and replay selection PASS');


// Cantrip Forward amounts alter resource spending, independently of the
// character-level cantrip formula and the original source's roll data.
{
    const a=structuredClone(actor),grant=a.items[1],cached=a.items[2];
    cached.system.level=0;grant.system.activities.cast.spell.level=0;
    grant.system.activities.alternate={type:'forward',name:'Variable cantrip',activity:{id:'cast'},consumption:{scaling:{allowed:true,max:'3'},targets:[{type:'itemUses',value:'1',scaling:{mode:'amount'}}]}};
    const original=JSON.stringify(a),p=prepareCharacterContext(a,options);
    const choices=consumptionDescriptor(p.context,p.context.owned[2],cached.system.activities.attack,'attack')!.causes!;
    assert.deepEqual(choices[1].scaling?.values,[1,2,3]);
    assert.equal(choices[1].castLevels,undefined);
    const cost=planConsumption(p.context,p.sourceContext,'cache','attack','',p.actorIssues,'',{},'','3','alternate');
    assert.deepEqual(cost.issues,[]);
    assert.equal(cost.scaling,'3');assert.equal(cost.castLevel,'0');
    assert.deepEqual(cost.changes.map(c=>[c.itemId,c.after]),[['wand',3]]);
    const replay=planConsumption(p.context,p.sourceContext,'cache','attack','',p.actorIssues,'',{},cost.castLevel,cost.scaling,cost.cause);
    assert.deepEqual(replay.changes,cost.changes);assert.deepEqual(replay.issues,[]);
    assert.ok(planConsumption(p.context,p.sourceContext,'cache','attack','',p.actorIssues,'',{},'','4','alternate').issues.length);
    assert.equal(JSON.stringify(a),original);
}
console.log('Cantrip Forward amounts: method-specific bounds, scaled costs, replay and separate level-zero spell context PASS');

{
    const a=structuredClone(actor);
    a.items[1].system.uses={max:'20',spent:0};
    a.items[1].system.activities.cast.uses={max:'5',spent:2};
    a.items[1].system.activities.cast.consumption={targets:[{type:'itemUses',value:'@mod + @activity.uses.max'}]};
    a.items[2].system.activities.attack.uses={max:'2',spent:1};
    a.items[2].system.activities.attack.consumption.targets=[{type:'itemUses',target:'wand',value:'@mod + @activity.uses.max'}];
    const before=JSON.stringify(a),cost=plan(a);
    assert.deepEqual(cost.issues,[]);
    assert.equal(cost.changes.find(c=>c.itemId==='wand')?.after,10,'Spell attack3+capacity2 and Cast0+capacity5 use independent activity contexts');
    assert.equal(JSON.stringify(a),before);
}
console.log('Linked activity cost contexts preserve separate modifiers and use counters PASS');

{
    const a=structuredClone(actor),grant=a.items[1].system.activities.cast;
    grant.uses={max:'5',spent:2};grant.consumption.scaling={allowed:true,max:'@mod + @activity.uses.value'};
    const c=prepareCharacterContext(a,options).context;
    const expected=activityLimitNative.rows[1].result.spellSlots!.options.map(row=>Number(row.value.slice(5)));
    assert.deepEqual(linkedSpell(c,c.owned[2]).levels,expected,'Linked limits use Cast0 and its own remaining uses3, not spell INT3');
    a.items[1].system.activities.forward={type:'forward',name:'Alternate',activity:{id:'cast'},uses:{max:'2',spent:0},consumption:{scaling:{allowed:true,max:'@mod + @activity.uses.max'},targets:[]}};
    const d=prepareCharacterContext(a,options).context,desc=consumptionDescriptor(d,d.owned[2],record(record(record(d.owned[2].system).activities).attack),'attack')!;
    assert.deepEqual(desc.causes?.find(c=>c.value==='forward')?.castLevels?.map(c=>c.value),['1','2'],'Forward uses its own original activity capacity');
    grant.consumption.scaling.max='@unknown.capacity';
    const broken=prepareCharacterContext(a,options).context;
    assert.ok(linkedSpell(broken,broken.owned[2]).reason,'Unknown limit cannot widen available casting levels');
}
console.log('Activity scaling limits: shared ordinary/Cast/Forward contexts and unavailable bounds PASS');

// A paid fixed alternate keeps the cached spell's prepared challenge but its own
// casting level, even when the normal Cast activity is configured at level two.
{
 const {UseFollowThroughCommands}=await import('../server/commands/use-follow-through');
 const a=structuredClone(actor),grant=a.items[1];grant.system.uses.max='1';
 grant.system.activities.alternate={type:'forward',name:'Base-level cast',activity:{id:'cast'},consumption:{targets:[{type:'itemUses',value:'1'}]}};
 const f=temporaryHpRuntime();Object.assign(f.actor(),a);let writes=0,rolls=0,lastFormula='';
 f.req.runtime.documents.items={create:async()=>{throw Error('Unexpected create');},delete:async()=>{throw Error('Unexpected delete');},update:async(_parent,id,patch)=>{
  writes++;const item=record(f.actor().items!.find(i=>i._id===id));for(const[path,value]of Object.entries(patch))setProjectedValue(item,path,value);return structuredClone(item);
 }};
 f.req.runtime.rolls={roll:async(formula:string)=>{rolls++;lastFormula=formula;return {formula,total:10};}} as any;
 const j=new CommandJournal(),costs=new ConsumptionCommands(j),uses=new UseFollowThroughCommands(j);
 const reviewed=await costs.review(f.req,'hero','cache','attack','','','','','alternate');
 assert.ok(reviewed.preview.followThrough,'Fixed alternate casting keeps its follow-up controls');
 const next=reviewed.preview.followThrough!.rolls;
 assert.equal(reviewed.preview.followThrough!.level,'1');
 assert.equal((await costs.execute(f.req,'hero',reviewed.operationId!)).phase,'confirmed');assert.equal(writes,1);
 const hit=next.find(row=>row.roll)!,damage=next.find(row=>row.formula)!;
 assert.equal((await uses.roll(f.req,'hero',reviewed.operationId!,hit.key,{})).phase,'confirmed');assert.equal(lastFormula,'1d20+7');
 await assert.rejects(uses.roll(f.req,'hero',reviewed.operationId!,damage.key,{castLevel:'2'}),/choices from this use/);
 assert.equal((await uses.roll(f.req,'hero',reviewed.operationId!,damage.key,{})).phase,'confirmed');assert.equal(lastFormula,'2d6');
 await uses.roll(f.req,'hero',reviewed.operationId!,damage.key,{});assert.equal(rolls,2);assert.equal(writes,1);
 assert.equal(record(record(f.actor().system.spells).spell1).value,4,'Alternate does not consume a caster slot');
 record(record(f.actor().items![1].system).uses).spent=0; // A new fixture use after recovery.
 const stale=await costs.review(f.req,'hero','cache','attack','','','','','alternate');await costs.execute(f.req,'hero',stale.operationId!);
 delete record(record(f.actor().items![1].system).activities).alternate;
 await assert.rejects(uses.roll(f.req,'hero',stale.operationId!,damage.key,{}),/changed|unavailable/);
 assert.equal(rolls,2,'Removed alternate cannot fall back to normal casting');
}
console.log('Fixed linked casting continuation: paid level, native cached challenge, alternate-only payment and stale-method rejection PASS');

// Variable Forward limits can depend on remaining charges. Paying the last
// charge must not erase the already selected casting level from that use.
{
 const {UseFollowThroughCommands}=await import('../server/commands/use-follow-through');
 const a=structuredClone(actor),grant=a.items[1];grant.system.uses.max='3';grant.system.activities.cast.spell.level=1;
 grant.system.activities.alternate={type:'forward',name:'Charged casting',activity:{id:'cast'},consumption:{scaling:{allowed:true,max:'@item.uses.value'},targets:[{type:'itemUses',value:'1',scaling:{mode:'amount'}}]}};
 const f=temporaryHpRuntime();Object.assign(f.actor(),a);let writes=0;
 f.req.runtime.documents.items={create:async()=>{throw Error('Unexpected create');},delete:async()=>{throw Error('Unexpected delete');},update:async(_parent,id,patch)=>{
  writes++;const item=record(f.actor().items!.find(i=>i._id===id));for(const[path,value]of Object.entries(patch))setProjectedValue(item,path,value);return structuredClone(item);
 }};
 const j=new CommandJournal(),costs=new ConsumptionCommands(j),uses=new UseFollowThroughCommands(j);
 const reviewed=await costs.review(f.req,'hero','cache','attack','','','3','','alternate');
 assert.equal(reviewed.phase,'reviewed');assert.ok(reviewed.preview.followThrough,'Variable paid casting retains the selected roll context');
 assert.equal((await costs.execute(f.req,'hero',reviewed.operationId!)).phase,'confirmed');assert.equal(record(record(f.actor().items![1].system).uses).spent,3);
 let rolls=0;f.req.runtime.rolls={roll:async(formula:string)=>{rolls++;assert.equal(formula,'4d6');return {formula,total:14};}} as any;
 const next=reviewed.preview.followThrough!.rolls.find(row=>row.formula)!;
 await assert.rejects(uses.roll(f.req,'hero',reviewed.operationId!,next.key,{castLevel:'9'}),/choices from this use/);
 assert.equal((await uses.roll(f.req,'hero',reviewed.operationId!,next.key,{})).phase,'confirmed');assert.equal(rolls,1);assert.equal(writes,1);
 const hit=reviewed.preview.followThrough!.rolls.find(row=>row.roll)!;
 f.actor().name='Changed after casting';
 await assert.rejects(uses.roll(f.req,'hero',reviewed.operationId!,hit.key,{}),/changed/);assert.equal(rolls,1);
}
