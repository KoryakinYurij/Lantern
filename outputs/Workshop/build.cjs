// Сборка авторских примеров. Каталог поставки остаётся чистым.
const fs=require('node:fs'),path=require('node:path');
const studio=require('../Lantern/studio.cjs');
for(const title of ['sun','night']){
  const input=JSON.parse(fs.readFileSync(path.join(__dirname,title+'.json'),'utf8'));
  const html=studio.build(input);
  fs.writeFileSync(path.join(__dirname,title+'.html'),html);
  console.log(title,html.length);
}
