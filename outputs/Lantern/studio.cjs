#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
const local=name=>path.join(__dirname,name);
const read=name=>fs.readFileSync(local(name),'utf8').replace(/^\uFEFF/,'');
const dict={
  reader:'смотрит вправо, охра, 200×505', traveler:'спиной, красный, 230×505', weaver:'смотрит влево, слоновая кость, 220×505',
  sun:'золотое солнце Ø366', moon:'месяц и звёзды Ø276', crystal:'огранённый камень 150×266',
  key:'ключ кольцом вверх 60×154', flame:'пламя 106×165', phoenix:'феникс 180×274',
  dove:'белый голубь в полёте 168×108', swallow:'вправо 62×74',
  upper:'верхняя рука справа 455×285', lower:'нижняя рука слева 495×294',
  rays:'вспышка с лучами', sparks:'золотая пыль 720×1280', lantern:'подвесной фонарь 200×358',
  compass:'роза ветров Ø248', eye:'небесное око 266×160', star:'звезда Ø160', pine:'сосна 220×390', cloud:'гравюра облака 290×65'
};
const colors=['ochre','red','ivory','indigo','jade','plum'];
const sets=['vellum','altar','night','dawn'];
const actors=['reader','traveler','weaver'];
const luminous=['rays','sun','moon','lantern','crystal','sparks','star','eye'];
const fail=(p,msg)=>{throw Error(p+' — '+msg)};
function obj(o,keys,p){
  if(!o||Array.isArray(o)||typeof o!=='object')fail(p,'ожидается объект JSON');
  for(const k of Object.keys(o))if(!keys.includes(k))fail(p+'.'+k,'неизвестное поле. Доступны '+keys.join(', '));
}
function num(v,lo,hi,p){if(!Number.isFinite(v)||v<lo||v>hi)fail(p,'нужно число от '+lo+' до '+hi)}
function one(v,items,p){if(!items.includes(v))fail(p,'выбери '+items.join(', '))}
function list(v,p,limit){if(!Array.isArray(v)||!v.length||v.length>limit)fail(p,'нужен массив из 1–'+limit+' элементов')}
function track(a,p,end,lo,hi){
  if(a===undefined)return;
  if(!Array.isArray(a))return num(a,lo,hi,p);
  if(a.length<4||a.length%2||a.length>960)fail(p,'задай число или [секунда,значение,секунда,значение,…]');
  for(let i=0;i<a.length;i+=2){
    num(a[i],0,end,p+'['+i+']');if(i&&a[i]<=a[i-2])fail(p,'время должно возрастать');
    num(a[i+1],lo,hi,p+'['+(i+1)+']');
  }
}
function validate(f){
  obj(f,['title','seed','shots','audio','captions'],'film');
  f.seed??=42; f.title??='Lantern';
  if(typeof f.title!=='string'||f.title.length>180)fail('title','строка до 180 символов');
  num(f.seed,0,2147483647,'seed');if(!Number.isInteger(f.seed))fail('seed','нужно целое число');
  list(f.shots,'shots',40);let total=0;
  for(const [j,s] of f.shots.entries()){
    const p='shots['+j+']';
    obj(s,['seconds','set','border','wind','camera','fade','layers'],p);
    num(s.seconds,.25,60,p+'.seconds');total+=s.seconds;
    if(total>180)fail('shots','длина фильма до 180 секунд');
    s.set??='vellum';one(s.set,sets,p+'.set');
    if(s.border!==undefined&&typeof s.border!=='boolean')fail(p+'.border','true или false');
    if(s.border!==undefined&&s.set==='altar')fail(p+'.border','у altar своя рамка, убери поле border');
    if(s.fade!==undefined)num(s.fade,0,j?Math.min(s.seconds,3):0,p+'.fade');
    track(s.wind,p+'.wind',s.seconds,0,1.5);
    if(s.camera!==undefined){
      list(s.camera,p+'.camera',240);
      let prev=-1;
      for(const row of s.camera){
        if(!Array.isArray(row)||row.length!==4)fail(p+'.camera','каждая позиция [секунда,центрX,центрY,зум]');
        num(row[0],0,s.seconds,p+'.camera t');if(row[0]<=prev)fail(p+'.camera','время должно возрастать');prev=row[0];
        num(row[1],0,720,p+'.camera x');num(row[2],0,1280,p+'.camera y');num(row[3],1,12,p+'.camera zoom');
      }
    }
    list(s.layers,p+'.layers',60);
    for(const [i,l] of s.layers.entries()){
      const q=p+'.layers['+i+']';
      const ranges={x:[-2400,3120],y:[-3000,4280],scale:[0,12],turn:[-3600,3600],opacity:[0,1]};
      if(actors.includes(l?.type))ranges.look=[0,1];
      if(luminous.includes(l?.type))ranges.light=[0,1];
      obj(l,['type','mirror','phase',...Object.keys(ranges),...(actors.includes(l?.type)?['robe']:[])],q);
      one(l.type,Object.keys(dict),q+'.type');
      if(l.phase!==undefined)num(l.phase,-60,60,q+'.phase');
      if(l.mirror!==undefined&&typeof l.mirror!=='boolean')fail(q+'.mirror','true или false');
      if(l.robe!==undefined)one(l.robe,colors,q+'.robe');
      for(const [k,[min,max]] of Object.entries(ranges))track(l[k],q+'.'+k,s.seconds,min,max);
    }
  }
  if(f.captions!==undefined){
    list(f.captions,'captions',500);let end=0;
    for(const row of f.captions){
      if(!Array.isArray(row)||row.length!==3||typeof row[2]!=='string'||!row[2].trim()||row[2].length>100)fail('captions','[начало,конец,"текст до 100 символов"]');
      num(row[0],end,total,'captions start');num(row[1],row[0]+.01,total+1e-8,'captions end');end=row[1];
    }
  }
  if(f.audio!==undefined){
    if(typeof f.audio!=='string'||!/^[-\w ]+\.mp3$/i.test(f.audio))fail('audio','нужен MP3 рядом с film.json, например voice.mp3');
    const file=local(f.audio);
    if(!fs.existsSync(file)||!fs.lstatSync(file).isFile()||fs.statSync(file).size>25e6)fail('audio','нужен обычный локальный MP3 до 25 МБ');
  }
  return total;
}
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function build(f){
  validate(f);
  const player=['physics','paint','illustrations','people','landscape','stage','controls','start'].map(n=>read('lib/'+n+'.js')).join('\n');
  const js='const film='+JSON.stringify(f).replaceAll('<','\\u003c')+';\n'+player;
  const audio=f.audio?'src="data:audio/mpeg;base64,'+fs.readFileSync(local(f.audio)).toString('base64')+'"':'';
  return read('lib/shell.html').replace(/@(JS|TITLE|AUDIO)@/g,(_,k)=>({JS:js,TITLE:escape(f.title),AUDIO:audio})[k]);
}
module.exports={build,validate,dict};
if(require.main===module){
  try{
    const cmd=process.argv[2]||'build';
    if(cmd==='catalog'){
      for(const [name,info] of Object.entries(dict))console.log(name.padEnd(10),info,luminous.includes(name)?'· light':'');
      console.log('set',sets.join(' '),'\nrobe',colors.join(' '));process.exit(0);
    }
    one(cmd,['check','build','sheet'],'node studio.cjs');
    const doc=JSON.parse(read('film.json'));
    const duration=validate(doc);
    if(cmd!=='check'){
      const html=build(doc);
      const target=cmd==='sheet'?'sheet.html':'film.html';
      if(fs.existsSync(local(target))&&!fs.lstatSync(local(target)).isFile())fail(target,'необычный путь');
      fs.writeFileSync(local(target),cmd==='sheet'?html.replace('<body>','<body data-sheet>'):html);
      console.log(target);
    }
    console.log('OK · '+doc.shots.length+' сцен · '+Number(duration.toFixed(3))+' с · 9×16');
  }catch(e){console.error(e.code==='ENOENT'?'Создай film.json в каталоге studio.cjs':e.message);process.exitCode=1}
}
