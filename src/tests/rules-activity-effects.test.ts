import assert from 'node:assert/strict';
import creationApplicability from '../../docs/audits/evidence/2026-12-04-creation-applicability.json';
import {restExpiry} from '../rules/shared/rest-expiry';
import cascadingPresets from '../../docs/audits/evidence/2026-12-03-cascading-condition-presets.json';
import secondaryPresets from '../../docs/audits/evidence/2026-12-03-secondary-condition-presets.json';
import conditionPresets from '../../docs/audits/evidence/2026-12-03-binary-condition-presets.json';
import riderEvidence from '../../docs/audits/evidence/2026-12-03-status-riders.json';
import {statusRiderPlan} from '../rules/effects/status-riders';
import {effectApplicationChanges} from '../rules/effects/application';
import {preparedActivityContext} from '../rules/activities/context';
import qualifiedReferences from '../../docs/audits/evidence/2026-12-01-qualified-application-references.json';
import originModifier from '../../docs/audits/evidence/2026-12-01-origin-activity-modifier.json';
import evidence from '../../docs/audits/evidence/2026-12-01-activity-effects.json';
import {activityEffectChoice,activityEffectPlan} from '../rules/activities/effect-application';
import {prepareCharacterContext,evaluateCharacter} from '../rules/evaluate';
import {ConsumptionCommands} from '../server/commands/consumption';
import {ActivityEffectCommands} from '../server/commands/activity-effects';
import {activityEffectRoutes} from '../server/routes/activity-effects';
import {CommandJournal} from '../server/commands/journal';
import {characterFingerprint} from '../server/commands/document-changes';
import {temporaryHpRuntime} from './fixtures/temporary-hp-runtime';
import {record} from '../rules/shared/source';
import {setProjectedValue} from '../rules/effects/project';

