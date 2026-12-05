/** Isolated actual modal + shared editor. No Core/Foundry service or network. */
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync,mkdtempSync} from 'node:fs';
import {join} from 'node:path';
import {coreRoot,moduleRoot,option} from './lib/toolchain.mjs';
const args=process.argv.slice(2),core=coreRoot(args),require=createRequire(join(core,'package.json'));
const {build}=require('esbuild');
const {chromium}=await import(process.env.SD_PLAYWRIGHT_MODULE||'playwright');
const out=mkdtempSync('/tmp/sd-dnd-editor-adoption-');
const bundle=await build({stdin:{resolveDir:core,loader:'tsx',contents:`
import React from 'react';import {createRoot} from 'react-dom/client';
import {MockSDKProvider,createMockSdkComponents} from '@sheet-delver/sdk/testing';
import Editor from ${JSON.stringify(join(core,'src/client/ui/components/RichTextEditor'))};
import Modal from ${JSON.stringify(join(moduleRoot,'src/ui/components/modals/RichTextModal'))};
const root=createRoot(document.getElementById('root'));window.calls=[];window.closeCount=0;
window.show=()=>root.render(<MockSDKProvider components={{...createMockSdkComponents(),RichTextEditor:Editor}}><Modal title="Edit notes" initialContent="<p>Preserved draft</p>" onApply={text=>{window.calls.push(text);return new Promise((resolve,reject)=>{window.done=resolve;window.fail=reject})}} onClose={()=>{window.closeCount++;root.render(null)}}/></MockSDKProvider>);window.show();`},bundle:true,write:false,platform:'browser',format:'iife',jsx:'automatic',tsconfig:join(core,'tsconfig.json'),logLevel:'silent'});
const browser=await chromium.launch({headless:true,executablePath:option(args,'--chromium',process.env.SD_CHROME)});
try{
 for(const width of [390,1280]){
 const page=await browser.newPage({viewport:{width,height:850}}),errors=[];page.on('pageerror',e=>{errors.push(e.message);process.stderr.write(String(e.message))});
 await page.route('**/*',r=>r.abort());await page.setContent('<main class="sdk-module--dnd5e"><div id="root"></div></main>');
 await page.addStyleTag({content:readFileSync(join(moduleRoot,'assets/dnd5e.css'),'utf8')});
 await page.addScriptTag({content:bundle.outputFiles[0].text});
 const save=page.getByRole('button',{name:'Save',exact:true});await save.waitFor({timeout:5000}).catch(async error=>{process.stderr.write(await page.locator('body').innerText());throw error});
 assert.equal(await page.getByRole('button',{name:'Edit text',exact:true}).count(),0);
 await page.locator('.tiptap p').click();await page.keyboard.press('End');await page.keyboard.type(' revised');
 await save.click();await page.getByRole('button',{name:'Saving…'}).waitFor();
 await page.keyboard.press('Escape');assert.equal(await page.evaluate(()=>window.closeCount),0);
 assert.equal(await page.locator('.tiptap').getAttribute('contenteditable'),'false');
 await page.evaluate(()=>window.fail(new Error('Save rejected')));await page.getByRole('alert').first().waitFor();
 assert.match(await page.locator('.tiptap').textContent(),/revised/);assert.equal(await page.evaluate(()=>window.closeCount),0);
 await page.screenshot({path:join(out,`${width}.png`)});
 await save.click();await page.getByRole('button',{name:'Saving…'}).waitFor();await page.evaluate(()=>window.done());await page.getByRole('dialog').waitFor({state:'detached'});
 assert.equal(await page.evaluate(()=>window.calls.length),2);assert.equal(await page.evaluate(()=>window.closeCount),1);
 assert.deepEqual(errors,[]);await page.close();
 }
 process.stdout.write('Direct edit, pending, failure/draft, retry and modal close PASS '+out+'\n');
}finally{await browser.close();}
