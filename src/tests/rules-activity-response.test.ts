import assert from 'node:assert/strict';
import {activityResponsePlan,activityResponseOutcome} from '../rules/activities/response-plan';
import {rollFormula} from '../rules/shared/rolls';
import {ActivityResponseCommands} from '../server/commands/activity-response';
import {CommandJournal} from '../server/commands/journal';
import {temporaryHpRuntime} from './fixtures/temporary-hp-runtime';
import {activityResponseRoutes} from '../server/routes/activity-response';
const options={rulesVersion:'modern' as const,proficiencyMode:'bonus' as const};
const origin:any={_id:'origin',type:'character',name:'Origin',system:{abilities:{int:{value:18}},tools:{}},items:[
    {_id:'class',type:'class',system:{identifier:'wizard',levels:5,spellcasting:{progression:'full',ability:'int'}}},
    {_id:'challenge',name:'Challenge',type:'feat',system:{activities:{
        save:{type:'save',save:{ability:['dex'],bonus:'@mod + 1d4',dc:{calculation:'int'}}},
        check:{type:'check',check:{ability:'spellcasting',bonus:'@mod',dc:{calculation:'int'}}},
        skill:{type:'check',check:{associated:['ath'],bonus:'@mod',dc:{calculation:'int'}}},
    }}},
    {_id:'kit',type:'tool',name:'Kit',system:{type:{baseItem:'thief'},ability:'str',bonus:'@mod + @prof',activities:{check:{type:'check',check:{}}}}},
]};
const target:any={_id:'target',type:'character',name:'Responder',system:{abilities:{str:{value:8},dex:{value:14,proficient:1},cha:{value:20}},skills:{ath:{value:1}},tools:{thief:{value:1}}},items:[
    {_id:'class',type:'class',system:{identifier:'sorcerer',levels:3,spellcasting:{progression:'full',ability:'cha'}}},
]};
const selection={itemId:'challenge',activityId:'save',targetId:'target'};
const before=structuredClone({origin,target});
const save=activityResponsePlan(origin,target,options,'challenge','save').rolls[0];
assert.equal(rollFormula(save),'1d20+4+(((4) + 1d4))');
assert.match(save.label,/Responder.*DC 15/);
assert.equal(rollFormula(activityResponsePlan(origin,target,options,'challenge','check').rolls[0]),'1d20+9','Responder CHA5 plus origin INT4, not either actor twice');
assert.equal(rollFormula(activityResponsePlan(origin,target,options,'challenge','skill').rolls[0]),'1d20+5','Responder STR-1/training2 plus origin bonus4');
assert.equal(rollFormula(activityResponsePlan(origin,target,options,'kit','check').rolls[0]),'1d20+2','Tool bonus resolves in responder roll data');
assert.deepEqual({origin,target},before);
assert.equal(activityResponseOutcome(15,15),'success');
assert.equal(activityResponseOutcome(14,15),'failure');
assert.equal(activityResponseOutcome(20-6,15),'failure','A natural20 with a negative modifier does not override the total');
assert.equal(activityResponseOutcome(1+14,15),'success','A natural1 does not override a passing total');
assert.equal(activityResponseOutcome(20,null),null);
assert.equal(activityResponsePlan(origin,target,options,'kit','check').dc,null,'A Check with no configured DC is not an automatic success');
assert.throws(()=>activityResponseOutcome(NaN,15),/Invalid/);
const concealed=structuredClone(origin);concealed.items[1].system.identified=false;
assert.throws(()=>activityResponsePlan(concealed,target,options,'challenge','save'),/unavailable/);
const unqualified=structuredClone(target);unqualified.effects=[{name:'Unknown',system:{changes:[{key:'system.unmapped',type:'override',value:1,phase:'initial'}]}}];
assert.throws(()=>activityResponsePlan(origin,unqualified,options,'challenge','save'),/unresolved/);