const gift:any={_id:'gift',name:'Enduring gift',type:'feat',system:{activities:{give:{type:'utility',name:'Give blessing',duration:{units:'perm'},effects:[{_id:'profile',level:{min:1}},{_id:'late',level:{min:20}}]}}},effects:[
    {_id:'profile',name:'Enduring gift',type:'base',transfer:false,disabled:true,system:{changes:[
        {key:'system.abilities.str.value',type:'add',value:'@abilities.str.mod',replacement:'origin',phase:'initial'},
        {key:'system.attributes.ac.bonus',type:'add',value:'@abilities.dex.mod',replacement:'target',phase:'initial'}
    ]}},
    {_id:'late',name:'Late gift',type:'base',system:{changes:[]}}
]};
function actor(id='hero'):any{const a:any=temporaryHpRuntime().actor();a._id=id;a.name=id;a.effects=[];a.system.abilities.str={value:id==='hero'?18:10};a.system.abilities.dex={value:id==='hero'?8:12};if(id==='hero')a.items.push(structuredClone(gift));return a;}
const context=(a=actor())=>prepareCharacterContext(a,{proficiencyMode:'bonus'}).context;
// Applied origin modifiers belong to the activity, including non-spell abilities.
for(const row of originModifier.rows){
    const a=actor(),item=a.items.at(-1),input=row.input as any;
    const activity=item.system.activities.give;
    Object.assign(activity,{type:input.type,check:{ability:input.ability,dc:{calculation:input.dc}},save:{ability:[input.ability],dc:{calculation:input.dc}},attack:{ability:input.ability},match:{ability:input.ability}});
    item.effects[0].system.changes=[{key:'system.attributes.ac.bonus',type:'add',value:'@mod',replacement:'origin'}];
    a.effects=[{type:'base',system:{changes:[{key:'system.abilities.str.mod',type:'add',value:1,phase:'final'}]}}];
    const saved=JSON.stringify(a),c=context(a),prepared=c.owned.find(i=>i._id==='gift')!;
    const changes=input.type==='summon'?effectApplicationChanges(c,prepared,actor('friend'),item.effects[0].system.changes,record(record(prepared.system).activities).give as any,context(actor('friend')))
        :record(activityEffectPlan(c,context(actor('friend')),'gift','give','profile').payload.system).changes;
    assert.deepEqual(changes,row.changes,`Native ${input.type}/${input.ability??'none'} origin modifier`);
    assert.equal(JSON.stringify(a),saved);
}
{
    const a=actor(),item=a.items.at(-1);item.type='spell';item.system.level=1;item.system.ability='str';
    Object.assign(item.system.activities.give,{type:'attack',attack:{ability:'none'},uses:{max:'@mod + 1',spent:0}});
    const c=context(a),prepared=c.owned.find(i=>i._id==='gift')!,activity=record(record(prepared.system).activities).give as any;
    assert.equal(preparedActivityContext(c,prepared,activity).bindings['activity.uses.max'],1,'An explicit no-ability spell attack does not inherit its casting modifier');
    item.effects[0].system.changes=[{key:'system.attributes.ac.bonus',type:'add',value:'@mod',replacement:'origin'}];
    assert.equal((record(activityEffectPlan(context(a),context(actor('friend')),'gift','give','profile').payload.system).changes as any[])[0].value,'0');
    item.system.activities.give.attack.ability='unmapped';
    assert.throws(()=>activityEffectPlan(context(a),context(actor('friend')),'gift','give','profile'),/unmapped/,'An unqualified activity ability cannot silently substitute zero');
    item.type='feat';
    assert.throws(()=>activityEffectPlan(context(a),context(actor('friend')),'gift','give','profile'),/unmapped/,'Non-spell attacks also reject unqualified abilities');
}
{
    const source=(value:number,gp:number):any=>({_id:'qualified',type:'character',system:{abilities:{int:{value}},skills:{arc:{value:1}},currency:{gp}},items:[
        {_id:'wizard',type:'class',system:{identifier:'wizard',levels:5,hd:{denomination:'d6',spent:0},spellcasting:{progression:'full',ability:'int',preparation:{formula:'@classes.wizard.levels + @abilities.int.mod'}}}},
        structuredClone(gift)
    ],effects:[]});
    const a=source(18,10),b=source(12,2),original=JSON.stringify([a,b]);
    const changes=['origin','target'].map(replacement=>({key:'name',type:'override',replacement,value:'@abilities.int.dc / @abilities.int.save.value / @skills.arc.total / @classes.wizard.spellcasting.preparation.max / @classes.wizard.hd.max / @currency.gp'}));
    const apply=()=>{const c=context(a),t=context(b);return effectApplicationChanges(c,c.owned[1],t.actor,changes,{type:'utility'},t);};
    assert.deepEqual(apply(),qualifiedReferences.result,'Native origin/recipient namespaces use their own qualified values');
    assert.equal(JSON.stringify([a,b]),original);
    a.system.skills.arc.total=999;a.items[0].system.spellcasting.preparation.max=999;
    a.effects=[{system:{changes:[{key:'system.abilities.int.mod',type:'add',value:2,phase:'final'}]}}];
    assert.deepEqual(apply(),qualifiedReferences.result,'Earlier checks/DC/class capacities ignore forged caches and stay cached after final modifier changes');
    for(const value of ['@skills.arc.privateCache','@classes.wizard.spellcasting.unknown','@detailsLevel','@item.level']){
        a.system.skills.arc.privateCache=999;changes[1].value=value;
        assert.throws(apply,/unmapped/,'Unregistered source caches, internal aliases and origin item data cannot enter recipient substitution');
    }
    changes[1].value='@skills.arc.total';b.effects=[{system:{changes:[{key:'system.skills.arc.total',type:'override',value:'@missing.input',phase:'final'}]}}];
    assert.throws(apply,/unmapped/,'Unknown final results cannot fall back to earlier cached values');
}
const origin=actor(),target=actor('friend'),ctx=context(origin),recipient=context(target);
const choice=activityEffectChoice(ctx,recipient,'gift','give'),plan=activityEffectPlan(ctx,recipient,'gift','give','profile');
assert.equal(choice.unavailable,undefined);assert.deepEqual(choice.profiles.map(p=>p.id),['profile']);
assert.deepEqual((record(plan.payload.system).changes as any[]).map(c=>c.value),['4','1'],'Origin and target use different characters');
const native=evidence.cases.find(c=>c.scenario==='create')! as any;
assert.deepEqual(record(plan.payload.system).changes,native.data.system.changes);
assert.deepEqual(plan.payload._stats,native.data._stats);assert.equal(plan.payload.transfer,native.data.transfer);assert.equal(plan.payload.disabled,native.data.disabled);
assert.equal(record(record(plan.payload.system).origin).activity,native.data.system.origin.activity);
assert.equal(record(record(plan.payload.system).origin).profile,native.data.system.origin.profile);
assert.equal(record(record(plan.payload.system).origin).message,undefined,'No fabricated native chat message');
assert.equal(plan.payload._id,undefined);
assert.ok(evaluateCharacter(origin,{proficiencyMode:'bonus'}).groups.flatMap(g=>g.sections).some(s=>s.effectApplication?.itemId==='gift'));
const applied=structuredClone(target);applied.effects=[{...plan.payload,_id:'applied'}];
assert.equal(context(applied).bindings['abilities.str.value'],14,'Shared preparation consumes the applied effect');
origin.system.abilities.str.value=20;target.system.abilities.dex.value=18;
const again=activityEffectPlan(context(origin),context(applied),'gift','give','profile');
assert.equal(again.existingId,'applied');assert.equal(again.payload['system.changes'],undefined,'Native re-enable keeps earlier substituted changes');
assert.equal((evidence.cases.find(c=>c.scenario==='same-source')! as any).data.system.changes,undefined);
assert.equal(activityEffectChoice(context(origin),context(applied),'gift','give').profiles[0].changes[0].endsWith('4'),true);
assert.equal((evidence.cases.find(c=>c.scenario==='different-source')! as any).action,'create');
assert.ok((evidence.cases.find(c=>c.scenario==='unowned')! as any).error);
// Rule evaluation never edits the supplied actors.
const immutable=actor(),immutableTarget=actor('friend'),saved=JSON.stringify([immutable,immutableTarget]);
activityEffectPlan(context(immutable),context(immutableTarget),'gift','give','profile');assert.equal(JSON.stringify([immutable,immutableTarget]),saved);
for(const mutate of [
    (a:any)=>a.items.at(-1).effects[0].duration={rounds:10},
    (a:any)=>a.items.at(-1).effects[0].system.isConcealed=true,
    (a:any)=>a.items.at(-1).effects[0].flags={dnd5e:{dependentOn:'Actor.other.ActiveEffect.parent'}},
    (a:any)=>a.items.at(-1).system.activities.give.duration={units:'minute'},
    (a:any)=>a.items.at(-1).system.activities.give.duration={concentration:true},
    (a:any)=>a.items.at(-1).system.activities.give.effects[0].uuid='Compendium.other.effects.Item.source.ActiveEffect.profile',
    (a:any)=>a.items.at(-1).system.activities.give.effects[0].riders={items:['other']},
    (a:any)=>a.items.at(-1).effects[0].system.changes[1].value='@item.level',
]){const a=actor();mutate(a);assert.throws(()=>activityEffectPlan(context(a),context(actor('friend')),'gift','give','profile'));}
{
    const invalid=structuredClone(applied);delete invalid.effects[0]._id;
    assert.throws(()=>activityEffectPlan(context(actor()),context(invalid),'gift','give','profile'),/identity/);
}
{
    const dependent=structuredClone(applied);dependent.effects.push({_id:'child',type:'base',flags:{dnd5e:{dependentOn:'Actor.friend.ActiveEffect.applied'}},system:{changes:[]}});
    assert.throws(()=>activityEffectPlan(context(actor()),context(dependent),'gift','give','profile'),/dependent/);
}
{
    const caster=actor(),spell=caster.items.at(-1);spell.type='spell';spell.system.level=1;spell.system.method='spell';spell.system.ability='int';spell.system.duration={units:'perm'};
    caster.items=caster.items.filter((i:any)=>i.type!=='class');caster.items.push({_id:'wizard',type:'class',system:{identifier:'wizard',levels:3,spellcasting:{progression:'full',ability:'int'}}});
    spell.effects[0].system.changes[0].value='@item.level + @scaling';
    const upcast=activityEffectPlan(context(caster),context(actor('friend')),'gift','give','profile','2');
    assert.equal((record(upcast.payload.system).changes as any[])[0].value,'2 + 2','Native @scaling stringifies to increase plus one');
    assert.deepEqual(record(record(upcast.payload.flags).dnd5e),{spellLevel:2,scaling:1});
    assert.throws(()=>activityEffectPlan(context(caster),context(actor('friend')),'gift','give','profile','9'),/casting level/);
}
function fixture(){
    const f=temporaryHpRuntime(),actors=new Map([['hero',actor()],['friend',actor('friend')]]),owners=new Set(actors.keys());let writes=0,fault='';
    f.req.runtime.documents.get=async(type,id,options)=>{assert.equal(type,'Actor');assert.equal(options?.minOwnership,'owner');return owners.has(id)?structuredClone(actors.get(id)??null):null;};
    f.req.runtime.documents.effects={
        create:async(parent,payload,options)=>{assert.equal(parent.type,'Actor');assert.ok(owners.has(parent.id));writes++;const effect={...structuredClone(payload),_id:options?.keepId&&fault!=='rider-id'?String(payload._id):`created${writes}`};actors.get(parent.id).effects.push(effect);if(fault==='source')actors.get('hero').name='Concurrent edit';if(fault==='lost'||fault==='rider-lost'&&options?.keepId)throw Error('Lost acknowledgement');return effect;},
        update:async(parent,id,patch)=>{assert.equal(parent.type,'Actor');writes++;const effect=actors.get(parent.id).effects.find((e:any)=>e._id===id);for(const[path,value]of Object.entries(patch))setProjectedValue(effect,path,value);return structuredClone(effect);},
        delete:async()=>{throw Error('Unexpected removal');}
    };
    return {...f,actors,owners,writes:()=>writes,fault:(value:string)=>{fault=value;}};
}
const selection={itemId:'gift',activityId:'give',targetId:'friend',level:''};
// Rest events are already executed by the shared recovery journal, not a timer.
for(const expiry of ['shortRest','longRest','']){
    const f=fixture(),source=f.actors.get('hero').items.at(-1).effects[0];
    source.duration={value:null,expiry,expired:false};source.flags={dnd5e:{isTemporary:true}};
    const commands=new ActivityEffectCommands(new CommandJournal()),preview=await commands.preview(f.req,'hero',selection);
    assert.equal(preview.choice.profiles[0].unavailable,undefined,'Rest/display profiles are available for review');
    assert.equal((await commands.apply(f.req,'hero','rest-event',selection,'profile',preview.token)).phase,'confirmed');
    const recipient=f.actors.get('friend');
    assert.deepEqual(recipient.effects[0].duration,source.duration,'Preserve the native expiry declaration');
    assert.equal(restExpiry(recipient,'short').deletions.length,expiry==='shortRest'?1:0);
    assert.equal(restExpiry(recipient,'long').deletions.length,expiry?1:0);
}
{
    const f=fixture(),commands=new ActivityEffectCommands(new CommandJournal()),source=JSON.stringify(f.actors.get('hero'));
    const preview=await commands.preview(f.req,'hero',selection);
    assert.equal((await commands.apply(f.req,'hero','apply',selection,'profile',preview.token)).phase,'confirmed');
    assert.equal(JSON.stringify(f.actors.get('hero')),source);assert.deepEqual(f.actors.get('friend').items,actor('friend').items);
    assert.equal((await commands.apply(f.req,'hero','apply',selection,'profile',preview.token)).phase,'confirmed');assert.equal(f.writes(),1);
    f.actors.get('hero').system.abilities.str.value=20;f.actors.get('friend').effects[0].disabled=true;
    const fresh=await commands.preview(f.req,'hero',selection);
    assert.equal((await commands.apply(f.req,'hero','enable',selection,'profile',fresh.token)).phase,'confirmed');assert.equal(f.writes(),2);
    assert.deepEqual(f.actors.get('friend').effects[0].system.changes.map((c:any)=>c.value),['4','1']);
    const self={...selection,targetId:'hero'},selfPreview=await commands.preview(f.req,'hero',self);
    assert.equal((await commands.apply(f.req,'hero','self',self,'profile',selfPreview.token)).phase,'confirmed');assert.equal(f.writes(),3);
    f.owners.delete('friend');await assert.rejects(commands.status(f.req,'hero','apply'),/ownership/);
    await assert.rejects(commands.preview(f.req,'hero',selection),/ownership/);
}
for(const identity of ['hero','friend']){
    const f=fixture(),commands=new ActivityEffectCommands(new CommandJournal()),preview=await commands.preview(f.req,'hero',selection);
    f.actors.get(identity).name='Changed';
    assert.equal((await commands.apply(f.req,'hero','stale',selection,'profile',preview.token)).phase,'rejected-zero-write');assert.equal(f.writes(),0);
}
{
    const f=fixture(),commands=new ActivityEffectCommands(new CommandJournal()),preview=await commands.preview(f.req,'hero',selection);
    Object.assign(f.world().identity,{contextRevision:f.world().identity.contextRevision+1});
    assert.equal((await commands.apply(f.req,'hero','world-change',selection,'profile',preview.token)).phase,'rejected-zero-write');assert.equal(f.writes(),0);
}
{
    const f=fixture(),commands=new ActivityEffectCommands(new CommandJournal());f.actors.get('friend').effects=[{...plan.payload,_id:'applied'}];
    const preview=await commands.preview(f.req,'hero',selection),old=characterFingerprint(f.actors.get('friend'));
    f.actors.get('friend').effects[0]._stats.duplicateSource='Actor.other.Item.gift.ActiveEffect.profile';
    assert.notEqual(characterFingerprint(f.actors.get('friend')),old,'Copy-source identity participates in stale review detection');
    assert.equal((await commands.apply(f.req,'hero','changed-link',selection,'profile',preview.token)).phase,'rejected-zero-write');assert.equal(f.writes(),0);
}
for(const fault of ['lost','source']){
    const f=fixture(),commands=new ActivityEffectCommands(new CommandJournal()),preview=await commands.preview(f.req,'hero',selection);f.fault(fault);
    assert.notEqual((await commands.apply(f.req,'hero',fault,selection,'profile',preview.token)).phase,'confirmed');
    await commands.apply(f.req,'hero',fault,selection,'profile',preview.token);assert.equal(f.writes(),1,'Uncertain writes are not replayed');
}
{
    const f=fixture();Object.assign(f.req,{method:'POST',json:async()=>({action:'apply',actorId:'hero',operationId:'injected',...selection,profileId:'profile',token:'x',payload:{}})});
    const response=await activityEffectRoutes['activity/effects'](f.req,{params:Promise.resolve({systemId:'dnd5e',route:['activity','effects']})}) as {status:number};assert.equal(response.status,400);assert.equal(f.writes(),0);
}
console.log('Permanent activity effects: independent recipient data, native identity/re-enable, stale previews, ownership and no-replay PASS');

