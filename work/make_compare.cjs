const fs=require('node:fs');
const files=['outputs/Original/sun.html','outputs/Workshop/sun.html','outputs/Workshop/runs/A-20261222T144354356Z/film.html'];
const src=files.map(f=>fs.readFileSync(f,'utf8').replace(/src="data:audio[^"]+"/g,'').replace('let running=true','let running=false').replace(/requestAnimationFrame\(tick\);\s*\}\)\(\);/,'window.drawFrame=render;})();').replace('</style>','nav{display:none!important}</style>'));
if(!src.every(t=>t.includes('window.drawFrame=render;')))throw Error('Missing hook');
const content=fs.readFileSync('work/compare.tpl','utf8').replace('__SOURCES__',()=>JSON.stringify(src).replaceAll('<','\\u003c'));
fs.writeFileSync('outputs/Workshop/compare.html',content);