// The origin's selected spell level supplies its DC and activity bonus; the
// responder retains its independently prepared saving throw and no slots spend.
{
    const caster=structuredClone(origin),spell=caster.items[1];
    spell.type='spell';spell.system.level=1;spell.system.method='spell';spell.system.sourceItem='class:wizard';
    spell.system.activities.save.save={ability:['dex'],bonus:'@item.level',dc:{calculation:'',formula:'10 + @item.level'}};
    const before=structuredClone(caster);
    const plan=activityResponsePlan(caster,target,options,'challenge','save','3');
    assert.equal(plan.dc,13,'Selected origin level3 supplies the save DC');
    assert.equal(rollFormula(plan.rolls[0]),'1d20+7','Responder save4 plus origin level3');
    assert.deepEqual(plan.levels.map(row=>row.value),['1','2','3']);
    assert.equal(plan.selectedLevel,'3');
    assert.throws(()=>activityResponsePlan(caster,target,options,'challenge','save','4'),/casting level/);
    assert.deepEqual(caster,before);
}

function runtime(){
    const f=temporaryHpRuntime();Object.assign(f.actor(),structuredClone(origin));
    const responder=structuredClone(target),requests:any[]=[];let owns=true,lost=false,reads=0,mutateAt=0;
    const get=f.req.runtime.documents.get.bind(f.req.runtime.documents);
    f.req.runtime.documents.get=async(type,id,opts)=>{
        assert.equal(opts?.minOwnership,'owner');
        if(id==='target'&&++reads===mutateAt)responder.system.abilities.dex.value=18;
        return id==='target'?owns?structuredClone(responder):null:get(type,id,opts);
    };
    f.req.runtime.rolls={roll:async(formula,label,config)=>{requests.push({formula,label,config});if(lost)throw Error('Lost roll receipt');return {formula,total:18};}};
    return {...f,responder,requests,deny:()=>{owns=false;},lose:()=>{lost=true;},mutateBeforeDispatch:()=>{mutateAt=reads+2;}};
}
{
    const f=runtime(),commands=new ActivityResponseCommands(new CommandJournal()),preview=await commands.preview(f.req,'origin',selection);
    const key=preview.rolls[0].key,result=await commands.roll(f.req,'origin','roll1',selection,preview.token,key,{rollMode:'blindroll'});
    assert.equal(result.phase,'confirmed');assert.ok(!JSON.stringify(result).includes('18'));
    assert.doesNotMatch(JSON.stringify(result),/succeeded|failed/,'Blind-roll outcome remains hidden');
    assert.ok([...f.store.values()].every(value=>!JSON.stringify(value).includes('"outcome":"success"')),'Blind journal receipt contains no outcome');
    assert.equal(f.requests[0].config.speaker.actor,'target');assert.equal(f.requests[0].config.rollMode,'blindroll');
    assert.equal(f.requests[0].formula,rollFormula(save));assert.equal(f.writes(),0);
    await commands.roll(f.req,'origin','roll1',selection,preview.token,key,{rollMode:'blindroll'});assert.equal(f.requests.length,1);
    await assert.rejects(commands.roll(f.req,'origin','roll1',{...selection,targetId:'origin'},preview.token,key,{rollMode:'blindroll'}),/another response/);
    f.deny();await assert.rejects(commands.status(f.req,'origin','roll1'),/ownership/);
}
{
    const f=runtime(),commands=new ActivityResponseCommands(new CommandJournal()),preview=await commands.preview(f.req,'origin',selection);
    const result=await commands.roll(f.req,'origin','public',selection,preview.token,preview.rolls[0].key,{});
    assert.match(result.message,/succeeded against DC 15/);
    assert.match((await commands.status(f.req,'origin','public')).message,/succeeded against DC 15/);
    assert.equal(f.writes(),0);
}
{
    const f=runtime(),commands=new ActivityResponseCommands(new CommandJournal()),preview=await commands.preview(f.req,'origin',selection);
    f.responder.system.abilities.dex.value=18;
    const rejected=await commands.roll(f.req,'origin','stale',selection,preview.token,preview.rolls[0].key,{});assert.equal(rejected.phase,'rejected-zero-write');assert.match(rejected.message,/changed/);assert.equal(f.requests.length,0);
    f.deny();await assert.rejects(commands.preview(f.req,'origin',selection),/ownership/);
}
{
    const f=runtime(),commands=new ActivityResponseCommands(new CommandJournal()),preview=await commands.preview(f.req,'origin',selection);
    f.lose();
    assert.equal((await commands.roll(f.req,'origin','lost',selection,preview.token,preview.rolls[0].key,{})).phase,'uncertain');
    await commands.roll(f.req,'origin','lost',selection,preview.token,preview.rolls[0].key,{});assert.equal(f.requests.length,1);
}
{
    const f=runtime(),commands=new ActivityResponseCommands(new CommandJournal()),preview=await commands.preview(f.req,'origin',selection);
    f.mutateBeforeDispatch();
    assert.equal((await commands.roll(f.req,'origin','raced',selection,preview.token,preview.rolls[0].key,{})).phase,'rejected-zero-write');
    assert.equal(f.requests.length,0);
}
console.log('Activity responses: independent source/recipient rules, two-owner admission, stale reviews, visibility and no replay PASS');
{
    const f=runtime(),commands=new ActivityResponseCommands(new CommandJournal()),preview=await commands.preview(f.req,'origin',selection);
    (f.world().identity as {runtimeEpoch:number}).runtimeEpoch++;
    assert.equal((await commands.roll(f.req,'origin','epoch',selection,preview.token,preview.rolls[0].key,{})).phase,'rejected-zero-write');
    assert.equal(f.requests.length,0);
    const route=async (req:Parameters<typeof activityResponseRoutes[string]>[0])=>activityResponseRoutes['activity/response'](req,{params:Promise.resolve({systemId:'dnd5e',route:['activity','response']})}) as Promise<Response>;
    const body={action:'preview',actorId:'origin',...selection};
    const request=(data:unknown,method='POST')=>({...f.req,method,json:async<T>()=>data as T});
    assert.equal((await route(request(body,'GET'))).status,405);
    assert.equal((await route(request({...body,formula:'1d20+99'}))).status,400);
    const response=await route(request(body));assert.equal(response.status,200);
    assert.deepEqual(Object.keys((await response.json()).preview).sort(),['label','levels','rolls','selectedLevel','token']);
}

