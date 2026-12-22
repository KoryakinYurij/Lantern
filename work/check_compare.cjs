const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('assert/strict'),{pathToFileURL}=require('url');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try {
 const p=await browser.newPage({viewport:{width:1250,height:875},offline:true});const errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('request',req=>{if(/^http/.test(req.url()))errors.push(req.url())});
 await p.goto(pathToFileURL(path.resolve('outputs/Workshop/compare.html')).href);
 await p.waitForFunction(()=>loaded.every(Boolean),{},{timeout:6500});
 await p.screenshot({path:'work/cmp.png',fullPage:true});
 const img=async()=>await p.evaluate(()=>document.querySelector('#ia').contentDocument.querySelector('#scene').toDataURL());
 const start=await img();
 await p.getByText('Склейка',{exact:false}).first().evaluate(()=>document.querySelectorAll('#chapters button')[3].click());
 assert.deepEqual(await p.evaluate(()=>[a,b]),[147,174]);assert.notEqual(start,await img());
 await p.keyboard.press('ArrowLeft');assert.deepEqual(await p.evaluate(()=>[a,b]),[146,173]);
 await p.locator('#restart').click();await p.locator('#play').click();await p.waitForTimeout(600);await p.locator('#play').click();
 assert(await p.evaluate(()=>a===b&&a>3&&!playing));
 await p.locator('#left').selectOption('1');await p.waitForFunction(()=>loaded[0]);
 await p.locator('#chapters button').nth(1).click();assert.notEqual(start,await img());
 await p.setViewportSize({width:390,height:844});await p.screenshot({path:'work/cmp_mobile.png',fullPage:true});
 assert(await p.evaluate(()=>document.body.scrollWidth===390));assert.deepEqual(errors,[]);console.log('PASS');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
