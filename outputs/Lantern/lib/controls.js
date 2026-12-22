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
function sound(){if(!film.audio)return;audible=!audible;setButtons();syncVoice();showBar()}
function titles(){if(!film.captions)return;captions=!captions;setButtons();render(pos);showBar()}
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
slider.oninput=()=>{pos=min(length,+slider.value/30);if(drag)render(pos);else redraw()};
function release(){if(drag){drag=false;running=resumeAfterDrag;redraw()}}
window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release);
document.addEventListener('keydown',e=>{
  if(document.body.classList.contains('grid')){if(['Escape','KeyS'].includes(e.code))closeGrid(pos);return}
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.target===slider&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.code))return;
  if(e.target.closest('button')&&e.code==='Space')return;
  switch(e.code){
    case 'Space':case 'KeyK':toggle();break;
    case 'KeyS':showGrid();break;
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
