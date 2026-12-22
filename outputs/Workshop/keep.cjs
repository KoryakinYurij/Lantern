// Сохранить результат слепого задания A или B, не исполняя код из папки модели.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const studio=require('../Lantern/studio.cjs');
const workshop=f=>path.join(__dirname,f);
function keep(task,model,from,...metrics){
  if(!['A','B'].includes(task)||!model?.trim()||!from||metrics.length>4)
    throw Error('node keep.cjs A "модель" "путь к Lantern" [токены_вход токены_выход секунды правки]');
  if(!fs.statSync(from).isDirectory())throw Error('Укажи папку с результатами');
  if(metrics.some(n=>n!=='-'&&!/^\d+$/.test(n)))throw Error('Введи целые числа или дефис для отсутствующих измерений');
  const get=(file,limit)=>{
    const target=path.resolve(from,file);
    if(!fs.existsSync(target))return;
    const s=fs.lstatSync(target);
    if(!s.isFile()||s.size>limit)throw Error('Ожидается обычный файл разумного размера — '+file);
    return fs.readFileSync(target);
  };
  const raw=get('film.json',2000000),out=get('film.html',5000000);
  const ts=new Date().toISOString(),id=task+'-'+ts.replace(/[-:.]/g,'');
  const dir='runs/'+id;
  let result='fail',detail='';
  try{
    if(!raw)throw Error('Нет film.json');
    const doc=JSON.parse(raw.toString().replace(/^\uFEFF/,''));
    if(doc?.audio)throw Error('В A и B нет звуковой дорожки');
    const same=Buffer.from(studio.build(doc));
    if(!out)throw Error('Нет film.html');
    if(!out.equals(same))throw Error('HTML отличается от сборки из переданного JSON на чистом движке');
    result='ok';
  }catch(e){detail=e.message}
  fs.mkdirSync(workshop('runs'),{recursive:true});fs.mkdirSync(workshop(dir));
  const save=(file,data)=>fs.writeFileSync(workshop(dir+'/'+file),data,{flag:'wx'});
  if(raw)save('film.json',raw);
  if(out)save(result==='ok'?'film.html':'film.html.txt',out);
  const values=Array.from({length:4},(_,i)=>metrics[i]==='-'?'':metrics[i]??'');
  const row=[id,ts,model,'0.1',task,...values,result,'',dir,detail];
  const clean=s=>s.replace(/[\u0000-\u001f]/g,' ').replace(/^(\s*[=+@-])/,"'$1");
  fs.appendFileSync(workshop('runs.tsv'),row.map(clean).join('\t')+'\n');
  console.log(dir,result,detail);
}
try{keep(...process.argv.slice(2))}catch(e){console.error(e.message);process.exitCode=1}
