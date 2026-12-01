import assert from 'node:assert/strict';
import native from '../../docs/audits/evidence/2026-12-01-activity-controls.json';
import {prepareCharacterContext} from '../rules/evaluate';
import {activityUnavailable} from '../rules/activities/availability';
import {consumptionDescriptor,planConsumption} from '../rules/activities/consumption';
import {itemActivityControl} from '../rules/effects/item-activity';
import {record} from '../rules/shared/source';
import {setProjectedValue} from '../rules/effects/project';

const source:any={_id:'hero',type:'character',system:{},items:[
    {_id:'fighter',type:'class',system:{identifier:'fighter',levels:5}},
    {_id:'power',type:'feat',name:'Power',system:{uses:{max:'10',spent:0},activities:{use:{type:'utility',
        visibility:{level:{min:1,max:9}},consumption:{scaling:{allowed:false,max:'2'},targets:[{type:'itemUses',value:'1',scaling:{mode:'amount'}}]}}}},
        effects:[{_id:'alter',type:'enchantment',transfer:true,system:{changes:[
            {key:'activities[utility].visibility.level.min',type:'override',value:4},
            {key:'activities[utility].visibility.level.max',type:'override',value:6},
            {key:'activities[utility].consumption.scaling.allowed',type:'override',value:true},
            {key:'activities[utility].consumption.scaling.max',type:'add',value:'2'}
        ]}}]}
]};
const prepare=(s:any)=>{const p=prepareCharacterContext(s,{}),item=p.context.owned.find(i=>i._id==='power')!;return {...p,item,activity:record(record(record(item.system).activities).use)};};
const before=structuredClone(source),p=prepare(source);
assert.deepEqual(p.context.itemIssues?.power??[],[]);
assert.deepEqual(consumptionDescriptor(p.context,p.item,p.activity,'use')?.scaling?.values,[1,2,3,4]);
const spent=planConsumption(p.context,p.sourceContext,'power','use','',p.actorIssues,'',{},'','4');
assert.deepEqual(spent.issues,[]);assert.equal(spent.changes[0]?.after,4);
assert.ok(planConsumption(p.context,p.sourceContext,'power','use','',p.actorIssues,'',{},'','5').issues.length);
assert.deepEqual(source,before);
assert.equal(native.scalingCases[0].maximum,4);
assert.deepEqual(native.schemaFields.minimum,{min:0,integer:true});
assert.equal(native.schemaFields.spellSlot.initial,true);
for(const row of native.cases){
    const s=structuredClone(source);s.items[0].system.levels=row.level;if(row.id==='magic')s.items[1].type='equipment';
    for(const name of ['requireAttunement','requireMagic'] as const)if(name in row)s.items[1].effects[0].system.changes.push({key:`activities[utility].visibility.${name}`,type:'override',value:true});
    const q=prepare(s);assert.equal(!!activityUnavailable(q.context,q.item,'use'),row.hidden,row.id);
    if(row.hidden)assert.equal(planConsumption(q.context,q.sourceContext,'power','use','').changes.length,0);
}
{
    const s=structuredClone(source);s.items[1].type='spell';Object.assign(s.items[1].system,{level:1,method:'spell',ability:'int'});
    s.items[1].effects[0].system.changes=[{key:'activities[utility].consumption.spellSlot',type:'override',value:false}];
    const q=prepare(s);assert.equal(consumptionDescriptor(q.context,q.item,q.activity,'use')?.requiresSlot,false);
    assert.deepEqual(planConsumption(q.context,q.sourceContext,'power','use','').issues,[],'Item costs remain payable without a slot when the prepared field disables it');
    s.items[1].effects=[];const normal=prepare(s);assert.equal(consumptionDescriptor(normal.context,normal.item,normal.activity,'use')?.requiresSlot,true,'Absent spellSlot defaults true');
}
{
    const s=structuredClone(source);s.items[1].effects[0].system.changes=[
        {key:'activities[utility].visibility.level.min',type:'override',value:null},
        {key:'activities[utility].visibility.level.max',type:'override',value:6.7},
        {key:'activities[utility].consumption.scaling.allowed',type:'override',value:'1'}
    ];const q=prepare(s);assert.equal(record(record(q.activity.visibility).level).min,null);assert.equal(record(record(q.activity.visibility).level).max,7);
    assert.equal(consumptionDescriptor(q.context,q.item,q.activity,'use')?.scaling,undefined,'Boolean string coercion follows native fields, not truthiness');
}
for(const parent of ['visibility.level','consumption.scaling'])for(const invalid of [null,[],false]){
    const s=structuredClone(source);setProjectedValue(s.items[1],`system.activities.use.${parent}`,invalid);
    assert.ok(prepare(s).context.itemIssues?.power?.some(reason=>reason.includes('parent')),'Malformed parents remain unavailable');
}
for(const key of ['system.activities.missing.visibility.level.min','system.activities.use.visibility.level.extra','system.activities.use.consumption.targets.0.value','system.activities.constructor.consumption.spellSlot'])assert.equal(itemActivityControl(p.item,key),undefined);
for(const kind of ['class','container','loot'])assert.equal(itemActivityControl({...p.item,type:kind},'system.activities.use.consumption.spellSlot'),undefined);
{
    const s=structuredClone(source);s.items[1].system.activities.use.type='custom';
    assert.equal(itemActivityControl(s.items[1],'system.activities.use.visibility.level.min'),undefined);
}
console.log('Enchanted activity controls: native visibility, scaling and slot policy reach shared review; schemas/source preserved PASS');