function linkedFixture(pack=false){
    const f=fixture(),grant=f.actors.get('hero').items.at(-1),uuid=pack?'Compendium.dnd5e.items.Item.template':'Item.template';
    grant.system.activities.give.effects=[{_id:'ref',uuid:uuid+'.ActiveEffect.profile'}];
    const template:any={_id:'template',uuid,type:'feat',system:{},effects:[{...structuredClone(gift.effects[0]),name:'Linked gift'}]};
    let denied=false,reads=0,changeAfter=Infinity;
    const get=f.req.runtime.documents.get,read=()=>{reads++;if(reads>changeAfter)template.effects[0].name='Changed';return denied?null:structuredClone(template);};
    f.req.runtime.access={canReadPack:id=>!denied&&id==='dnd5e.items',packs:()=>[{id:'dnd5e.items',type:'Item',label:'Items'}] as any};
    f.req.runtime.documents.get=async(type,id,options)=>type==='Item'?(assert.equal(id,'template'),assert.equal(options?.minOwnership,'observer'),read()):get(type,id,options);
    f.req.runtime.compendium={getById:async(type:string,id:string)=>{assert.equal(type,'Item');assert.equal(id,uuid);return read();}} as any;
    return {...f,template,grant,uuid,deny:()=>{denied=true;},changeDuringApply:()=>{changeAfter=reads+1;}};
}
const linkedEvidence=await import('../../docs/audits/evidence/2026-12-01-linked-activity-effects.json');
for(const pack of [false,true]){
    const f=linkedFixture(pack),commands=new ActivityEffectCommands(new CommandJournal()),original=JSON.stringify(f.template);
    const preview=await commands.preview(f.req,'hero',selection);
    assert.equal(preview.choice.profiles[0].label,'Linked gift');assert.equal(preview.choice.profiles[0].unavailable,undefined);
    assert.equal((await commands.apply(f.req,'hero','linked',selection,'ref',preview.token)).phase,'confirmed');
    const effect=f.actors.get('friend').effects[0],expected=linkedEvidence.default.cases.find(c=>c.scenario===(pack?'pack-create':'world-create'))! as any;
    assert.deepEqual(effect._stats,expected.data._stats);assert.deepEqual(effect.system.changes,expected.data.system.changes);
    assert.equal(effect.system.origin.profile,'ref');assert.equal(effect.system.origin.activity,'Actor.hero.Item.gift.Activity.give');
    assert.equal(JSON.stringify(f.template),original);assert.equal(f.writes(),1);
    f.actors.get('hero').system.abilities.str.value=20;effect.disabled=true;
    const again=await commands.preview(f.req,'hero',selection);assert.equal(again.choice.profiles[0].existingId,effect._id);
    assert.equal((await commands.apply(f.req,'hero','linked-enable',selection,'ref',again.token)).phase,'confirmed');
    assert.equal(f.actors.get('friend').effects.length,1);assert.equal(effect.system.changes[0].value,'4','Native same-source re-enable preserves earlier origin replacement');
    f.deny();await commands.apply(f.req,'hero','linked',selection,'ref',preview.token);assert.equal(f.writes(),2,'Confirmed operation is not replayed after source access changes');
}
for(const fault of ['changed','denied','during-apply','concealed','duplicate','undeclared'] as const){
    const f=linkedFixture(),commands=new ActivityEffectCommands(new CommandJournal()),preview=await commands.preview(f.req,'hero',selection);
    if(fault==='changed')f.template.effects[0].system.changes[0].value='99';
    if(fault==='denied')f.deny();
    if(fault==='during-apply')f.changeDuringApply();
    if(fault==='concealed')f.template.effects[0].system.isConcealed=true;
    if(fault==='duplicate')f.template.effects.push(structuredClone(f.template.effects[0]));
    if(fault==='undeclared')f.grant.system.activities.give.effects[0].uuid='Compendium.private.pack.Item.template.ActiveEffect.profile';
    assert.notEqual((await commands.apply(f.req,'hero',fault,selection,'ref',preview.token)).phase,'confirmed');assert.equal(f.writes(),0,fault);
    if(fault!=='changed'&&fault!=='during-apply'){
        const fresh=await commands.preview(f.req,'hero',selection);assert.ok(fresh.choice.profiles[0].unavailable);assert.ok(!JSON.stringify(fresh).includes('Linked gift'));
    }
}
{
    const f=linkedFixture(true),commands=new ActivityEffectCommands(new CommandJournal()),preview=await commands.preview(f.req,'hero',selection);f.deny();
    assert.equal((await commands.apply(f.req,'hero','pack-denied',selection,'ref',preview.token)).phase,'rejected-zero-write');assert.equal(f.writes(),0);
}
console.log('Linked character effects: exact readable sources, native compendium/world copy identity, target preview, freshness and no replay PASS');

