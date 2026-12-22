const path=require('node:path'),fs=require('node:fs'),{chromium}=require('playwright');
const {build}=require('../outputs/Lantern/studio.cjs');
const file=JSON.parse(fs.readFileSync('outputs/Workshop/runs/A-20261222T144354356Z/film.json','utf8'));
async function main(){
 const b=await chromium.launch({channel:'chrome',headless:true});
 try {
 const p=await b.newPage({offline:true,viewport:{width:432,height:768}});
 const arr=[];
 for(const test of ['original','same','after','before']){
   const doc=structuredClone(file),layers=doc.shots[0].layers;
   const index=layers.findIndex(l=>l.type==='reader');
   if(['before','after'].includes(test))layers.splice(test==='before'?index:layers.length,0,{type:'star',opacity:0});
   let html=build(doc).replace('let running=true','let running=false');
   await p.setContent(html);
   const v=await p.evaluate(()=>{
     const c=document.querySelector('#scene'),s=document.querySelector('#seek');
     return [30,75,99].map(k=>{
       s.value=k;s.dispatchEvent(new Event('input'));
       return c.toDataURL();
     });
   });arr.push(v);
 }
 const result=await p.evaluate(async arr=>{
   const c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true});c.width=720;c.height=1280;
   async function read(src){const img=new Image();img.src=src;await img.decode();g.drawImage(img,0,0);return g.getImageData(0,0,c.width,c.height).data}
   let stats=[];
   for(let j=0;j<3;j++){
     const a=await read(arr[0][j]),test=[];
     for(let i=1;i<4;i++){const b=await read(arr[i][j]);let n=0,x=720,y=1280,w=-1,h=-1;for(let k=0;k<a.length;k+=4){
       if(a[k]!==b[k]||a[k+1]!==b[k+1]||a[k+2]!==b[k+2]){
        n++;const col=(k/4)%720,row=Math.floor(k/2880);x=Math.min(x,col);w=Math.max(w,col);y=Math.min(y,row);h=Math.max(h,row)
       }
     }test.push({n,box:n?[x,y,w,h]:null})}
     stats.push(test)
   }return stats
 },arr);console.log(JSON.stringify(result));
 }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
