import assert from 'node:assert/strict';
import native from '../../docs/audits/evidence/2026-12-01-boolean-fields.json';
import {applyBooleanField} from '../logic/preparation/boolean-field';
import {applyBooleanValue606} from '../logic/preparation/flag-effects';
import {itemBooleanDefault} from '../rules/effects/item-boolean';
import {prepareCharacterContext,evaluateCharacter} from '../rules/evaluate';
import {findRoll,rollFormula} from '../rules/shared/rolls';
import {planConsumption} from '../rules/activities/consumption';
import {record,pathValue} from '../rules/shared/source';
import {armorClassCell} from '../rules/shared/defenses';

for(const row of native.rows)assert.deepEqual(applyBooleanField(row.before,row.operation,row.raw),{before:row.before,value:row.value});
assert.deepEqual(applyBooleanValue606(false,'override','0'),{before:false,value:true},'Native character flags preprocess text before BooleanField');
assert.deepEqual(applyBooleanField(false,'override','0'),{before:false,value:false},'Schema field string coercion remains distinct');
assert.deepEqual(applyBooleanField(true,'override','@value',{value:1}),{before:true,value:false},'Resolved numeric text does not mean Boolean true');
assert.ok(applyBooleanField(false,'override','@missing').reason);
assert.ok(applyBooleanField(false,'override',{}).reason);
assert.ok(applyBooleanField(false,'override',NaN).reason);
assert.ok(applyBooleanField(false,'custom',true).reason);

const change=(key:string,value:unknown,type='override',phase='initial')=>({key,value,type,phase});
const enchant=(changes:unknown[])=>({_id:'e',type:'enchantment',transfer:true,system:{changes}});
const options={rulesVersion:'modern' as const,proficiencyMode:'bonus' as const};
const actor:any={_id:'hero',type:'character',system:{abilities:{str:{value:16},dex:{value:10}},attributes:{movement:{hover:false}}},items:[
 {_id:'c',type:'class',system:{identifier:'fighter',levels:5}},
 {_id:'w',name:'Blade',type:'weapon',system:{type:{value:'simpleM'},proficient:1,properties:['mgc'],damage:{base:{number:1,denomination:6,custom:{enabled:false,formula:'99'}}},
 activities:{hit:{type:'attack',attack:{type:{value:'melee',classification:'weapon'},bonus:'1',flat:false}}}},effects:[enchant([
 change('activities[attack].attack.flat','0'),change('system.damage.base.custom.enabled','1')])]},
 {_id:'armor',type:'equipment',system:{type:{value:'heavy'},equipped:false,properties:[],armor:{value:16}},effects:[enchant([change('system.equipped','true')])]},
],effects:[{system:{changes:[change('system.attributes.movement.hover','0'),change('flags.dnd5e.powerfulBuild','0')]}}]};
const before=structuredClone(actor),prepared=prepareCharacterContext(actor,options);
assert.equal(pathValue(prepared.context.owned[1],'system.activities.hit.attack.flat'),false);
assert.equal(pathValue(prepared.context.owned[1],'system.damage.base.custom.enabled'),false);
assert.equal(rollFormula(findRoll(evaluateCharacter(actor,options),'attack:w:hit')!),'1d20+7');
assert.equal(armorClassCell(prepared.context).value,16,'Projected equipped state feeds AC without a source edit');
assert.equal(pathValue(prepared.context.actor,'system.attributes.movement.hover'),false);
assert.equal(pathValue(prepared.context.actor,'flags.dnd5e.powerfulBuild'),true);
assert.deepEqual(actor,before);
actor.effects[0].system.changes=[change('system.attributes.movement.hover','true'),change('system.attributes.movement.hover','1','override','final')];
const final=prepareCharacterContext(actor,options).context;
assert.equal(final.preparedHover,true);assert.equal(pathValue(final.executionActor,'system.attributes.movement.hover'),false);

const potion:any={_id:'p',name:'Potion',type:'consumable',system:{identified:true,properties:[],quantity:1,uses:{max:'1',spent:0,autoDestroy:false},activities:{use:{type:'utility',consumption:{targets:[{type:'itemUses',target:'',value:'1'}]}}}},effects:[enchant([change('system.uses.autoDestroy','true')])]};
const owner={_id:'hero',type:'character',system:{},items:[potion]};
const p=prepareCharacterContext(owner,options),plan=planConsumption(p.context,p.sourceContext,'p','use','',p.actorIssues);
assert.deepEqual(plan.issues,[]);assert.deepEqual(plan.deletions?.map(row=>row.itemId),['p'],'Existing consumption review honors the prepared auto-destroy field');
assert.equal(potion.system.uses.autoDestroy,false);
assert.equal(potion.system.quantity,1,'A review is not an inventory write');

for(const [type,key,value]of [['weapon','attuned',true],['loot','identified',false],['consumable','damage.replace',true],['spell','materials.consumed',true]] as const){
 const item={_id:'i',type,system:{attunement:'required',properties:['mgc']},effects:[enchant([change('system.'+key,value)])]};
 assert.equal(pathValue(prepareCharacterContext({type:'character',items:[item]},options).context.owned[0],'system.'+key),value);
}
assert.equal(itemBooleanDefault({type:'loot'},'system.equipped'),undefined);
assert.equal(itemBooleanDefault({type:'weapon'},'system.materials.consumed'),undefined);
const hidden:any={_id:'hidden',type:'equipment',system:{identified:false},effects:[enchant([change('system.identified',true)])]};
assert.equal(record(prepareCharacterContext({items:[hidden]},options).context.owned[0].system).identified,false,'An effect cannot reveal a concealed source');
const malformed:any=structuredClone(potion);malformed.system.uses='malformed';
assert.ok(prepareCharacterContext({items:[malformed]},options).context.itemIssues?.p?.some(reason=>reason.includes('Boolean starting')));
const nullBoolean=structuredClone(potion);nullBoolean.system.uses.autoDestroy=null;
assert.ok(prepareCharacterContext({items:[nullBoolean]},options).context.itemIssues?.p?.some(reason=>reason.includes('Boolean starting')));
const unknown=structuredClone(actor);unknown.items[1].effects[0].system.changes=[change('activities[attack].attack.flat','@missing')];
assert.ok(prepareCharacterContext(unknown,options).context.itemIssues?.w?.some(reason=>reason.includes('unresolved reference')));
console.log('Boolean schemas: native coercion, distinct character flags, item registry, both phases, attack/AC/consumption and source integrity PASS');
