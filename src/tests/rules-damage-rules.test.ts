import assert from 'node:assert/strict';
import {evaluateCharacter} from '../rules/evaluate';
import {findFormulaRoll,formulaRoll} from '../rules/activities/formulas';
const filter=(key:string,value:unknown)=>JSON.stringify({k:key,v:value});
const rule=(key:string,value:unknown,conditions?:string)=>({key,type:'dnd5e.bonus',value,conditions});
const actor:any={type:'character',system:{abilities:{str:{value:16},wis:{value:16}}},items:[
    {_id:'class',type:'class',system:{identifier:'cleric',levels:5,spellcasting:{progression:'full',ability:'wis'}}},
    {_id:'blade',name:'Flame blade',type:'weapon',system:{type:{value:'martialM'},proficient:1,properties:['mgc'],damage:{base:{number:1,denomination:8,types:['slashing']}},activities:{hit:{type:'attack',attack:{type:{value:'melee',classification:'weapon'}},damage:{includeBase:true,parts:[{number:1,denomination:6,types:['fire']},{number:1,denomination:4,types:['fire']}]}}}}},
    {_id:'heal',name:'Recovery',type:'feat',system:{activities:{heal:{type:'heal',healing:{number:1,denomination:8,types:['healing']}}}}},
    {_id:'temporary',name:'Temporary',type:'feat',system:{activities:{heal:{type:'heal',healing:{number:1,denomination:6,types:['temphp']}}}}},
],effects:[{_id:'bonuses',system:{changes:[
    rule('damage','1d4'),rule('damage','2',filter('roll.damage.type','fire')),
    rule('damage','1d6',JSON.stringify({o:'AND',v:[{k:'roll.isCritical',v:true},{k:'roll.damage.type',v:'fire'}]})),
    rule('healing','@prof',filter('roll.damage.type','healing')),
]}}]};
const options={criticalMultiplyNumeric:false,powerfulCritical:false,proficiencyMode:'bonus' as const};
const before=JSON.stringify(actor),model=evaluateCharacter(actor,options);
const get=(item:string,part:number,critical=false)=>formulaRoll(findFormulaRoll(model,`activity:${item}:${item==='blade'?'hit':'heal'}:damage-${part}`)!,critical?{damageMode:'critical'}:{});
assert.equal(get('blade',0),'1d8 + (1d4)+(3)');
assert.equal(get('blade',1),'1d6 + (2)');
assert.equal(get('blade',2),'1d4','Generic and fire rules are each consumed once across parts');
assert.equal(get('blade',0,true),'2d8+2d4+3');
assert.equal(get('blade',1,true),'2d6+2+2d6','Critical predicates evaluate again; conditional dice also double');
assert.equal(get('blade',2,true),'2d4');
assert.equal(get('heal',0),'1d8 + ((3))');
assert.equal(get('temporary',0),'1d6','Healing type filter excludes temporary HP');
assert.deepEqual(model.calculation?.issues,[]);
assert.equal(JSON.stringify(actor),before);

const unknown=structuredClone(actor);
unknown.effects[0].system.changes.push(rule('damage','1d8',filter('target.distance',5)));
const unresolved=evaluateCharacter(unknown,options);
assert.equal(findFormulaRoll(unresolved,'activity:blade:hit:damage-0'),undefined,'Unknown allocation cannot silently omit a damage bonus');
assert.ok(findFormulaRoll(unresolved,'activity:heal:heal:damage-0'),'Unrelated healing remains available');

const selected=structuredClone(actor);
selected.items[1].flags={dnd5e:{last:{hit:{damageType:{'0':'fire'}}}}};
selected.items[1].system.damage.base.types=['slashing','fire'];
const chosen=evaluateCharacter(selected,options);
assert.equal(formulaRoll(findFormulaRoll(chosen,'activity:blade:hit:damage-0')!),'1d8 + (1d4) + (2)+(3)','Stored valid damage type determines first matching part');
assert.equal(formulaRoll(findFormulaRoll(chosen,'activity:blade:hit:damage-1')!),'1d6');

const mod=structuredClone(actor);
mod.effects[0].system.changes=[rule('damage','@mod')];
assert.equal(formulaRoll(findFormulaRoll(evaluateCharacter(mod,options),'activity:blade:hit:damage-0')!),'1d8 + ((3))','A rule supplying @mod prevents duplicate weapon ability damage');
console.log('Damage/healing rules: ordered consumption, conditional criticals, typed healing, selected types, source preservation and local gaps PASS');

const casting:any={type:'character',system:{abilities:{wis:{value:16}}},items:[actor.items[0],
    {_id:'spell',name:'Scaling light',type:'spell',system:{level:1,method:'spell',ability:'wis',activities:{light:{type:'damage',damage:{parts:[{number:1,denomination:6,types:['radiant'],scaling:{mode:'whole',number:1}}]}}}}},
],effects:[{system:{changes:[rule('damage','@item.level'),rule('damage','100',JSON.stringify({k:'roll.properties',o:'has',v:'mgc'}))]}}]};
const scaling=findFormulaRoll(evaluateCharacter(casting,options),'activity:spell:light:damage-0')!;
assert.equal(formulaRoll(scaling),'1d6 + ((1))');
assert.equal(formulaRoll(scaling,{castLevel:'3'}),'3d6 + ((3))','Each cast variant resolves its own rule bindings');
const physical=structuredClone(actor);
physical.effects[0].system.changes=[rule('damage','2',JSON.stringify({k:'roll.properties',o:'has',v:'mgc'}))];
assert.equal(formulaRoll(findFormulaRoll(evaluateCharacter(physical,options),'activity:blade:hit:damage-0')!),'1d8 + (2)+(3)');

{
 const scaling:any={type:'character',system:{abilities:{wis:{value:16}}},items:[actor.items[0],
  {_id:'burst',name:'Burst',type:'spell',system:{ability:'wis',level:1,activities:{damage:{type:'damage',damage:{parts:[{number:1,denomination:6},{number:1,denomination:4}]}}}}}],
  effects:[{_id:'condition',system:{changes:[rule('damage','2',JSON.stringify({o:'AND',v:[{k:'roll.item.level',o:'gte',v:2},{k:'roll.scaling.increase',o:'gte',v:1}]}))]}}]};
 const original=JSON.stringify(scaling),model=evaluateCharacter(scaling,options);
 const first=findFormulaRoll(model,'activity:burst:damage:damage-0')!,second=findFormulaRoll(model,'activity:burst:damage:damage-1')!;
 assert.equal(formulaRoll(first),'1d6');
 assert.equal(formulaRoll(first,{castLevel:'2'}),'1d6 + (2)');
 assert.equal(formulaRoll(second,{castLevel:'2'}),'1d4','One qualified bonus is consumed by the first matching part');
 assert.equal(JSON.stringify(scaling),original);
}
