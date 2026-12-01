import assert from 'node:assert/strict';
import native from '../../docs/audits/evidence/2026-12-01-activity-controls.json';
import costNative from '../../docs/audits/evidence/2026-12-01-item-consumption.json';
import combatNative from '../../docs/audits/evidence/2026-12-01-activity-combat-fields.json';
import contextNative from '../../docs/audits/evidence/2026-12-01-context-field-schemas.json';
import {prepareCharacterContext} from '../rules/evaluate';
import {activityUnavailable} from '../rules/activities/availability';
import {consumptionDescriptor,planConsumption} from '../rules/activities/consumption';
import {itemActivityControl,itemSchemaField} from '../rules/effects/item-activity';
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

{
    const s=structuredClone(source),power=s.items[1],cost=power.system.activities.use.consumption.targets[0];
    cost.scaling.formula='2';power.effects[0].system.changes.push(
        {key:'activities[utility].consumption.targets.0.value',type:'add',value:'2'},
        {key:'activities[utility].consumption.targets.0.scaling.formula',type:'add',value:'1'}
    );const saved=structuredClone(s),q=prepare(s);
    assert.deepEqual(q.context.itemIssues?.power??[],[]);
    const projected=(record(q.activity.consumption).targets as any[])[0];assert.equal(projected.value,costNative.value);assert.equal(projected.scaling.formula,costNative.scaling);
    const plan=planConsumption(q.context,q.sourceContext,'power','use','',q.actorIssues,'',{},'','3');
    assert.deepEqual(plan.issues,[]);assert.equal(plan.changes[0]?.after,9,'Base cost3 plus two steps of scaling formula3');
    assert.deepEqual(s,saved,'Effects project into the private array row, never canonical targets');
    const excessive=planConsumption(q.context,q.sourceContext,'power','use','',q.actorIssues,'',{},'','4');
    assert.equal(excessive.changes.length,0);assert.ok(excessive.issues.length,'Projected scaled cost still enforces pool affordability');
}
{
    const s=structuredClone(source);delete s.items[1].system.activities.use.consumption.targets[0].value;
    s.items[1].effects[0].system.changes=[{key:'system.activities.use.consumption.targets.0.value',type:'add',value:'2'}];
    const q=prepare(s);assert.equal(planConsumption(q.context,q.sourceContext,'power','use','').changes[0]?.after,3,'Missing source value begins at native FormulaField initial1');
    s.items[1].effects[0].system.changes[0]={key:'system.activities.use.consumption.targets.0.value',type:'override',value:'1d4'};
    const rolled=prepare(s),review=planConsumption(rolled.context,rolled.sourceContext,'power','use','');
    assert.deepEqual(review.issues,[]);assert.equal(review.rolls[0]?.formula,'1d4');
    assert.equal(planConsumption(rolled.context,rolled.sourceContext,'power','use','',[],'',{'cost-0':2}).changes[0]?.after,2,'Existing reviewed cost-roll path consumes the resolved amount');
}
for(const key of ['system.activities.use.consumption.targets.1.value','system.activities.use.consumption.targets.00.value','system.activities.use.consumption.targets.0.target']){
    const s=structuredClone(source);s.items[1].effects[0].system.changes=[{key,type:'override',value:'2'}];
    const q=prepare(s);assert.ok(q.context.itemIssues?.power?.length);assert.equal(record(q.activity.consumption).targets instanceof Array,true);
    assert.equal((record(q.activity.consumption).targets as unknown[]).length,1,'No target creation or redirection');
}
for(const invalid of [null,[],false]){
    const s=structuredClone(source);s.items[1].system.activities.use.consumption.targets[0].scaling=invalid;
    s.items[1].effects[0].system.changes=[{key:'activities[utility].consumption.targets.0.scaling.formula',type:'add',value:'1'}];
    assert.ok(prepare(s).context.itemIssues?.power?.some(reason=>reason.includes('parent')));
}
console.log('Enchanted consumption formulas: existing cost rows, native initial cost, scaling/dice review, affordability and immutable source PASS');

