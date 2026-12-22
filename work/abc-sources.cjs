const path=require('node:path'),fs=require('node:fs');
const folder=path.resolve('outputs/Workshop/experiment-01');
const source=id=>{
 let html=fs.readFileSync(path.join(folder,'first',id,'film.html'),'utf8');
 // Proxy only the clock. All drawings remain those of the submitted films.
 const marker=id==='A'?'render(state.t);\n  requestAnimationFrame(tick);':'jump(pos);';
 html=html.replaceAll('\r\n','\n');
 const cut=html.lastIndexOf(marker);if(cut<0)throw Error(id);
 const body=html.slice(0,cut)+(id==='A'?'window.showTime=t=>{frameNo=Math.floor(t*60);render(t)};':'window.showTime=paint;')+'window.showTime(0);})();</script></body></html>';
 return body.replace('<title>','<title>').replace('</style>','canvas{outline:none!important}body{overflow:hidden}</style>');
};
module.exports={source,folder};
