#!/usr/bin/env node
'use strict';
const fs=require('node:fs');
const path=require('node:path');
if(process.argv.length!==3) throw Error('Usage: node examples/wind/make-negative.cjs <new-source.js>');
const src=fs.readFileSync(path.join(__dirname,'scene.js'),'utf8');
const draw="L.path(hullD,L.material('#f4ecd8',0.38,'paper'));";
if(src.split(draw).length!==2) throw Error('Expected exactly one actual hull fill to mutate');
const negative=src.replace('const BOAT_SCALE = 1;','const BOAT_SCALE = 1.25;')
  .replace(draw,'L.group({y:4},()=>'+draw.slice(0,-1)+');');
fs.writeFileSync(process.argv[2],negative,{flag:'wx'});
