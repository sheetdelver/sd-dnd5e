import assert from 'node:assert/strict';
import native from '../../docs/audits/evidence/2026-12-01-item-resources.json';
import {prepareCharacterContext,evaluateCharacter} from '../rules/evaluate';
import {preparedResourceBindings} from '../rules/shared/resources';
import {preparedActivityContext} from '../rules/activities/context';
import {planConsumption} from '../rules/activities/consumption';
import {planRecovery} from '../rules/shared/recovery';
import {itemResourceField} from '../rules/effects/item-resources';
import {record} from '../rules/shared/source';
import {ConsumptionCommands} from '../server/commands/consumption';
import {CommandJournal} from '../server/commands/journal';
import {temporaryHpRuntime} from './fixtures/temporary-hp-runtime';
import {setProjectedValue} from '../rules/effects/project';

const source:any={_id:'hero',type:'character',system:{},items:[{_id:'power',name:'Power',type:'feat',system:{
    uses:{max:'5',spent:2,recovery:[{period:'sr',type:'formula',formula:'2'}]},activities:{use:{type:'utility',name:'Use',
    uses:{max:'3',spent:1,recovery:[{period:'sr',type:'recoverAll'}]},consumption:{targets:[{type:'itemUses',value:'1'},{type:'activityUses',value:'1'}]}}}
},effects:[{_id:'alter',type:'enchantment',transfer:true,system:{changes:[
    {key:'system.uses.spent',type:'add',value:'1'},
    {key:'system.uses.max',type:'add',value:'2'},
    {key:'activities[utility].uses.spent',type:'add',value:'1'},
    {key:'activities[utility].uses.max',type:'add',value:'1'},
]}}]}]};
const saved=JSON.stringify(source),prepared=prepareCharacterContext(source,{}),item=prepared.context.owned[0],activity=record(record(record(item.system).activities).use);
assert.deepEqual(prepared.context.itemIssues?.power??[],[]);
const itemNative=native.cases.find(row=>row.id==='item')!,activityNative=native.cases.find(row=>row.id==='activity')!;
const itemValues=preparedResourceBindings(prepared.context,item),activityValues=preparedActivityContext(prepared.context,item,activity).bindings;
for(const key of ['max','spent','value'] as const){assert.equal(itemValues[`item.uses.${key}`],itemNative.prepared[key]);assert.equal(activityValues[`activity.uses.${key}`],activityNative.prepared[key]);}
const spending=planConsumption(prepared.context,prepared.sourceContext,'power','use','',prepared.actorIssues);
assert.deepEqual(spending.issues,[]);
assert.deepEqual(spending.changes.map(c=>[c.path,c.before,c.after]),[
    ['system.uses.spent',2,(itemNative.consume as {spent:number}).spent],
    ['system.activities.use.uses.spent',1,(activityNative.consume as {spent:number}).spent]
],'Native spending writes from prepared counters; journal before-values remain canonical source');
const recovery=planRecovery(source,{},'short',false);
assert.equal(recovery.changes.find(c=>c.path==='system.uses.spent')?.after,(itemNative.recovery as {updates:{spent:number}}).updates.spent);
assert.equal(recovery.changes.find(c=>c.path==='system.activities.use.uses.spent')?.after,0);
const edit=evaluateCharacter(source,{}).groups.flatMap(g=>g.sections).flatMap(s=>s.cells).find(c=>c.edit?.itemId==='power'&&c.edit.path==='system.uses.spent')?.edit;
assert.equal(edit?.value,4,'Remaining-use control agrees with the prepared pool');assert.equal(edit?.reverseMax,7);
assert.equal(JSON.stringify(source),saved);
for(const type of ['weapon','equipment','consumable','tool','feat','spell','facility'])assert.equal(itemResourceField({type},'system.uses.spent'),'number');
for(const type of ['container','loot','class','race'])assert.equal(itemResourceField({type},'system.uses.spent'),undefined);
for(const path of ['system.activities.missing.uses.spent','system.activities.missing.uses.max'])assert.equal(itemResourceField(item,path),undefined);
{
    const s=structuredClone(source);s.items[0].system.activities.use.type='custom';
    assert.equal(itemResourceField(s.items[0],'system.activities.use.uses.max'),undefined);
}
for(const value of [null,'invalid',[]]){
    const s=structuredClone(source);s.items[0].system.uses=value;
    assert.ok(prepareCharacterContext(s,{}).context.itemIssues?.power?.some(reason=>reason.includes('parent')),'Malformed pool parents are not silently repaired');
    assert.equal(JSON.stringify(s.items[0].system.uses),JSON.stringify(value));
}
{
    const s=structuredClone(source);s.items[0].system.uses.spent=9;
    const p=prepareCharacterContext(s,{});
    assert.equal(planConsumption(p.context,p.sourceContext,'power','use','',p.actorIssues).changes.length,0,'Depleted enchanted pool blocks all costs');
    assert.ok('error' in native.cases.find(row=>row.id==='insufficient')!.consume);
}
{
    const f=temporaryHpRuntime();Object.assign(f.actor(),structuredClone(source));let writes=0;
    f.req.runtime.documents.items={create:async()=>{throw Error('Unexpected create');},delete:async()=>{throw Error('Unexpected delete');},update:async(parent,id,patch)=>{assert.deepEqual(parent,{type:'Actor',id:'hero'});assert.equal(id,'power');writes++;const item=f.actor().items![0];for(const[path,value]of Object.entries(patch))setProjectedValue(item as unknown as Record<string,unknown>,path,value);return structuredClone(item);}};
    const commands=new ConsumptionCommands(new CommandJournal());
    const review=await commands.review(f.req,'hero','power','use','');
    assert.equal(review.phase,'reviewed');
    const result=await commands.execute(f.req,'hero',review.operationId!);assert.equal(result.phase,'confirmed');assert.equal(writes,1);
    await commands.execute(f.req,'hero',review.operationId!);assert.equal(writes,1);
    const data=record(f.actor().items![0].system);assert.equal(record(data.uses).spent,4);assert.equal(record(record(record(data.activities).use).uses).spent,3);
    assert.deepEqual(f.actor().items![0].effects,source.items[0].effects,'Spending preserves the enchantment');
}
console.log('Enchanted item/activity uses: native prepared counters, spend/recovery/source distinction, exact schema and journal PASS');
