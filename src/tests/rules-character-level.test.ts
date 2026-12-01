import assert from 'node:assert/strict';
import evidence from '../../docs/audits/evidence/2026-12-01-character-level.json';
import {prepareCharacterContext,evaluateCharacter} from '../rules/evaluate';
import {executionBindings,executionContext} from '../rules/shared/phase-values';
import {executionLevel} from '../rules/shared/level';
import {baseMaximumHP} from '../rules/shared/health';
import {formulaScaling} from '../rules/activities/scaling';
import {activityUnavailable} from '../rules/activities/availability';
import {formChoice} from '../rules/activities/forms';
import {enchantmentApplicationChanges} from '../rules/effects/application';
import {record} from '../rules/shared/source';
const options={proficiencyMode:'bonus' as const,rulesVersion:'modern' as const,levelingMode:'xp' as const};
function actor(level=5):any{return {_id:'hero',type:'character',system:{details:{level:999,tier:999,xp:{value:0}},abilities:{str:{value:10},dex:{value:12},con:{value:14},int:{value:16}},attributes:{hp:{max:null,value:1,bonuses:{level:'2'}}}},items:[
    {_id:'wizard',type:'class',system:{identifier:'wizard',levels:level,hd:{denomination:'d8',spent:0},spellcasting:{progression:'full',ability:'int'},advancement:[{type:'HitPoints',value:Object.fromEntries(Array.from({length:level},(_,i)=>[i+1,i===0?'max':'avg']))}]}},
    {_id:'species',type:'race',system:{identifier:'test-species',advancement:[{type:'ScaleValue',configuration:{identifier:'feature',type:'number',scale:{1:{value:1},5:{value:2},11:{value:3},17:{value:4}}}}]}},
    {_id:'cantrip',type:'spell',system:{level:0,method:'spell',activities:{}}},
    {_id:'form-item',type:'feat',system:{activities:{form:{type:'transform',transform:{mode:'form',formless:true},visibility:{level:{min:17}},effects:[{_id:'profile',level:{min:17}}]}}},effects:[{_id:'profile',type:'base',name:'Form',system:{changes:[{key:'system.abilities.str.value',type:'add',value:'@details.level + @details.tier',replacement:'origin'}]}}]}
],effects:[]};}
function effect(initial:number,final:number,tier:number|null=null):any{return {_id:'level',type:'base',system:{changes:[{key:'system.details.level',type:'override',value:String(initial),phase:'initial'},
    {key:'system.details.level',type:'override',value:String(final),phase:'final'},...(tier===null?[]:[{key:'system.details.tier',type:'override',value:String(tier),phase:'final'}])]}};}
for(const row of evidence.rows){
    const a=actor(row.base);a.effects=[effect(row.initial,row.final,row.tierOverride)];const before=JSON.stringify(a);
    const {context:c}=prepareCharacterContext(a,options),bindings=executionBindings(c);
    assert.equal(c.level,row.initial);assert.equal(executionLevel(c),row.final);assert.equal(executionContext(c).level,row.final);
    assert.equal(c.proficiency,row.prof);assert.equal(bindings.prof,row.prof);assert.equal(bindings['details.level'],row.final);assert.equal(bindings.detailsLevel,row.final);
    assert.equal(bindings['details.tier'],row.tier);assert.equal(bindings['details.xp.min'],row.xpMin);assert.equal(bindings['details.xp.max']??null,row.xpMax);
    assert.equal(formulaScaling(c,c.owned.find(i=>i._id==='cantrip')!,0),row.cantripIncrease);
    const originalHp=10+(row.base-1)*7;
    assert.equal(baseMaximumHP(c).value,originalHp+row.hpBonus,'Derived HP uses initial-adjusted level; final level does not rebuild HP');
    assert.equal(c.bindings['classes.wizard.levels'],row.base);
    assert.equal(c.bindings['scale.test-species.feature'],row.base>=17?4:row.base>=11?3:row.base>=5?2:1,'Embedded advancement scales retain base class level');
    const level=evaluateCharacter(a,options).groups[0].sections.find(s=>s.ruleId==='character/identity')!.cells.find(c=>c.id==='level');
    assert.equal(level?.value,row.final);assert.equal(JSON.stringify(a),before);
}
{
    const a=actor();a.effects=[effect(11,17)];const prepared=prepareCharacterContext(a,options),c=prepared.context,form=c.owned.find(i=>i._id==='form-item')!;
    assert.equal(activityUnavailable(c,form,'form'),undefined,'Runtime activity visibility uses final level');
    assert.equal(formChoice(c,form,'form')!.profiles.length,1,'Runtime profile gates use final level');
    const data=enchantmentApplicationChanges(c,form,c.actor,record(record((form.effects as any[])[0]).system).changes,record(record(record(form.system).activities).form),true);
    assert.equal(data[0].value,'17 + 3','One-time effect replacement uses fresh level and cached tier');
    const gated=structuredClone(form);record(record(record(gated.system).activities).form).visibility={identifier:'wizard',level:{min:17}};
    assert.ok(activityUnavailable(c,gated,'form'),'Class-level gate still uses the stored class level');
}
{
    const a=actor();a.effects=[{_id:'fraction',type:'base',system:{changes:[{key:'system.details.level',type:'override',value:'7.8'}]}}];
    assert.equal(prepareCharacterContext(a,options).context.level,8,'Native integer rounding');
    a.effects[0].system.changes[0].value='-2';assert.equal(prepareCharacterContext(a,options).context.level,0,'Native lower bound');
    a.effects[0].system.changes[0].value='@missing';const c=prepareCharacterContext(a,options).context;
    assert.equal(c.level,null);assert.equal(executionLevel(c),null);assert.equal(executionBindings(c)['details.level'],undefined);assert.equal(formulaScaling(c,c.owned.find(i=>i._id==='cantrip')!,0),null);
}
{
    const a=actor();a.effects=[effect(11,17)];a.effects[0].system.changes[1].value='@missing';
    const c=prepareCharacterContext(a,options).context;assert.equal(c.level,11);assert.equal(executionLevel(c),null);assert.equal(baseMaximumHP(c).value,60);assert.equal(c.proficiency,3);
    assert.equal(executionBindings(c).detailsLevel,undefined,'Unknown final level must not leave a stale alias');
}
console.log('Character level: native phase oracle, earlier proficiency/XP/scales, derived HP/tier, fresh cantrip/activity/application and unknown isolation PASS');
