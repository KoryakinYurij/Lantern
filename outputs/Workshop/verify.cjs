// Проверка владельца на реальных HTML. Для браузерной части нужен Playwright и установленный Chrome.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {build,validate,dict}=require('../Lantern/studio.cjs');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const pageURL=name=>pathToFileURL(path.resolve(__dirname,name+'.html')).href;
const testDoc=()=>JSON.parse(read('night.json'));
const faults=[],observations=[];
const test=(what,ok)=>{observations.push((ok?'PASS ':'FAIL ')+what);if(!ok)faults.push(what)};
async function main(){
  test('Исходник совпадает с копией',read('../Original/sun.html')===read('../sun.html'));
  for(const name of ['night','sun']){
    test(name+' — свежая сборка',build(JSON.parse(read(name+'.json')))===read(name+'.html'));
  }
  for(const [name,mutate] of [
    ['неизвестный тип',s=>s.layers[0].type='moonn'],
    ['чужое поле',s=>s.layers[0].foo=3],
    ['часы в обратном порядке',s=>s.wind=[1,1,0,0]],
    ['камера без масштаба',s=>s.camera=[[0,1,1]]],
    ['ошибка в цвете',s=>s.layers.find(l=>l.robe).robe='rouge']]){
    const f=testDoc();mutate(f.shots[0]);assert.throws(()=>validate(f),/shots\[0\]/);test('Валидация — '+name,true);
  }
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const open=async (name,t)=>{
      const p=await browser.newPage({viewport:{width:450,height:800},offline:true});
      p.on('pageerror',e=>faults.push(String(e)));
      p.on('request',req=>{if(/^https?:/.test(req.url()))faults.push(req.url())});
      if(name)await p.goto(pageURL(name)+'#t='+t);
      return p;
    };
    const seek=(p,frame)=>p.evaluate(f=>{
      const s=document.getElementById('seek');
      s.value=f;s.dispatchEvent(new Event('input'));
    },frame);
    const pixels=p=>p.evaluate(()=>document.querySelector('canvas').toDataURL());
    for(const [name,frame] of [['sun',67],['sun',147],['night',125],['night',165],['night',231]]){
      const p=await open(name,frame/30);
      const direct=await pixels(p);
      await seek(p,0);const first=await pixels(p);
      await seek(p,frame);const after=await pixels(p);
      test(name+' · '+frame+' — перемотка',direct===after&&direct!==first);
      await p.close();
    }
    const p=await open('night',0);
    const files=[['night',72],['night',163],['night',231],['sun',57],['sun',144],['sun',179]];
    for(const [name,frame] of files){
      if(!p.url().startsWith(pageURL(name)))await p.goto(pageURL(name)+'#t=0');
      await seek(p,frame);
      if(process.env.LANTERN_STILLS)fs.writeFileSync(path.join(process.env.LANTERN_STILLS,name+frame+'.png'),Buffer.from((await pixels(p)).split(',')[1],'base64'));
    }
    test('Рассвет после ночной сцены совпадает с прямым открытием',await (async()=>{
      await p.goto(pageURL('night')+'#t=0');await seek(p,231);const a=await pixels(p);await p.goto(pageURL('sun'));await p.goto(pageURL('night')+'#t=7.7');return a===await pixels(p);
    })());
    await p.keyboard.press('s');test('Восемь кадров в раскадровке',await p.locator('#proof button').count()===8);
    await p.locator('#proof button').nth(3).click();
    test('Из раскадровки можно вернуться к сцене',await p.locator('#proof').count()===0);
    await p.keyboard.press('r');await p.keyboard.press('Space');await p.waitForTimeout(500);
    test('Воспроизведение',+await p.locator('#seek').inputValue()>0);
    await p.keyboard.press('Space');const stop=await pixels(p);await p.waitForTimeout(80);test('Пауза',stop===await pixels(p));
    const all=await open();
    const doc={shots:[{seconds:1,layers:[{type:'star',opacity:0}]},...Object.keys(dict).map(type=>({seconds:1,layers:[{type}]}))]};
    const h=build(doc).replace('<body>','<body data-sheet>');
    await all.setContent(h);
    const marks=await all.locator('#proof canvas').evaluateAll(canvases=>{
      const empty=canvases[0].toDataURL();
      return canvases.filter((c,i)=>i%4===0&&c.toDataURL()!==empty).length;
    });
    test('Рисунки видны на фоне — '+marks+' из '+Object.keys(dict).length,marks===Object.keys(dict).length);
    const sub=await open();
    const subDoc={captions:[[0,1.8,'Сигнал|<звезда>']],shots:[{seconds:2,layers:[{type:'compass'}]}]};
    await sub.setContent(build(subDoc));
    await sub.keyboard.press('Space');await seek(sub,15);const annotated=await pixels(sub);
    await sub.keyboard.press('c');const untouched=await pixels(sub);
    await sub.keyboard.press('c');test('Титры снимаются и восстанавливаются',annotated!==untouched&&annotated===await pixels(sub));
    await sub.close();
    const exact=await open('sun',4.9);
    await seek(exact,146);const beforeCut=await pixels(exact);
    await seek(exact,147);const onCut=await pixels(exact);
    const isolated=await open();
    const film=JSON.parse(read('sun.json'));film.shots=film.shots.slice(1);
    await isolated.goto('about:blank#t=0');
    await isolated.setContent(build(film));
    const solo=await pixels(isolated);
    if(process.env.LANTERN_STILLS)for(const [id,png] of Object.entries({beforeCut,onCut,solo})){
      fs.writeFileSync(path.join(process.env.LANTERN_STILLS,id+'.png'),Buffer.from(png.split(',')[1],'base64'));
    }
    test('Склейка на 4,90 с совпадает с началом второго плана',beforeCut!==onCut&&onCut===solo);
    await isolated.close();
    await exact.close();
    const phone=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,offline:true});
    phone.on('pageerror',e=>faults.push(String(e)));
    phone.on('request',req=>{if(/^https?:/.test(req.url()))faults.push(req.url())});
    await phone.goto(pageURL('night'));
    await phone.locator('#scene').tap();const box=await phone.locator('#scene').boundingBox();
    test('Телефон, 9:16 и касание',Math.abs(box.width/box.height-9/16)<.001&&(await phone.locator('#play').getAttribute('aria-label'))==='Воспроизвести');
    await phone.close();
  }finally{await browser.close()}
  test('Без ошибок JS и сетевых запросов',faults.filter(t=>!observations.includes('FAIL '+t)).length===0);
  const report=observations.join('\n')+'\n'+(faults.length?'Проблемы: '+faults.join(', '):'Все проверки пройдены')+'\n';
  fs.writeFileSync(path.join(__dirname,'verification.txt'),report);
  console.log(report);if(faults.length)process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1});
