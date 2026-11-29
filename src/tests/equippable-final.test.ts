import { olderCard } from './fixtures/older-card';
import assert from 'node:assert/strict';
import {DnD5eAdapter} from '../logic/adapter';
import {equippableFinalCases,equippableFinalSource,equippableFinalContext} from './fixtures/equippable-final-scenarios';
const adapter=new DnD5eAdapter();
// Check the incorrect numeric result first:initial suppression can disappear
// after actual native final cleanup. This must not silently execute+5.
const transition=equippableFinalCases.find(row=>row.type==='tool'&&row.phase==='final'&&row.source.attunement==='required'&&!row.source.attuned&&row.source.equipped&&!row.source.properties.length)!,source=equippableFinalSource(transition),before=structuredClone(source),actor=adapter.prepareActorData(source,equippableFinalContext());
assert.equal(adapter.getRollData(actor,'skill','prc')?.formula,'1d20+6');assert.deepEqual(source,before);
for(const row of equippableFinalCases){const source=equippableFinalSource(row),before=structuredClone(source),actor=adapter.prepareActorData(source,equippableFinalContext()),d=actor.derived as any,item=d.ownedItems.items.ExactGear,e=row.expected,id=JSON.stringify([row.type,row.source,row.phase]);assert.equal(d.characterFacts.proficiency.value,e.currentBase,id);assert.equal(d.skills.prc.preparedTotal,2+e.earlierBase,id);assert.equal(d.skills.prc.passive,12+e.earlierBase,id);assert.equal(adapter.getRollData(actor,'skill','prc')?.formula,'1d20+'+(2+e.currentBase),id);assert.equal(item.attuned.value,e.attuned,id);assert.equal(item.attunement.value,e.attunement,id);assert.equal(d.ownedItems.attunement.value,e.count,id);assert.equal(d.ownedItems.attunement.max,3,id);assert.equal(olderCard(adapter, actor).blocks?.find(block=>block.title==='Attunement')?.value,e.count+'/3',id);assert.deepEqual(source,before,id);}
process.stdout.write('R:240 native-expected no-activity equippable final/eligibility/count/source phase profiles PASS\n');
// Unqualified final recipes must not silently restore an independent+5,even
// when the Item was suppressed during initial preparation.
for(const kind of ['activity','counter','malformed-properties','other-final-field','condition']){const source=equippableFinalSource(transition),item=source.items.at(-1)as any;if(kind==='activity')item.system.activities={u:{_id:'u',type:'attack'}};if(kind==='counter')item.system.uses.max='@missing';if(kind==='malformed-properties')item.system.properties={mgc:true};if(kind==='other-final-field')item.effects[0].system.changes[0]={key:'system.rolls.attack.mode',type:'add',value:1,phase:'final'};if(kind==='condition')source.effects!.push({_id:'Poison',type:'condition',statuses:['poisoned'],system:{type:'poisoned'}}as any);const before=structuredClone(source),actor=adapter.prepareActorData(source,equippableFinalContext());assert.equal(adapter.getRollData(actor,'skill','prc'),null,kind);assert.deepEqual(source,before);}
// Non-equippable extra fields are not grants or counters. Raw Actor value is
// nonpersisted;persisted maximum remains authoritative and missing defaults3.
{const source=equippableFinalSource(transition);source.items.push({_id:'FeatPoison',type:'feat',system:{attuned:true,attunement:'required',properties:['mgc']}}as any);const a=adapter.prepareActorData(source,equippableFinalContext());assert.equal((a.derived as any).ownedItems.attunement.value,0);delete (source.system as any).attributes.attunement.max;assert.equal((adapter.prepareActorData(source,equippableFinalContext()).derived as any).ownedItems.attunement.max,3);(source.system as any).attributes.attunement.max=7;assert.equal((adapter.prepareActorData(source,equippableFinalContext()).derived as any).ownedItems.attunement.max,7);}

// C94 supersedes only C91's skill-mode restriction with pinned transferred
// final field/eligibility comparisons. Other Item/field boundaries above remain.
{const source=equippableFinalSource(transition),item=source.items.at(-1)as any;item.effects[0].system.changes[0]={key:'system.skills.prc.roll.mode',type:'add',value:1,phase:'final'};const before=structuredClone(source);assert.equal(adapter.getRollData(adapter.prepareActorData(source,equippableFinalContext()),'skill','prc')?.formula,'2d20kh1+5');assert.deepEqual(source,before);}

// C96 replaces the blanket literal parent-counter restriction with shared Uses preparation.
{const source=equippableFinalSource(transition);(source.items.at(-1)!.system as any).uses.max='3';const before=structuredClone(source),a=adapter.prepareActorData(source,equippableFinalContext());assert.equal(adapter.getRollData(a,'skill','prc')?.formula,'1d20+6');assert.equal((a.derived as any).ownedItems.items.ExactGear.uses.remaining,3);assert.deepEqual(source,before);}

// C97 qualifies the native default common fields and final hook of a nonspell utility.
{const source=equippableFinalSource(transition);(source.items.at(-1)!.system as any).activities={u:{_id:'u',type:'utility'}};const before=structuredClone(source),a=adapter.prepareActorData(source,equippableFinalContext());assert.equal(adapter.getRollData(a,'skill','prc')?.formula,'1d20+6');assert.equal((a.derived as any).ownedItems.items.ExactGear.activities[0].activation,'action');assert.deepEqual(source,before);}