const {staticStatusApplicationIssue}=await import('../rules/effects/status-application');
const statusNative=(await import('../../docs/audits/evidence/2026-12-01-status-application.json')).default;
for(const row of statusNative.cases)assert.equal(!!staticStatusApplicationIssue([row.status]),row.promptsConcentration||row.riders.length>0,row.status);
for(const value of [null,'prone',['exhaustion'],['concentrating'],['custom'],['paralyzed','incapacitated']])assert.ok(staticStatusApplicationIssue(value));
{
    const f=fixture(),commands=new ActivityEffectCommands(new CommandJournal()),grant=f.actors.get('hero').items.at(-1);
    grant.effects[0].statuses=['poisoned'];grant.effects[0].system.changes=[];
    const sourceBefore=JSON.stringify(f.actors.get('hero')),preview=await commands.preview(f.req,'hero',selection);
    assert.deepEqual(preview.choice.profiles[0].changes,['Conditions: Poisoned']);
    assert.equal((await commands.apply(f.req,'hero','poison',selection,'profile',preview.token)).phase,'confirmed');
    const friend=f.actors.get('friend'),after=prepareCharacterContext(friend,{rulesVersion:'modern',proficiencyMode:'bonus'}).context;
    assert.equal(after.conditions?.checkDisadvantage,true);assert.deepEqual(friend.effects[0].statuses,['poisoned']);
    assert.equal(friend.effects.length,1);assert.equal(JSON.stringify(f.actors.get('hero')),sourceBefore);
    grant.effects[0].statuses=['prone'];friend.effects[0].disabled=true;
    const again=await commands.preview(f.req,'hero',selection);assert.deepEqual(again.choice.profiles[0].changes,['Conditions: Poisoned'],'Re-enable previews the stored copy, not a newly edited template');
    assert.equal((await commands.apply(f.req,'hero','poison-enable',selection,'profile',again.token)).phase,'confirmed');
    assert.deepEqual(friend.effects[0].statuses,['poisoned']);
    friend.system.traits={ci:{value:['poisoned']}};
    assert.equal(prepareCharacterContext(friend,{rulesVersion:'modern'}).context.conditions?.checkDisadvantage,false,'Existing immunity preparation suppresses the applied status');
}
console.log('Permanent status application: native lifecycle boundary, visible preview, prepared conditions, immunity and re-enable preservation PASS');

// Incapacitation/death have no implicit rider. Native concentration prompting is
// conditional on an existing concentration effect, not just the incoming status.
for(const status of ['incapacitated','dead']){
 const f=fixture(),commands=new ActivityEffectCommands(new CommandJournal()),grant=f.actors.get('hero').items.at(-1),friend=f.actors.get('friend');
 grant.effects[0].statuses=[status];grant.effects[0].system.changes=[];
 const before=JSON.stringify(f.actors.get('hero')),preview=await commands.preview(f.req,'hero',selection);
 assert.equal(preview.choice.profiles[0].unavailable,undefined);
 assert.ok(preview.choice.profiles[0].changes.some(row=>row.startsWith('Conditions:')));
 friend.effects.push({_id:'concentration',type:'base',statuses:['concentrating'],system:{changes:[]}});
 assert.equal((await commands.apply(f.req,'hero','stale-condition',selection,'profile',preview.token)).phase,'rejected-zero-write');
 const blocked=await commands.preview(f.req,'hero',selection);assert.match(blocked.choice.profiles[0].unavailable!,/concentration/i);
 assert.equal(f.writes(),0);friend.effects=[];
 const fresh=await commands.preview(f.req,'hero',selection);
 assert.equal((await commands.apply(f.req,'hero','condition',selection,'profile',fresh.token)).phase,'confirmed');
 assert.deepEqual(friend.effects[0].statuses,[status]);assert.equal(JSON.stringify(f.actors.get('hero')),before);
}
assert.ok(staticStatusApplicationIssue(['incapacitated'],null),'Unknown concentration state cannot skip lifecycle work');
assert.ok(staticStatusApplicationIssue(['unconscious'],0),'Prone creation remains a separate rider workflow');

// A native Unconscious status creates independent Prone with a canonical ID.
for(const existing of [false,true]){
 const f=fixture(),commands=new ActivityEffectCommands(new CommandJournal()),grant=f.actors.get('hero').items.at(-1),friend=f.actors.get('friend');
 grant.effects[0].statuses=['unconscious','incapacitated'];grant.effects[0].system.changes=[];grant.effects[0].system.conditions='{}';
 if(existing)friend.effects.push({_id:'dnd5eprone000000',name:'Custom Prone',type:'condition',disabled:true,statuses:['prone'],system:{type:'prone',changes:[]}});
 const original=JSON.stringify(f.actors.get('hero')),before=structuredClone(friend.effects),preview=await commands.preview(f.req,'hero',selection);
 assert.equal(preview.choice.profiles[0].unavailable,undefined);
 assert.equal((await commands.apply(f.req,'hero','unconscious',selection,'profile',preview.token)).phase,'confirmed');
 assert.equal(f.writes(),existing?1:2);
 const prone=friend.effects.find((e:any)=>e._id==='dnd5eprone000000');assert.ok(prone);
 if(existing)assert.deepEqual(prone,before[0],'Existing canonical Prone is never re-enabled or replaced');
 else {assert.equal(prone.system.type,'prone');assert.equal(prone.flags?.dnd5e?.dependentOn,undefined);assert.equal(prone.disabled,false);assert.ok(context(friend).conditions?.statuses.has('prone'),'Shared preparation consumes the rider');}
 assert.equal(JSON.stringify(f.actors.get('hero')),original);
 await commands.apply(f.req,'hero','unconscious',selection,'profile',preview.token);assert.equal(f.writes(),existing?1:2);
}

for(const row of riderEvidence.cases){
 const target={effects:row.existingIds.map(_id=>({_id,disabled:true}))};
 const planned=statusRiderPlan({statuses:row.statuses,system:{rider:{statuses:row.explicit}}},target);
 assert.deepEqual(planned.map(effect=>effect._id),row.createdIds,row.id);
}
for(const fault of ['lost','source','rider-lost','rider-id']){
 const f=fixture(),commands=new ActivityEffectCommands(new CommandJournal()),grant=f.actors.get('hero').items.at(-1);
 grant.effects[0].statuses=['unconscious','incapacitated'];grant.effects[0].system.changes=[];grant.effects[0].system.conditions='{}';
 const preview=await commands.preview(f.req,'hero',selection);f.fault(fault);
 const result=await commands.apply(f.req,'hero','rider-fault',selection,'profile',preview.token);
 assert.notEqual(result.phase,'confirmed',fault);
 const writes=f.writes();assert.equal(writes,fault.startsWith('rider-')?2:1,fault);
 await commands.apply(f.req,'hero','rider-fault',selection,'profile',preview.token);assert.equal(f.writes(),writes,'No replay of parent or rider');
}
{
 const f=fixture(),commands=new ActivityEffectCommands(new CommandJournal()),grant=f.actors.get('hero').items.at(-1);
 grant.effects[0].statuses=['unconscious','incapacitated'];grant.effects[0].system.changes=[];grant.effects[0].system.conditions='{}';
 const self={...selection,targetId:'hero'},preview=await commands.preview(f.req,'hero',self);
 assert.equal((await commands.apply(f.req,'hero','self-rider',self,'profile',preview.token)).phase,'confirmed');
 assert.equal(f.writes(),2);
 f.actors.get('hero').effects=f.actors.get('hero').effects.filter((e:any)=>e._id!=='dnd5eprone000000');
 f.actors.get('hero').effects[0].disabled=true;
 const again=await commands.preview(f.req,'hero',self);
 assert.ok(!again.choice.profiles[0].changes.some(text=>text.startsWith('Also applies')),'Updates do not advertise creation-only riders');
 assert.equal((await commands.apply(f.req,'hero','reenable-rider',self,'profile',again.token)).phase,'confirmed');
 assert.equal(f.writes(),3,'Native re-enable does not repeat creation-only condition hooks');
 assert.equal(f.actors.get('hero').effects.length,1,'An independently removed condition stays removed');
 grant.effects[0].system.conditions={filters:[{k:'unknown'}]};
 assert.match((await commands.preview(f.req,'hero',selection)).choice.profiles[0].unavailable!,/applicability/);
}