// The selected level belongs to the preview token and journal identity; clients
// cannot replay a lower-level preview at another level or repeat a confirmed roll.
{
    const f=runtime(),caster=f.actor() as any,spell=caster.items[1];
    spell.type='spell';spell.system.level=1;spell.system.method='spell';spell.system.sourceItem='class:wizard';
    spell.system.activities.save.save={ability:['dex'],bonus:'@item.level',dc:{calculation:'',formula:'10 + @item.level'}};
    const commands=new ActivityResponseCommands(new CommandJournal()),selected={...selection,level:'3'};
    const preview=await commands.preview(f.req,'origin',selected);
    assert.equal(preview.dc,13);assert.equal(preview.selectedLevel,'3');
    const mismatch=await commands.roll(f.req,'origin','wrong-level',{...selection,level:'2'},preview.token,preview.rolls[0].key,{});
    assert.equal(mismatch.phase,'rejected-zero-write');assert.equal(f.requests.length,0);
    const result=await commands.roll(f.req,'origin','scaled-response',selected,preview.token,preview.rolls[0].key,{});
    assert.equal(result.phase,'confirmed');assert.match(result.message,/DC 13/);
    assert.equal(f.requests[0].formula,'1d20+7');assert.equal(f.writes(),0);
    await commands.roll(f.req,'origin','scaled-response',selected,preview.token,preview.rolls[0].key,{});assert.equal(f.requests.length,1);
    await assert.rejects(commands.roll(f.req,'origin','scaled-response',{...selection,level:'2'},preview.token,preview.rolls[0].key,{}),/another response/);
    await assert.rejects(commands.preview(f.req,'origin',{...selection,level:'03'}),/casting level/);
}
console.log('Scaled activity responses: qualified shared levels, independent recipient, source preservation and journal binding PASS');
