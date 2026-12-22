'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const here=f=>path.join(__dirname,f);
const read=f=>fs.readFileSync(here(f),'utf8').replace(/^\uFEFF/,'');
function compile(source){
  if(/<\/script\b/i.test(source))throw Error('Remove the closing script tag from scene.js');
  const creator='function createFilm(L){\n"use strict";\n'+source+'\nreturn draw;\n}';
  new vm.Script(creator,{filename:'scene.js'});
  if(!/\bdraw\b/.test(source))throw Error('Define function draw(t,L) in scene.js');
  return read('player.html').replace('/*ENGINE*/',()=>read('lantern.js')).replace('/*AUTHOR*/',()=>creator)
}
module.exports={compile};
if(require.main===module){
  try{
    const html=compile(read('scene.js'));
    const out=here('film.html');
    if(fs.existsSync(out)&&!fs.lstatSync(out).isFile())throw Error('Unexpected output type');
    fs.writeFileSync(out,html);
    console.log('film.html · 720×1280 · 8 s · JS syntax checked. Open in a browser to verify playback.');
  }catch(e){console.error(e.code==='ENOENT'?'Missing file: '+path.basename(e.path):e.stack);process.exitCode=1}
}
