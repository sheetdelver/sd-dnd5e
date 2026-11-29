import assert from 'node:assert/strict';
import { planRecovery } from '../rules/shared/recovery';
import { RecoveryCommands } from '../server/commands/recovery';
import { CommandJournal } from '../server/commands/journal';
import { temporaryHpRuntime } from './fixtures/temporary-hp-runtime';
import { record } from '../rules/shared/source';
import { setProjectedValue } from '../rules/effects/project';
const source = { _id: 'hero', type: 'character', system: { abilities: { con: { value: 14 } }, attributes: { hp: { value: 4, max: 30, temp: 2, tempmax: 5 }, exhaustion: 2 }, spells: { spell1: { value: 0 }, pact: { value: 0 } } }, items: [
    { _id: 'fighter', name: 'Fighter', type: 'class', system: { identifier: 'fighter', levels: 3, hd: { denomination: 'd10', spent: 3 } } },
    { _id: 'warlock', name: 'Warlock', type: 'class', system: { identifier: 'warlock', levels: 2, hd: { denomination: 'd8', spent: 2 }, spellcasting: { progression: 'pact', ability: 'cha' } } },
    { _id: 'wind', name: 'Second Wind', type: 'feat', system: { uses: { max: '3', spent: 2, recovery: [{ period: 'sr', type: 'formula', formula: '1' }, { period: 'lr', type: 'recoverAll' }] } } },
    { _id: 'wand', name: 'Wand', type: 'equipment', system: { uses: { max: '7', spent: 4, recovery: [{ period: 'dawn', type: 'formula', formula: '1d6+1' }] } } },
] };
const before = JSON.stringify(source), options = { rulesVersion: 'modern' as const, manualDailyRecovery: true, restVariant: 'normal' as const };
const short = planRecovery(source, options, 'short', false);
assert.ok(short.changes.some(c => c.path === 'system.spells.pact.value' && c.after === 2));
assert.ok(short.changes.some(c => c.itemId === 'wind' && c.after === 1));
assert.ok(!short.changes.some(c => c.path.includes('.hp.') || c.path.includes('.hd.')));
const long = planRecovery(source, options, 'long', true);
assert.ok(long.changes.some(c => c.path === 'system.attributes.hp.value' && c.after === 30));
assert.ok(long.changes.some(c => c.path === 'system.attributes.exhaustion' && c.after === 1));
assert.ok(long.changes.filter(c => c.path === 'system.hd.spent').every(c => c.after === 0));
assert.equal(long.changes.find(c => c.itemId === 'wind')?.after, 0, 'Long-rest profile precedes short-rest formula');
assert.equal(long.rolls?.[0].formula, '1d6+1');
assert.equal(long.rolls?.[0].maximum, 7);
assert.equal(planRecovery(source, {...options, restVariant:'gritty'}, 'long', true).rolls?.[0].formula,'4d6+4','Seven-day recovery caps repeated dice by maximum/minimum recovery');
const legacy = planRecovery(source, { ...options, rulesVersion: 'legacy' }, 'long', false);
assert.equal(legacy.changes.find(c => c.itemId === 'fighter')?.after, 1, 'Half total HD, largest die first');
assert.ok(!legacy.changes.some(c => c.itemId === 'warlock'));
assert.equal(JSON.stringify(source), before);
const downed = structuredClone(source);
downed.system.attributes.hp.value = 0;
Object.assign(downed.system.attributes, { death: { success: 2, failure: 1 } });
assert.deepEqual(planRecovery(downed, options, 'long', false).changes.filter(c => c.path.includes('.death.')).map(c => c.after), [0, 0], 'Rest healing from zero clears death counters');
assert.ok(!planRecovery(downed, options, 'short', false).changes.some(c => c.path.includes('.death.')));
const enchanted = structuredClone(source);
(enchanted.items[3] as any).effects = [{_id:'timed',type:'enchantment',duration:{seconds:60},system:{changes:[{key:'system.magicalBonus',type:'add',phase:'initial',value:'1'}]}}];
assert.ok(planRecovery(enchanted,options,'long',false).changes.some(c=>c.path==='system.attributes.hp.value'), 'An unrelated timed item enchantment must not prevent HP recovery');

