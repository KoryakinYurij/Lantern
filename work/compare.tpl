<!doctype html>
<html lang="ru"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Трое под солнцем · Сравнение постановок</title>
<style>
*{box-sizing:border-box}body{margin:0;color:#f8ecd5;background:#151716;font:15px/1.46 system-ui,Arial,sans-serif}
main{width:min(1210px,96%);margin:auto;padding:20px 10px 24px}header,.bar,.titles,.top{display:flex;justify-content:space-between;align-items:center;gap:12px}
header{margin-bottom:20px;border-bottom:1px solid #45453a;padding-bottom:15px;flex-wrap:wrap}
h1,h2{font:normal clamp(27px,3vw,39px)/1.08 Georgia,serif;margin:5px 0}
h2{font-size:26px;margin:12px 0}small,.kicker{font-size:11px;letter-spacing:1.75px;color:#d4ad75;font-weight:600;text-transform:uppercase}
.top{align-items:flex-start;gap:clamp(16px,3vw,42px)}
#viewer{min-width:0;width:min(70%,max(464px,calc((100dvh - 262px)*1.125 + 13px)));margin:auto}
#pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px}
.titles{margin-bottom:9px;gap:4px}output{color:#e6c793;font:14px/1.5 Consolas,monospace;font-variant-numeric:tabular-nums}
iframe{width:100%;aspect-ratio:9/16;display:block;border:0;pointer-events:none;background:#242724;outline:1px solid #4d493e}
button,select{cursor:pointer;color:inherit;font:inherit;border:1px solid #58564d;background:#232523;padding:7px 12px;border-radius:6px;min-height:39px}
select{font-size:14px}button:hover,select:hover{border-color:#e4b575}button:focus-visible,select:focus-visible{outline:2px solid #f7c486}
.bar{margin:12px 0 0;gap:7px}.bar button{font-weight:550;min-width:38px;font-size:15px;padding:5px 9px}
#play{background:#ecc38b;color:#1b1916;border-color:transparent;min-width:81px}
input{accent-color:#edc894;flex:1;min-width:40px;width:50px;cursor:pointer}
aside{flex:1;min-width:255px;max-width:415px;padding-top:1px}#chapters{margin:12px 0 18px;display:grid;gap:4px}
#chapters button{font-size:14px;display:flex;justify-content:space-between;text-align:left;align-items:center;background:transparent;border:0;border-bottom:1px solid #3c403b;border-radius:0;padding:8px 5px}
#chapters button:hover,#chapters button.on{color:#f7d8a6;background:#302d24}
#chapters span{font:13px Consolas,monospace;color:#c0bbab;white-space:nowrap}p{margin:8px 0 16px;color:#dddacf}
#small{font-size:13px;color:#b5b3aa}#text{max-width:43ch}#time{display:flex;justify-content:space-between;font-size:12px;color:#c3b9a2;margin-top:8px}
@media(min-width:881px){.top{justify-content:center}#viewer{margin:0}aside{max-width:360px}}
@media(max-width:880px){.top{display:block}main{max-width:710px}#viewer,aside{width:100%;max-width:none}aside{padding-top:23px}#text{max-width:none}header{margin-bottom:13px;padding-bottom:12px}#chapters{grid-template-columns:1fr 1fr;gap:6px 12px}}
@media(max-width:535px){main{width:100%;padding:12px}#pair{gap:7px}.titles{flex-direction:column;align-items:flex-start;font-size:13px}.bar{gap:4px}#time{font-size:11px}.bar button{min-width:32px;padding:4px 5px}#play{min-width:66px}select{font-size:13px}#chapters button{display:block;font-size:13px}#chapters span{display:block;font-size:12px;margin-top:3px}}
</style></head>
<body><main>
<header><div><div class="kicker">Lantern &nbsp; / &nbsp; Опыт 01</div><h1>Трое под солнцем</h1></div>
<label>Слева &nbsp;<select id="left"><option value="0">Первая ручная версия</option><option value="1">Авторская версия на Lantern</option></select></label></header>
<div class="top">
<section id="viewer" aria-label="Два ролика"><div id="pair">
<div><div class="titles"><b id="aName">Ручная версия</b><output id="a"></output></div><iframe tabindex="-1" title="Авторская постановка" id="ia"></iframe></div>
<div><div class="titles"><b>Модель</b><output id="b"></output></div><iframe tabindex="-1" title="Работа модели" id="ib"></iframe></div>
</div>
<div class="bar"><button id="restart" title="С начала" aria-label="С начала">↺</button><button id="play">Пуск</button>
<input type="range" min="0" max="255" step="1" value="75" id="seek" aria-label="Общее время"><button id="previous" title="На кадр назад" aria-label="На кадр назад">‹</button><button id="next" title="На кадр вперёд" aria-label="На кадр вперёд">›</button>
<select id="speed" aria-label="Скорость"><option value="1">1×</option><option value="0.5">½×</option><option value="0.25">¼×</option></select>
</div>
<div id="time"><span>Пробел — пуск и пауза</span><span>Стрелки — шаг 1/30 с</span></div>
</section>
<aside><div class="kicker">Сравнение по событиям</div>
<div id="chapters"></div><small id="state"></small><h2 id="heading"></h2><p id="text"></p>
<p id="small">Метки показывают события в каждом ролике. При разных таймкодах пуск продолжит оба с выбранной точки. Ползунок возвращает общее время. Обе дорожки без звука.</p>
</aside></div>
</main><script>
const data=__SOURCES__;
const $=id=>document.getElementById(id);
const marks=[
['Начало',0,0,'У модели уже видны три символа вокруг солнца. В авторской версии они появляются постепенно. На тёмном фоне хорошо читается золотой свет.'],
['Полёт',75,75,'В авторской версии пара голубей уже ушла за край. В работе модели стая проходит рядом с лицами и пересекается с фениксом. Направление движения понятно, но силуэты местами сливаются.'],
['Перед склейкой',146,173,'У модели светлый диск почти выбеливает кадр. В авторской версии до последнего момента видны охристая середина и кольца.'],
['Склейка',147,174,'Модель даёт на разгон ещё 0,9 секунды. В следующем кадре кристалл уже между ладонями. В авторской версии он входит в кадр сверху.'],
['Через полсекунды',162,189,'В авторской постановке кисти сходятся, верхняя поворачивается. У модели камень растёт, а кисти двигаются мало. Обратите внимание на границу камня у верхней ладони.'],
['Вспышка',238,224,'У модели после появления лучей остаётся больше времени на возвращение граней камня. В авторском ролике заметны детали фона, за которыми можно проследить сквозь лучи.'],
['Финал',251,251,'Однотонная бумага у модели помогает снова увидеть грани. Нижнюю часть кристалла перекрывают пальцы. В авторской версии между предметом и ладонями заметнее просвет.']
];
const t=f=>(f/30).toFixed(2).replace('.',',');
let a=75,b=75,active=1,playing=false,base=0,from=[75,75],handle,loaded=[false,false],prev=[-1,-1];
function refresh(){
  [a,b].forEach((frame,i)=>{
    const side=i?'b':'a';
    if(loaded[i]&&prev[i]!==frame){
      $('i'+side).contentWindow.drawFrame(frame/30);prev[i]=frame;
    }
    $(side).textContent=t(frame)+' с';
  });
  $('seek').value=b;
  $('state').textContent=a===b?'Общее время':'Свои таймкоды';
  $('play').textContent=playing?'Пауза':'Пуск';
}
function put(i,n){
 const el=$(i?'ib':'ia');loaded[i]=false;prev[i]=-1;
 el.onload=()=>{if(typeof el.contentWindow.drawFrame==='function'){loaded[i]=true;refresh()}};
 el.srcdoc=data[n];
}
function stop(){playing=false;cancelAnimationFrame(handle)}
function note(n){
  active=n;
  [...$('chapters').children].forEach((btn,i)=>btn.classList.toggle('on',i===n));
  $('heading').textContent=n<0?'Свободный просмотр':marks[n][0];
  $('text').textContent=n<0?'Сравните, куда направлен взгляд в каждом кадре. Выберите событие, чтобы увидеть его сразу в двух версиях.':marks[n][3];
}
function mark(n){stop();a=marks[n][1];b=marks[n][2];note(n);refresh()}
marks.forEach(([s,u,v],i)=>{
 const btn=document.createElement('button');btn.textContent=s;
 const times=document.createElement('span');times.textContent=t(u)+' / '+t(v);btn.append(times);
 btn.onclick=()=>mark(i);$('chapters').append(btn)
});
function set(f,h){a=Math.min(254,Math.max(0,f));b=Math.min(255,Math.max(0,h));refresh()}
function tick(now){
 if(!playing)return;
 const d=Math.max(0,Math.floor((now-base)*0.03*Number($('speed').value)));
 if(from[0]+d>=254&&from[1]+d>=255)stop();
 set(from[0]+d,from[1]+d);
 if(playing)handle=requestAnimationFrame(tick);
}
function start(){if(a===254&&b===255){a=0;b=0}playing=true;from=[a,b];base=performance.now();note(-1);refresh();handle=requestAnimationFrame(tick)}
function toggle(){if(playing){stop();refresh()}else start()}
function step(d){stop();note(-1);set(a+d,b+d)}
$('left').onchange=()=>{stop();$('aName').textContent=$('left').value==='1'?'Автор · Lantern':'Ручная версия';put(0,+$('left').value);refresh()};
$('speed').onchange=()=>{if(playing){stop();start()}};
$('restart').onclick=()=>mark(0);$('play').onclick=toggle;
$('previous').onclick=()=>step(-1);$('next').onclick=()=>step(1);
$('seek').oninput=e=>{stop();note(-1);set(+e.target.value,+e.target.value)};
document.addEventListener('keydown',e=>{if(e.target.tagName==='SELECT'||e.metaKey||e.ctrlKey||e.altKey)return;
 if(e.code==='Space'){e.preventDefault();toggle()}
 if(e.code==='ArrowRight'||e.code==='ArrowLeft'){e.preventDefault();step(e.code==='ArrowRight'?1:-1)}
});
put(0,0);put(1,2);mark(1);
</script></body></html>