{
    const {planRecovery}=await import('../rules/shared/recovery');
    const s=structuredClone(source),power=s.items[1];power.system.uses={max:'10',spent:8,recovery:[{period:'sr',type:'formula',formula:'1'}]};
    power.system.activities.use.uses={max:'8',spent:6,recovery:[{period:'sr',type:'formula',formula:'2'}]};
    power.effects[0].system.changes=[
        {key:'system.uses.recovery.0.formula',type:'add',value:'2'},
        {key:'activities[utility].uses.recovery.0.formula',type:'add',value:'1'}
    ];const saved=structuredClone(s),q=prepare(s);assert.deepEqual(q.context.itemIssues?.power??[],[]);
    const rest=planRecovery(s,{},'short',false);
    assert.equal(rest.changes.find(c=>c.path==='system.uses.spent')?.after,costNative.recovery[0].updates.spent);
    assert.equal(rest.changes.find(c=>c.path==='system.activities.use.uses.spent')?.after,costNative.recovery[1].updates.spent);
    assert.deepEqual(s,saved,'Recovery consumes the private formula projection, leaving source profiles intact');
    power.effects[0].system.changes[0].key='system.uses.recovery.1.formula';
    assert.ok(prepare(s).context.itemIssues?.power?.length,'Recovery effects cannot create profiles');
}
console.log('Enchanted item/activity recovery formulas feed shared rest without changing periods or canonical profiles PASS');

{
    const {attackCell}=await import('../rules/activities/attack');
    const {prepareActivityDamageSource606}=await import('../logic/preparation/damage-source');
    const {activityResponsePlan}=await import('../rules/activities/response-plan');
    const {rollFormula}=await import('../rules/shared/rolls');
    const s:any={_id:'hero',name:'Hero',type:'character',system:{abilities:{str:{value:16},dex:{value:12},int:{value:18}},skills:{ath:{value:1}}},items:[
        {_id:'class',type:'class',system:{identifier:'fighter',levels:5}},
        {_id:'power',name:'Blade',type:'weapon',system:{type:{value:'simpleM'},proficient:1,damage:{base:{number:1,denomination:8}},activities:{
            attack:{type:'attack',attack:{type:{value:'melee',classification:'weapon'}},damage:{parts:[]}},
            save:{type:'save',save:{ability:['dex'],dc:{calculation:'int',bonus:'999'}}},
            check:{type:'check',check:{ability:'str',associated:['ath'],dc:{formula:'12'}}}
        }},effects:[{_id:'enchant',type:'enchantment',transfer:true,system:{changes:[
            {key:'activities[attack].attack.critical.threshold',type:'override',value:19},
            {key:'activities[attack].attack.type.value',type:'override',value:'ranged'},
            {key:'activities[attack].damage.includeBase',type:'override',value:false},
            {key:'activities[save].save.ability',type:'override',value:['con']},
            {key:'activities[save].save.bonus',type:'add',value:'2'},
            {key:'activities[save].save.dc.bonus',type:'add',value:'2'},
            {key:'activities[check].check.ability',type:'override',value:'int'},
            {key:'activities[check].check.associated',type:'override',value:['arc']},
            {key:'activities[check].check.bonus',type:'add',value:'3'}
        ]}}]}
    ]};
    assert.equal(combatNative.schema.saveBonus.persisted,false);assert.equal(combatNative.schema.includeBase.initial,true);
    const saved=structuredClone(s),q=prepare(s),activities=record(record(q.item.system).activities);
    assert.deepEqual(q.context.itemIssues?.power??[],[],'Combat activity fields map as one schema family');
    const attack=attackCell(q.context,q.item,record(activities.attack),'attack',null);
    assert.equal(attack.roll?.check.criticalThreshold,19);assert.equal(record(record(record(activities.attack).attack).type).value,'ranged');
    assert.equal(prepareActivityDamageSource606(activities.attack,q.item)?.parts.length,combatNative.baseDamage[1].count,'Native base damage toggle reaches the existing damage compiler');
    const responder:any={_id:'target',name:'Target',type:'character',system:{abilities:{con:{value:14},int:{value:16}},skills:{arc:{value:1}}},items:[{_id:'class',type:'class',system:{identifier:'wizard',levels:3}}]};
    const options={rulesVersion:'modern' as const,proficiencyMode:'bonus' as const};
    const save=activityResponsePlan(s,responder,options,'power','save');assert.equal(save.dc,combatNative.save.dc,'Prepared bonus starts empty, never persisted999');
    assert.equal(rollFormula(save.rolls[0]),'1d20+4');assert.match(save.rolls[0].key,/save:con$/);
    const check=activityResponsePlan(s,responder,options,'power','check');assert.equal(check.dc,12);assert.equal(rollFormula(check.rolls[0]),'1d20+8');assert.match(check.rolls[0].key,/skill:arc$/);
    assert.deepEqual(s,saved,'Neither projection nor response changes the source enchantment/activity');
    const clean=structuredClone(s);clean.items[1].effects=[];assert.equal(activityResponsePlan(clean,responder,options,'power','save').dc,15,'A persisted prepared-only DC bonus is ignored without enchantments too');
    for(const invalid of [null,[],false]){const broken=structuredClone(s);broken.items[1].system.activities.attack.damage=invalid;assert.ok(prepare(broken).context.itemIssues?.power?.length);}
    for(const key of ['system.activities.missing.check.bonus','system.activities.attack.save.bonus','system.activities.check.attack.critical.threshold']){
        const invalid=structuredClone(s);invalid.items[1].effects[0].system.changes=[{key,type:'add',value:'2'}];assert.ok(prepare(invalid).context.itemIssues?.power?.length,'Wrong native activity schemas stay unavailable');
    }
}
console.log('Activity combat enchantments: critical/base damage, save/check targets and bonuses, prepared DC reset, independent responder and source preservation PASS');