{
 const f=fixture(),commands=new ActivityEffectCommands(new CommandJournal()),grant=f.actors.get('hero').items.at(-1);
 grant.effects[0].system.rider={statuses:['prone']};
 const preview=await commands.preview(f.req,'hero',selection);
 assert.ok(preview.choice.profiles[0].changes.includes('Also applies Prone as a separate condition.'));
 assert.equal((await commands.apply(f.req,'hero','explicit-prone',selection,'profile',preview.token)).phase,'confirmed');
 assert.equal(f.writes(),2);
 assert.equal(f.actors.get('friend').effects.filter((effect:any)=>effect._id==='dnd5eprone000000').length,1);
 const blocked=fixture(),blockedCommands=new ActivityEffectCommands(new CommandJournal());
 blocked.actors.get('hero').items.at(-1).effects[0].system.rider={statuses:['concentrating']};
 assert.match((await blockedCommands.preview(blocked.req,'hero',selection)).choice.profiles[0].unavailable!,/unmapped/);
 assert.equal(blocked.writes(),0);
}

// Declared ordinary binary conditions use canonical independent presets.
{
 const f=fixture(),commands=new ActivityEffectCommands(new CommandJournal()),grant=f.actors.get('hero').items.at(-1);
 grant.effects[0].system.rider={statuses:['poisoned','grappled','poisoned']};
 const preview=await commands.preview(f.req,'hero',selection);
 assert.equal(preview.choice.profiles[0].unavailable,undefined);
 assert.ok(preview.choice.profiles[0].changes.includes('Also applies Poisoned as a separate condition.'));
 assert.equal((await commands.apply(f.req,'hero','binary-riders',selection,'profile',preview.token)).phase,'confirmed');
 assert.equal(f.writes(),3,'One parent and two distinct canonical riders');
 const recipient=context(f.actors.get('friend'));
 assert.equal(recipient.conditions?.checkDisadvantage,true);
 assert.equal(recipient.conditions?.noMovement,true);
 assert.deepEqual(f.actors.get('friend').effects.slice(1).map((e:any)=>e._id),['dnd5epoisoned000','dnd5egrappled000']);
}

// The entire preset table is checked against installed native configuration,
// separately from the journal workflow; no per-control rule implementation.
for(const row of conditionPresets.rows){
 const effect={system:{rider:{statuses:[row.id,row.id]}}};
 const [preset]=statusRiderPlan(effect,{effects:[]});
 assert.equal(preset._id,row.canonicalId);assert.equal(preset.name,row.label);assert.equal(preset.img,row.img);
 assert.deepEqual(preset.statuses,[row.id,...row.secondaryStatuses]);assert.equal((preset.system as any).level,row.levels);
 assert.deepEqual(row.riders,[]);assert.equal(preset.type,'condition');
 assert.equal(preset.description,undefined,'Do not synthesize edition-specific reference descriptions');
 assert.deepEqual(statusRiderPlan(effect,{effects:[{_id:row.canonicalId,disabled:true}]}),[]);
}
for(const status of ['concentrating','custom','__proto__'])
 assert.throws(()=>statusRiderPlan({system:{rider:{statuses:[status]}}},{effects:[]}),/unmapped/);
{
 const f=fixture(),commands=new ActivityEffectCommands(new CommandJournal()),grant=f.actors.get('hero').items.at(-1);
 grant.effects[0].system.rider={statuses:['poisoned','grappled']};
 const preview=await commands.preview(f.req,'hero',selection);f.fault('rider-lost');
 const result=await commands.apply(f.req,'hero','binary-rider-lost',selection,'profile',preview.token);
 assert.notEqual(result.phase,'confirmed');assert.equal(f.writes(),2,'Uncertain first rider prevents the next rider');
 await commands.apply(f.req,'hero','binary-rider-lost',selection,'profile',preview.token);assert.equal(f.writes(),2);
}

// Native rider creation initializes Exhaustion once; it does not increment an
// existing canonical leveled condition, including an inactive one.
for(const existing of [false,true]){
 const f=fixture(),commands=new ActivityEffectCommands(new CommandJournal()),grant=f.actors.get('hero').items.at(-1),recipient=f.actors.get('friend');
 grant.effects[0].system.rider={statuses:['exhaustion']};
 if(existing)recipient.effects.push({_id:'dnd5eexhaustion0',name:'Exhaustion',type:'condition',disabled:true,statuses:['exhaustion'],system:{type:'exhaustion',level:3,changes:[]}});
 const before=structuredClone(recipient.effects),preview=await commands.preview(f.req,'hero',selection);
 assert.equal(preview.choice.profiles[0].unavailable,undefined);
 if(!existing)assert.ok(preview.choice.profiles[0].changes.includes('Also applies Exhaustion (level 1) as a separate condition.'));
 assert.equal((await commands.apply(f.req,'hero','exhaustion-rider',selection,'profile',preview.token)).phase,'confirmed');
 const effect=recipient.effects.find((row:any)=>row._id==='dnd5eexhaustion0');
 assert.equal(f.writes(),existing?1:2);
 if(existing)assert.deepEqual(effect,before[0],'Existing exhaustion is neither raised nor re-enabled');
 else {
  const current=prepareCharacterContext(recipient,{rulesVersion:'modern',disableExhaustion:false}).context;
  assert.equal(current.conditions?.levels.exhaustion,1);assert.equal(current.conditions?.rollReduction,-2);
  const legacy=prepareCharacterContext(recipient,{rulesVersion:'legacy',disableExhaustion:false}).context;
  assert.equal(legacy.conditions?.checkDisadvantage,true);assert.equal(legacy.conditions?.rollReduction,0);
 }
}

// Native condition presets preserve secondary Incapacitated; raw parent status
// sets still do not infer it. New lifecycle-bearing riders need known zero count.
for(const concentrating of [false,true]){
 const f=fixture(),commands=new ActivityEffectCommands(new CommandJournal()),grant=f.actors.get('hero').items.at(-1),recipient=f.actors.get('friend');
 grant.effects[0].system.rider={statuses:['paralyzed']};
 if(concentrating)recipient.effects.push({_id:'focus',type:'base',statuses:['concentrating'],system:{conditions:'{}',changes:[]}});
 const preview=await commands.preview(f.req,'hero',selection);
 if(concentrating){
  assert.match(preview.choice.profiles[0].unavailable!,/concentration/i);
  assert.equal((await commands.apply(f.req,'hero','secondary-rider',selection,'profile',preview.token)).phase,'rejected-zero-write');
  assert.equal(f.writes(),0);
 }else{
  assert.equal(preview.choice.profiles[0].unavailable,undefined);
  assert.equal((await commands.apply(f.req,'hero','secondary-rider',selection,'profile',preview.token)).phase,'confirmed');
  const created=recipient.effects.find((e:any)=>e._id==='dnd5eparalyzed00');
  assert.deepEqual(created.statuses,['paralyzed','incapacitated']);
  const c=prepareCharacterContext(recipient,{rulesVersion:'modern'}).context;
  assert.equal(c.conditions?.noMovement,true);assert.equal(c.conditions?.initiativeDisadvantage,true);
 }
}

