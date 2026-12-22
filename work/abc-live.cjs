const path=require('node:path'),fs=require('node:fs'),{chromium}=require('playwright'),{pathToFileURL}=require('url');
const folder=path.resolve('outputs/Workshop/experiment-01');
async function run(){
 const browser=await chromium.launch({channel:'chrome',headless:true});
 const results={};
 try{
 for(const id of ['A','B','C']){
   const errors=[],net=[];
   const p=await browser.newPage({offline:true,viewport:{width:390,height:844},deviceScaleFactor:1});
   p.on('pageerror',err=>errors.push(err.message));
   p.on('request',req=>{if(/^https?:/.test(req.url()))net.push(req.url())});
   await p.goto(pathToFileURL(path.join(folder,'first',id,'film.html')).href);
   const report=await p.evaluate(async()=>{
    const src=document.querySelector('canvas'),box=src.getBoundingClientRect();
    const tile=document.createElement('canvas');tile.width=90;tile.height=160;
    const c=tile.getContext('2d',{willReadFrequently:true});
    const frame=()=>{c.drawImage(src,0,0,tile.width,tile.height);return c.getImageData(0,0,tile.width,tile.height).data};
    const diff=(a,b)=>{let r=0;for(let i=0;i<a.length;i+=4)for(let k=0;k<3;k++)r+=Math.abs(a[i+k]-b[i+k]);return +(r/(90*160*3)).toFixed(3)};
    const delay=ms=>new Promise(r=>setTimeout(r,ms));
    const key=code=>window.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true,cancelable:true}));
    const press=code=>document.body.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true,cancelable:true}));
    const initial=frame();
    const seen=[];
    let next=0,previous=0,gaps=[];
    await new Promise(resolve=>{
      const zero=performance.now();
      function tick(now){
        const t=(now-zero)/1000;
        if(previous)gaps.push(now-previous);
        previous=now;
        if(t>=next){seen.push([+t.toFixed(3),diff(initial,frame())]);next+=.15}
        if(t<8.50)requestAnimationFrame(tick);else resolve()
      }
      requestAnimationFrame(tick)
    });
    const peak=Math.max(...seen.map(d=>d[1]));
    const change=seen.find(([t,d])=>t>7.72&&d<peak*.18);
    await delay(1650);
    press('Space');await delay(100);
    const paused=frame(),exact=src.toDataURL();await delay(400);
    const pauseDifference=diff(paused,frame()),still=exact===src.toDataURL();
    press('Space');await delay(650);const resume=diff(paused,frame());
    press('KeyR');await delay(160);const restart=diff(initial,frame());
    return {size:[src.width,src.height],ratio:+(box.width/box.height).toFixed(5),text:document.body.innerText.trim(),peak,firstReturn:change,pausedExact:still,pauseDifference,resume,restart,medianInterval:Math.round(gaps.sort((a,b)=>a-b)[Math.floor(gaps.length/2)]),samples:seen};
   });
   results[id]={...report,errors,net};const {samples,...rest}=results[id];console.log(id,rest);
   fs.writeFileSync(path.resolve('work/abc-live.json'),JSON.stringify(results,null,2));
   await p.close()
 }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e.message.slice(0,300));process.exitCode=1});