// Shared Activation/Duration/Range/Target fields are native effect inputs too.
// Their projection must reach inherited spell context and lifecycle qualification.
{
    const {actionContextCells}=await import('../rules/shared/action-context');
    const {permanentActivityIssue}=await import('../rules/effects/permanent');
    const s=structuredClone(source),power=s.items[1];power.type='spell';
    Object.assign(power.system,{level:1,method:'spell',ability:'int',activation:{type:'action'},duration:{units:'perm'},range:{value:'30',units:'ft'},target:{affects:{type:'creature',count:'1'},template:{}}});
    power.system.activities.use.range={override:false,value:'10',units:'ft'};
    power.effects[0].system.changes=[
        {key:'system.range.value',type:'multiply',value:'2'},
        {key:'system.target.affects.count',type:'add',value:'2'},
        {key:'system.activation.type',type:'override',value:'bonus'},
        {key:'activities[utility].range.override',type:'override',value:true},
        {key:'activities[utility].range.value',type:'add',value:'5'},
        {key:'activities[utility].duration.override',type:'override',value:true},
        {key:'activities[utility].duration.units',type:'override',value:'perm'},
        {key:'activities[utility].duration.concentration',type:'override',value:true}
    ];
    const saved=structuredClone(s),q=prepare(s);
    for(const [scope,fields] of Object.entries(contextNative).filter(([scope])=>['spell','activity'].includes(scope))){
        for(const [path,native] of Object.entries(fields as Record<string,any>)){
            const field=itemSchemaField(power,scope==='spell'?`system.${path}`:`system.activities.use.${path}`);
            if(!field)continue; // Dynamic template units and expiry are deliberately not registered.
            assert.equal(field.kind,native.kind,path);
            if('initial' in native.options)assert.equal(field.initial,native.options.initial,path);
            if(field.numeric)assert.deepEqual(field.numeric,{min:native.options.min,integer:native.options.integer},path);
        }
    }
    assert.deepEqual(q.context.itemIssues?.power??[],[],'Common spell/activity fields use native schemas');
    const cells=actionContextCells(q.item,q.activity,q.context);
    assert.equal(cells.find(c=>c.id==='range')?.value,'15 ft');
    assert.equal(cells.find(c=>c.id==='target')?.value,'3 creatures');
    assert.equal(cells.find(c=>c.id==='time')?.value,'Bonus action');
    assert.match(permanentActivityIssue(q.item,q.activity)??'',/Concentration/,'Enchanted lifecycle input must reach the existing effect gate');
    assert.deepEqual(s,saved,'Projection leaves stored spell and activity fields unchanged');
    power.effects[0].system.changes=power.effects[0].system.changes.filter((c:any)=>!c.key.endsWith('range.override'));
    const inherited=prepare(s);assert.equal(actionContextCells(inherited.item,inherited.activity,inherited.context).find(c=>c.id==='range')?.value,'60 ft','Spell inheritance still wins when activity override is false');
    const timed=structuredClone(saved);timed.items[1].effects[0].system.changes=[
        {key:'system.activation.type',type:'override',value:'minute'},
        {key:'system.activation.value',type:'override',value:2.6}
    ];const time=prepare(timed);assert.equal(actionContextCells(time.item,time.activity,time.context).find(c=>c.id==='time')?.value,'3 minute');
    for(const invalid of [null,[],false]){
        const malformed=structuredClone(saved);malformed.items[1].system.target.affects=invalid;
        assert.ok(prepare(malformed).context.itemIssues?.power?.some(reason=>reason.includes('parent')));
    }
    for(const key of ['system.activities.missing.range.value','system.activities.use.target.missing','system.target.affects.count']){
        const wrong=structuredClone(saved);if(key==='system.target.affects.count')wrong.items[1].type='feat';
        wrong.items[1].effects[0].system.changes=[{key,type:'add',value:'2'}];
        assert.ok(prepare(wrong).context.itemIssues?.power?.length,'Never manufacture absent activities or use a spell-only field on another item schema');
    }
}
console.log('Common context enchantments: inherited spell fields, explicit activity overrides, lifecycle gating and source preservation PASS');
