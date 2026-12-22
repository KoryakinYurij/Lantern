// Время начала и конца соответствуют кадрам 213 и 467 исходной записи.
const start=213/30, length=254/30, player=document.querySelector('main');
const slider=$('seek'),voice=$('voice');
let running=true, captions=false,audible=false,drag=false, resumeAfterDrag=false;
let pos=0,base=performance.now(),last=0,hideTimer;
const cues=[
 [7.1,'TO TIKTOK AND',2],[7.2,'INSTAGRAM THEY|BUILT',0],[8.18,'INSTAGRAM THEY|BUILT',1],[8.34,'INSTAGRAM THEY|BUILT',2],
 [8.64,'SOMETHING|DIFFERENT',0],[8.96,'SOMETHING|DIFFERENT',1],[9.62,'A FEED THAT',0],
 [9.78,'A FEED THAT',1],[10.27,'A FEED THAT',2],[10.52,'LOOKS EXACTLY|LIKE',0],
 [10.78,'LOOKS EXACTLY|LIKE',1],[11.17,'LOOKS EXACTLY|LIKE',2],[11.37,'TIKTOK',0],
 [11.95,'',0],[12.32,'SAME SWIPE SAME',0],[12.76,'SAME SWIPE SAME',1],[13.31,'SAME SWIPE SAME',2],
 [13.66,'DOPAMINE',0],[14.27,'BUT EVERY POST',0],[14.45,'BUT EVERY POST',1],[14.95,'BUT EVERY POST',2],
 [15.17,'IS AN IDEA',0],[15.28,'IS AN IDEA',1],[15.52,'IS AN IDEA',2]
];
function words(t){
  const [,phrase,marked]=cues.filter(c=>c[0]<=t).pop();
  if(!phrase)return;
  save();
  g.font='1000 55px "Arial Black",Arial, sans-serif';g.textAlign='left';g.textBaseline='middle';
  g.lineJoin='round';
  let i=0;
  let rows=phrase.split('|');
  for(const [j,row] of rows.entries()){
    const width=g.measureText(row).width,s=min(1.055,635/width);
    at(360-width*s*.5,163+(j-(rows.length-1)/2)*54,0,s,1.04);
    let x=0;
    for(const word of row.split(' ')){
      g.fillStyle=g.strokeStyle='#050200';g.lineWidth=7;g.strokeText(word,x,0);
      g.fillStyle=g.strokeStyle=i===marked?'#fff600':'#fff';g.lineWidth=1.5;
      g.strokeText(word,x,0);g.fillText(word,x,0);x+=g.measureText(word+' ').width;i++;
    }
    rest();
  }
  rest();
}
function render(seconds){
  let t=start+min(length-0.0001,seconds);
  g.setTransform(quality,0,0,quality,0,0);
  g.lineCap='round';g.lineJoin='round';
  if(t<12)firstScene(t);else secondScene(t);
  fade(t<12 ? .42 : .51);stamp(glaze);rest();
  if(captions)words(t);
  if(!drag)slider.value=Math.round(seconds*30);
  $('time').textContent='0:0'+Math.floor(seconds);
}
function showBar(){
  player.classList.add('active');clearTimeout(hideTimer);
  if(running&&!drag)hideTimer=setTimeout(()=>player.classList.remove('active'),1700);
}
function syncVoice(){
  if(!audible||!running||document.hidden){voice.pause();return}
  voice.currentTime=pos;
  voice.play().catch(e=>{if(e.name!=='AbortError'){audible=false;setButtons()}});
}
function setButtons(){
  $('playIcon').setAttribute('d',running?'M6 4h3v16H6z M15 4h3v16h-3z':'M6 4L20 12L6 20Z');
  $('play').setAttribute('aria-label',running?'Пауза':'Воспроизвести');
  $('play').title=(running?'Пауза':'Воспроизвести')+' (пробел)';
  $('volume').setAttribute('d',audible?'M16 8Q20 12 16 16M19 5Q25 12 19 19':'m16 10 5 5m0-5-5 5');
  $('sound').setAttribute('aria-pressed',String(audible));
  $('sub').setAttribute('aria-pressed',String(captions));
}
function redraw(){
  render(pos);setButtons();base=performance.now()-1000*pos;syncVoice();showBar();
}
function seekTo(t){pos=Math.min(length,Math.max(0,t));redraw()}
function toggle(){running=!running;if(running&&pos>=length)pos=0;redraw()}
function sound(){audible=!audible;setButtons();syncVoice();showBar()}
function titles(){captions=!captions;setButtons();render(pos);showBar()}
function fullscreen(){
  if(document.fullscreenElement)document.exitFullscreen();
  else if(document.fullscreenEnabled)document.documentElement.requestFullscreen().catch(()=>{});
}
function tick(now){
  if(running&&!document.hidden&&now-last>1000/61){
    pos=max(0,(now-base)/1000);
    if(pos>=length){pos%=length;base=now-pos*1000;syncVoice()}
    if(audible&&!voice.paused&&abs(voice.currentTime-pos)>.14)voice.currentTime=pos;
    render(pos);last=now;
  }
  requestAnimationFrame(tick);
}
sheet.onclick=toggle;$('play').onclick=toggle;
$('sub').onclick=titles;$('sound').onclick=sound;$('full').onclick=fullscreen;
if(!document.fullscreenEnabled)$('full').hidden=true;
player.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')showBar()});
player.addEventListener('pointerleave',()=>{if(running)player.classList.remove('active')});
player.addEventListener('click',e=>{if(e.detail)e.target.closest('button,input')?.blur()});
slider.onpointerdown=()=>{drag=true;resumeAfterDrag=running;running=false;voice.pause();showBar()};
slider.oninput=()=>{pos=+slider.value/30;if(drag)render(pos);else redraw()};
function release(){if(drag){drag=false;running=resumeAfterDrag;redraw()}}
window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release);
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.target===slider&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.code))return;
  if(e.target.closest('button')&&e.code==='Space')return;
  switch(e.code){
    case 'Space':case 'KeyK':toggle();break;
    case 'KeyC':titles();break;
    case 'KeyM':sound();break;
    case 'KeyF':fullscreen();break;
    case 'Home':case 'KeyR':seekTo(0);break;
    case 'ArrowRight':seekTo(pos+(running ? .5 : 1/30));break;
    case 'ArrowLeft':seekTo(pos-(running ? .5 : 1/30));break;
    default:return;
  }
  e.preventDefault();
});
document.addEventListener('visibilitychange',()=>{
  base=performance.now()-pos*1000;syncVoice();
});
render(0);base=performance.now();
requestAnimationFrame(tick);

