const {chromium}=require('playwright');
const {pathToFileURL}=require('url');
const path=require('path'),assert=require('node:assert/strict');
const url=pathToFileURL(path.resolve('outputs/sun.html')).href;
const errors=[];
const requests=[];
const monitor = page=>{
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',req=>{if(/^https?:/.test(req.url())) requests.push(req.url())});
};
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true});
try {
  const page=await browser.newPage({viewport:{width:1280,height:960},offline:true});
  monitor(page);await page.goto(url);
  const position=async()=>+await page.locator('#seek').inputValue();
  const press=async k=>page.keyboard.press(k);
  await page.waitForTimeout(330);
  assert(await position()>2);
  await press('Space');await press('r');
  assert.equal(await position(),0);
  await press('ArrowRight');assert.equal(await position(),1);
  await press('ArrowLeft');assert.equal(await position(),0);
  await press('c');assert.equal(await page.locator('#sub').getAttribute('aria-pressed'),'true');
  await press('m');await press('Space');await page.waitForTimeout(730);
  let audio=await page.locator('audio').evaluate(a=>({time:a.currentTime,len:a.duration,playing:!a.paused}));
  console.log('Audio',audio,'frame',await position());
  assert(audio.time>.1&&audio.playing);
  assert(Math.abs(audio.len-254/30)<.12);
  await press('Space');
  const stop=await position();
  await page.waitForTimeout(250);assert.equal(stop,await position());
  await page.locator('#sub').click();await page.locator('#sound').click();
  assert.equal(await page.locator('#sub').getAttribute('aria-pressed'),'false');
  assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'false');
  await press('r');await page.mouse.move(10,12);await press('Space');
  console.log('Full cycle',await page.evaluate(()=>new Promise(resolve=>{
    let time=performance.now(),pre=time,n=0,skip=0,peak=0,last=0,ended=false,entered=false;
    const seek=document.getElementById('seek');
    function record(t){
      n++;const delta=t-pre;pre=t;peak=Math.max(peak,delta);if(delta>60)skip++;
      const fr=+seek.value;if(fr>146)entered=true;if(fr<6&&last>244)ended=true;last=fr;
      if(t-time>8750)resolve({n,skip,peak,entered,ended,fr});else requestAnimationFrame(record);
    }requestAnimationFrame(record)
  })));
  await page.screenshot({path:'work/desktop.png'});
  const mobile=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,offline:true});
  monitor(mobile);await mobile.goto(url);
  await mobile.waitForTimeout(700);
  await mobile.locator('#scene').tap();
  const box=await mobile.locator('#scene').boundingBox();
  console.log('mobile',box);assert(Math.abs(box.width/box.height-9/16)<.001);
  assert.equal(await mobile.locator('#play').getAttribute('aria-label'),'Воспроизвести');
  await mobile.locator('#sub').tap();
  const seek=await mobile.locator('#seek').boundingBox();
  await mobile.touchscreen.tap(seek.x+seek.width*.746,seek.y+seek.height*.5);
  assert(+await mobile.locator('#seek').inputValue()>148);
  await mobile.screenshot({path:'work/mobile.png',scale:'css'});
  await mobile.locator('#play').tap();
  assert.equal(await mobile.locator('#play').getAttribute('aria-label'),'Пауза');
  await mobile.setViewportSize({width:844,height:390});
  console.log('landscape',await mobile.locator('#scene').boundingBox());
  console.log('Requests',requests,'errors',errors);
  assert(!errors.length && !requests.length);
}finally{await browser.close()}
})().catch(err=>{ console.error(err);process.exitCode=1;});
