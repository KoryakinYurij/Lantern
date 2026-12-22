// Все координаты рисунка заданы на листе 720 × 1280.
const $=id=>document.getElementById(id);
const sheet=$('scene'), W=720,H=1280, PI=Math.PI, Tau=2*PI;
const {sin,cos,min,max,sqrt,pow,abs}=Math;
const quality = min(2,max(1,Math.ceil(sheet.clientHeight*devicePixelRatio/640)/2));
sheet.width=W*quality; sheet.height=H*quality;
let g=sheet.getContext('2d',{alpha:false});
let seed=67891;
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const range=(a,b)=>a+(b-a)*rand();
const clamp=x=>min(1,max(0,x)),mix=(a,b,k)=>a+(b-a)*k;
function smooth(a,b,t){const f=clamp((t-a)/(b-a));return f*f*(3-2*f)}
// Кусочно-кубическая интерполяция без выбросов в точках смены направления.
function key(t,ps) {
  if(t<=ps[0])return ps[1];
  let i=2;
  while(i<ps.length&&t>ps[i])i+=2;
  if(i>=ps.length)return ps[i-1];
  const a=ps[i-2], b=ps[i], u=ps[i-1], v=ps[i+1], q=(t-a)/(b-a),d=(v-u)/(b-a);
  function slope(x,y){return x*y<=0?0:2*x*y/(x+y)}
  const m0=i===2?d:slope((u-ps[i-3])/(a-ps[i-4]),d);
  const m1=i===ps.length-2?d:slope(d,(ps[i+3]-v)/(ps[i+2]-b));
  return mix(u,v,q*q*(3-2*q)) + q*(q-1)*(b-a)*((q-1)*m0+q*m1);
}
function layer(w,h,draw,s=1) {
  const tile=document.createElement('canvas'),original=g;
  tile.width=w*s;tile.height=h*s;g=tile.getContext('2d');
  g.scale(s,s);g.lineCap='round';g.lineJoin='round';
  draw();g=original;return tile;
}
const save=()=>g.save(),rest=()=>g.restore();
function at(x,y,r=0,a=1,b=a){save();g.translate(x,y);if(r)g.rotate(r);if(a!==1||b!==1)g.scale(a,b)}
function fade(opacity){save();g.globalAlpha*=clamp(opacity)}
function box(x,y,w,h,tint){g.fillStyle=tint;g.fillRect(x,y,w,h)}
function paint(p,f,s,w=3) {
  if(f){g.fillStyle=f;g.fill(p)}
  if(s){g.lineWidth=w;g.strokeStyle=s;g.stroke(p)}
  return p;
}
function path(d,f,s,w) {return paint(new Path2D(d),f,s,w)}
function line(d,s,w=3){return path(d,null,s,w)}
function oval(x,y,rx,ry,f,s,w=3,tilt=0){const p=new Path2D();p.ellipse(x,y,rx,ry,tilt,0,Tau);return paint(p,f,s,w)}
function dot(x,y,r,c){oval(x,y,r,r,c)}
function gradient(o,stops){for(let i=0;i<stops.length;i++)o.addColorStop(i/(stops.length-1),stops[i]);return o}
function linear(x,y,a,b,...colors){return gradient(g.createLinearGradient(x,y,a,b),colors)}
function radial(x,y,r,...colors){return gradient(g.createRadialGradient(x,y,0,x,y,r),colors)}
function shine(x,y,r,...colors){box(x-r,y-r,2*r,2*r,radial(x,y,r,...colors))}
function stamp(img,x=0,y=0,w=W,h=H){g.drawImage(img,x,y,w,h)}
function coarseNoise(w,h,scale,strength,shade){
  const n=layer(Math.ceil(w/scale)+1,Math.ceil(h/scale)+1,()=>{
    const pixels=g.createImageData(g.canvas.width,g.canvas.height);
    for(let i=0;i<pixels.data.length;i+=4){
      const v=rand()-.5;
      const col=v<0?shade:[255,252,224];
      pixels.data[i]=col[0];pixels.data[i+1]=col[1];pixels.data[i+2]=col[2];pixels.data[i+3]=Math.round(abs(v)*strength*510);
    }
    g.putImageData(pixels,0,0);
  });
  stamp(n,0,0,n.width*scale,n.height*scale);
}
// Бумага, разводы краски, мелкие пятна и сухие мазки.
function parchment(w,h,colors){
  box(0,0,w,h,linear(0,0,0,h,...colors));
  const umber=[143,64,16];
  for(const [size,v] of [[105,.16],[46,.095],[21,.058],[9,.055],[4,.062],[2,.06],[1,.066]])coarseNoise(w,h,size,v,umber);
  for(let i=0;i<950;i++){
    const x=rand()*w,y=rand()*h;
    oval(x,y,range(.4,4),range(2,34),rand()>.42?'#ffeaa31c':'#9f4f1610',null,0,range(-.16,.16));
  }
  for(let i=0;i<160;i++){
    let x=range(0,w),y=range(0,h); if(i%3===0)x=rand()>.5?range(0,68):range(w-68,w);
    const strength=range(.18,.9);
    fade(strength);
    for(let j=0;j<20;j++){
      oval(x+range(-7,7),y+range(-6,6),range(.18,1.8),range(.3,2.1),j%3?'#81401966':'#bc732944');
      if(j%2)x+=range(-3,4); y+=range(-1.5,2);
    }
    rest();
  }
}
function fracture(x,y,length,angle){
  let d=`M${x} ${y}`;
  for(let j=0;j<length;j++){
    angle+=range(-.33,.33);
    x+=cos(angle)*range(1,5);y+=sin(angle)*range(1,5);
    d+=`L${x} ${y}`;
    if(rand()<.4)dot(x+range(-3,3),y+range(-3,3),rand()*1.8,'#90441463');
  }
  line(d,'#6d2b1336',1.8);
}
const vellum=layer(800,1520,()=>{
  parchment(800,1520,['#e7c485','#f4e1b4','#ebcb8b','#eed497','#ce923e']);
  box(67,154,666,1255,linear(55,0,760,0,'#dfa84d91','#f1cd6abc','#f9dc88aa','#edc96ebd','#dfa04895'));
  shine(400,600,650,'#ffecafaf','#ffe8a169','#ffe5a200');
  for(const a of [[135,163,26,.1],[157,292,52,1.4],[76,813,74,1.6],[355,1406,56,-.92],[319,1409,28,-1.7],[451,1410,26,-2.5],[731,1015,30,-1.6],[72,622,26,2]])fracture(...a);
  for(let j=0;j<28;j++){
    const x=rand()<.5?range(65,110):range(697,735);
    oval(x,range(149,1396),range(.4,5),range(10,65),'#9d551127',null,0,range(-.04,.04));
  }
});
const glaze=layer(W,H,()=>{
  coarseNoise(W,H,32,.032,[64,14,2]);coarseNoise(W,H,6,.05,[48,12,2]);coarseNoise(W,H,1.3,.07,[45,28,8]);
  for(let i=0;i<1900;i++)oval(rand()*W,rand()*H,range(.13,1.1),range(.4,2.2),i%4?'#5c240e22':'#fffed639',null,0,rand()*3);
});
const strokes=layer(390,450,()=>{
  for(let i=0;i<300;i++){
    const x=rand()*390,y=rand()*450,h=range(3,68),w=range(.3,7),k=range(-7,8);
    fade(range(.15,.83));
    path(`M${x} ${y}q${w} ${h*.33} ${k} ${h}q${-w*.6} ${-h*.44} ${-k} ${-h}`,rand()<.5?'#ffeb9566':'#451a0c42');
    rest();
  }
  coarseNoise(390,450,10,.1,[63,10,1]);
  coarseNoise(390,450,2,.07,[60,14,4]);
});
const dry=g.createPattern(strokes,'repeat');
function brushed(shape,amt=.62){fade(amt);paint(shape,dry);rest()}
function tempera(d,f,s,w=4,a=.65){const p=path(d,f);brushed(p,a);return paint(p,null,s,w)}
const chalk='#fff4d8', ochre='#d5923e', rust='#953e1c', ink='#181c15', black='#0d2020', wine='#6d2413';

