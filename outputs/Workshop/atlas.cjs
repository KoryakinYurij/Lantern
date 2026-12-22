// Собирает таблицу отдельных рисунков и четыре кадра авторских примеров.
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {build,dict}=require('../Lantern/studio.cjs');
const file=f=>path.resolve(__dirname,f);
const sprites={
  reader:[1.07,0,268], traveler:[1.07,0,268], weaver:[1.07,0,268], upper:[.94,-87,10], lower:[.94,127,-49],
  dove:[3.02,0,23], swallow:[6,75,0], phoenix:[1.79,-13,-10], pine:[1.36], cloud:[1.96],
  lantern:[1.36], flame:[2.8], crystal:[1.68], key:[3.12], compass:[2.03],
  moon:[1.73], sun:[1.36], eye:[2.13,0,24], star:[2.22], rays:[.58],
  sparks:[.84], vellum:[], altar:[], night:[], dawn:[]
};
const dark=new Set(['moon','cloud','star','sparks','rays','lantern','crystal']);
const write=(name,url)=>fs.writeFileSync(file(name),Buffer.from(url.split(',')[1],'base64'));
async function main(){
  const titles=Object.keys(sprites);
  if(Object.keys(dict).some(k=>!sprites[k]))throw Error('Добавь новый рисунок в sprites');
  const shots=titles.map(type=>{
    if(!dict[type])return {seconds:1,set:type,layers:[{type:'star',opacity:0}]};
    const [scale,dx=0,dy=0]=sprites[type];
    return {seconds:1,border:false,set:dark.has(type)?'night':'vellum',layers:[{type,scale,x:360+dx,y:640+dy,phase:0}]};
  });
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const p=await browser.newPage({offline:true,viewport:{width:720,height:1280}});
    p.on('pageerror',e=>{console.error(e);process.exitCode=1});
    await p.setContent(build({shots}).replace('let running=true','let running=false'));
    const img=await p.evaluate(names=>{
      const c=document.createElement('canvas'),g=c.getContext('2d'),src=document.querySelector('#scene'),s=document.querySelector('#seek');
      c.width=960;c.height=1064;
      g.fillStyle='#18212a';g.fillRect(0,0,c.width,c.height);
      g.fillStyle='#ffdf99';g.font='bold 30px Georgia';g.fillText('Lantern',18,40);
      g.textAlign='right';g.font='16px Georgia';g.fillStyle='#f8eaca';g.fillText('21 рисунок   /   4 фона',939,38);
      for(const [i,name] of names.entries()){
        s.value=i*30+9;s.dispatchEvent(new Event('input'));
        const x=18+187*(i%5),y=61+199*Math.floor(i/5);
        const bg=i>=21;
        if(bg){
          g.fillStyle='#283541';g.fillRect(x,y,176,154);
          g.drawImage(src,x+45,y,86,154);
        }else g.drawImage(src,0,325,720,630,x,y,176,154);
        g.fillStyle=bg?'#ffdf99':'#fbedd1';g.font='17px Consolas, monospace';g.textAlign='center';
        g.fillText((bg?'set · ':'')+name,x+88,y+178);
      }
      return c.toDataURL();
    },titles);
    write('../Lantern/atlas.png',img);
    const stills=[];
    for(const [name,t] of [['sun',1.9],['sun',5.96667],['night',2.4],['night',7.7]]){
      await p.goto(pathToFileURL(file(name+'.html')).href+'#t='+t);
      await p.reload();
      stills.push(await p.evaluate(()=>document.querySelector('#scene').toDataURL()));
    }
    write('preview.png',await p.evaluate(async frames=>{
      const c=document.createElement('canvas'),g=c.getContext('2d');
      c.width=1170;c.height=512;g.fillStyle='#1d1513';g.fillRect(0,0,c.width,c.height);
      g.imageSmoothingQuality='high';
      for(const [i,src] of frames.entries()){
        const pic=new Image();pic.src=src;await pic.decode();g.drawImage(pic,i*294,0,288,512);
      }
      return c.toDataURL();
    },stills));
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
