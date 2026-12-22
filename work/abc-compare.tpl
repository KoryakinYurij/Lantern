<!doctype html>
<html lang="ru"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Три постановки · Lantern</title>
<style>
*{box-sizing:border-box}html{color-scheme:dark}body{margin:0;background:#101516;color:#f6f1e7;font:14px/1.35 "Segoe UI",system-ui,sans-serif}
main{width:min(96vw,1280px);margin:auto;padding:17px 0 25px}
header,.row,.focus,.tools,.labels,.controls,.player,.end,.timing{display:flex;align-items:center;gap:10px}
header,.labels,.end,.row{justify-content:space-between}
header{margin-bottom:13px;border-bottom:1px solid #344044;padding-bottom:14px;flex-wrap:wrap}
h1{font:normal 27px Georgia,serif;margin:0}
small{font-size:10px;letter-spacing:1.75px;color:#dab87f;display:block;font-weight:600;margin-bottom:4px;text-transform:uppercase}
.tools{flex-wrap:wrap}button,select{font:inherit;background:#182123;border:1px solid #394649;color:#ebeee9;border-radius:6px;min-height:36px;padding:6px 12px;cursor:pointer}
button:hover,select:hover{border-color:#e4ba79}button:focus-visible,select:focus-visible{outline:2px solid #e4ba79}
button:disabled{opacity:.5;cursor:progress}button[aria-pressed=true],.strong{background:#eac48b;color:#1c1b19;border-color:#eac48b}
#viewer{margin:auto;--w:clamp(225px,calc((100dvh - 248px)*.5625),408px);width:min(100%,calc(var(--w)*3 + 22px))}
#stage{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:11px}
#stage.single{grid-template-columns:min(100%,var(--w));justify-content:center}
article[hidden]{display:none}
.labels{padding:0 0 7px;letter-spacing:.1px;font-weight:600}
.labels button{font-size:12px;padding:2px 6px;min-height:24px;border:0;color:#a6baba;background:transparent}
.labels button:hover{color:#f5dcad}
.screen{background:#172326;cursor:pointer;outline:1px solid #374345}
iframe{width:100%;aspect-ratio:9/16;border:none;display:block;pointer-events:none}
.controls{margin-top:13px;gap:8px}#toggle{min-width:80px;text-align:center;font-weight:600}
#timer{font:14px Consolas,monospace;font-variant-numeric:tabular-nums;color:#f5e1b8;white-space:nowrap}
#time{width:40px;flex:1;min-width:25px;accent-color:#e2bb7c;cursor:pointer}
.controls button{padding:5px 10px}.controls button:not(.strong){min-width:34px}
#steps{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px;padding:12px 0 0;border-top:1px solid #2d3839}
#steps button{padding:4px 10px;min-height:29px;font-size:13px}#steps span{font-variant-numeric:tabular-nums;color:#d4b989}
.end{margin-top:10px;align-items:baseline;color:#a4b7b9;font-size:13px;flex-wrap:wrap;gap:3px}
#tip{max-width:60ch}
@media(min-width:1000px){main{width:min(96vw,calc(3 * clamp(290px,calc((100dvh - 248px)*.5625),408px) + 22px))}}
@media(max-width:720px){main{width:94vw;padding-top:12px}#stage{gap:6px}header{gap:10px}h1{font-size:23px}
#stage.single{grid-template-columns:min(100%,max(280px,var(--w)))}.labels{flex-direction:column;gap:2px;align-items:flex-start;font-size:12px}.labels button{padding:0;font-size:11px}
.labels b{min-height:32px}.single .labels{flex-direction:row;align-items:center}.single .labels b{min-height:0}
.controls{gap:4px}.controls button,.controls select{padding:4px 6px;font-size:13px}#toggle{min-width:61px}#timer{font-size:12px}.tools{gap:6px}.tools button{padding-inline:7px;font-size:13px}
#steps button{font-size:12px;padding:3px 6px}#steps{gap:4px}#time{margin-inline:0}.controls button:not(.strong){min-width:26px}}
</style></head>
<body><main>
<header>
<div><small>Lantern &nbsp; / &nbsp; Эксперимент 01</small><h1>Три постановки</h1></div>
<div class="tools"><button id="all" hidden>Все три</button><button id="shuffle">Перемешать</button><button id="reveal" aria-pressed="false">Показать условия</button></div>
</header>
<section id="viewer">
<div id="stage"></div>
<div class="controls">
<button class="strong" id="toggle" disabled>Пуск</button>
<button id="restart" aria-label="Сначала" title="Сначала · R">↺</button>
<output id="timer">0,00 с</output>
<input id="time" type="range" min="0" max="7999" step="1" value="0" aria-label="Позиция в фильмах">
<button id="prev" title="Кадр назад" aria-label="Кадр назад">‹</button><button id="next" title="Кадр вперёд" aria-label="Кадр вперёд">›</button>
<select id="speed" aria-label="Скорость"><option value="1">1×</option><option value=".5">½×</option><option value=".25">¼×</option></select>
</div>
<div id="steps"></div>
<div class="end"><span id="tip">Что произошло в каждой версии и почему?</span><span>Пробел — пауза · ← → шаг 1/30 с</span></div>
</section>
</main><script>
const films=__FILMS__;
const $=id=>document.getElementById(id);
let showing=false,playing=false,ready=0,solo=null,time=0,base=0,anchor=0,lastPaint=-1;
const labels={A:'A · Без движка',B:'B · Lantern',C:'C · Lantern и навык'};
const elements={};
function permute(a){
 for(let j=a.length-1;j>0;j--){const k=Math.floor(Math.random()*(j+1));[a[j],a[k]]=[a[k],a[j]]}return a
}
let order=permute(['A','B','C']);
function title(){
 const cards=Object.values(elements);
 cards.forEach(({art,label,zoom},i)=>{
   const key=order[i];label.textContent=showing?labels[key]:'Версия '+(i+1);
   art.hidden=solo!==null&&solo!==i;zoom.textContent=solo===null?'Крупнее ↗':'Ко всем';
 });
 $('stage').classList.toggle('single',solo!==null);$('all').hidden=solo===null;
 $('reveal').textContent=showing?'Скрыть условия':'Показать условия';$('reveal').setAttribute('aria-pressed',String(showing));
 $('tip').textContent=showing?'Одна шкала времени для всех трёх роликов.':'Что произошло в каждой версии и почему?';
}
function paint(t){
 time=Math.max(0,Math.min(7.999,t));
 $('timer').textContent=time.toFixed(2).replace('.',',')+' с';$('time').value=Math.round(time*1000);
 if(ready===3)for(let i=0;i<3;i++)if(solo===null||solo===i)elements[i].box.contentWindow.showTime(time)
}
function play(go){
 playing=go;anchor=time;base=performance.now();$('toggle').textContent=go?'Пауза':'Пуск'
}
function jump(t){play(false);paint(t)}
function focusFilm(n){solo=solo===n?null:n;title();paint(time)}
function run(now){
 if(playing&&!document.hidden&&now-lastPaint>1000/62){
   paint((anchor+Math.max(0,now-base)*0.001*Number($('speed').value))%8);
   lastPaint=now;
 }
 requestAnimationFrame(run)
}
for(let i=0;i<3;i++){
 const art=document.createElement('article');
 art.innerHTML='<div class="labels"><b></b><button></button></div><div class="screen"><iframe tabindex="-1" title="Версия '+(i+1)+'"></iframe></div>';
 const label=art.querySelector('b'),zoom=art.querySelector('button'),box=art.querySelector('iframe');
 zoom.onclick=()=>focusFilm(i);art.querySelector('.screen').onclick=()=>play(!playing);
 elements[i]={art,label,zoom,box};$('stage').append(art);
}
function load(){
 ready=0;play(false);$('toggle').disabled=true;$('shuffle').disabled=true;
 for(let i=0;i<3;i++){
   const box=elements[i].box;
   box.onload=()=>{if(typeof box.contentWindow.showTime!=='function')return;
     if(++ready===3){$('toggle').disabled=false;$('shuffle').disabled=false;paint(0);play(true)}};
   box.srcdoc=films[order[i]];
 }
 title()
}
$('reveal').onclick=()=>{showing=!showing;title()};
$('all').onclick=()=>focusFilm(null);
$('shuffle').onclick=()=>{const was=order.join('');while(was===order.join(''))permute(order);solo=null;showing=false;load()};
$('toggle').onclick=()=>play(!playing);
$('restart').onclick=()=>{paint(0);play(true)};
$('speed').onchange=()=>play(playing);
$('time').oninput=e=>jump(Number(e.target.value)/1000);
$('prev').onclick=()=>jump(time-1/30);$('next').onclick=()=>jump(time+1/30);
for(const [t,name] of [[0,'Старт'],[1.65,'Разгон'],[2.85,'Поток'],[4.7,'Скольжение'],[5.75,'Инерция'],[6.65,'У края'],[7.9,'Финал']]){
 const b=document.createElement('button');b.innerHTML='<span>'+t.toFixed(2).replace('.',',')+'</span> '+name;b.onclick=()=>jump(t);$('steps').append(b)
}
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||e.target.tagName==='SELECT')return;
 if(e.code==='Space'){e.preventDefault();play(!playing)}
 if(e.code==='KeyR')$('restart').click();
 if(e.code==='Escape')focusFilm(null);
 if(e.code==='ArrowRight'||e.code==='ArrowLeft'){e.preventDefault();jump(time+(e.code==='ArrowRight'?1:-1)/30)}
});
document.addEventListener('visibilitychange',()=>play(playing));
load();requestAnimationFrame(run);
</script></body></html>
