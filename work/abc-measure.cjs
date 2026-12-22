const path=require('node:path'),fs=require('node:fs'),{chromium}=require('playwright'),assert=require('node:assert/strict');
const {source,folder}=require('./abc-sources.cjs');
const marks={
 A:{needle:'drawBoatShape(c, droop, flutterA, flutterT);',ctx:'c',points:[[-136,-56],[136,-56],[70,0]],edge:[[884,1160],[1116,2080]]},
 B:{needle:'// корпус\n    L.path(HULL,',ctx:'L.ctx',points:[[-70,-38],[70,-38],[18,0]],edge:[[578,884],[614,942]]},
 C:{needle:'const hullD =',ctx:'L.ctx',points:[[-90,-42],[90,-42],[22,6]],edge:[[610,940],[727.2,1930]]}
};
async function run(){
 const browser=await chromium.launch({channel:'chrome',headless:true});
 const results={};
 try{
 for(const [id,m] of Object.entries(marks)){
  const src=source(id);assert.equal(src.split(m.needle).length,2);
  const marker='window.boatMatrix='+m.ctx+'.getTransform();\n    ';
  const camera=id==='A'?'ctx.drawImage(bgCanvas, BG_X0, BG_Y0);':id==='B'?'drawWall(t);':'drawRoom(t, L);';
  assert.equal(src.split(camera).length,2);
  const html=src.replace(m.needle,marker+m.needle).replace(camera,'window.cameraMatrix='+(id==='A'?'ctx':'L.ctx')+'.getTransform();'+camera);
  const p=await browser.newPage({offline:true,viewport:{width:432,height:768}});
  await p.setContent(html);
  results[id]=await p.evaluate(({points,edge})=>{
    const data=[];
    for(const t of [0,2.85,4.7,5.75,6.65,7.90]){
      window.showTime(t);
      const project=(m,[x,y])=>m.transformPoint({x,y});
      const [l,r,base]=points.map(v=>project(window.boatMatrix,v));
      const [a,b]=edge.map(v=>project(window.cameraMatrix,v));
      const edgeX=a.x+(b.x-a.x)*(base.y-a.y)/(b.y-a.y);
      const width=document.querySelector('canvas').width;
      const round=n=>+n.toFixed(2);
      data.push({t,widthPct:round((r.x-l.x)/width*100),rightBaseGapAt720:round((edgeX-base.x)*720/width),edgeAt720:round(edgeX*720/width)});
    }
    return data
  },m);
  console.log(id,results[id].at(-1));await p.close();
 }
 fs.writeFileSync(path.join(folder,'first','geometry.json'),JSON.stringify(results,null,2)+'\n');
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e.message.slice(0,200),e.stack.split('\n').slice(-2));process.exitCode=1});
