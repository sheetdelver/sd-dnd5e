import assert from 'node:assert/strict';
import {inventoryCopy,planInventoryRemove,planInventoryEdit} from '../rules/shared/inventory';
import {InventoryItemCommands} from '../server/commands/inventory-items';
import {CommandJournal} from '../server/commands/journal';
import {temporaryHpRuntime} from './fixtures/temporary-hp-runtime';
import {setProjectedValue} from '../rules/effects/project';
const sword={_id:'sword',name:'Sword',type:'weapon',system:{quantity:1,container:'bag',equipped:true,attuned:true,damage:{base:{number:1,denomination:8}}},effects:[{_id:'magic',changes:[{key:'system.magicalBonus',mode:2,value:'1'}]}]};
const source={items:[{_id:'bag',name:'Bag',type:'container',system:{quantity:1,container:null}},sword]};
const original=JSON.stringify(source),copy=inventoryCopy(sword,2,'Item.sword');
assert.equal(copy._id,undefined);assert.equal((copy.system as any).container,null);assert.equal((copy.system as any).equipped,false);assert.equal((copy.system as any).attuned,false);assert.deepEqual(copy.effects,sword.effects);assert.equal(JSON.stringify(source),original);
assert.throws(()=>inventoryCopy({...sword,system:{identified:false}},1));assert.throws(()=>inventoryCopy({...sword,type:'class'},1));assert.throws(()=>inventoryCopy({...sword,system:{advancement:[{type:'ItemGrant'}]}},1));
assert.throws(()=>inventoryCopy({...sword,flags:{dnd5e:{dependentOn:'Actor.other.ActiveEffect.effect'}}},1),/dependent documents/);
assert.deepEqual((inventoryCopy({...sword,flags:{dnd5e:{advancementOrigin:'class.grant',advancementRoot:'class'}}},1).flags as any).dnd5e,{});
const removal=planInventoryRemove(source,'bag');assert.equal(removal.changes[0].itemId,'sword');assert.equal(removal.changes[0].after,null);assert.deepEqual(removal.deletions?.map(row=>row.itemId),['bag']);
assert.throws(()=>planInventoryRemove({items:[...source.items,{_id:'hidden',type:'loot',system:{identified:false,container:'bag'}}]},'bag'));
assert.throws(()=>planInventoryEdit(source,'sword',{name:'Sword',quantity:0}));
function fixture(){const f=temporaryHpRuntime();f.actor()._id='hero';f.actor().items=structuredClone(source.items) as any;let writes=0,lost=false;
 f.req.runtime.documents.items={create:async(parent:any,payload:any)=>{assert.equal(parent.id,'hero');writes++;const row={...structuredClone(payload),_id:`created${writes}`};f.actor().items!.push(row);if(lost)throw Error('Lost receipt');return structuredClone(row);},
 update:async(_parent:any,id:string,patch:any)=>{writes++;const row=f.actor().items!.find(row=>row._id===id)!;for(const [key,value]of Object.entries(patch))setProjectedValue(row,key,value);return structuredClone(row);},
 delete:async(_parent:any,id:string)=>{writes++;f.actor().items=f.actor().items!.filter(row=>row._id!==id);}};
 return {...f,writes:()=>writes,lose:()=>{lost=true;}};
}
{
 const f=fixture(),c=new InventoryItemCommands(new CommandJournal());
 assert.equal((await c.apply(f.req,'hero','new',{action:'create',name:'Chalk',quantity:3})).phase,'confirmed');
 await c.apply(f.req,'hero','new',{action:'create',name:'Chalk',quantity:3});assert.equal(f.writes(),1,'Duplicate command never creates a second item');
 assert.equal((await c.apply(f.req,'hero','rename',{action:'edit',itemId:'sword',name:'Family sword',quantity:1})).phase,'confirmed');
 assert.equal((await c.apply(f.req,'hero','remove',{action:'remove',itemId:'bag'})).phase,'confirmed');
 assert.equal((f.actor().items!.find(row=>row._id==='sword')!.system as any).container,null);assert.ok(!f.actor().items!.some(row=>row._id==='bag'));
 f.owner(false);await assert.rejects(c.status(f.req,'hero','remove'),/ownership/);
}
{
 const f=fixture(),c=new InventoryItemCommands(new CommandJournal());f.lose();
 assert.equal((await c.apply(f.req,'hero','lost',{action:'create',name:'Rope',quantity:1})).phase,'uncertain');
 await c.apply(f.req,'hero','lost',{action:'create',name:'Rope',quantity:1});assert.equal(f.writes(),1);
}
{
 const f=fixture(),c=new InventoryItemCommands(new CommandJournal()),get=f.req.runtime.documents.get;
 f.req.runtime.access={canReadPack:()=>false,packs:()=>[]};
 f.req.runtime.documents.get=async(type,id,options)=>{
  if(type==='Item'){assert.equal(options?.minOwnership,'observer');return {...structuredClone(sword),uuid:'Item.sword'};}
  return get(type,id,options);
 };
 assert.equal((await c.apply(f.req,'hero','import',{action:'add',uuid:'Item.sword',quantity:2})).phase,'confirmed');
 const imported=f.actor().items!.find(row=>row._id==='created1')!;
 assert.deepEqual((imported.system as any).damage,sword.system.damage);assert.deepEqual(imported.effects,sword.effects);
 assert.equal((imported.system as any).equipped,false);assert.equal((imported._stats as any).compendiumSource,'Item.sword');
 assert.equal(f.writes(),1);
 f.req.runtime.documents.get=async(type,id,options)=>type==='Item'?null:get(type,id,options);
 await assert.rejects(c.apply(f.req,'hero','denied',{action:'add',uuid:'Item.sword',quantity:1}));assert.equal(f.writes(),1);
}
console.log('Inventory items: source mechanics, unequipped copies, quantity edits, container preservation, ownership and uncertain creates PASS');
