#!/usr/bin/env node
'use strict';
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'../..');
if(process.argv.length!==3) throw Error('Usage: node examples/wind/make-variants.cjs <new-output-folder>');
const output=path.resolve(process.argv[2]);
const scene=path.join(__dirname,'scene.js');
const source=fs.readFileSync(scene,'utf8');
const control='const BOAT_SCALE = 1;';
if(source.split(control).length!==2) throw Error('Expected exactly one 100% boat scale control.');
fs.mkdirSync(output,{recursive:false});
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'wind-variants-'));
try {
  const edited=path.join(temp,'wind-125.js');
  fs.writeFileSync(edited,source.replace(control,'const BOAT_SCALE = 1.25;'));
  for(const [input,name] of [[scene,'wind-100.html'],[edited,'wind-125.html']]) {
    const run=spawnSync(process.execPath,[root+'/kit/build.cjs',input,path.join(output,name)],{stdio:'inherit'});
    if(run.error) throw run.error;
    if(run.status!==0) throw Error('Build failed: '+name);
  }
} finally {fs.rmSync(temp,{recursive:true,force:true});}