function runtime() {
    const f = temporaryHpRuntime(); Object.assign(f.actor(), structuredClone(source));
    let calls = 0, lose = false, rolls = 0, loseRoll = false, total = 4;
    f.req.runtime.rolls = {roll:async formula => {rolls++; if (loseRoll) throw Error('Lost roll acknowledgement'); return {formula,total};}};
    const write = async (target: Record<string, unknown>, patch: Record<string, unknown>) => {
        calls++; for (const [path, value] of Object.entries(patch)) setProjectedValue(target, path, value);
        if (lose) throw Error('Lost acknowledgement'); return structuredClone(target);
    };
    f.req.runtime.documents.patch = async (_type, _id, patch) => write(f.actor(), patch);
    f.req.runtime.documents.items = { update: async (_parent, id, patch) => write(record(f.actor().items!.find(item => item._id === id)), patch), create: async () => { throw Error('unexpected create'); }, delete: async (_parent,id) => {calls++;f.actor().items=f.actor().items!.filter(item=>item._id!==id);if(lose)throw Error('Lost deletion acknowledgement');} };
    return { ...f, calls: () => calls, rolls:() => rolls, total:(value:number) => {total = value;}, loseRoll:() => {loseRoll = true;}, lose: () => { lose = true; } };
}
{
    const f = runtime(), c = new RecoveryCommands(new CommandJournal());
    const review = await c.review(f.req, 'hero', 'long', true);
    assert.equal(review.phase, 'reviewed'); assert.equal(f.calls(), 0);
    const done = await c.execute(f.req, 'hero', review.operationId!);
    assert.equal(done.phase, 'confirmed'); assert.equal(f.calls(), 5, 'Actor, three fixed recoveries and rolled wand recovery');
    assert.equal(done.preview.rolls?.[0].total, 4);
    assert.equal(record(record(f.actor().items!.find(item => item._id === 'wand')?.system).uses).spent, 0);
    await c.execute(f.req, 'hero', review.operationId!); assert.equal(f.calls(), 5, 'Duplicate does not replay');
    assert.equal(f.rolls(), 1, 'Duplicate does not reroll');
}
{
    const f = runtime(), c = new RecoveryCommands(new CommandJournal()), review = await c.review(f.req, 'hero', 'long', false);
    f.actor().name = 'External edit';
    assert.equal((await c.execute(f.req, 'hero', review.operationId!)).phase, 'rejected-zero-write'); assert.equal(f.calls(), 0);
}
{
    const f = runtime(), c = new RecoveryCommands(new CommandJournal()), review = await c.review(f.req, 'hero', 'long', false);
    f.lose(); assert.equal((await c.execute(f.req, 'hero', review.operationId!)).phase, 'uncertain');
    await c.execute(f.req, 'hero', review.operationId!); assert.equal(f.calls(), 1);
}
{
    const f = runtime(), c = new RecoveryCommands(new CommandJournal()); f.owner(false);
    await assert.rejects(c.review(f.req, 'hero', 'long', false), /ownership/); assert.equal(f.calls(), 0);
}
{
    const f = runtime(), c = new RecoveryCommands(new CommandJournal()), review = await c.review(f.req, 'hero', 'long', true);
    f.loseRoll();
    assert.equal((await c.execute(f.req, 'hero', review.operationId!)).phase, 'uncertain');
    await c.execute(f.req, 'hero', review.operationId!);
    assert.equal(f.rolls(), 1); assert.equal(f.calls(), 0, 'Lost roll is not retried and no recovery is guessed');
}
{
    const f = runtime(), c = new RecoveryCommands(new CommandJournal()), review = await c.review(f.req, 'hero', 'long', true);
    f.total(0);
    assert.equal((await c.execute(f.req, 'hero', review.operationId!)).phase, 'confirmed');
    assert.equal(f.calls(), 4, 'Zero recovery confirms without an empty item update');
}
console.log('Shared recovery: edition, pool order, calendar, rolled uses, ownership and replay protection PASS');

{
    const f=runtime(),c=new RecoveryCommands(new CommandJournal());
    const wand=record(f.actor().items!.find(item=>item._id==='wand'));
    record(wand.system).uses={max:'7',spent:4,autoDestroy:true,recovery:[{period:'lr',type:'loseAll'}]};
    const review=await c.review(f.req,'hero','long',false);
    assert.deepEqual(review.preview.deletions?.map(row=>row.itemId),['wand']);
    assert.ok(!review.preview.changes.some(row=>row.itemId==='wand'));
    assert.equal((await c.execute(f.req,'hero',review.operationId!)).phase,'confirmed');
    assert.ok(!f.actor().items!.some(item=>item._id==='wand'));
    const writes=f.calls();await c.execute(f.req,'hero',review.operationId!);assert.equal(f.calls(),writes);
}
{
    const f=runtime(),c=new RecoveryCommands(new CommandJournal());
    const wand=record(f.actor().items!.find(item=>item._id==='wand'));
    record(wand.system).uses={max:'7',spent:4,autoDestroy:true,recovery:[{period:'dawn',type:'formula',formula:'-1d6'},{period:'lr',type:'loseAll'}]};
    f.total(-4);
    const review=await c.review(f.req,'hero','long',true);
    assert.equal(review.preview.rolls?.[0].destroyOnDepletion,true);
    const done=await c.execute(f.req,'hero',review.operationId!);
    assert.equal(done.phase,'confirmed');assert.equal(done.preview.deletions?.[0].itemId,'wand');
    assert.ok(!f.actor().items!.some(item=>item._id==='wand'));
    assert.equal(f.rolls(),1);
}
