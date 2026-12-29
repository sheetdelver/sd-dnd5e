/** Current Sheet + public SDK test seam. All network requests are intercepted. */
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdtempSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {coreRoot,moduleRoot,option} from './lib/toolchain.mjs';
const args=process.argv.slice(2),core=coreRoot(args),out=mkdtempSync(join(tmpdir(),'dnd5e-catalog-smoke-'));
const {build}=createRequire(join(core,'package.json'))('esbuild');
const browserTools=option(args,'--browser-tools');if(!browserTools)throw Error('--browser-tools required (development-only Playwright installation)');
const {chromium}=createRequire(join(browserTools,'package.json'))('playwright');
writeFileSync(join(out,'prepare.ts'),`
import {writeFileSync} from 'node:fs';
import {DnD5eAdapter} from ${JSON.stringify(join(moduleRoot,'src/logic/adapter.ts'))};
import {playerCorpus} from ${JSON.stringify(join(moduleRoot,'src/tests/fixtures/player-corpus.ts'))};
import weaponSpell from ${JSON.stringify(join(moduleRoot,'src/tests/fixtures/true-strike-2024.json'))};
import smiteSource from ${JSON.stringify(join(moduleRoot,'src/tests/fixtures/divine-smite-2024.json'))};
const adapter=new DnD5eAdapter();
const rows=playerCorpus().filter(row=>['martial','caster','unknown-mechanics'].includes(row.id));
rows[0].source.items.push({_id:'TemporaryStaff',name:'Temporary staff',type:'weapon',system:{identified:true,equipped:true,type:{value:'simpleM'},proficient:1,quantity:1,damage:{base:{number:1,denomination:6,types:['bludgeoning']}},activities:{hit:{type:'attack',name:'Strike',activation:{type:'action'},attack:{type:{value:'melee',classification:'weapon'}},damage:{includeBase:true}}}},effects:[{_id:'timed',name:'Temporary infusion',type:'enchantment',transfer:true,duration:{turns:1},system:{changes:[{key:'activities[attack].attack.ability',type:'override',value:'int'}]}}]} as any);
const caster=rows.find(row=>row.id==='caster')!;
(caster.source.system as any).spells={spell1:{value:3},spell2:{value:2},spell3:{value:1}};
const spell=caster.source.items.find(item=>item.type==='spell') as any;
spell.system.properties=['vocal','concentration'];spell.system.method='spell';spell.system.prepared=1;
const cantrip=structuredClone(spell);cantrip._id='CantripProbe';cantrip.name='Practice cantrip';cantrip.system.level=0;cantrip.system.properties=['vocal'];
const ritual=structuredClone(spell);ritual._id='RitualProbe';ritual.name='Practice ritual';ritual.system.level=2;ritual.system.properties=['ritual'];
const granted=structuredClone(spell);granted._id='GrantedProbe';granted.name='Granted healing';granted.system.properties=[];
granted.system.uses={max:'1',spent:0,recovery:[{period:'lr'}]};
for(const activity of Object.values(granted.system.activities) as any[])activity.consumption={spellSlot:false,targets:[{type:'itemUses',value:'1'}]};
caster.source.items.push(cantrip,ritual,granted);
const smite=structuredClone(smiteSource) as any;smite.name='Divine Smite';smite.system.method='spell';smite.system.sourceItem='class:wizard';smite.system.uses={max:'1',spent:0};
for(const [id,target] of [['free','dnd5eactivity200'],['freeUnholy','dnd5eactivity000']])smite.system.activities[id]={_id:id,type:'forward',activity:{id:target},consumption:{spellSlot:true,targets:[{type:'itemUses',target:'',value:'1',scaling:{}}]},visibility:{level:{},requireAttunement:false,requireIdentification:false,requireMagic:false}};
caster.source.items.push(smite);
for(const activity of Object.values(weaponSpell.system.activities) as any[])activity.visibility={level:{},requireAttunement:false,requireIdentification:false,requireMagic:false};
caster.source.items.push({...structuredClone(weaponSpell),system:{...structuredClone(weaponSpell.system),method:'spell',ability:'int'}},
 {_id:'SpellStaff',name:'Spell staff',type:'weapon',system:{type:{value:'simpleM'},proficient:1,quantity:1,price:{value:2,denomination:'sp'},properties:['ver'],
 damage:{base:{number:1,denomination:6,types:['bludgeoning']},versatile:{number:1,denomination:8}},activities:{hit:{name:'Attack',type:'attack',attack:{type:{value:'melee',classification:'weapon'}},damage:{includeBase:true}}}}} as any);
Object.assign(rows[0].source.system.abilities,{str:{value:16},dex:{value:12}});
rows[0].source.items.push({_id:'scalingAxe',name:'Practice axe',type:'weapon',system:{
 type:{value:'simpleM'},properties:['lgt','thr'],equipped:true,
 damage:{base:{number:1,denomination:6,scaling:{mode:'whole',number:1}}},uses:{max:'10',spent:0},
 activities:{attack:{type:'attack',activation:{type:'action'},damage:{includeBase:true},consumption:{
  scaling:{allowed:true,max:'3'},targets:[{type:'itemUses',value:'1',scaling:{mode:'amount'}}]
 }}}
}} as any);
rows[0].source.items.push(
 {_id:'filterClass',name:'Filter class feature',type:'feat',system:{type:{value:'class'},activities:{bonus:{name:'Bonus',type:'utility',activation:{type:'bonus'}}}}},
 {_id:'filterSpecies',name:'Filter species trait',type:'feat',system:{type:{value:'race'},activities:{reaction:{name:'Reaction',type:'utility',activation:{type:'reaction'}}}}},
 {_id:'filterFeat',name:'Filter feat',type:'feat',system:{type:{value:'feat'},activities:{other:{name:'Other',type:'utility',activation:{type:'minute',value:1}}}}},
 {_id:'filterArmor',name:'Filter armor',type:'equipment',system:{type:{value:'heavy'},equipped:true}},
 {_id:'filterBag',name:'Filter backpack',type:'container',system:{equipped:false}},
 {_id:'filterRing',name:'Filter ring',type:'equipment',system:{equipped:false,properties:['mgc'],attunement:'required',attuned:false}},
 {_id:'filterUnknown',name:'Filter unknown',type:'custom',system:{}});
writeFileSync(${JSON.stringify(join(out,'states.json'))},JSON.stringify(rows.map(row=>({...row,actor:adapter.prepareActorData(row.source,row.context)}))));`);
const prepared=spawnSync(process.execPath,[join(core,'node_modules/tsx/dist/cli.mjs'),'--tsconfig',join(core,'tsconfig.json'),join(out,'prepare.ts')],{cwd:core,encoding:'utf8'});
assert.equal(prepared.status,0,prepared.stderr||prepared.stdout);
const rows=JSON.parse(readFileSync(join(out,'states.json'),'utf8'));
const bundle=await build({entryPoints:[join(moduleRoot,'tests/browser/catalog-workflow.tsx')],bundle:true,write:false,platform:'browser',format:'iife',jsx:'automatic',tsconfig:join(core,'tsconfig.json'),define:{'process.env.NODE_ENV':'"production"'},logLevel:'silent'});
const browser=await chromium.launch({headless:true,executablePath:option(args,'--chromium')}),evidence=[];
try {
 for(const width of [390,820,1440]) {
  const context=await browser.newContext({viewport:{width,height:1000}}),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>{errors.push(e.message);process.stderr.write(`Browser fixture: ${e.message}\n`);});
  await page.route('**/*',route=>route.request().url()==='http://catalog.invalid/'
   ?route.fulfill({contentType:'text/html',body:'<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><main class="sdk-module--dnd5e host"><div id="root"></div></main></body></html>'}):route.abort());
  await page.goto('http://catalog.invalid/');
  const css=option(args,'--core-css');if(css)await page.addStyleTag({content:readFileSync(css,'utf8')});
  await page.addStyleTag({content:'body{margin:0}*{box-sizing:border-box}.host{max-width:1200px;margin:auto;padding:16px}'+readFileSync(join(moduleRoot,'assets/dnd5e.css'),'utf8')});
  await page.addScriptTag({content:bundle.outputFiles[0].text});
  const select=async name=>{
   if(width<1024){await page.getByRole('navigation',{name:'Mobile character sections',exact:true}).getByRole('button',{name:/▴/}).click();await page.getByRole('dialog').getByRole('button',{name,exact:true}).click();}
   else await page.getByRole('navigation',{name:'Character sections',exact:true}).getByRole('button',{name,exact:true}).click();
  };
  for(const row of rows){
   await page.evaluate(actor=>window.catalogFixture.render(actor),row.actor);
   await page.locator('.dnd-hp-panel').waitFor();
   const hp=await page.locator('.dnd-hp-panel').elementHandle();
   for(const tab of ['Actions','Spells','Inventory','Features & Traits','Background','Notes','Effects','Overview']){
    await select(tab);
    assert.equal(await hp.evaluate(node=>node.isConnected),true,'Statistics stay mounted across tabs');
    assert.equal(await page.locator('.dnd-sheet-abilities').isVisible(),width>=1024||tab==='Overview','Mobile abilities stay on Overview');
    if(['martial','caster'].includes(row.id)&&['Inventory','Spells','Features & Traits','Effects'].includes(tab)) await page.screenshot({path:join(out,`${width}-${row.id}-${tab.toLowerCase().replaceAll(' ','-')}.png`),fullPage:true});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`${row.id}/${width}/${tab}: overflow`);
   }
   if(row.id==='martial') {
    await select('Actions');
    const normalRow=page.locator('li').filter({has:page.getByRole('button',{name:'View Temporary staff · Strike (Normal)',exact:true})});
    const affectedRow=page.locator('li').filter({has:page.getByRole('button',{name:'View Temporary staff · Strike (With effects)',exact:true})});
    await normalRow.getByRole('button',{name:'Roll Temporary staff Attack (Normal)',exact:true}).click();
    await page.getByRole('dialog').waitFor();
    await page.screenshot({path:join(out,`${width}-normal-weapon-roll.png`),animations:'disabled'});
    await page.getByRole('dialog').getByRole('button',{name:'Normal',exact:true}).click();
    await page.getByRole('dialog').waitFor({state:'hidden'});
    assert.equal(await page.evaluate(()=>window.catalogFixture.calls.at(-1).key),'normal:attack:TemporaryStaff:hit','UI submits the distinct authoritative normal descriptor');
    assert.equal(await affectedRow.count(),0,'Unresolved affected attack is absent from the play list');
    await select('Inventory');
    const inventoryRow=page.locator('tr').filter({has:page.getByRole('button',{name:'View Temporary staff',exact:true})});
    await inventoryRow.getByRole('button',{name:'Roll Temporary staff Attack (Normal)',exact:true}).waitFor();
    await inventoryRow.getByRole('button',{name:'View Temporary staff',exact:true}).click();
    await page.getByRole('dialog').getByRole('button',{name:'Actions (1)',exact:true}).click();
    await page.getByRole('dialog').getByText('Temporary staff · Strike (Normal)',{exact:true}).waitFor();
    await page.getByRole('dialog').getByRole('button',{name:'Effects (1)',exact:true}).click();
    await page.getByRole('dialog').getByText('Unresolved',{exact:true}).waitFor();
    assert.equal(await page.getByRole('dialog').getByText('Stored disabled flag',{exact:true}).count(),0,'Source flags are developer details, not a player active-state claim');
    assert.equal(await page.getByRole('dialog').getByText('activities[attack].attack.ability',{exact:true}).count(),0);
    await page.screenshot({path:join(out,`${width}-effect-applicability.png`),animations:'disabled'});
    await page.getByRole('dialog').getByRole('button',{name:'Details',exact:true}).click();
    await page.getByRole('dialog').getByText('Inactive or unresolved activities (1)',{exact:true}).click();
    await page.getByRole('dialog').getByText('Temporary staff · Strike (With effects)',{exact:true}).waitFor();
    await page.screenshot({path:join(out,`${width}-weapon-use-choices.png`),animations:'disabled'});
    await page.getByRole('dialog').getByRole('button',{name:'Close',exact:true}).click();
    await select('Overview');
    const restDialog=page.getByRole('dialog');
    await page.getByRole('button',{name:'Short rest',exact:true}).click();
    await restDialog.getByRole('heading',{name:'Short Rest',exact:true}).waitFor();
    await page.waitForFunction(()=>document.querySelector('dialog')?.textContent.includes('Second Wind:'));
    assert.equal(await restDialog.getByRole('button',{name:/Check.*status|Review recovery|Apply listed/}).count(),0);
    await restDialog.getByRole('button',{name:'Cancel',exact:true}).click();
    assert.equal(await page.evaluate(()=>window.catalogFixture.restOperations.some(r=>r.action==='review'||r.action==='execute')),false,'Opening a rest is read-only');
    await page.getByRole('button',{name:'Long rest',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('dialog')?.textContent.includes('Hit points:'));
    await page.screenshot({path:join(out,`${width}-long-rest.png`),animations:'disabled'});
    await restDialog.getByRole('button',{name:'Take Long Rest',exact:true}).click();
    await restDialog.waitFor({state:'hidden'});
    assert.equal(await page.evaluate(()=>window.catalogFixture.restOperations.filter(r=>r.action==='execute').length),1);
    assert.equal(await page.evaluate(()=>localStorage.getItem(window.catalogFixture.restKey())),null,'Completed rest reference is retired without Done');
    // A retained old long-rest result is resolved internally, never shown as a short rest.
    await page.evaluate(()=>localStorage.setItem(window.catalogFixture.restKey(),'rest-fixture'));
    await page.getByRole('button',{name:'Short rest',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('dialog')?.textContent.includes('Second Wind:'));
    assert.equal(await restDialog.getByRole('heading',{name:'Short Rest',exact:true}).count(),1);
    assert.equal(await restDialog.getByText(/Hit points:/).count(),0);
    await page.screenshot({path:join(out,`${width}-short-rest.png`),animations:'disabled'});
    await restDialog.getByRole('button',{name:'Cancel',exact:true}).click();
    await page.evaluate(()=>{window.catalogFixture.restMode='lost';});
    await page.getByRole('button',{name:'Long rest',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('dialog')?.textContent.includes('Hit points:'));
    await restDialog.getByRole('button',{name:'Take Long Rest',exact:true}).click();
    await page.waitForFunction(()=>window.catalogFixture.restOperations.filter(r=>r.action==='status').length===2 && localStorage.getItem(window.catalogFixture.restKey())===null);
    assert.equal(await page.evaluate(()=>window.catalogFixture.restOperations.filter(r=>r.action==='execute').length),2,'Lost reply triggers status, never another execution');
    await restDialog.waitFor({state:'hidden'});
    await page.evaluate(()=>{window.catalogFixture.restMode='changed';});
    await page.getByRole('button',{name:'Long rest',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('dialog')?.textContent.includes('Hit points:'));
    await restDialog.getByRole('button',{name:'Take Long Rest',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('dialog')?.textContent.includes('Recovery has been updated'));
    assert.equal(await page.evaluate(()=>window.catalogFixture.restOperations.filter(r=>r.action==='execute').length),2,'Changed recovery is displayed before applying it');
    await restDialog.getByRole('button',{name:'Cancel',exact:true}).click();
    await page.evaluate(()=>{window.catalogFixture.restMode='normal';window.catalogFixture.restChanged=false;});
    await page.getByRole('button',{name:'Short rest',exact:true}).click();
    await restDialog.getByRole('button',{name:'Select Sorcerer Hit Die 2',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('dialog button[data-selected="true"]') && !Array.from(document.querySelectorAll('dialog button')).find(b=>b.textContent==='Take Short Rest')?.disabled);
    assert.equal(await restDialog.locator('[data-selected="true"]').count(),2,'Select dice cumulatively');
    assert.equal(await restDialog.getByText('A new day has passed',{exact:true}).count(),0);
    assert.equal(await restDialog.getByLabel('Automatically apply healing with dice result',{exact:true}).isChecked(),true);
    assert.equal(await restDialog.getByLabel(/Reset maximum HP/).count(),0,'No irrelevant max HP reset');
    assert.equal(await restDialog.getByLabel(/Recover daily uses/).count(),0,'No daily recovery when irrelevant');
    await page.screenshot({path:join(out,`${width}-short-rest-selected.png`),animations:'disabled'});
    await restDialog.getByLabel('Automatically apply healing with dice result',{exact:true}).uncheck();
    const hpBefore=await page.evaluate(()=>window.catalogFixture.restHP);
    await restDialog.getByRole('button',{name:'Roll selected Hit Dice',exact:true}).click();
    await restDialog.getByText(/Hit Dice spent. Use the roll results/).waitFor();
    await page.waitForFunction(()=>document.querySelectorAll('dialog [data-spent="true"]').length===2);
    assert.equal(await page.evaluate(()=>window.catalogFixture.restHP),hpBefore,'Manual healing does not change HP');
    assert.equal(await page.evaluate(()=>window.catalogFixture.restOperations.filter(r=>r.action==='review').at(-1).options.onlyHitDice),true);
    await restDialog.getByRole('button',{name:'Select Sorcerer Hit Die 3',exact:true}).click();
    await restDialog.getByRole('button',{name:'Take Short Rest',exact:true}).click();
    await restDialog.waitFor({state:'hidden'});
    await page.getByRole('button',{name:'Short rest',exact:true}).click();
    await restDialog.getByText('No Hit Dice remaining.',{exact:true}).waitFor();
    assert.equal(await restDialog.locator('[data-spent="true"]').count(),3);
    assert.equal(await restDialog.getByRole('button',{name:/Select Sorcerer Hit Die/}).count(),0);
    await restDialog.getByRole('button',{name:'Cancel',exact:true}).click();
    await page.evaluate(()=>{window.catalogFixture.restResettable=true;window.catalogFixture.restDaily=true;});
    await page.getByRole('button',{name:'Long rest',exact:true}).click();
    await page.waitForFunction(()=>Array.from(document.querySelectorAll('dialog label')).some(label=>label.textContent.includes('Reset maximum HP') && label.querySelector('input').checked));
    assert.equal(await restDialog.getByLabel(/Recover daily uses/).isChecked(),false,'Rest does not imply a daily boundary');
    await restDialog.getByLabel(/Recover daily uses/).check();
    await page.waitForFunction(()=>!Array.from(document.querySelectorAll('dialog button')).find(b=>b.textContent==='Take Long Rest')?.disabled);
    await page.screenshot({path:join(out,`${width}-long-rest-options.png`),animations:'disabled'});
    await restDialog.getByRole('button',{name:'Take Long Rest',exact:true}).click();
    await restDialog.waitFor({state:'hidden'});
    await page.getByRole('button',{name:'Short rest',exact:true}).click();
    await restDialog.getByRole('button',{name:'Select Sorcerer Hit Die 3',exact:true}).waitFor();
    assert.equal(await restDialog.locator('[data-spent="true"]').count(),0,'Long rest updates the next short rest');
    assert.equal(await restDialog.getByLabel(/Reset maximum HP/).isChecked(),false,'Short rest reset is opt-in');
    await restDialog.getByRole('button',{name:'Cancel',exact:true}).click();
    await page.evaluate(()=>{window.catalogFixture.restResettable=false;window.catalogFixture.restDaily=false;});
    const chooseFilter=async (name,label)=>page.getByRole('navigation',{name,exact:true}).getByRole('button',{name:label,exact:true}).click();
    await select('Actions');
    const actionCount=await page.locator('.dnd-section-list .dnd-list-name').count();
    await chooseFilter('Actions filters','Attack');
    assert.equal(await page.getByRole('button',{name:'View Filter class feature · Bonus',exact:true}).count(),0);
    assert.equal(await page.getByRole('button',{name:'View Practice axe · attack',exact:true}).count(),1);
    for(const [filter,title] of [['Action','Practice axe · attack'],['Bonus Action','Filter class feature · Bonus'],['Reaction','Filter species trait · Reaction'],['Other','Filter feat · Other'],['Limited Use','Practice axe · attack']]){
     await chooseFilter('Actions filters',filter);assert.equal(await page.getByRole('button',{name:'View '+title,exact:true}).count(),1);
    }
    await chooseFilter('Actions filters','All');assert.equal(await page.locator('.dnd-section-list .dnd-list-name').count(),actionCount);
    await page.screenshot({path:join(out,`${width}-action-filters.png`),fullPage:true});
    await select('Inventory');
    await chooseFilter('Inventory filters','Weapons');assert.equal(await page.getByRole('button',{name:'View Practice axe',exact:true}).count(),1);
    assert.equal(await page.getByRole('button',{name:'View Filter backpack',exact:true}).count(),0);
    await chooseFilter('Inventory filters','Containers');assert.equal(await page.getByRole('button',{name:'View Filter backpack',exact:true}).count(),1);
    await chooseFilter('Inventory filters','Armor');assert.equal(await page.getByRole('button',{name:'View Filter armor',exact:true}).count(),1);
    assert.equal(await page.getByRole('button',{name:'View Filter ring',exact:true}).count(),0);
    await chooseFilter('Inventory filters','Equipment');assert.equal(await page.getByRole('button',{name:'View Filter ring',exact:true}).count(),1);
    await page.getByRole('searchbox',{name:'Search inventory',exact:true}).fill('missing item');
    assert.equal(await page.getByRole('button',{name:'View Filter ring',exact:true}).count(),0);
    await page.getByRole('searchbox',{name:'Search inventory',exact:true}).fill('');
    assert.equal(await page.getByRole('button',{name:'View Filter ring',exact:true}).count(),1);
    await chooseFilter('Inventory filters','Other items');assert.equal(await page.getByRole('button',{name:'View Filter unknown',exact:true}).count(),1);
    await chooseFilter('Inventory filters','All');
    await page.screenshot({path:join(out,`${width}-inventory-filters.png`),fullPage:true});
    await select('Features & Traits');
    for(const [filter,title] of [['Class Features','Filter class feature'],['Species Traits','Filter species trait'],['Feats','Filter feat']]){
     await chooseFilter('Features & Traits filters',filter);
     for(const name of ['Filter class feature','Filter species trait','Filter feat'])assert.equal(await page.getByRole('button',{name:'View '+name,exact:true}).count(),name===title?1:0);
    }
    await chooseFilter('Features & Traits filters','All');
    await select('Background');
    await chooseFilter('Background filters','Background');assert.equal(await page.getByRole('heading',{name:'Biography',exact:true}).count(),1);assert.equal(await page.getByRole('heading',{name:'Eyes',exact:true}).count(),0);
    await chooseFilter('Background filters','Characteristics');assert.equal(await page.getByRole('heading',{name:'Personality traits',exact:true}).count(),1);assert.equal(await page.getByRole('heading',{name:'Biography',exact:true}).count(),0);
    await chooseFilter('Background filters','Appearance');assert.equal(await page.getByRole('heading',{name:'Eyes',exact:true}).count(),1);assert.equal(await page.getByRole('heading',{name:'Personality traits',exact:true}).count(),0);
    await select('Notes');
    for(const [filter,title] of [['Orgs','Organizations'],['Allies','Allies'],['Enemies','Enemies'],['Backstory','Backstory'],['Other','Other notes']]){
     await chooseFilter('Notes filters',filter);assert.equal(await page.locator('.dnd-narrative h2').count(),1);assert.equal(await page.getByRole('heading',{name:title,exact:true}).count(),1);
    }
    await chooseFilter('Notes filters','All');assert.equal(await page.locator('.dnd-narrative h2').count(),5);
    await select('Overview');
   }
   if(row.id==='caster') {
    await select('Actions');
    await page.getByRole('button',{name:'Attack with weapon',exact:true}).click();
    const weaponDialog=page.getByRole('dialog',{name:'Renamed insight',exact:true});
    await weaponDialog.getByLabel('Weapon and damage type').selectOption({label:'Spell staff · Attack · radiant'});
    assert.equal(await weaponDialog.getByRole('button',{name:/Item enchantment/}).count(),0);
    await page.screenshot({path:join(out,`${width}-weapon-spell-picker.png`),animations:'disabled'});
    await weaponDialog.getByRole('button',{name:'Roll Renamed insight · Spell staff · Attack',exact:true}).click();
    const weaponRoll=page.getByRole('dialog',{name:'Renamed insight · Spell staff · Attack',exact:true});
    await weaponRoll.getByRole('button',{name:'Normal',exact:true}).click();
    await weaponRoll.waitFor({state:'hidden'});
    assert.match((await page.evaluate(()=>window.catalogFixture.calls.at(-1))).key,/^weapon-spell:trueStrike:.*:SpellStaff:hit:radiant:attack:/);
    await weaponDialog.getByRole('button',{name:'Roll Renamed insight · Spell staff · Extra radiant damage (radiant)',exact:true}).click();
    const spellDamage=page.getByRole('dialog',{name:'Renamed insight · Spell staff · Extra radiant damage (radiant)',exact:true});
    await spellDamage.getByLabel('Damage',{exact:true}).selectOption('critical');
    await spellDamage.getByRole('button',{name:'Normal',exact:true}).click();
    await spellDamage.waitFor({state:'hidden'});
    assert.equal((await page.evaluate(()=>window.catalogFixture.calls.at(-1))).options.damageMode,'critical');
    await weaponDialog.getByRole('button',{name:'Done',exact:true}).click();
    await select('Spells');
    const filters=page.getByRole('navigation',{name:'Spell filters'});
    await filters.getByRole('button',{name:'Cantrips',exact:true}).click();
    assert.equal(await page.getByRole('button',{name:'View Practice cantrip',exact:true}).count(),1);
    assert.equal(await page.getByRole('button',{name:/^Cast /}).count(),0,'Cantrips have no Cast button');
    await filters.getByRole('button',{name:'Concentration',exact:true}).click();
    assert.equal(await page.getByRole('button',{name:'View Context spell',exact:true}).count(),1);
    assert.equal(await page.getByRole('button',{name:'View Practice ritual',exact:true}).count(),0);
    await filters.getByRole('button',{name:'Ritual',exact:true}).click();
    assert.equal(await page.getByRole('button',{name:'View Practice ritual',exact:true}).count(),1);
    await filters.getByRole('button',{name:'Level 1',exact:true}).click();
    const slots=page.getByRole('group',{name:'Level 1 slots',exact:true});
    assert.equal(await slots.getByRole('button').count(),4);
    assert.equal(await slots.locator('[aria-pressed="true"]').count(),1);
    await slots.getByTitle('Spend one slot',{exact:true}).first().click();
    await page.waitForFunction(()=>document.querySelectorAll('[aria-label="Level 1 slots"] [aria-pressed="true"]').length===2);
    assert.equal(await page.getByRole('dialog').count(),0,'Slot edits do not open a modal');
    await slots.getByTitle('Restore one slot',{exact:true}).first().click();
    await page.waitForFunction(()=>document.querySelectorAll('[aria-label="Level 1 slots"] [aria-pressed="true"]').length===1);
    const castButton=page.getByRole('button',{name:'Cast Context spell',exact:true});
    // Spend the remaining base slots while higher levels remain available.
    for(let remaining=3;remaining>0;remaining--){
     await slots.getByTitle('Spend one slot',{exact:true}).first().click();
     await page.waitForFunction(n=>document.querySelectorAll('[aria-label="Level 1 slots"] [aria-pressed="true"]').length===n,5-remaining);
    }
    assert.equal(await castButton.isDisabled(),true,'Exhausted base Cast is disabled despite available higher levels');
    const useButton=page.getByRole('button',{name:'Use Granted healing',exact:true});
    assert.equal(await useButton.isEnabled(),true,'Granted use is independent of slot exhaustion');
    await page.evaluate(()=>{window.catalogFixture.consumptionMode='limited';window.catalogFixture.operations=[];window.catalogFixture.holdCast=true;});
    await useButton.click();await useButton.locator('.dnd-cast-spinner').waitFor();
    assert.equal(await page.getByRole('dialog').count(),0,'Use keeps loading in the button');
    await page.waitForFunction(()=>!!window.catalogFixture.releaseCast);
    await page.evaluate(()=>window.catalogFixture.releaseCast());
    await page.getByText(/Granted healing.*use spent/).waitFor();
    assert.equal(await useButton.isDisabled(),true,'Spent daily use disables the button');
    assert.deepEqual(await page.evaluate(()=>window.catalogFixture.operations.map(o=>[o.action,o.slot])),[['review',''],['execute',undefined]]);
    for(let consumed=4;consumed>1;consumed--){
     await slots.getByTitle('Restore one slot',{exact:true}).first().click();
     await page.waitForFunction(n=>document.querySelectorAll('[aria-label="Level 1 slots"] [aria-pressed="true"]').length===n,consumed-1);
    }
    assert.equal(await castButton.isEnabled(),true,'Restored slots re-enable Cast');
    assert.equal(await useButton.isDisabled(),true,'Restoring slots does not restore a daily use');
    await page.evaluate(()=>{window.catalogFixture.failSlot=true;});
    await slots.getByTitle('Spend one slot',{exact:true}).first().click();
    await slots.getByRole('alert').waitFor();
    assert.equal(await slots.locator('[aria-pressed="true"]').count(),1,'Failed slot writes retain the counter');
    await page.evaluate(()=>{window.catalogFixture.failSlot=false;});
    await slots.getByTitle('Spend one slot',{exact:true}).first().click();
    await page.waitForFunction(()=>document.querySelectorAll('[aria-label="Level 1 slots"] [aria-pressed="true"]').length===2);
    await slots.getByTitle('Restore one slot',{exact:true}).first().click();
    await page.waitForFunction(()=>document.querySelectorAll('[aria-label="Level 1 slots"] [aria-pressed="true"]').length===1);
    await page.evaluate(()=>{
     window.catalogFixture.consumptionMode='simple';window.catalogFixture.operations=[];window.catalogFixture.holdCast=true;window.catalogFixture.holdRefresh=true;
     window.castModalCount=0;const show=HTMLDialogElement.prototype.showModal;
     HTMLDialogElement.prototype.showModal=function(){window.castModalCount++;return show.call(this);};
    });
    await page.getByRole('button',{name:'Cast Context spell',exact:true}).click();
    await page.getByRole('button',{name:'Cast Context spell',exact:true}).locator('.dnd-cast-spinner').waitFor();
    assert.equal(await page.getByRole('dialog').count(),0,'Cast spinner stays in the row');
    await page.waitForFunction(()=>!!window.catalogFixture.releaseCast);
    await page.evaluate(()=>window.catalogFixture.releaseCast());
    await page.waitForFunction(()=>!!window.catalogFixture.releaseRefresh);
    await page.getByRole('button',{name:'Cast Context spell',exact:true}).locator('.dnd-cast-spinner').waitFor();
    // Give React a painted frame while the receipt is confirmed but refresh is pending.
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    assert.equal(await page.getByRole('dialog').count(),0,'Confirmed cast stays inline during character refresh');
    assert.equal(await page.evaluate(()=>window.castModalCount),0,'No transient dialog during character refresh');
    await page.evaluate(()=>window.catalogFixture.releaseRefresh());
    await page.getByText(/Context spell.*slot spent/).waitFor();
    assert.equal(await page.evaluate(()=>window.castModalCount),0,'Ordinary cast never opens a dialog');
    assert.deepEqual(await page.evaluate(()=>window.catalogFixture.operations.map(o=>o.action)),['review','execute'],'One gesture reviews and executes once');
    await page.evaluate(()=>{window.catalogFixture.failRefresh=true;window.catalogFixture.operations=[];});
    await castButton.click();
    await page.getByText('Action completed, but the character could not refresh. Reopen the sheet to see the changes.',{exact:true}).waitFor();
    assert.equal(await page.evaluate(()=>window.catalogFixture.operations.filter(o=>o.action==='execute').length),1,'Refresh failure does not replay a cast');
    await page.getByRole('dialog').getByRole('button',{name:'Cancel',exact:true}).click();
    await page.evaluate(()=>{window.catalogFixture.failRefresh=false;});
    await page.evaluate(()=>{window.catalogFixture.consumptionMode='complex';window.catalogFixture.operations=[];});
    await page.getByRole('button',{name:'Cast Context spell',exact:true}).click();
    const dialog=page.getByRole('dialog');
    await dialog.getByRole('button',{name:'Cast',exact:true}).waitFor();
    await page.waitForFunction(()=>window.catalogFixture.operations.some(o=>o.action==='preview'));
    assert.equal(await page.evaluate(()=>window.catalogFixture.operations.filter(o=>o.action==='execute').length),0,'Unexpected extra costs are displayed before spending');
    assert.equal(await dialog.getByRole('button',{name:/Review changes|Apply listed|Check status/}).count(),0);
    await dialog.getByRole('button',{name:'Cast',exact:true}).click();
    await page.getByText(/Context spell.*resources updated/).waitFor();
    assert.equal(await page.evaluate(()=>window.catalogFixture.operations.filter(o=>o.action==='execute').length),1,'One deliberate Cast spends the displayed combined costs');
    await page.evaluate(()=>{window.catalogFixture.consumptionMode='lost';window.catalogFixture.operations=[];});
    await page.getByRole('button',{name:'Cast Context spell',exact:true}).click();
    await page.getByText(/Context spell.*slot spent/).waitFor();
    assert.deepEqual(await page.evaluate(()=>window.catalogFixture.operations.map(o=>o.action)),['review','execute','status'],'Lost acknowledgement is recovered without another execution');
    await page.evaluate(()=>{window.catalogFixture.consumptionMode='follow';window.catalogFixture.operations=[];});
    await page.getByRole('button',{name:'Cast Context spell',exact:true}).click();
    const continuation=page.getByRole('region',{name:'Current activity'});
    await continuation.getByRole('button',{name:'Roll Damage',exact:true}).waitFor();
    await continuation.getByRole('button',{name:'Roll Damage',exact:true}).click();
    await page.getByRole('dialog').waitFor();
    assert.equal(await page.getByRole('dialog').getByText('Cast level',{exact:true}).count(),0,'Paid level cannot be changed in follow-through');
    await page.getByRole('dialog').getByRole('combobox',{name:'Damage',exact:true}).selectOption('critical');
    await page.screenshot({path:join(out,`${width}-use-follow-through-roll.png`),animations:'disabled'});
    await page.getByRole('dialog').getByRole('button',{name:'Normal',exact:true}).click();
    await page.getByRole('dialog').waitFor({state:'hidden'});
    assert.equal(await continuation.getByRole('button',{name:'Rolled',exact:true}).isDisabled(),true);
    assert.equal(await page.evaluate(()=>window.catalogFixture.operations.filter(o=>o.action==='execute').length),1);
    const follow=await page.evaluate(()=>window.catalogFixture.operations.find(o=>o.action==='roll-follow-through'));
    assert.equal(follow.options.castLevel,'2');assert.equal(follow.options.damageMode,'critical');
    await page.screenshot({path:join(out,`${width}-use-follow-through.png`),fullPage:true});
    await continuation.getByRole('button',{name:'Done',exact:true}).click();
    await continuation.waitFor({state:'hidden'});
    await page.evaluate(()=>{window.catalogFixture.consumptionMode='alternatives';window.catalogFixture.operations=[];});
    await page.getByRole('button',{name:'Cast Context spell',exact:true}).click();
    await continuation.getByRole('button',{name:'Roll Additional damage',exact:true}).waitFor();
    assert.equal(await page.getByRole('dialog').count(),0,'Smite Cast spends without a cost/roll dialog');
    assert.equal(await page.evaluate(()=>window.catalogFixture.operations.filter(o=>o.action==='roll-follow-through').length),0,'Casting never forces a damage roll');
    await continuation.getByLabel('Critical hit',{exact:true}).check();
    await page.evaluate(()=>localStorage.setItem('sheetdelver_roll_mode','selfroll'));
    await continuation.getByRole('button',{name:'Roll Fiend or Undead damage',exact:true}).click();
    await continuation.getByRole('button',{name:'Rolled',exact:true}).waitFor();
    assert.equal(await page.getByRole('dialog').count(),0,'Optional Smite damage rolls inline');
    assert.equal(await continuation.getByRole('button',{name:'Roll Additional damage',exact:true}).isDisabled(),true);
    const smiteRolls=await page.evaluate(()=>window.catalogFixture.operations.filter(o=>o.action==='roll-follow-through'));
    assert.equal(smiteRolls.length,1);assert.equal(smiteRolls[0].key,'smite-unholy');
    assert.equal(smiteRolls[0].options.damageMode,'critical');assert.equal(smiteRolls[0].options.rollMode,'selfroll');
    await continuation.getByRole('button',{name:'Done',exact:true}).click();
    await page.evaluate(()=>{localStorage.setItem('sheetdelver_roll_mode','publicroll');window.catalogFixture.operations=[];});
    // A confirmed use must expose the continuation behind its originating inspector.
    await page.getByRole('button',{name:'View Divine Smite',exact:true}).click();
    const smiteDetail=page.getByRole('dialog',{name:/^Divine Smite$/i});
    await smiteDetail.getByRole('button',{name:/^Actions/}).click();
    await smiteDetail.getByRole('button',{name:'Cast',exact:true}).click();
    const detailCast=page.getByRole('dialog',{name:/^Cast Divine Smite$/i});
    await detailCast.getByRole('button',{name:'Cancel',exact:true}).click();
    assert.equal(await smiteDetail.isVisible(),true,'Cancellation preserves the originating inspector');
    assert.equal(await page.evaluate(()=>window.catalogFixture.operations.filter(o=>o.action==='execute').length),0);
    await page.evaluate(()=>{window.catalogFixture.holdRefresh=true;window.catalogFixture.releaseRefresh=null;window.catalogFixture.operations=[];});
    await smiteDetail.getByRole('button',{name:'Cast',exact:true}).click();
    await detailCast.getByRole('button',{name:'Cast',exact:true}).click();
    await page.waitForFunction(()=>typeof window.catalogFixture.releaseRefresh==='function');
    assert.equal(await smiteDetail.count(),1,'Inspector remains while completion is still refreshing');
    await page.evaluate(()=>window.catalogFixture.releaseRefresh());
    await smiteDetail.waitFor({state:'hidden'});
    assert.equal(await page.getByRole('dialog').count(),0,'Confirmed use exposes inline follow-through');
    await continuation.getByRole('button',{name:'Roll Additional damage',exact:true}).click();
    await continuation.getByRole('button',{name:'Rolled',exact:true}).waitFor();
    assert.equal(await page.evaluate(()=>window.catalogFixture.operations.filter(o=>o.action==='execute').length),1,'Inspector transition never pays twice');
    assert.equal(await page.evaluate(()=>window.catalogFixture.operations.filter(o=>o.action==='roll-follow-through').length),1);
    await page.screenshot({path:join(out,`${width}-inspector-cast-follow-through.png`),animations:'disabled'});
    await page.getByRole('button',{name:'View Divine Smite',exact:true}).click();
    assert.equal(await smiteDetail.isVisible(),true,'An existing paid use does not prevent reopening details');
    await smiteDetail.getByRole('button',{name:'Close',exact:true}).click();
    await continuation.getByRole('button',{name:'Done',exact:true}).click();
    await page.evaluate(()=>{window.catalogFixture.operations=[];});
    // Native persisted slot and free Forward methods appear separately.
    const smiteUse=page.getByRole('button',{name:'Use Divine Smite',exact:true});
    const smiteCast=page.getByRole('button',{name:'Cast Divine Smite',exact:true});
    assert.equal(await smiteUse.isEnabled(),true);assert.equal(await smiteCast.isEnabled(),true);
    await page.screenshot({path:join(out,`${width}-smite-methods.png`),fullPage:true});
    await smiteUse.click();
    await continuation.getByRole('button',{name:'Roll Additional damage',exact:true}).waitFor();
    assert.equal(await page.getByRole('dialog').count(),0,'Free Smite use needs no dialog');
    assert.equal(await page.evaluate(()=>window.catalogFixture.operations.filter(o=>o.action==='execute').length),1);
    assert.equal(await page.evaluate(()=>window.catalogFixture.operations.find(o=>o.action==='review').slot),'','Free use has no spell slot');
    assert.equal(await page.evaluate(()=>window.catalogFixture.operations.filter(o=>o.action==='roll-follow-through').length),0);
    await page.screenshot({path:join(out,`${width}-additional-damage.png`),animations:'disabled'});
    await continuation.getByRole('button',{name:'Done',exact:true}).click();
    assert.equal(await smiteUse.isDisabled(),true,'Spent limited-use method is disabled');
    assert.equal(await smiteCast.isEnabled(),true,'Slot casting remains independent');
    await page.evaluate(()=>{window.catalogFixture.failFollowRoll=true;window.catalogFixture.operations=[];});
    await smiteCast.click();
    await continuation.getByRole('button',{name:'Roll Additional damage',exact:true}).click();
    await continuation.getByRole('alert').waitFor();
    assert.equal(await continuation.getByRole('button',{name:'Unconfirmed',exact:true}).isDisabled(),true,'Lost damage reply cannot roll again');
    assert.equal(await page.evaluate(()=>window.catalogFixture.operations.filter(o=>o.action==='execute').length),1);
    assert.equal(await page.evaluate(()=>window.catalogFixture.operations.filter(o=>o.action==='roll-follow-through').length),1);
    await continuation.getByRole('button',{name:'Done',exact:true}).click();
    await page.evaluate(()=>{window.catalogFixture.failFollowRoll=false;});

    await page.evaluate(()=>{window.catalogFixture.consumptionMode='repeat';window.catalogFixture.operations=[];});
    await page.getByRole('button',{name:'Cast Context spell',exact:true}).click();
    for(let roll=0;roll<2;roll++){
     await continuation.getByRole('button',{name:'Roll Bonus damage',exact:true}).click();
     await page.getByRole('dialog').getByRole('button',{name:'Normal',exact:true}).click();
     await page.getByRole('dialog').waitFor({state:'hidden'});
    }
    const repeats=await page.evaluate(()=>window.catalogFixture.operations.filter(o=>o.action==='roll-follow-through'));
    assert.equal(repeats.length,2);assert.notEqual(repeats[0].invocationId,repeats[1].invocationId);
    assert.equal(await page.evaluate(()=>window.catalogFixture.operations.filter(o=>o.action==='execute').length),1,'Repeat damage does not recast');
    await page.screenshot({path:join(out,`${width}-repeat-damage.png`),fullPage:true});
    await continuation.getByRole('button',{name:'Done',exact:true}).click();
    await continuation.waitFor({state:'hidden'});

    await page.evaluate(()=>{window.catalogFixture.consumptionMode='effect';window.catalogFixture.operations=[];window.catalogFixture.effectOperations=[];window.catalogFixture.effectLost=true;});
    await page.getByRole('button',{name:'Cast Context spell',exact:true}).click();
    await continuation.getByRole('button',{name:'Apply effect',exact:true}).click();
    await dialog.getByText('Choose a character you own. Casting costs are already paid.',{exact:true}).waitFor();
    await dialog.getByRole('button',{name:'Apply effect',exact:true}).click();
    await dialog.getByText('Enduring gift applied.',{exact:true}).waitFor();
    const effects=await page.evaluate(()=>window.catalogFixture.effectOperations);
    const applied=effects.find(o=>o.action==='apply');
    assert.equal(applied.operationId,'paid-effect-child');assert.equal(applied.paidUse,'cast-fixture');assert.equal(applied.use,undefined);
    assert.equal(effects.filter(o=>o.action==='apply').length,1);assert.equal(effects.filter(o=>o.action==='status').length,1,'Lost effect reply is reconciled without replay');
    assert.equal(await page.evaluate(()=>window.catalogFixture.operations.filter(o=>o.action==='execute').length),1,'Applying a paid effect never recasts');
    await page.screenshot({path:join(out,`${width}-paid-effect.png`),animations:'disabled'});
    await dialog.getByRole('button',{name:'Close',exact:true}).click();
    await continuation.getByRole('button',{name:'Done',exact:true}).click();
    await page.evaluate(()=>{
      const f=window.catalogFixture;f.effectLost=false;f.operations=[];f.effectOperations=[];
      const spell=f.actor.derived.catalogCharacter.groups.find(g=>g.id==='spells').sections.find(s=>s.title==='Context spell');
      const consumption=spell.related.find(s=>s.consumption).consumption;
      consumption.application={itemId:consumption.itemId,activityId:consumption.activityId,label:'Enduring gift'};
      f.render({...f.actor});
    });
    await page.getByRole('button',{name:'Cast Context spell',exact:true}).click();
    await dialog.getByText('Uses: 2 → 1',{exact:true}).waitFor();
    assert.equal(await page.evaluate(()=>window.catalogFixture.operations.length),0,'Effect and recipient are selected before payment');
    await page.screenshot({path:join(out,`${width}-composed-effect.png`),animations:'disabled'});
    await dialog.getByRole('button',{name:'Apply effect',exact:true}).click();
    await dialog.getByText('Enduring gift applied.',{exact:true}).waitFor();
    const composed=await page.evaluate(()=>window.catalogFixture.effectOperations.find(o=>o.action==='apply'));
    assert.deepEqual(composed.use,{slot:'',castLevel:'',scaling:'',cause:'',weaponChoice:''});assert.equal(composed.paidUse,undefined);
    assert.equal(await page.evaluate(()=>window.catalogFixture.operations.length),0,'Combined endpoint owns payment/application, no nested cost request');
    await dialog.getByRole('button',{name:'Close',exact:true}).click();

    for(const kind of ['form','enchantment']){
     await page.evaluate(kind=>{
       const f=window.catalogFixture;f.operations=[];f.applicationOperations=[];
       const spell=f.actor.derived.catalogCharacter.groups.find(g=>g.id==='spells').sections.find(s=>s.title==='Context spell');
       const action=spell.related.find(s=>s.consumption);delete action.consumption.application;delete action.form;delete action.enchantment;
       action[kind]={itemId:action.itemId,activityId:action.activityId,label:kind==='form'?'Change stance':'Enduring enchantment',profiles:[{id:'profile',label:'Strength',changes:['Strength +1']}],
         ...(kind==='form'?{formless:true,current:[]}:{targets:[{id:'staff',label:'Quarterstaff',type:'weapon',eligible:true,profiles:[{id:'profile',label:'Strength',changes:['Strength +1']}],applied:[]}]})};
       f.render({...f.actor});
     },kind);
     await page.getByRole('button',{name:'Cast Context spell',exact:true}).click();
     if(kind==='form')await dialog.getByRole('combobox',{name:'Form',exact:true}).selectOption('profile');
     await dialog.getByText('Uses: 2 → 1',{exact:true}).waitFor();
     assert.equal(await page.evaluate(()=>window.catalogFixture.operations.length),0);
     await page.screenshot({path:join(out,`${width}-composed-${kind}.png`),animations:'disabled'});
     await dialog.getByRole('button',{name:kind==='form'?'Apply form':'Apply enchantment',exact:true}).click();
     await dialog.getByText(kind==='form'?'Form changed.':'Enchantment applied.',{exact:true}).waitFor();
     const submitted=await page.evaluate(()=>window.catalogFixture.applicationOperations.filter(o=>o.action==='apply'));
     assert.equal(submitted.length,1);assert.deepEqual(submitted[0].use,{slot:'',castLevel:'',scaling:'',cause:'',weaponChoice:''});
     assert.equal(await page.evaluate(()=>window.catalogFixture.operations.length),0,'Application endpoint owns payment');
     await dialog.getByRole('button',{name:'Close',exact:true}).click();
     if(kind==='form'){
      await page.evaluate(()=>{window.catalogFixture.formDepleted=true;window.catalogFixture.applicationOperations=[];});
      await page.getByRole('button',{name:'Cast Context spell',exact:true}).click();
      await dialog.getByRole('combobox',{name:'Form',exact:true}).selectOption('profile');
      await dialog.getByRole('alert').waitFor();
      assert.equal(await dialog.getByRole('button',{name:'Apply form',exact:true}).isDisabled(),true);
      await dialog.getByRole('combobox',{name:'Form',exact:true}).selectOption('');
      assert.equal(await dialog.getByRole('heading',{name:'Cost',exact:true}).count(),0,'Removal hides activation costs');
      await dialog.getByRole('button',{name:'Remove form',exact:true}).click();
      await dialog.getByText('Form changed.',{exact:true}).waitFor();
      const removal=await page.evaluate(()=>window.catalogFixture.applicationOperations.filter(o=>o.action==='apply'));
      assert.equal(removal.length,1);assert.equal(removal[0].profileId,'');
      await dialog.getByRole('button',{name:'Close',exact:true}).click();
      await page.evaluate(()=>{window.catalogFixture.formDepleted=false;});
     }
    }

    await filters.getByRole('button',{name:'All',exact:true}).click();
    assert.ok(await page.getByRole('button',{name:'View Context spell',exact:true}).evaluate(n=>n.getBoundingClientRect().width)>120,'Spell names retain readable width beside Cast');
    await page.screenshot({path:join(out,`${width}-spell-controls.png`),fullPage:true});
    await select('Overview');
   }
   const button=page.getByRole('button',{name:'Roll Wisdom Check',exact:true});
   if(row.id==='unknown-mechanics')assert.equal(await button.isDisabled(),true,'Unresolved check bonus stays unavailable');
   else {
    const count=await page.evaluate(()=>window.catalogFixture.calls.length);
    await page.evaluate(()=>localStorage.setItem('sheetdelver_roll_mode','gmroll'));
    await button.click();await page.getByRole('dialog').waitFor();
    const rollDialog=page.getByRole('dialog');
    assert.equal(await rollDialog.getByLabel('Roll Mode',{exact:true}).inputValue(),'gmroll','Dialog inherits Core selected audience');
    await rollDialog.getByLabel('Roll Mode',{exact:true}).selectOption('selfroll');
    await rollDialog.getByRole('button',{name:'Normal',exact:true}).click();
    await page.waitForFunction(n=>window.catalogFixture.calls.length===n+1,count);
    const call=await page.evaluate(()=>window.catalogFixture.calls.at(-1));
    assert.equal(call.type,'catalog-check');assert.equal(call.key,'ability:wis');assert.ok(call.formula);
    assert.equal(call.options.rollMode,'selfroll');
    assert.equal(await page.evaluate(()=>localStorage.getItem('sheetdelver_roll_mode')),'selfroll');
    await page.getByRole('dialog').waitFor({state:'hidden'});
    await button.click();await rollDialog.waitFor();
    assert.equal(await rollDialog.getByLabel('Roll Mode',{exact:true}).inputValue(),'selfroll','Reopened dialog retains audience');
    await rollDialog.getByLabel('Situational bonus',{exact:true}).fill('3');
    await rollDialog.getByRole('button',{name:'Manual Input',exact:true}).click();
    assert.equal(await rollDialog.getByRole('button',{name:'Send Result',exact:true}).isDisabled(),true,'Empty input is not zero');
    await rollDialog.getByLabel('Final total',{exact:true}).fill('19');
    await page.screenshot({path:join(out,`${width}-${row.id}-manual-roll.png`),fullPage:true});
    await rollDialog.getByRole('button',{name:'Send Result',exact:true}).click();
    await page.waitForFunction(n=>window.catalogFixture.calls.length===n+2,count);
    const manualCall=await page.evaluate(()=>window.catalogFixture.calls.at(-1));
    assert.equal(manualCall.formula,'19');assert.equal(manualCall.options.manualValue,19);
    assert.equal(manualCall.options.rollMode,'selfroll');assert.equal(manualCall.options.situationalBonus,undefined);
    await rollDialog.waitFor({state:'hidden'});
   }
   evidence.push({id:row.id,width,tabs:8,persistentStatistics:true,rollAvailable:row.id!=='unknown-mechanics'});
   if(row.id==='martial'){
    await select('Inventory');
    const itemButton=page.getByRole('button',{name:'View Practice axe',exact:true});
    await itemButton.click();
    const inspector=page.getByRole('dialog');
    await inspector.waitFor();
    assert.ok(await inspector.locator('.dnd-inspector-summary').getByRole('button',{name:/Roll/}).count(),'Play summary retains executable action descriptors');
    for(const name of ['Actions (1)','Details']) {
     await inspector.getByRole('button',{name,exact:true}).click();
     await page.screenshot({path:join(out,`${width}-inspector-${name.split(' ')[0].toLowerCase()}.png`),fullPage:true});
    }
    await page.keyboard.press('Escape');
    await inspector.waitFor({state:'hidden'});
    assert.equal(await itemButton.evaluate(node=>node===document.activeElement),true,'Inspector restores opener focus');
    await select('Actions');
    await page.getByRole('button',{name:'Roll Practice axe · Damage formula',exact:true}).click();
    const dialog=page.getByRole('dialog');
    await dialog.getByLabel('Weapon setup',{exact:true}).selectOption('thrown-offhand');
    await dialog.getByLabel('Amount (roll only)',{exact:true}).selectOption('2');
    await page.screenshot({path:join(out,`${width}-combined-roll.png`),fullPage:true,animations:'disabled'});
    const count=await page.evaluate(()=>window.catalogFixture.calls.length);
    await dialog.getByRole('button',{name:'Normal',exact:true}).click();
    await page.waitForFunction(n=>window.catalogFixture.calls.length===n+1,count);
    const call=await page.evaluate(()=>window.catalogFixture.calls.at(-1));
    assert.equal(call.type,'catalog-formula');assert.equal(call.options.attackMode,'thrown-offhand');assert.equal(call.options.scaling,'2');
    assert.ok(call.formula?.startsWith('2d6'));assert.equal(Object.hasOwn(call.options,'formula'),false);
    await dialog.waitFor({state:'hidden'});
   }
  }
  await page.evaluate(actor=>window.catalogFixture.render(actor,false),rows[0].actor);
  assert.equal(await page.getByRole('button',{name:'Roll Wisdom Check',exact:true}).isDisabled(),true,'Non-owner cannot roll');
  assert.equal(await page.getByRole('button',{name:'Short rest',exact:true}).isDisabled(),true);
  assert.equal(await page.getByRole('navigation',{name:'Page navigation',exact:true}).count(),1,'Module retains one SDK header; host owns its routing');
  // Character appearance persists in Actor flags and cannot bleed to another sheet.
  await page.evaluate(actor=>{
   actor.flags={...actor.flags,_sheet_delver:{theme:'cleric'}};
   window.appearanceActor=actor;
   window.catalogFixture.render(actor);
   localStorage.setItem('_sheet_delver.theme','"wizard"');
  },rows[0].actor);
  const sheet=page.locator('.dnd-character-sheet');
  assert.equal(await sheet.getAttribute('data-theme'),'cleric');
  await page.getByRole('button',{name:'Theme',exact:true}).click();
  await page.evaluate(()=>{
   document.body.dataset.sdAppearance='dark';
   document.body.style.setProperty('--sd-ui-surface-raised','#1c3048');
   document.body.style.setProperty('--sd-ui-text','#f1f5fb');
  });
  assert.equal(await page.locator('.dnd-appearance-modal').evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(28, 48, 72)','Chooser follows Core dark surface');
  assert.equal(await sheet.evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(72, 83, 98)','Default sheet follows the dark Cleric palette');
  assert.equal(await page.locator('.dnd-theme-choice[data-theme="cleric"]').evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(72, 83, 98)','Default previews follow the dark Cleric palette');
  assert.equal(await page.locator('.dnd-sheet-ability').first().evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(41, 53, 66)','Default ability card uses dark Cleric surface');
  const palettes=await page.locator('.dnd-theme-choice').evaluateAll(nodes=>nodes.map(node=>({
   canvas:getComputedStyle(node).backgroundColor,card:getComputedStyle(node.querySelector('.dnd-theme-preview')).backgroundColor
  })));
  assert.equal(new Set(palettes.map(p=>p.card)).size,12,'Dark panels retain twelve class palettes');
  const brightness=color=>color.match(/[\d.]+/g).slice(0,3).reduce((sum,n,i)=>sum+Number(n)*[.2126,.7152,.0722][i],0);
  assert.ok(palettes.every(p=>brightness(p.canvas)>brightness(p.card)),'Each dark canvas is lighter than its cards');
  await page.screenshot({path:join(out,`${width}-chooser-core-dark.png`),fullPage:true,animations:'disabled'});
  await page.evaluate(()=>{
   document.body.dataset.sdAppearance='light';
   document.body.style.setProperty('--sd-ui-surface-raised','#fafdff');
   document.body.style.setProperty('--sd-ui-text','#17283c');
  });
  assert.equal(await page.locator('.dnd-appearance-modal').evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(250, 253, 255)','Chooser reacts to Core light surface');
  assert.equal(await sheet.evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(242, 239, 232)','Default sheet reacts to Core light');
  const chooserColor = await page.locator('.dnd-appearance-modal').evaluate(node=>getComputedStyle(node).backgroundColor);
  const textColor = selector => page.locator(selector).first().evaluate(node=>getComputedStyle(node).color);
  const clericPreview = '.dnd-theme-choice[data-theme="cleric"] .dnd-theme-preview strong';
  const bardPreview = '.dnd-theme-choice[data-theme="bard"] .dnd-theme-preview strong';
  const statButton = '.dnd-sheet-ability strong .dnd-catalog-roll';
  assert.notEqual(await textColor(clericPreview),await textColor(bardPreview),'Dark preview must not inherit light-sheet text');
  assert.notEqual(await textColor('.dnd-theme-choice[data-theme="bard"]'),await textColor(bardPreview),'Canvas label and dark card use separate foregrounds');
  assert.equal(await page.locator('.dnd-theme-choice[data-theme="bard"]').evaluate(n=>getComputedStyle(n).backgroundColor),await sheet.evaluate(n=>getComputedStyle(n).backgroundColor),'Preview exterior matches the sheet canvas');
  assert.equal(await textColor(statButton),await textColor(clericPreview),'Light sheet values match its preview');
  await page.screenshot({path:join(out,`${width}-appearance-light.png`),fullPage:true,animations:'disabled'});
  await page.getByRole('button',{name:'Rogue theme',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('.dnd-character-sheet').dataset.theme==='rogue');
  assert.equal(await textColor(statButton),await textColor('.dnd-theme-choice[data-theme="rogue"] .dnd-theme-preview strong'),'Dark sheet values match its preview');
  assert.notEqual(await textColor(clericPreview),await textColor(bardPreview),'Light preview retains its own palette inside a dark sheet');
  assert.equal(await page.locator('.dnd-appearance-modal').evaluate(node=>getComputedStyle(node).backgroundColor),chooserColor,'Chooser frame remains neutral when theme changes');
  await page.getByRole('dialog').getByLabel('Surface',{exact:true}).selectOption('dark');
  await page.waitForFunction(()=>document.querySelector('.dnd-character-sheet').dataset.appearance==='dark');
  await page.screenshot({path:join(out,`${width}-appearance.png`),fullPage:true,animations:'disabled'});
  await page.getByRole('dialog').getByRole('button',{name:'Done',exact:true}).click();
  await page.evaluate(actor=>{
   actor.flags={...actor.flags,_sheet_delver:{theme:'bard',appearance:'light'}};
   window.catalogFixture.render(actor);
  },rows[1].actor);
  await page.waitForFunction(()=>document.querySelector('.dnd-character-sheet').dataset.theme==='bard');
  assert.equal(await sheet.getAttribute('data-appearance'),'light');
  await page.evaluate(()=>document.body.dataset.sdAppearance='dark');
  assert.equal(await sheet.evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(242, 239, 232)','Explicit Light overrides host dark');
  await page.evaluate(()=>document.body.dataset.sdAppearance='light');
  await page.evaluate(()=>window.catalogFixture.render(window.appearanceActor));
  await page.waitForFunction(()=>document.querySelector('.dnd-character-sheet').dataset.theme==='rogue');
  assert.equal(await sheet.getAttribute('data-appearance'),'dark');
  assert.equal(await sheet.evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(32, 37, 47)','Explicit Dark retains Rogue palette over host light');
  await page.evaluate(()=>{window.catalogFixture.failAppearance=true});
  await page.getByRole('button',{name:'Theme',exact:true}).click();
  await page.getByRole('button',{name:'Wizard theme',exact:true}).click();
  assert.match(await page.getByRole('alert').innerText(),/Appearance save failed/);
  assert.equal(await sheet.getAttribute('data-theme'),'rogue','Failed save must retain saved theme');
  await page.evaluate(()=>{window.catalogFixture.failAppearance=false});
  await page.getByRole('button',{name:'Wizard theme',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('.dnd-character-sheet').dataset.theme==='wizard');
  await page.getByRole('dialog').getByRole('button',{name:'Done',exact:true}).click();
  await page.evaluate(()=>window.catalogFixture.render(window.appearanceActor,false));
  await page.getByRole('button',{name:'Theme',exact:true}).click();
  assert.equal(await page.getByRole('button',{name:'Rogue theme',exact:true}).isDisabled(),true);
  assert.equal(await page.getByRole('dialog').getByLabel('Surface',{exact:true}).isDisabled(),true);
  await page.getByRole('dialog').getByRole('button',{name:'Done',exact:true}).click();
  assert.equal(await page.evaluate(()=>window.catalogFixture.writes.filter(path=>path.includes(':flags.')).length),3);
  assert.deepEqual(await page.evaluate(()=>window.catalogFixture.writes.filter(path=>path.includes(':system.spells.')).map(path=>path.split(':').at(-1))),['2','3','2','1','0','1','2','3','2','3']);
  // Developer details are opt-in; changing presentation does not change rules.
  await page.evaluate(()=>{const f=window.catalogFixture,actor=structuredClone(f.actor);actor.derived.catalogCharacter.calculation={...actor.derived.catalogCharacter.calculation,issues:['Quarterstaff: Effect duration requires an authoritative world-time/combat snapshot.']};f.render(actor);});
  assert.equal(await page.getByText(/Calculation details/).count(),0);
  assert.equal(await page.getByText(/authoritative world-time/).count(),0);
  await page.evaluate(()=>{history.replaceState(null,'','?dnd5eDiagnostics=1');dispatchEvent(new PopStateEvent('popstate'));});
  await page.getByText(/Calculation details/).waitFor();await page.getByText(/Calculation details/).click();
  await page.getByText(/authoritative world-time/).waitFor();
  await page.evaluate(()=>{history.replaceState(null,'','/');dispatchEvent(new PopStateEvent('popstate'));});
  await page.getByText(/Calculation details/).waitFor({state:'detached'});
  assert.deepEqual(errors,[]);
  await page.screenshot({path:join(out,`${width}.png`),fullPage:true});
  await context.close();
 }
} finally {await browser.close();}
writeFileSync(join(out,'evidence.json'),JSON.stringify({method:'Current Sheet with mock SDK, isolated network; not native/host acceptance.',results:evidence},null,2));
process.stdout.write(JSON.stringify({artifacts:out,cases:evidence.length,result:'PASS'},null,2)+'\n');
