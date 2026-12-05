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
  await page.screenshot({path:join(out,`${width}-inventory.png`)});
  await page.getByRole('button',{name:'Close',exact:true}).click();
 }
 assert.deepEqual(errors,[]);process.stdout.write(`PASS one-action lifecycle and inventory; screenshots ${out}\n`);
}finally{await browser.close();}
