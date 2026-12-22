// Печатные пейзажи. Дальний и ближний планы используют один горизонт.
const brass='#e3ae53', gleam='#ffe29a', midnight='#142137', copper='#a8592a';
function sparkle(x,y,r,f,points=4){
  const p=new Path2D();
  for(let i=0;i<points*2;i++){
    const a=PI*i/points,l=i%2?r*.24:r;
    p.lineTo(x+sin(a)*l,y+cos(a)*l);
  }
  p.closePath();paint(p,f);
}
function moon(t,p){
  fade(.35+p*.65);shine(0,0,295,'#ffe6ae80','#ffd0734a','#d7a45600');rest();
  ring(0,0,138,null,'#f9d48caa',1.8);
  ring(0,0,119,null,'#ffe6ab75',1);
  for(let i=0;i<48;i++){
    at(0,0,i*Tau/48+t*.025);
    if(i%6===0)sparkle(0,-137,10,gleam);
    else line('M0 -131V-136',gleam,i%3===0?2.2:1.2);
    rest();
  }
  const arc='M42 -101C-23 -86 -37 -6 3 39C23 64 63 77 94 52C65 122 -48 130 -95 57C-151 -35 -60 -151 42 -101Z';
  tempera(arc,linear(-110,-80,15,91,'#b67a33','#e9b65b','#fff1b1','#cf8c39'),midnight,4.2,.88);
  line('M19 -101C-68 -79 -56 80 71 70M-90 44Q-61 106 21 99','#fff1b7',2.5);
  path('M-28 -55Q-59 -72 -78 -40Q-57 -60 -31 -47 M-76 -34Q-58 -16 -37 -33Q-53 -6 -76 -34 M-51 -6L-27 4L-42 9L-34 4 M-37 28Q-20 23 -16 17Q-18 31 -37 28','#63371e');
  line('M-71 -26L-79 -20 M-64 -22L-67 -15 M-57 -21L-58 -14 M-28 35L-17 32','#67341b',2);
  for(let i=0;i<5;i++)dot(-83+i*6,7+2*sin(1.2*i),1.7,'#ad5931');
  at(48,-23,sin(t*1.1)*.14);
  fade(.6+.4*p);shine(0,0,74,'#fffada','#ffde8877','#eba44a00');rest();
  sparkle(0,0,34+sin(2*t)*3,gleam,8);dot(0,0,7,'#fffbea');rest();
}
function lantern(t,p){
  const hot=p*(.94+.06*sin(t*8)+.04*noise1(t*3,40));
  fade(hot);shine(0,-2,324,'#ffd56eb8','#ffab4563','#ffbd4e00');rest();
  ring(0,-153,23,'#452420',midnight,6);ring(0,-153,14,'#5e422c',brass,3);
  tempera('M-92 -81Q-27 -106 -16 -136L16 -136Q27 -106 92 -81L92 -68H-92Z','#263848',midnight,6);
  path('M-66 -87L-15 -124L-34 -87Z M12 -121L27 -88L57 -88Z','#47615b');
  line('M-89 -78H89 M-17 -135H17 M-11 -144H11',brass,3);
  const pane='M-81 -69H81L59 102H-59Z';
  tempera(pane,linear(0,-69,0,101,'#963e19','#da7731','#f5b651','#bd6e29'),midnight,6,.45);
  save();g.clip(new Path2D(pane));
  fade(.23+.77*hot);shine(0,18,126,'#fffce9','#ffed95da','#f4ac4300');rest();
  for(const s of [-1,1]){
    at(0,0,0,s,1);
    line('M41 -68L29 98M75 -57L46 -25L66 8L37 39L59 73',midnight,6);
    line('M45 -65L33 96M75 -54L47 -24L67 8L38 39L60 71',gleam,1.8);
    path('M0 94L30 71L27 97Z','#9a4f26');
    rest();
  }
  at(0,60,0,.37+.022*sin(7*t),.42+.04*sin(8*t));flame(t);rest();
  fade(.84*hot);shine(0,29,90,'#fffee9','#fff08bb0','#ffc85a00');rest();
  rest();
  tempera('M-72 92H72L63 112L25 123L14 137H-14L-25 123L-63 112Z','#283a43',midnight,6);
  line('M-60 103H60M-30 118H30M-11 134H11',brass,3);
  at(0,138,.095*sin(t*3));
  dot(0,7,7,brass);path('M0 11Q-8 17 -13 40L-5 38L-2 43L3 38L13 42Q9 20 0 11','#b04526',midnight,3);rest();
}
function eye(t,p){
  fade(p*.65);shine(0,0,212,'#fff1c6','#ffe48388','#ffd36000');rest();
  at(0,0,0,1,.97+.03*sin(t*1.6));
  for(let i=-5;i<=5;i++){
    at(i*18,-58+abs(i)*4,i*.13);
    path('M-3 -1L0 -22L3 -1',brass,midnight,1.5);rest();
  }
  tempera('M-131 0Q-10 -119 131 0 Q11 117 -131 0Z',brass,midnight,4.5);
  path('M-110 0 Q-10 -95 110 0 Q11 91 -110 0Z',chalk,midnight,4);
  at(8*sin(t*1.44),0);ring(0,0,39,'#247064',midnight,5);ring(0,0,30,null,brass,4);
  dot(0,0,23,midnight);dot(-8,-9,6.2,chalk);rest();rest();
}
function pine(silhouette){
  const base=silhouette||'#102832';
  path('M-7 0L-2 -383L8 0Z',base);
  for(let i=0;i<17;i++){
    const y=-369+18*i,w=(21+5.4*i)*(1+.11*sin(14*i));
    for(const dir of [-1,1]){
      at(0,y+dir*sin(i)*6,0,dir,1);
      path(`M-3 -18 Q${w*.46} 21 ${w} 39 L${w*.74} 37 L${w*.96} 47 L${w*.62} 43 L${w*.73} 51 L${w*.33} 40 L${w*.42} 50 L-2 29Z`,base);
      if(!silhouette&&dir===-1)path(`M0 -13 Q${w*.46} 23 ${w} 39 Q${w*.46} 31 0 -4Z`,'#9baf8050');
      rest();
    }
  }
}
function cloud(){
  const p='M-145 21H69Q121 22 106 -7Q97 -20 81 -10C68 -40 32 -39 21 -20Q9 -27 1 -11Q-44 -32 -51 1L-122 5L-68 10L-80 14Z';
  path(p,'#f4df9b53','#fce4a598',2.4);
  line('M145 27H-42M-48 12L55 12Q86 11 73 -4Q64 -12 54 -4Q50 2 58 4M17 -7Q18 0 2 0L-35 2M29 -19Q49 -38 71 -16','#ffecb59c',2);
}
const sceneries=new Map();
function makeValley(dawn){
  const art=layer(800,1450,()=>{
    const r=rng(film.seed+132);
    box(0,0,800,1450,linear(0,0,0,1270,...(dawn?['#713847','#cb5d3c','#e79750','#ffdfa0','#bc7751']:['#0b172b','#162d46','#265366','#458078','#f1b273'])));
    shine(385,947,726,dawn?'#fffbb0bd':'#fcb9758c','#ffc57836','#e9a45800');
    for(let i=0;i<300;i++){
      const x=r()*800,y=r()*910;
      fade((1-y/1100)*r()*(dawn ? .36 : 1));
      if(i%11===0)sparkle(x,y,r()*8+3,gleam);else dot(x,y,.5+r()*1.8,chalk);rest();
    }
    for(let j=0;j<4;j++){
      const h=901+j*86, shade=(dawn?['#b96049','#974038','#67323b','#302732']:['#507278','#295269','#203b50','#152937'])[j];
      const peak=x=>h-(abs(x-388)/360)*176+94*fbm1(x*.005,j*93,5)+18*sin(x/51+j*3);
      let d='M-10 1460';
      for(let x=-10;x<820;x+=4)d+=`L${x} ${peak(x)}`;
      const p=path(d+'L822 1460Z',shade);brushed(p,.36);
      for(let x=-10;x<820;x+=6){
        const y=peak(x),light=peak(x+6)>y;
        path(`M${x} ${y}L${x+7} ${peak(x+6)}l${18+r()*12} ${r()*91}Z`,light?'#ffd5801b':'#0a1a2721');
      }
      if(j>=2)for(let i=0;i<124;i++){
        const x=r()*800;at(x,peak(x)+5,0,.04+r()*.12);pine(shade);rest();
      }
    }
    const land='M-5 1200Q182 1112 341 1145T816 1177L810 1460H-5Z';
    brushed(path(land,linear(0,1110,0,1460,...(dawn?['#b47a3e','#78412d','#271f28']:['#60735c','#244648','#101f28'])),'#d09958',3),.55);
    for(let i=0;i<780;i++){
      const x=r()*800,y=1200+r()*260,h=r()*16;
      path(`M${x} ${y}l${-h*.5} ${-h} l${h*.76} ${h}`,r()<.4?'#efcd864f':'#080f253d');
    }
    // Both palettes share the same paper grain regardless of which one is seen first.
    coarseNoise(800,1450,25,.05,[35,22,18],r);coarseNoise(800,1450,2,.079,[23,15,11],r);
  },1.25);
  return art;
}
function scenery(shot,t){
  if(shot.set==='altar'){stamp(temple);return}
  if(shot.set==='vellum')stamp(vellum,-40,-140,800,1520);
  else{
    if(!sceneries.has(shot.set))sceneries.set(shot.set,makeValley(shot.set==='dawn'));
    stamp(sceneries.get(shot.set),-40,-85,800,1450);
    const r=rng(film.seed+42);
    for(let i=0;i<32;i++){
      const x=28+663*r(),y=65+r()*626,a=r()*Tau+1.5*t;
      fade(.35+.29*sin(a));sparkle(x,y,3+r()*5,gleam);rest();
    }
  }
  if(shot.border??true)stamp(edge,-40,-140,800,1560);
}
function sparks(t,light,offset){
  for(let i=0;i<76;i++){
    const age=(30+hash(700+i)+t*(.082+hash(240+i)*.097))%1;
    const px=790*hash(i+offset)-395+31*sin(Tau*age+i),py=700-1400*age;
    const f=clamp(sin(PI*age))*light;
    if(f<.01)continue;
    const r=1+3.4*hash(600+i);
    fade(f);shine(px,py,r*6,'#ffe5a0be','#ffba4600');dot(px,py,r*.72,'#fff5ba');rest();
  }
}