for(const row of secondaryPresets.rows){
 const source={system:{rider:{statuses:[row.id]}}};
 const [preset]=statusRiderPlan(source,{effects:[]},0);
 assert.equal(preset._id,row.canonicalId);assert.equal(preset.name,row.label);assert.equal(preset.img,row.img);
 assert.deepEqual(preset.statuses,[row.id,...row.secondaryStatuses]);
 for(const count of [1,null,undefined])assert.throws(()=>statusRiderPlan(source,{effects:[]},count),/concentration/i);
 assert.deepEqual(statusRiderPlan(source,{effects:[{_id:row.canonicalId,disabled:true}]},1),[],'Existing canonical conditions do not run creation hooks again');
}
for(const rider of [false,true]){
 const f=fixture(),commands=new ActivityEffectCommands(new CommandJournal()),source=f.actors.get('hero').items.at(-1).effects[0];
 if(rider)source.system.rider={statuses:['incapacitated']};else source.statuses=['incapacitated'];
 source.system.changes=[{key:'system.attributes.concentration.limit',type:'override',value:'1'}];
 const preview=await commands.preview(f.req,'hero',selection);
 assert.equal(preview.choice.profiles[0].unavailable,undefined,'No concentration source exists to activate or end');
 assert.equal((await commands.apply(f.req,'hero','capacity-change',selection,'profile',preview.token)).phase,'confirmed');
 const latent=fixture(),recipient=latent.actors.get('friend');
 const profile=latent.actors.get('hero').items.at(-1).effects[0];Object.assign(profile,structuredClone(source));
 recipient.system.attributes.concentration={limit:0};
 recipient.effects=[{_id:'latent',type:'base',statuses:['concentrating'],system:{changes:[]}}];
 const blocked=new ActivityEffectCommands(new CommandJournal()),review=await blocked.preview(latent.req,'hero',selection);
 assert.match(review.choice.profiles[0].unavailable!,/concentration capacity/i,'Raising a zero limit can reveal an existing provider');
 assert.equal((await blocked.apply(latent.req,'hero','latent-capacity',selection,'profile',review.token)).phase,'rejected-zero-write');
 assert.equal(latent.writes(),0);
}

// Nested native preset creation: Unconscious -> Incapacitated in the same
// condition, plus an independent Prone document. Existing IDs run no hook.
for(const existing of ['none','unconscious','prone']){
 const f=fixture(),commands=new ActivityEffectCommands(new CommandJournal()),grant=f.actors.get('hero').items.at(-1),recipient=f.actors.get('friend');
 grant.effects[0].system.changes=[];grant.effects[0].system.rider={statuses:['unconscious','prone','unconscious']};
 if(existing!=='none')recipient.effects.push({_id:existing==='prone'?'dnd5eprone000000':'dnd5eunconscious',disabled:true,system:{changes:[]}});
 const before=structuredClone(recipient.effects),preview=await commands.preview(f.req,'hero',selection);
 assert.equal(preview.choice.profiles[0].unavailable,undefined);
 assert.equal((await commands.apply(f.req,'hero','nested-riders',selection,'profile',preview.token)).phase,'confirmed');
 assert.equal(f.writes(),existing==='none'?3:2,'Canonical conditions are created at most once');
 if(existing!=='unconscious')assert.deepEqual(recipient.effects.find((e:any)=>e._id==='dnd5eunconscious').statuses,['unconscious','incapacitated']);
 if(before.length)assert.deepEqual(recipient.effects[0],before[0]);
}
{
 const effect={system:{rider:{statuses:['unconscious']}}};
 assert.deepEqual(statusRiderPlan(effect,{effects:[]},0).map(e=>e._id),['dnd5eunconscious','dnd5eprone000000']);
 assert.deepEqual(statusRiderPlan(effect,{effects:[{_id:'dnd5eunconscious',disabled:true}]},0),[],'Skipped Unconscious does not recreate Prone');
 for(const status of ['unconscious','dead']){
  const source={system:{rider:{statuses:[status]}}};
  for(const count of [1,null,undefined])assert.throws(()=>statusRiderPlan(source,{effects:[]},count),/concentration/i);
 }
 const [dead]=statusRiderPlan({system:{rider:{statuses:['dead']}}},{effects:[]},0);
 assert.deepEqual(dead.statuses,['dead']);assert.equal(dead._id,'dnd5edead0000000');
}

for(const row of cascadingPresets.rows){
 const planned=statusRiderPlan({system:{rider:{statuses:[row.id]}}},{effects:[]},0),preset=planned[0];
 assert.equal(preset._id,row.canonicalId);assert.equal(preset.img,row.img);assert.equal(preset.name,row.label);
 assert.deepEqual(preset.statuses,[row.id,...row.secondaryStatuses]);
 assert.deepEqual(planned.slice(1).map(e=>(e.system as any).type),row.riders);
}

// Native ConditionData suppression prevents the newly created Unconscious
// preset from running its Prone creation hook, including with active focus.
{
 const effect={system:{rider:{statuses:['unconscious']}}};
 const target={system:{traits:{ci:{value:['unconscious']}}},effects:[]};
 assert.deepEqual(statusRiderPlan(effect,target,1).map(e=>e._id),['dnd5eunconscious']);
 assert.deepEqual(statusRiderPlan(effect,{...target,system:{traits:{ci:{value:['prone']}}}},0).map(e=>e._id),['dnd5eunconscious','dnd5eprone000000'],'An immune child is still created, but not active');
 const f=fixture(),grant=f.actors.get('hero').items.at(-1),recipient=f.actors.get('friend'),commands=new ActivityEffectCommands(new CommandJournal());
 grant.effects[0].system.changes=[];grant.effects[0].system.rider={statuses:['unconscious']};
 recipient.system.traits={...recipient.system.traits,ci:{value:['unconscious']}};
 const preview=await commands.preview(f.req,'hero',selection);
 assert.equal((await commands.apply(f.req,'hero','immune-cascade',selection,'profile',preview.token)).phase,'confirmed');
 assert.equal(f.writes(),2,'No independent Prone is created from a suppressed preset');
 assert.equal(context(recipient).conditions?.statuses.has('prone'),false);
}

{
 const source={system:{rider:{statuses:['unconscious']}}};
 for(const target of [
  {system:{traits:{ci:{value:'unconscious'}}}},
  {effects:[{system:{changes:[{key:'system.traits.ci.value',type:'add',value:'unconscious'}]}}]},
  {items:[{effects:[{changes:[{key:'system.traits.ci.value',mode:2,value:'unconscious'}]}]}]},
 ])assert.throws(()=>statusRiderPlan(source,target,0),/immunity/);
 assert.throws(()=>statusRiderPlan({system:{...source.system,changes:[{key:'system.traits.ci.value',type:'override',value:'unconscious'}]}},{},0),/immunity/);
}

