const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process'),{pathToFileURL}=require('node:url');
const root=path.resolve('experiments/01');
const scratch=fs.mkdtempSync(path.join(__dirname,'unpack-probe-'));
const demo=`function draw(t,L){
 L.rect(0,0,L.W,L.H,L.material('#bfd9ec',.25));
 const delta=L.spring(t-1);
 L.camera(360,640,1,()=>{
   L.group({x:360,y:410,turn:25*delta},()=>{
     L.path('M-100 -50 L80 -40 L0 120Z',L.material(L.linear(0,0,45,95,'#7164ce','#433a83'),.5,'brush'),'#233',3);
     L.point('root',0,120);
     L.group({y:120,turn:-40*delta},()=>{
       L.point('child');
       L.shadow(3,5,8,'#3338',()=>L.oval(0,10,40,18,'#ffb25d'));
     })
   })
 });
 if(L.gap('root','child')>0.0001)throw Error('anchor drift');
 L.clip('M10 600H700V940H10Z',()=>{
  L.repeat('unit',9,(i,r)=>{L.oval(90+i*74,710+60*L.noise('unit'+i,t)+r()*80,16,10,'#166370')})
 });
 L.line(9,1100,600,L.key(t,[0,1000,1.4,1100,5,850]),'#902233',8)
}`;
async function main(){
 const files=[];
 for(const id of ['B','C']){
   const dir=path.join(scratch,id);
   fs.mkdirSync(dir);
   for(const name of ['API.md','build.cjs','player.html','lantern.js']){
     fs.copyFileSync(path.join(root,id,name),path.join(dir,name));
   }
   const api=fs.readFileSync(path.join(dir,'API.md'),'utf8');
   const minimal=api.split('```js')[1].split('```')[0];
   for(const [name,src] of [['minimal',minimal],['demo',demo]]){
     fs.writeFileSync(path.join(dir,'scene.js'),src);
     execFileSync(process.execPath,['build.cjs'],{cwd:dir});
     const out=path.join(dir,name+'.html');
     fs.copyFileSync(path.join(dir,'film.html'),out);
     files.push(out);
   }
 }
 assert.equal(fs.readFileSync(files[1],'utf8'),fs.readFileSync(files[3],'utf8'));
 console.log('Both CLI builds match');
 const browser=await chromium.launch({channel:'chrome',headless:true});
 const errors=[];
 try{
  const page=await browser.newPage({offline:true,viewport:{width:432,height:768}});
  page.on('pageerror',err=>errors.push(err.message));
  page.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url())});
  const snap=()=>page.evaluate(()=>document.querySelector('#screen').toDataURL());
  await page.goto(pathToFileURL(files[0]).href+'#t=0');
  assert(await page.evaluate(()=>document.querySelector('#screen').getContext('2d').getImageData(360,640,1,1).data[0]===36));
  const html=pathToFileURL(files[1]).href;
  await page.goto(html+'#t=1.5');
  const first=await snap();
  await page.keyboard.press('ArrowRight');assert.notEqual(first,await snap());
  await page.keyboard.press('ArrowLeft');assert.equal(first,await snap());
  await page.keyboard.press('s');assert.equal(await page.locator('#grid button').count(),8);
  await page.keyboard.press('Escape');assert.equal(first,await snap());
  await page.keyboard.press('Space');await page.waitForTimeout(300);await page.keyboard.press('Space');assert.notEqual(first,await snap());
  await page.goto(pathToFileURL(files[3]).href+'#t=1.5');assert.equal(first,await snap());
  const htmlVariant=fs.readFileSync(files[3],'utf8').replace("L.repeat('unit'","L.repeat('hidden',3,(i,r)=>r()); L.repeat('unit'");
  const v=path.join(scratch,'v.html');fs.writeFileSync(v,htmlVariant);
  await page.goto(pathToFileURL(v).href+'#t=1.5');assert.equal(first,await snap());
  await page.setViewportSize({width:390,height:844});const box=await page.locator('canvas').first().boundingBox();assert(Math.abs(box.width/box.height-9/16)<.001);
  assert.deepEqual(errors,[]);
  console.log('PASS offline, API, anchors, spring, texture, masks, rerender, order independence, sheet, pause, 9:16');
 }finally{await browser.close()}
}
main().catch(e=>{console.error(String(e.message).slice(0,240),e.stack.split('\n').filter(l=>l.includes(' at ')).slice(0,3));process.exitCode=1});
