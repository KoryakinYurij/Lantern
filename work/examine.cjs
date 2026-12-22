const path=require('node:path'),fs=require('fs'),{chromium}=require('playwright'),{pathToFileURL}=require('url');
const root='outputs/Workshop/runs/A-20261222T144354356Z';
const sources=['outputs/Original/sun.html','outputs/Workshop/sun.html',root+'/film.html'];
const frameSet=[[0,.60,1.10,1.90,2.50,3.30,4.35,4.86667,4.9,5.40,6.0,7.27,7.9,8.35],[0,.60,1.10,1.90,2.50,3.30,4.35,4.86667,4.9,5.40,6.0,7.27,7.9,8.35],[0,.60,1.10,1.90,2.50,3.30,4.35,5.76667,5.80,6.30,6.9,7.366,7.466,8.35]];
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try {
 const pics=[];
 for(let i=0;i<3;i++){
  const p=await browser.newPage({viewport:{width:432,height:768},offline:true});
  p.on('pageerror',err=>{console.log(err);process.exitCode=2});
  await p.goto(pathToFileURL(path.resolve(sources[i])).href);
  await p.keyboard.press('Space');await p.keyboard.press('r');
  const box=await p.evaluate(ts=>{
    const f=document.getElementById('seek'),src=document.querySelector('#scene');
    const each=(t)=>{f.value=Math.round(t*30);f.dispatchEvent(new Event('input'));
      const c=document.createElement('canvas'),g=c.getContext('2d');c.width=270;c.height=480;g.imageSmoothingQuality='high';g.drawImage(src,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.94)};
    return ts.map(each);
  },frameSet[i]);
  pics.push(box);
  console.log(i,'frames',box.length);
  if(i===2){
    await p.keyboard.press('r');await p.keyboard.press('Space');
    console.log(await p.evaluate(()=>new Promise(resolve=>{const s=document.getElementById('seek'), seen=[]; let now=performance.now(),max=0,steps=0;
      const check=t=>{steps++;const q=+s.value;if(q>max)max=q; else if(q<5&&max>240)return resolve({steps,loop:true,max}); if(t-now>10500)return resolve({steps,loop:false,max});requestAnimationFrame(check)};requestAnimationFrame(check)})));
  }
  await p.close();
 }
 const p=await browser.newPage({offline:true});
 const grids=await p.evaluate(async ({pics,times})=>{
  const result=[];
  for(const [from,to] of [[0,7],[7,14]]){
    const c=document.createElement('canvas'),g=c.getContext('2d');c.width=1400;c.height=3*378;
    g.fillStyle='#17222a';g.fillRect(0,0,c.width,c.height);
    for(let i=0;i<3;i++)for(let j=from;j<to;j++){
      const img=new Image();img.src=pics[i][j];await img.decode();
      const xx=(j-from)*200,yy=i*378;g.drawImage(img,xx,yy,198,352);
      g.fillStyle='#f0e2b9';g.font='15px Arial';g.fillText(['Original','Lantern','Model'][i]+'   '+(Math.round(times[i][j]*30)/30).toFixed(2),xx+8,yy+18+352);
    }
    result.push(c.toDataURL('image/jpeg',.94));
  }return result;
 },{pics,times:frameSet});
 grids.forEach((g,i)=>fs.writeFileSync('work/review'+i+'.jpg',Buffer.from(g.split(',')[1],'base64')));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
