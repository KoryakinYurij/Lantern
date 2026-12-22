const path=require('node:path'),{chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url');
const {folder}=require('./abc-sources.cjs');
async function run(){
 const browser=await chromium.launch({channel:'chrome',headless:true});
 const issues=[];
 try{
 const p=await browser.newPage({offline:true,viewport:{width:1280,height:900}});
 p.on('pageerror',err=>issues.push(err.message));
 p.on('request',req=>{if(/^https?:/.test(req.url()))issues.push(req.url())});
 await p.goto(pathToFileURL(path.join(folder,'compare.html')).href);
 await p.waitForFunction(()=>ready===3&&time>.12,undefined,{timeout:8000});
 await p.locator('#steps button').nth(2).click();await p.locator('#reveal').click();
 assert.deepEqual(await p.evaluate(()=>[time,showing,playing]),[2.85,true,false]);
 const shot=()=>p.evaluate(()=>Object.values(elements).map(e=>{const c=e.box.contentDocument.querySelector('canvas'),s=document.createElement('canvas');s.width=90;s.height=160;s.getContext('2d').drawImage(c,0,0,90,160);return s.toDataURL()}));
 const f=await shot();
 await p.screenshot({path:'work/abc-desktop.png',fullPage:true});
 await p.locator('#steps button').last().click();
 assert((await shot()).every((v,i)=>v!==f[i]));
 await p.locator('#steps button').nth(2).click();assert((await shot()).every((v,i)=>v===f[i]));
 await p.locator('.labels button').first().click();assert.equal(await p.locator('article:visible').count(),1);
 await p.locator('#all').click();assert.equal(await p.locator('article:visible').count(),3);
 await p.locator('#shuffle').click();await p.waitForFunction(()=>ready===3&&!showing&&time>.2,undefined,{timeout:8000});
 await p.setViewportSize({width:390,height:844});await p.locator('#steps button').last().click();
 await p.screenshot({path:'work/abc-mobile.png',fullPage:true});
 assert(await p.evaluate(()=>document.body.scrollWidth<=390));assert.deepEqual(issues,[]);console.log('PASS viewer');
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e.message.slice(0,200),e.stack.split('\n').slice(-2));process.exitCode=1});