{
 const f=fixture(),commands=new ActivityEffectCommands(new CommandJournal());
 const first=await commands.preview(f.req,'hero',selection);
 assert.equal((await commands.apply(f.req,'hero','delta-create',selection,'profile',first.token)).phase,'confirmed');
 const update=f.req.runtime.documents.effects.update;
 f.req.runtime.documents.effects.update=async(parent,id,patch)=>{await update(parent,id,patch);const delta:any={_id:id};for(const [key,value]of Object.entries(patch))setProjectedValue(delta,key,value);return delta;};
 f.actors.get('friend').effects[0].disabled=true;
 const fresh=await commands.preview(f.req,'hero',selection);
 assert.equal((await commands.apply(f.req,'hero','delta-enable',selection,'profile',fresh.token)).phase,'confirmed');
 assert.equal(f.actors.get('friend').effects.length,1);
}

// Use the same relevant-level qualification as visibility, forms and enchantments.
{
 const a=actor(),gift=a.items.at(-1);
 gift.system.activities.give.visibility={identifier:'wizard'};
 gift.system.activities.give.effects[0].level={min:0,max:0};
 const review=activityEffectChoice(context(a),context(actor('friend')),'gift','give');
 assert.equal(review.unavailable,undefined);
 assert.equal(review.profiles.length,1);
 assert.equal(review.profiles[0].unavailable,undefined,'Known absent selected class has native level zero');
 const before=JSON.stringify(a);
 activityEffectPlan(context(a),context(actor('friend')),'gift','give','profile');
 assert.equal(JSON.stringify(a),before);
 gift.system.activities.give.effects[0].level={min:1};
 assert.equal(activityEffectChoice(context(a),context(actor('friend')),'gift','give').profiles.length,0,'No available profile above an absent class level');
 a.items.push({_id:'hidden-class',type:'class',system:{identifier:'wizard',levels:3,identified:false}});
 assert.ok(activityEffectChoice(context(a),context(actor('friend')),'gift','give').unavailable,'Concealed class data is not known absence');
}

// Empty parent profiles first evaluate after native final preparation. Reuse
// original source so existing bonuses are still applied only once.
for(const nativeRow of creationApplicability.live.rows.filter(row=>row.scenario==='conditional')){
 const match=nativeRow.predicateValue!,active=nativeRow.active;
 const f=fixture(),commands=new ActivityEffectCommands(new CommandJournal());
 const friend=f.actors.get('friend'),grant=f.actors.get('hero').items.at(-1).effects[0];
 friend.effects=[{_id:'strength-bonus',type:'base',system:{changes:[{key:'system.abilities.str.value',type:'add',value:2}]}}];
 grant.system.changes=[];grant.system.rider={statuses:['prone']};
 grant.system.conditions=JSON.stringify({k:'abilities.str.value',v:match});
 const before=JSON.stringify(friend),review=await commands.preview(f.req,'hero',selection);
 assert.equal(review.choice.profiles[0].unavailable,undefined,'Qualified conditional creation is available');
 assert.equal(JSON.stringify(friend),before);
 assert.equal(review.choice.profiles[0].changes.some(text=>text.startsWith('Also applies')),active);
 assert.equal((await commands.apply(f.req,'hero',`conditional-${match}`,selection,'profile',review.token)).phase,'confirmed');
 assert.equal(f.writes(),active?2:1,'False predicates create the parent without active-only riders');
 assert.equal(context(friend).bindings['abilities.str.value'],12,'Existing bonus is applied once');
}
{
 const f=fixture(),commands=new ActivityEffectCommands(new CommandJournal());
 f.actors.get('friend').effects=[{_id:'antimagic',type:'base',statuses:['antimagic'],system:{changes:[]}}];
 const grant=f.actors.get('hero').items.at(-1).effects[0];grant.system.changes=[];grant.system.magical=true;grant.system.rider={statuses:['prone']};
 const review=await commands.preview(f.req,'hero',selection);
 assert.equal(review.choice.profiles[0].unavailable,undefined);
 assert.equal(review.choice.profiles[0].changes.some(text=>text.startsWith('Also applies')),false);
 assert.equal((await commands.apply(f.req,'hero','suppressed-parent',selection,'profile',review.token)).phase,'confirmed');
 assert.equal(f.writes(),1,'Antimagic-suppressed creation has no active-only riders');
}
for(const scenario of ['after-final','final-change','initial-change']){
 const native=creationApplicability.live.rows.find(row=>row.scenario===scenario)!;
 const f=fixture(),commands=new ActivityEffectCommands(new CommandJournal()),friend=f.actors.get('friend');
 const grant=f.actors.get('hero').items.at(-1).effects[0];
 friend.effects=[{_id:'strength-bonus',type:'base',system:{changes:[{key:'system.abilities.str.value',type:'add',value:2,phase:'initial'}]}}];
 grant.system.rider={statuses:['prone']};
 grant.system.changes=scenario==='after-final'?[]:[{key:'system.abilities.str.value',type:'add',value:1,phase:scenario==='final-change'?'final':'initial'}];
 if(scenario==='after-final')friend.effects.push({_id:'late-bonus',type:'base',system:{changes:[{key:'system.abilities.str.value',type:'add',value:2,phase:'final'}]}});
 grant.system.conditions=JSON.stringify({k:'abilities.str.value',v:scenario==='after-final'?14:scenario==='final-change'?12:10});
 const preview=await commands.preview(f.req,'hero',selection);
 assert.equal(preview.choice.profiles[0].unavailable,undefined,scenario);
 assert.equal(preview.choice.profiles[0].changes.some(text=>text.startsWith('Also applies')),native.active,scenario);
 assert.equal((await commands.apply(f.req,'hero',scenario,selection,'profile',preview.token)).phase,'confirmed');
 const prepared=context(friend);
 assert.equal(prepared.finalNumbers?.['system.abilities.str.value']?.value??prepared.bindings['abilities.str.value'],native.strength,scenario);
 assert.deepEqual(friend.effects.filter((e:any)=>e.type==='condition').map((e:any)=>e.system.type),native.riders,scenario);
}
{
 const f=fixture(),commands=new ActivityEffectCommands(new CommandJournal());
 const grant=f.actors.get('hero').items.at(-1).effects[0];grant.system.rider={statuses:['prone']};
 grant.system.conditions=JSON.stringify({k:'target.distance',v:5});
 const review=await commands.preview(f.req,'hero',selection);
 assert.match(review.choice.profiles[0].unavailable!,/applicability/);
 assert.equal((await commands.apply(f.req,'hero','unknown-parent',selection,'profile',review.token)).phase,'rejected-zero-write');
 assert.equal(f.writes(),0);
 const friend=actor('friend'),prepared=context(friend);
 friend.system.abilities.str.value=30;
 assert.equal(prepared.effectApplicationState!({type:'base',system:{conditions:JSON.stringify({k:'abilities.str.value',v:10}),changes:[]}}).active,true,'The private source snapshot cannot be changed after preparation');
 assert.equal(Object.hasOwn(prepared.actor,'effectApplicationState'),false,'No callback is serialized into actor source');
}

// Native6.1.2 creation hooks read completed immunity, including the incoming
// parent's initial/final changes. Suppressed conditions persist without Prone.
for(const phase of ['initial','final'])for(const remove of [false,true]){
 const f=fixture(),commands=new ActivityEffectCommands(new CommandJournal()),friend=f.actors.get('friend');
 friend.system.traits={...friend.system.traits,ci:{value:remove?['unconscious']:[]}};
 const source=f.actors.get('hero').items.at(-1).effects[0];
 source.system.changes=[{key:'system.traits.ci.value',type:remove?'subtract':'add',value:'unconscious',phase}];
 source.system.rider={statuses:['unconscious']};
 const preview=await commands.preview(f.req,'hero',selection);
 assert.equal(preview.choice.profiles[0].unavailable,undefined,`Prospective immunity ${phase}/${remove}`);
 assert.equal((await commands.apply(f.req,'hero','prospective-immunity',selection,'profile',preview.token)).phase,'confirmed');
 assert.deepEqual(friend.effects.filter((e:any)=>e.type==='condition').map((e:any)=>e.system.type),remove?['unconscious','prone']:['unconscious']);
}
console.log('Prospective condition immunity: initial/final add/remove and native rider cascade PASS');

