const fs=require('node:fs'),{chromium}=require('playwright'),{source}=require('./abc-sources.cjs');
async function run(){
 const browser=await chromium.launch({channel:'chrome',headless:true});
 const imgs=[];
 try{
 for(const id of ['A','B','C']){
   const p=await browser.newPage({offline:true,viewport:{width:432,height:768}});
   p.on('pageerror',err=>{console.log(err.message);process.exitCode=2});
   await p.setContent(source(id));
   const a=await p.evaluate(()=>{
     const tile=document.createElement('canvas'),out=tile.getContext('2d');out.imageSmoothingQuality='high';
     tile.width=432;tile.height=768;
     return [0,1.65,2.85,3.8,4.7,5.75,6.65,7.90].map(t=>{
       window.showTime(t);
       out.drawImage(document.querySelector('canvas'),0,0,tile.width,tile.height);
       return tile.toDataURL('image/jpeg',.965)
     })
   });
   imgs.push(a);await p.close();
 }
 const p=await browser.newPage({offline:true});
 const img=await p.evaluate(async frames=>{
   const out=[];
   for (const [w,h,cols,rows,keys] of [[189,336,8,3,[0,1,2,3,4,5,6,7]],[432,768,3,1,[2]],[432,768,3,1,[7]]]){
     const tile=document.createElement('canvas'),c=tile.getContext('2d');tile.width=(w+3)*cols;tile.height=(h+3)*rows;c.imageSmoothingQuality='high';c.fillStyle='#182127';c.fillRect(0,0,tile.width,tile.height);
     for(const [i,group] of frames.entries())for(const [n,k]of keys.entries()){
       const image=new Image();image.src=group[k];await image.decode();
       c.drawImage(image,(rows===1?i:n)*(w+3),(rows===1?0:i)*(h+3),w,h)
     }
     out.push(tile.toDataURL('image/jpeg',.96))
   }return out
 },imgs);
 img.forEach((v,i)=>fs.writeFileSync('work/abc'+i+'.jpg',Buffer.from(v.split(',')[1],'base64')));
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e.message.slice(0,250));process.exitCode=1});
