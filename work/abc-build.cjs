const {source,folder}=require('./abc-sources.cjs');
const fs=require('node:fs'),path=require('node:path');
const sources=Object.fromEntries(['A','B','C'].map(id=>[id,source(id)]));
const tpl=fs.readFileSync('work/abc-compare.tpl','utf8');
fs.writeFileSync(path.join(folder,'compare.html'),tpl.replace('__FILMS__',()=>JSON.stringify(sources).replaceAll('<','\\u003c')));
