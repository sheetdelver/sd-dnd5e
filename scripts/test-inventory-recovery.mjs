/** Actual inventory/modal components; intercepted fixture only, no native account. */
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync,mkdtempSync} from 'node:fs';
import {join} from 'node:path';
import {coreRoot,moduleRoot,option} from './lib/toolchain.mjs';
const args=process.argv.slice(2),core=coreRoot(args),require=createRequire(join(core,'package.json'));
const {build}=require('esbuild');
const {chromium}=await import(process.env.SD_PLAYWRIGHT_MODULE||'playwright');
const out=mkdtempSync('/tmp/sd-dnd-inventory-recovery-');
const bundle=await build({stdin:{resolveDir:core,loader:'tsx',contents:`
import React from 'react';import {createRoot} from 'react-dom/client';
import {createMockSdkContext,MockSDKProvider} from '@sheet-delver/sdk/testing';
import Inventory from ${JSON.stringify(join(moduleRoot,'src/ui/components/modals/CatalogInventoryModal'))};
import {SheetProvider} from ${JSON.stringify(join(moduleRoot,'src/ui/components/shared/SheetContext'))};
const root=createRoot(document.getElementById('root'));window.requests=[];window.closeCount=0;window.failure=true;
const fetchWithAuth=async url=>{window.requests.push(url);if(window.failure)return new Response('Internal Server Error',{status:500});return Response.json({catalog:{rows:[{uuid:'Compendium.dnd-dungeon-masters-guide.equipment.Item.fixture',name:'Synthetic equipment',type:'equipment',identified:true}],total:1},world:{rows:[],total:0}})};
window.show=connected=>root.render(<MockSDKProvider context={createMockSdkContext({moduleId:'dnd5e',overrides:{isConnected:connected,fetchWithAuth}})}><SheetProvider actor={{_id:'fixture',name:'Fixture',system:{},flags:{}}} isOwner><Inventory items={[]} onClose={()=>{window.closeCount++;root.render(null)}}/></SheetProvider></MockSDKProvider>);window.show(true);
`},bundle:true,write:false,platform:'browser',format:'iife',jsx:'automatic',tsconfig:join(core,'tsconfig.json'),logLevel:'silent'});
const browser=await chromium.launch({headless:true,executablePath:option(args,'--chromium',process.env.SD_CHROME)});
try{
 for(const width of [390,1280]){
 const page=await browser.newPage({viewport:{width,height:850}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',route=>route.request().url()==='http://127.0.0.1:31997/'?route.fulfill({contentType:'text/html',body:'<main class="sdk-module--dnd5e"><div id="root"></div></main>'}):route.abort());
 await page.goto('http://127.0.0.1:31997/');
 await page.addStyleTag({content:readFileSync(join(moduleRoot,'assets/dnd5e.css'),'utf8')});
 await page.addScriptTag({content:bundle.outputFiles[0].text});
 await page.getByRole('alert').waitFor({timeout:5000}).catch(async error=>{process.stderr.write(JSON.stringify({errors,text:await page.locator('body').innerText(),requests:await page.evaluate(()=>window.requests)})+'\n');throw error});
 assert.match(await page.getByRole('alert').innerText(),/Items are unavailable/);
 assert.doesNotMatch(await page.locator('body').innerText(),/Unexpected token|Internal Server Error/);
 await page.getByRole('spinbutton',{name:'Quantity'}).fill('3');
 await page.evaluate(()=>window.show(false));
 assert.equal(await page.locator('dialog').evaluate(el=>el.open),false,'native top-layer dialog must close during recovery');
 assert.equal(await page.evaluate(()=>window.closeCount),0,'host recovery must not discard the draft');
 await page.evaluate(()=>{window.failure=false;window.show(true)});
 await page.getByRole('option',{name:/Synthetic equipment/}).waitFor({state:'attached'});
 assert.equal(await page.getByRole('spinbutton',{name:'Quantity'}).inputValue(),'3');
 assert.equal(await page.locator('dialog').evaluate(el=>el.open),true);
 assert.match(await page.getByLabel('Source item').textContent(),/dnd-dungeon-masters-guide.equipment/);
 assert.equal(await page.evaluate(()=>window.requests.every(url=>url.startsWith('/api/modules/dnd5e/content?'))),true);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
 await page.waitForFunction(()=>getComputedStyle(document.querySelector('dialog')).opacity==='1');
 await page.screenshot({path:join(out,`${width}.png`)});
 assert.deepEqual(errors,[]);await page.close();
 }
 process.stdout.write('PASS: plain-text failure, modal recovery/draft retention and selected source label; no native requests. '+out+'\n');
}finally{await browser.close();}