const emptyUse={slot:'',castLevel:'',scaling:'',cause:'',weaponChoice:''};
function paidEffectFixture(cost='1',destroy=false){
 const f=fixture();let payments=0,failPayment=false;
 const item=f.actors.get('hero').items.at(-1);item.system.uses={max:'2',spent:0,autoDestroy:destroy};item.system.quantity=1;
 item.system.activities.give.consumption={spellSlot:false,targets:[{type:'itemUses',value:cost}]};
 item.effects[0].system.rider={statuses:['prone']};
 f.req.runtime.documents.items={create:async()=>{throw Error('Unexpected item creation');},update:async(_parent,id,patch)=>{
  payments++;const item=f.actors.get('hero').items.find((row:any)=>row._id===id);for(const[path,value]of Object.entries(patch))setProjectedValue(item,path,value);if(failPayment)throw Error('Lost payment reply');return structuredClone(item);
 },delete:async(_parent,id)=>{payments++;f.actors.get('hero').items=f.actors.get('hero').items.filter((row:any)=>row._id!==id);if(failPayment)throw Error('Lost deletion reply');}};
 f.req.runtime.rolls={roll:async(formula:string)=>({formula,total:2})} as any;
 return {...f,payments:()=>payments,failPayment:()=>{failPayment=true;}};
}
for(const targetId of ['hero','friend'])for(const cost of ['1','1d2']){
 const f=paidEffectFixture(cost),commands=new ActivityEffectCommands(new CommandJournal()),selected={...selection,targetId,use:emptyUse};
 const preview=await commands.preview(f.req,'hero',selected);
 assert.equal(preview.choice.unavailable,undefined);assert.ok(preview.payment);
 const result=await commands.apply(f.req,'hero','paid-effect',selected,'profile',preview.token);
 assert.equal(result.phase,'confirmed',JSON.stringify(result));assert.equal(f.payments(),1);assert.equal(f.writes(),2,'Root and independent Prone rider');
 assert.equal(f.actors.get('hero').items.at(-1).system.uses.spent,cost==='1'?1:2);
 await commands.apply(f.req,'hero','paid-effect',selected,'profile',preview.token);assert.equal(f.payments(),1);assert.equal(f.writes(),2);
}
{
 const f=paidEffectFixture('2',true),commands=new ActivityEffectCommands(new CommandJournal()),selected={...selection,use:emptyUse};
 const preview=await commands.preview(f.req,'hero',selected);
 assert.equal((await commands.apply(f.req,'hero','consumed-effect',selected,'profile',preview.token)).phase,'confirmed');
 assert.equal(f.actors.get('hero').items.some((row:any)=>row._id==='gift'),false);assert.equal(f.payments(),1);assert.equal(f.writes(),2);
}
for(const fault of ['timed','cost-lost','effect-lost','unaffordable','owner'] as const){
 const f=paidEffectFixture(fault==='unaffordable'?'1d2':'1'),commands=new ActivityEffectCommands(new CommandJournal()),selected={...selection,use:emptyUse};
 if(fault==='timed')f.actors.get('hero').items.at(-1).effects[0].duration={seconds:60};
 if(fault==='unaffordable')f.actors.get('hero').items.at(-1).system.uses.max='1';
 const preview=await commands.preview(f.req,'hero',selected);
 if(fault==='cost-lost')f.failPayment();if(fault==='effect-lost')f.fault('lost');if(fault==='owner')f.owners.delete('friend');
 if(fault==='owner'){await assert.rejects(commands.apply(f.req,'hero','bad-effect',selected,'profile',preview.token),/ownership/);assert.equal(f.payments(),0);continue;}
 const result=await commands.apply(f.req,'hero','bad-effect',selected,'profile',preview.token);
 assert.equal(result.phase,fault==='timed'?'rejected-zero-write':fault==='unaffordable'?'unaffordable':fault==='cost-lost'?'uncertain':'partial',JSON.stringify(result));
 assert.equal(f.payments(),['timed','unaffordable'].includes(fault)?0:1);
 assert.equal(f.writes(),fault==='effect-lost'?1:0);
 if(fault!=='timed'){await commands.apply(f.req,'hero','bad-effect',selected,'profile',preview.token);assert.equal(f.payments(),fault==='unaffordable'?0:1);assert.equal(f.writes(),fault==='effect-lost'?1:0);}
}
console.log('Composed effects: one payment/application, self/other recipients, random/deleted sources, riders, preflight and no replay PASS');

// A cast receipt authorizes only its own supported application, never a second
// payment or arbitrary client operation identity.
for(const targetId of ['hero','friend']){
 const f=paidEffectFixture(),journal=new CommandJournal(),effects=new ActivityEffectCommands(journal),costs=new ConsumptionCommands(journal);
 const reviewed=await costs.review(f.req,'hero','gift','give','');
 assert.ok(reviewed.operationId);assert.ok(reviewed.preview.followThrough?.application);
 assert.equal((await costs.execute(f.req,'hero',reviewed.operationId!)).phase,'confirmed');
 const selected={...selection,targetId,paidUse:reviewed.operationId!};
 const preview=await effects.preview(f.req,'hero',selected),id=preview.commandIds!.profile;
 assert.equal(preview.payment,undefined);
 assert.equal((await effects.apply(f.req,'hero','arbitrary-child',selected,'profile',preview.token)).phase,'rejected-zero-write');
 assert.equal(f.writes(),0);
 assert.equal((await effects.apply(f.req,'hero',id,selected,'profile',preview.token)).phase,'confirmed');
 assert.equal(f.payments(),1);assert.equal(f.writes(),2);
 assert.equal((await effects.apply(f.req,'hero',id,selected,'profile',preview.token)).phase,'confirmed');
 assert.equal(f.payments(),1);assert.equal(f.writes(),2);
 await assert.rejects(effects.preview(f.req,'hero',{...selected,itemId:'another'}),/not part/);
 await assert.rejects(effects.preview(f.req,'hero',{...selected,paidUse:'missing'}),/confirmed use/);
 Object.assign(f.world().identity,{contextRevision:f.world().identity.contextRevision+1});
 await assert.rejects(effects.preview(f.req,'hero',selected));
}
for(const extra of [{use:{...emptyUse,forged:'x'}},{use:{...emptyUse,slot:5}},{use:emptyUse,paidUse:'cast'},{use:{...emptyUse,cause:'x'.repeat(129)}}]){
 const f=fixture();Object.assign(f.req,{method:'POST',json:async()=>({action:'preview',actorId:'hero',...selection,...extra})});
 const response=await activityEffectRoutes['activity/effects'](f.req,{params:Promise.resolve({systemId:'dnd5e',route:['activity','effects']})}) as {status:number};
 assert.equal(response.status,400);assert.equal(f.writes(),0);
}
{
 const f=paidEffectFixture(),a=f.actors.get('hero');
 let section=evaluateCharacter(a,{proficiencyMode:'bonus'}).groups.flatMap(g=>g.sections).find(s=>s.effectApplication?.itemId==='gift')!;
 assert.ok(section.consumption?.application,'Supported utility use selects the effect before payment');
 a.items.at(-1).effects[0].duration={seconds:60};
 section=evaluateCharacter(a,{proficiencyMode:'bonus'}).groups.flatMap(g=>g.sections).find(s=>s.effectApplication?.itemId==='gift')!;
 assert.equal(section.consumption?.application,undefined,'Timed applications do not block independent ordinary casting');
 assert.ok(section.consumption);
}
console.log('Paid effect continuations: no second payment, exact child identity, source/world scope and utility preflight PASS');
