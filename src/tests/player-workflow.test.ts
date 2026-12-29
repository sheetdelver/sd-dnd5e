import assert from 'node:assert/strict';
import {DnD5eAdapter} from '../logic/adapter';
import {playerCorpus} from './fixtures/player-corpus';
import type {CharacterRulesModel} from '../rules/model';
const adapter=new DnD5eAdapter();
for(const row of playerCorpus()){
 const before=structuredClone(row.source),actor=adapter.prepareActorData(row.source,row.context);
 assert.equal(adapter.getRollData(actor,'skill','prc')?.formula??null,row.formula,row.id);assert.deepEqual(row.source,before);
 const model=actor.derived.catalogCharacter as CharacterRulesModel;
 if(row.id==='local-unavailable'){
  assert.ok(model.groups.find(g=>g.id==='features')?.sections.some(section=>section.title==='Unresolved counter' && section.cells.some(cell=>cell.state==='pending')));
  assert.equal(adapter.getRollData(actor,'catalog-check','skill:prc')?.formula,row.formula,'Item-local problem does not block Perception');
 }
 if(row.id==='unknown-mechanics')assert.equal(adapter.getRollData(actor,'catalog-check','skill:prc'),null,'An unresolved check bonus blocks the affected roll');
 if(row.id==='unqualified-version')assert.notEqual((actor.derived.lifecycle as any)?.status,'supported');
}
process.stdout.write('Representative player corpus: current catalog, local failure isolation and source preservation PASS\n');
