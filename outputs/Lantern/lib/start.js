function closeGrid(t){
  document.body.classList.remove('grid');$('proof')?.remove();running=false;seekTo(t);
}
function showGrid(){
  running=false;syncVoice();
  const proof=document.createElement('section');proof.id='proof';
  document.body.classList.add('grid');document.body.append(proof);
  for(const s of shots)for(const portion of [.01,.33,.68,.99]){
    const sec=mix(s.begin,s.end,portion);
    render(sec);
    const b=document.createElement('button'), thumb=document.createElement('canvas'),tag=document.createElement('small');
    thumb.width=270;thumb.height=480;thumb.getContext('2d').drawImage(sheet,0,0,270,480);
    tag.textContent=sec.toFixed(2)+' с';b.append(thumb,tag);b.onclick=()=>closeGrid(sec);proof.append(b);
  }
}
const query=new URLSearchParams(location.hash.slice(1));
if(query.has('t')){pos=max(0,min(length,Number(query.get('t'))||0));running=false}
render(pos);setButtons();base=performance.now()-1000*pos;
if(document.body.hasAttribute('data-sheet')||query.has('sheet'))showGrid();
requestAnimationFrame(tick);
