/** Mounted one-action controls; mocked SDK/network only. */
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdtempSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {coreRoot,moduleRoot,option} from './lib/toolchain.mjs';
const args=process.argv.slice(2),core=coreRoot(args),out=mkdtempSync(join(tmpdir(),'dnd-command-'));
const {build}=createRequire(join(core,'package.json'))('esbuild');
const {chromium}=createRequire(join(option(args,'--browser-tools'),'package.json'))('playwright');
const bundle=await build({entryPoints:[join(moduleRoot,'tests/browser/character-command.tsx')],bundle:true,write:false,platform:'browser',format:'iife',jsx:'automatic',tsconfig:join(core,'tsconfig.json'),define:{'process.env.NODE_ENV':'"production"'},logLevel:'silent'});
const browser=await chromium.launch({headless:true,executablePath:option(args,'--chromium')});
try{
 const page=await browser.newPage({viewport:{width:1100,height:850}}),errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.route('**/*',route=>route.request().url()==='http://command.invalid/'?route.fulfill({contentType:'text/html',body:'<main class="sdk-module--dnd5e dnd5e-sheet" data-theme="bard" data-appearance="dark"><div id="root"></div></main>'}):route.abort());
 await page.goto('http://command.invalid/');await page.addStyleTag({content:readFileSync(join(moduleRoot,'assets/dnd5e.css'),'utf8')});await page.addScriptTag({content:bundle.outputFiles[0].text});
 const reset=()=>page.evaluate(()=>window.commandFixture.reset());
 const settle=()=>page.waitForFunction(()=>!document.querySelector('button')?.disabled);
 await page.getByRole('button',{name:'Apply',exact:true}).click();await settle();
 assert.deepEqual(await page.evaluate(()=>window.commandFixture.calls.map(row=>row.action)),['apply']);
 assert.equal(await page.evaluate(()=>localStorage.length),0);assert.equal(await page.evaluate(()=>window.commandFixture.completions),1);
 for(const mode of ['lost','html','missing']){
  await reset();await page.evaluate(mode=>{window.commandFixture.mode=mode;},mode);
  await page.getByRole('button',{name:'Apply',exact:true}).click();await settle();
  assert.deepEqual(await page.evaluate(()=>window.commandFixture.calls.map(row=>row.action)),['apply','status'],mode);
  assert.equal(await page.evaluate(()=>localStorage.length),0);
  assert.equal(await page.evaluate(()=>window.commandFixture.completions),mode==='missing'?0:1);
 }
 for(const phase of ['partial','uncertain','rejected-zero-write']){
  await reset();await page.evaluate(phase=>{window.commandFixture.phase=phase;},phase);
  await page.getByRole('button',{name:'Apply',exact:true}).click();await settle();
  assert.equal(await page.evaluate(()=>window.commandFixture.completions),0);
  assert.equal(await page.evaluate(()=>localStorage.length),0);
  assert.ok(await page.getByText(phase==='rejected-zero-write'?'Item unavailable.':/could not be fully confirmed/).count());
 }
 await reset();await page.evaluate(()=>{window.commandFixture.mode='hold';});
 await page.getByRole('button',{name:'Apply',exact:true}).click();await page.waitForFunction(()=>!!window.commandFixture.release);
 assert.equal(await page.getByLabel('Quantity').count(),1,'Form remains mounted');
 await page.evaluate(()=>document.querySelector('button').click());
 assert.equal(await page.evaluate(()=>window.commandFixture.calls.length),1,'Double click does not dispatch twice');
 await page.evaluate(()=>{const f=window.commandFixture;f.open=false;f.render();f.open=true;f.render();});
 assert.equal(await page.evaluate(()=>window.commandFixture.calls.length),1,'Reopen waits for the pending request');
 await page.evaluate(()=>{const f=window.commandFixture;f.mode='normal';f.release();});await settle();
 assert.deepEqual(await page.evaluate(()=>window.commandFixture.calls.map(row=>row.action)),['apply','status']);
 assert.equal(await page.evaluate(()=>window.commandFixture.completions),0,'Prior receipt cannot close or redirect a reopened form');
 // A result from an old world or user never refreshes/notifies the new context.
 for(const scope of ['world','user','owner']){
  await reset();await page.evaluate(()=>{window.commandFixture.mode='hold';window.commandFixture.release=null;});
  await page.getByRole('button',{name:'Apply',exact:true}).click();await page.waitForFunction(()=>!!window.commandFixture.release);
  await page.evaluate(scope=>{const f=window.commandFixture;if(scope==='world')f.actor={...f.actor,derived:{lifecycle:{identity:{instanceId:'instance',worldId:'worldB'}}}};else if(scope==='user')f.user='ownerB';else f.owner=false;f.render();f.mode='normal';f.release();},scope);
  await page.waitForFunction(()=>!document.querySelector('[role="status"]')?.textContent.includes('Working'));
  assert.equal(await page.evaluate(()=>window.commandFixture.completions),0);
  assert.equal(await page.evaluate(()=>window.commandFixture.refreshes.length),0);
  assert.equal(await page.evaluate(()=>window.commandFixture.calls.length),1);
 }
 // A transient status failure keeps the receipt; Try again is status-only.
 await reset();await page.evaluate(()=>{window.commandFixture.mode='offline';});
 await page.getByRole('button',{name:'Apply',exact:true}).click();await page.getByRole('button',{name:'Try again'}).waitFor();
 assert.equal(await page.evaluate(()=>localStorage.length),1);
 await page.evaluate(()=>{window.commandFixture.mode='normal';});await page.getByRole('button',{name:'Try again'}).click();await settle();
 assert.equal(await page.evaluate(()=>window.commandFixture.calls.filter(row=>row.action==='apply').length),1);
 // Temporary HP uses the same lifecycle around server-issued review IDs.
 for(const mode of ['normal','lost']){
  await reset();await page.evaluate(mode=>{const f=window.commandFixture;f.mode=mode;f.temporary=true;f.actor.derived.hp={temp:5,temporaryEdit:{status:'ready',value:5}};f.render();},mode);
  await page.getByLabel('New temporary HP').fill('8');
  assert.equal(await page.evaluate(()=>window.commandFixture.calls.length),0,'Typing/opening temporary HP writes nothing');
  await page.getByRole('button',{name:'Save',exact:true}).click();await page.getByRole('dialog').waitFor({state:'detached'});
  assert.deepEqual(await page.evaluate(()=>window.commandFixture.calls.map(row=>row.action)),mode==='normal'?['review','execute']:['review','execute','status']);
  assert.equal(await page.evaluate(()=>localStorage.length),0);
 }
 // Inventory exercises the same helper with the real multi-command modal.
 for(const width of [390,1100]){
  await reset();await page.setViewportSize({width,height:850});await page.evaluate(()=>{const f=window.commandFixture;f.inventory=true;f.render();});
  await page.getByRole('option',{name:/Sword/}).waitFor({state:'attached'});
  await page.getByRole('button',{name:'Add to inventory'}).click();await page.getByText('Applied.',{exact:true}).waitFor();
  assert.equal(await page.getByLabel('Source item').count(),1);assert.equal(await page.getByRole('button',{name:/Check.*status|I have checked/}).count(),0);
  await page.screenshot({animations:'disabled',path:join(out,`${width}-inventory.png`)});
  await page.getByRole('button',{name:'Close',exact:true}).click();
 }
 await page.setViewportSize({width:390,height:850});
 // Item search spans the source endpoint, clears stale selection, and keeps identity.
 await reset();await page.evaluate(()=>{const f=window.commandFixture;f.inventory=true;f.render();});
 await page.getByRole('option',{name:/Sword/}).waitFor({state:'attached'});
 await page.getByLabel('Search items',{exact:true}).fill('slow');
 await page.waitForFunction(()=>window.commandFixture.sourceQueries.some(url=>url.includes('search=slow')));
 await page.getByLabel('Search items',{exact:true}).fill('amulet');
 assert.equal(await page.getByRole('button',{name:'Add to inventory'}).isDisabled(),true);
 await page.getByRole('option',{name:/Amulet of the Planes/}).waitFor({state:'attached'});
 await page.waitForTimeout(800);
 assert.equal(await page.getByLabel('Search items',{exact:true}).inputValue(),'amulet');
 assert.equal(await page.getByRole('option',{name:/Obsolete search result/}).count(),0);
 assert.equal(await page.getByLabel('Source item',{exact:true}).inputValue(),'Compendium.dmg.items.Item.amulet');
 await page.getByLabel('Item source',{exact:true}).selectOption('world');
 await page.getByRole('option',{name:/World amulet/}).waitFor({state:'attached'});
 await page.getByRole('button',{name:'Add to inventory'}).click();await page.getByText('Applied.',{exact:true}).waitFor();
 assert.equal(await page.evaluate(()=>window.commandFixture.calls.at(-1).uuid),'Item.worldAmulet');
 await page.getByLabel('Search items',{exact:true}).fill('nothing');
 await page.getByText('No matching items. Try another name or source.').waitFor();
 assert.equal(await page.getByRole('button',{name:'Add to inventory'}).isDisabled(),true);
 await page.getByLabel('Search items',{exact:true}).fill('failure');
 await page.getByRole('button',{name:'Try again',exact:true}).waitFor();
 assert.equal(await page.getByRole('button',{name:'Add to inventory'}).isDisabled(),true);
 // A completed write with failed refresh must leave its explanation visible.
 await reset();await page.evaluate(()=>{const f=window.commandFixture;f.damage=true;f.mode='refresh-failed';f.render();});
 await page.getByLabel('Amount 1',{exact:true}).fill('4');
 await page.getByRole('button',{name:'Apply damage',exact:true}).click();
 await page.getByText('Action completed, but the character could not refresh. Reopen the sheet to see the changes.').waitFor();
 assert.equal(await page.getByRole('dialog').count(),1);
 assert.equal(await page.evaluate(()=>window.commandFixture.calls.length),1);
 await page.getByRole('button',{name:'Cancel',exact:true}).click();
 // HP common actions need only an amount, while typed/multiple changes remain available.
 for(const healing of [false,true]){
  await reset();await page.evaluate(healing=>{const f=window.commandFixture;f.damage=true;f.healing=healing;f.render();},healing);
  assert.equal(await page.getByLabel('Type 1',{exact:true}).count(),0);
  await page.getByLabel('Amount 1',{exact:true}).fill('7');
  await page.screenshot({animations:'disabled',path:join(out,`390-${healing?'heal':'damage'}.png`)});
  assert.equal(await page.evaluate(()=>window.commandFixture.calls.length),0);
  await page.getByRole('button',{name:healing?'Heal':'Apply damage',exact:true}).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('dialog').waitFor({state:'detached'});
  assert.deepEqual(await page.evaluate(()=>window.commandFixture.calls.map(({action,rows,multiplier})=>({action,rows,multiplier}))),[{action:'apply',rows:[{type:healing?'healing':'untyped',amount:7,properties:[]}],multiplier:1}]);
 }
 await reset();await page.evaluate(()=>{const f=window.commandFixture;f.damage=true;f.render();});
 await page.getByRole('button',{name:'Damage types & other options',exact:true}).click();
 await page.getByLabel('Type 1',{exact:true}).selectOption('fire');await page.getByLabel('Amount 1',{exact:true}).fill('8');
 await page.getByRole('button',{name:'Add another amount',exact:true}).click();
 await page.getByLabel('Type 2',{exact:true}).selectOption('cold');await page.getByLabel('Amount 2',{exact:true}).fill('3');
 await page.getByLabel('Amount multiplier',{exact:true}).selectOption('0.5');
 await page.screenshot({animations:'disabled',path:join(out,'390-typed-damage.png')});
 await page.getByRole('button',{name:'Apply changes',exact:true}).click();await page.getByRole('dialog').waitFor({state:'detached'});
 assert.deepEqual(await page.evaluate(()=>window.commandFixture.calls.at(-1).rows.map(row=>[row.type,row.amount])),[['fire',8],['cold',3]]);
 assert.equal(await page.evaluate(()=>window.commandFixture.calls.at(-1).multiplier),.5);
 // All-unavailable profiles explain their limitation; incompatible targets are absent.
 await reset();await page.evaluate(()=>{const f=window.commandFixture;f.enchantment=true;f.render();});
 await page.getByRole('dialog').waitFor();
 await page.screenshot({animations:'disabled',path:join(out,'enchantment-open.png')});
 await page.getByLabel('Weapon',{exact:true}).waitFor();
 assert.equal(await page.getByRole('option',{name:'Spell target',exact:true}).count(),0);
 assert.equal(await page.getByLabel('Enchantment',{exact:true}).inputValue(),'timed');
 assert.ok((await page.getByRole('alert').innerText()).length>0);
 assert.equal(await page.getByRole('button',{name:'Apply enchantment',exact:true}).isDisabled(),true);
 assert.equal(await page.getByText(/permanent enchantment/).count(),0);
 await page.screenshot({animations:'disabled',path:join(out,'390-enchantment-unavailable.png')});
 assert.equal(await page.evaluate(()=>window.commandFixture.calls.length),0);
 // Templates remain in Details, never as an executable action on their source.
 await reset();await page.evaluate(()=>{const f=window.commandFixture;f.inspection=true;f.render();});
 await page.getByRole('button',{name:'Actions (1)',exact:true}).click();
 assert.equal(await page.getByRole('button',{name:'Use grant',exact:true}).count(),1);
 assert.equal(await page.getByRole('button',{name:'Use template',exact:true}).count(),0);
 await page.getByRole('button',{name:'Details',exact:true}).click();
 await page.getByText('Attached activity templates (1)',{exact:true}).click();
 await page.getByText('Melee weapon attack',{exact:true}).waitFor();
 assert.equal(await page.getByRole('button',{name:'Use template',exact:true}).count(),0);
 assert.deepEqual(errors,[]);process.stdout.write(`PASS one-action lifecycle and inventory; screenshots ${out}\n`);
}finally{await browser.close();}
