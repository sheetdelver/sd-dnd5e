import assert from 'node:assert/strict';
import {inventoryChoices,planInventoryMove} from '../rules/shared/inventory';
import {InventoryCommands} from '../server/commands/inventory';
import {CommandJournal} from '../server/commands/journal';
import {temporaryHpRuntime} from './fixtures/temporary-hp-runtime';
import {setProjectedValue} from '../rules/effects/project';
const item=(id:string,type:string,container:string|null=null)=>({_id:id,name:id,type,system:{container,quantity:1,weight:{value:1,units:'lb'}}});
const source={items:[item('bag','container'),item('box','container','bag'),item('sword','weapon','box'),item('spell','spell'),{...item('hidden','container'),system:{identified:false}},item('hidden-content','loot','hidden')]};
const choices=inventoryChoices(source);
assert.deepEqual(choices.map(row=>row.id),['bag','box','sword']);
assert.deepEqual(choices[0].destinations.map(row=>row.id),[''],'A parent cannot move into its descendants');
assert.deepEqual(choices[1].destinations.map(row=>row.id),['','bag']);
assert.ok(planInventoryMove(source,'bag','box').issues.length);
assert.ok(planInventoryMove(source,'spell','bag').issues.length);
assert.ok(planInventoryMove(source,'sword','missing').issues.length);
assert.equal(planInventoryMove(source,'sword','').changes[0].after,null);
assert.equal(planInventoryMove(source,'box','').changes.length,1,'Contents keep their existing parent links');
assert.equal((source.items[2].system as {container:string}).container,'box');
assert.equal(planInventoryMove(source,'sword','box').changes.length,0);
const cyclic={items:[item('a','container','b'),item('b','container','a')]};assert.deepEqual(inventoryChoices(cyclic),[]);
function runtime(){const f=temporaryHpRuntime();f.actor()._id='hero';f.actor().items=structuredClone(source.items) as any;let writes=0,lost=false;
 f.req.runtime.documents.items={update:async(parent:{id:string},id:string,patch:Record<string,unknown>)=>{assert.equal(parent.id,'hero');writes++;const row=f.actor().items!.find(row=>row._id===id)!;for(const[path,value]of Object.entries(patch))setProjectedValue(row,path,value);if(lost)throw Error('Lost acknowledgement');return structuredClone(row);}} as any;
 return {...f,writes:()=>writes,lose:()=>{lost=true;}};
}
{
 const f=runtime(),commands=new InventoryCommands(new CommandJournal());
 assert.equal((await commands.move(f.req,'hero','move','sword','bag')).phase,'confirmed');
 assert.equal((f.actor().items!.find(row=>row._id==='sword')!.system as any).container,'bag');
 await commands.move(f.req,'hero','move','sword','');assert.equal(f.writes(),1,'Same operation never changes destination/replays');
 assert.equal((await commands.move(f.req,'hero','same','sword','bag')).phase,'confirmed');assert.equal(f.writes(),1,'No-op does not write');
 f.owner(false);await assert.rejects(commands.status(f.req,'hero','move'),/ownership/);
}
{
 const f=runtime(),commands=new InventoryCommands(new CommandJournal());f.lose();
 assert.equal((await commands.move(f.req,'hero','lost','sword','')).phase,'uncertain');
 await commands.move(f.req,'hero','lost','sword','');assert.equal(f.writes(),1);
}
console.log('Owned inventory movement: destinations, nested/cyclic/hidden containers, no-op and uncertain-write protection PASS');
