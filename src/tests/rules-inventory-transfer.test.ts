import assert from 'node:assert/strict';
import {InventoryTransferCommands} from '../server/commands/inventory-transfer';
import {CommandJournal} from '../server/commands/journal';
import {temporaryHpRuntime} from './fixtures/temporary-hp-runtime';
import {setProjectedValue} from '../rules/effects/project';
function fixture(){const f=temporaryHpRuntime();f.actor()._id='hero';f.actor().items=[{_id:'potion',name:'Potion',type:'consumable',system:{quantity:3}}] as any;
 const recipient:any={_id:'friend',type:'character',name:'Friend',system:{},items:[]};let ownsRecipient=true,writes=0,lose=false;
 const oldGet=f.req.runtime.documents.get.bind(f.req.runtime.documents);f.req.runtime.documents.get=async(type,id,options)=>id==='friend'?(ownsRecipient?structuredClone(recipient):null):oldGet(type,id,options);
 f.req.runtime.documents.items={create:async(parent,payload)=>{assert.equal(parent.id,'friend');writes++;const item={...structuredClone(payload),_id:'copy'};recipient.items.push(item);if(lose)throw Error('Lost copy receipt');return structuredClone(item);},
 update:async(parent,id,patch)=>{assert.equal(parent.id,'hero');writes++;const item=f.actor().items!.find(item=>item._id===id)!;for(const[key,value]of Object.entries(patch))setProjectedValue(item,key,value);return structuredClone(item);},
 delete:async(parent,id)=>{assert.equal(parent.id,'hero');writes++;f.actor().items=f.actor().items!.filter(item=>item._id!==id);}};
 return {...f,recipient,writes:()=>writes,deny:()=>{ownsRecipient=false;},lose:()=>{lose=true;}};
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
