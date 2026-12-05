import assert from 'node:assert/strict';
import {InventoryTransferCommands} from '../server/commands/inventory-transfer';
import {CommandJournal} from '../server/commands/journal';
import {temporaryHpRuntime} from './fixtures/temporary-hp-runtime';
import {setProjectedValue} from '../rules/effects/project';
function fixture(){const f=temporaryHpRuntime();f.actor()._id='hero';f.actor().items=[{_id:'potion',name:'Potion',type:'consumable',system:{quantity:3}}] as any;
 const recipient:any={_id:'friend',type:'character',name:'Friend',system:{},items:[]};let ownsRecipient=true,writes=0,loseAt=0;
 const oldGet=f.req.runtime.documents.get.bind(f.req.runtime.documents);f.req.runtime.documents.get=async(type,id,options)=>id==='friend'?(ownsRecipient?structuredClone(recipient):null):oldGet(type,id,options);
 f.req.runtime.documents.items={create:async(parent,payload)=>{assert.equal(parent.id,'friend');writes++;const item={...structuredClone(payload),_id:`copy${writes}`};recipient.items.push(item);if(writes===loseAt)throw Error('Lost copy receipt');return structuredClone(item);},
 update:async(parent,id,patch)=>{assert.equal(parent.id,'hero');writes++;const item=f.actor().items!.find(item=>item._id===id)!;for(const[key,value]of Object.entries(patch))setProjectedValue(item,key,value);return structuredClone(item);},
 delete:async(parent,id)=>{assert.equal(parent.id,'hero');assert.ok(!f.actor().items!.some(item=>(item.system as any).container===id),'Delete contents before their container');writes++;f.actor().items=f.actor().items!.filter(item=>item._id!==id);}};
 return {...f,recipient,writes:()=>writes,deny:()=>{ownsRecipient=false;},lose:(at=1)=>{loseAt=at;}};
}
{
 const f=fixture(),c=new InventoryTransferCommands(new CommandJournal());
 assert.equal((await c.transfer(f.req,'hero','transfer','potion','friend',2)).phase,'confirmed');
 assert.equal((f.actor().items![0].system as any).quantity,1);assert.equal(f.recipient.items[0].system.quantity,2);
 await c.transfer(f.req,'hero','transfer','potion','friend',2);assert.equal(f.writes(),2);
 f.deny();await assert.rejects(c.status(f.req,'hero','transfer'),/ownership/);
}
{
 const f=fixture(),c=new InventoryTransferCommands(new CommandJournal());f.lose();
 assert.equal((await c.transfer(f.req,'hero','lost','potion','friend',3)).phase,'uncertain');
 assert.equal((f.actor().items![0].system as any).quantity,3,'Source stack remains intact when recipient receipt is lost');
 await c.transfer(f.req,'hero','lost','potion','friend',3);assert.equal(f.writes(),1);
}
{
 const f=fixture(),c=new InventoryTransferCommands(new CommandJournal());f.deny();
 await assert.rejects(c.transfer(f.req,'hero','denied','potion','friend',1),/ownership/);assert.equal(f.writes(),0);
}
console.log('Inventory transfer: partial stacks, both-actor ownership, exact copy receipt and no replay/depletion after uncertain copy PASS');

{
 const f=fixture(),c=new InventoryTransferCommands(new CommandJournal());
 f.actor().items=[
  {_id:'pack',name:'Backpack',type:'container',system:{quantity:1}},
  {_id:'pouch',name:'Pouch',type:'container',system:{quantity:1,container:'pack'}},
  {_id:'coins',name:'Coins',type:'loot',system:{quantity:12,container:'pouch'}},
  {_id:'blade',name:'Sword',type:'weapon',system:{quantity:1,container:'pack',equipped:true}},
 ] as any;
 assert.equal((await c.transfer(f.req,'hero','nested','pack','friend',1)).phase,'confirmed');
 assert.equal(f.actor().items!.length,0);
 assert.equal(f.recipient.items.length,4);
 const byName=(name:string)=>f.recipient.items.find((item:any)=>item.name===name);
 assert.equal(byName('Backpack').system.container,null);
 assert.equal(byName('Pouch').system.container,byName('Backpack')._id);
 assert.equal(byName('Coins').system.container,byName('Pouch')._id);
 assert.equal(byName('Coins').system.quantity,12);
 assert.equal(byName('Sword').system.equipped,false);
 assert.equal(byName('Sword').system.container,byName('Backpack')._id);
 await c.transfer(f.req,'hero','nested','pack','friend',1);assert.equal(f.writes(),8);
}
console.log('Container transfer: nested hierarchy, whole contents, new parent IDs and replay protection PASS');

{
 const f=fixture(),c=new InventoryTransferCommands(new CommandJournal());
 f.actor().items=[{_id:'pack',name:'Pack',type:'container',system:{quantity:1}},
  {_id:'contents',name:'Contents',type:'loot',system:{quantity:2,container:'pack'}}] as any;
 const original=structuredClone(f.actor().items);f.lose(2);
 assert.equal((await c.transfer(f.req,'hero','lost-child','pack','friend',1)).phase,'partial');
 assert.deepEqual(f.actor().items,original,'No source item is removed before all recipient copies are confirmed');
 assert.equal(f.recipient.items.length,2,'A lost receipt can leave a real copy to inspect');
 await c.transfer(f.req,'hero','lost-child','pack','friend',1);assert.equal(f.writes(),2,'No repeated copies after uncertainty');
}
for(const unavailable of [{identified:false},{quantity:0},{advancement:[{type:'ItemGrant'}]}]){
 const f=fixture(),c=new InventoryTransferCommands(new CommandJournal());
 f.actor().items=[{_id:'pack',name:'Pack',type:'container',system:{quantity:1}},
  {_id:'contents',name:'Contents',type:'loot',system:{quantity:2,container:'pack',...unavailable}}] as any;
 await assert.rejects(c.transfer(f.req,'hero','blocked-child','pack','friend',1));
 assert.equal(f.writes(),0,'All children are validated before the first copy');
}
{
 const f=fixture(),c=new InventoryTransferCommands(new CommandJournal());
 f.actor().items=[{_id:'pack',name:'Pack',type:'container',system:{quantity:1}},
  ...Array.from({length:32},(_,i)=>({_id:`child${i}`,name:'Gear',type:'loot',system:{quantity:1,container:'pack'}}))] as any;
 await assert.rejects(c.transfer(f.req,'hero','too-many','pack','friend',1),/32 items/);assert.equal(f.writes(),0);
}
console.log('Container transfer boundaries: preflight unavailable contents, bounded hierarchy and uncertain child receipts preserve source PASS');

{
 const f=fixture(),c=new InventoryTransferCommands(new CommandJournal());
 f.actor().items=Array.from({length:7},(_,i)=>({_id:`depth${i}`,name:'Pack',type:'container',system:{quantity:1,container:i?`depth${i-1}`:null}})) as any;
 await assert.rejects(c.transfer(f.req,'hero','too-deep','depth0','friend',1),/five-level/);assert.equal(f.writes(),0);
}
