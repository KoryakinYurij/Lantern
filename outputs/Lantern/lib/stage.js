const dyes={
  ochre:['#ac5528','#d17f3b','#be6829'],red:['#812014','#982819','#8c2014'],
  ivory:['#e4d8ac','#faf0d0','#f8eaca'],indigo:['#253055','#455886','#343968'],
  jade:['#175045','#378776','#215849'],plum:['#5c2338','#964657','#712944']
};
function value(k,t,def){return Array.isArray(k)?key(t,k):k??def}
function makeLayer(shot,l,i){
  const kinds={reader:[feet0,personLeft,201,'ochre'],traveler:[feet1,personMiddle,375,'red'],weaver:[feet2,personRight,546,'ivory']};
  const actor=kinds[l.type],sample=actor&&bakeCloth(shot,l,i);
  return t=>{
    const op=value(l.opacity,t,1),sz=value(l.scale,t,1);
    if(op<.0001||sz<.0001)return;
    const x=value(l.x,t,360),y=value(l.y,t,actor?1080:640);
    const u=t+(l.phase??.081*i),bright=value(l.light,t,.72);
    at(x,y,value(l.turn,t,0)*PI/180,sz*(l.mirror?-1:1),sz);
    g.globalAlpha*=op;
    if(actor){
      const [feet,draw,anchor,dye]=actor;
      g.translate(-anchor,-1100);feet();
      const breathe=.0032*sin(3*u);
      g.transform(1,0,0,1+breathe,0,-905*breathe);
      draw(u,1-value(l.look,t,.64),sample(t),dyes[l.robe??dye]);
    }else switch(l.type){
      case 'sun':sun(u,bright);break;
      case 'moon':moon(u,bright);break;
      case 'crystal':crystal(bright);break;
      case 'key':g.rotate(PI/2);g.translate(-50,0);goldenKey();break;
      case 'flame':flame(u);break;
      case 'phoenix':phoenix();break;
      case 'dove':dove(0,0,u,1,1,0);break;
      case 'swallow':swallow(u);break;
      case 'upper':stamp(upper,-209,-219,630,430);break;
      case 'lower':stamp(lower,-510,-121,710,445);break;
      case 'rays':if(bright>.001)burst(u,bright);break;
      case 'sparks':sparks(u,bright,film.seed+i);break;
      case 'lantern':lantern(u,bright);break;
      case 'compass':compass(0,0,121,0);break;
      case 'eye':eye(u,bright);break;
      case 'star':fade(bright);shine(0,0,180,'#fffada','#ffde8877','#eba44a00');rest();sparkle(0,0,80,gleam,8);sparkle(0,0,45,chalk);break;
      case 'pine':g.translate(0,192);pine();break;
      case 'cloud':cloud();break;
      default:throw Error(l.type);
    }
    rest();
  };
}
function prepare(s){
  const a=s.layers.map((l,i)=>makeLayer(s,l,i));
  const rows=s.camera||[[0,360,640,1]];
  const tracks=[1,2,3].map(d=>rows.flatMap(row=>[row[0],row[d]]));
  return t=>{
    const [x,y,z]=tracks.map(tr=>key(t,tr));
    // Keep the entire field of view inside the painted paper.
    const cx=max(360/z,min(W-360/z,x)),cy=max(640/z,min(H-640/z,y));
    at(360,640,0,z);g.translate(-cx,-cy);
    scenery(s,t);
    save();
    if(s.set==='altar'){g.beginPath();g.rect(79,78,561,1127);g.clip()}
    for(const draw of a)draw(t);
    rest();rest();
    fade(.42);stamp(glaze);rest();
  }
}
let length=0;
const shots=film.shots.map(s=>{
  const begin=length;length+=s.seconds;
  return {begin,end:length,fade:s.fade||0,draw:prepare(s)};
});
const player=document.querySelector('main'),slider=$('seek'),voice=$('voice');
let running=true, captions=!!film.captions,audible=false,drag=false,resumeAfterDrag=false;
let pos=0,base=0,last=0,hideTimer;
slider.max=Math.round(length*30);
$('sound').hidden=!film.audio;$('sub').hidden=!film.captions;
function label(sec){
  return Math.floor(sec/60)+':'+String(Math.floor(sec)%60).padStart(2,'0');
}
function caption(sec){
  const c=film.captions?.find(r=>sec>=r[0]&&sec<r[1]);if(!c)return;
  save();g.font='bold 41px Georgia, serif';g.textAlign='center';g.textBaseline='middle';
  const lines=c[2].split('|');
  for(const [i,s] of lines.entries()){
    const y=122+i*51;
    g.lineWidth=7;g.strokeStyle='#1f1611e3';g.strokeText(s,360,y,622);
    g.fillStyle='#ffedbd';g.fillText(s,360,y,622);
  }
  rest();
}
let freeze;
function render(sec){
  sec=max(0,min(length,sec));
  const i=shots.findLastIndex(s=>sec+1e-8>=s.begin);
  const shot=shots[i],t=max(0,sec-shot.begin);
  g.setTransform(quality,0,0,quality,0,0);g.lineCap='round';g.lineJoin='round';
  if(i&&t<shot.fade){
    if(freeze?.index!==i){
      const prev=shots[i-1];prev.draw(prev.end-prev.begin);
      const canvas=document.createElement('canvas');canvas.width=sheet.width;canvas.height=sheet.height;
      canvas.getContext('2d').drawImage(sheet,0,0);
      freeze={index:i,canvas};
    }
    shot.draw(t);fade(1-smooth(0,shot.fade,t));stamp(freeze.canvas);rest();
  }else shot.draw(t);
  if(captions)caption(sec);
  if(!drag)slider.value=Math.round(sec*30);
  $('time').textContent=label(sec);
}
