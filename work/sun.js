// Орнамент и солнечный диск
function ray(n,corner=false){
  const c=corner?'#833812':'#a44921';
  if(n%2){
    path('M76 -13 Q100 -18 116 -8 C134 3 143 -11 163 -4 C140 -3 140 12 118 12 Q97 11 80 20Z',linear(85,-8,146,11,'#cc7630','#e3a442','#d58d37'),c,4.2);
    path('M80 10 Q104 9 116 6 Q129 7 146 0 Q133 13 119 11 Q93 12 80 19Z','#a7492549');
  }else{
    path('M74 -21 L182 -.6 Q181 .6 176 1.2 L75 21Z',linear(75,0,180,0,'#cc772c','#eeb553','#dda046'),c,4.6);
    path('M79 0 L171 .1 L77 18 Z','#ac481964');
    path('M86 -9 L160 -2 L86 -2Z','#ffde7f67');
  }
}
function wheel(corner=false){
  const count=corner?5:16;
  for(let i=0;i<count;i++){
    at(0,0,(corner?(i+1)*PI/12:i*PI/8),1+sin(i*4.76)*.022,1);
    ray(i+(corner?1:0),corner);rest();
  }
}
const edge=layer(800,1560,()=>{
  g.translate(40,140);
  box(-40,1340,800,78,'#bd8035');
  for(let i=0;i<38;i++)oval((i*97)%800,1350+(i*53)%65,3+i%11,11+i%16,'#6e391111');
  line('M-42 1339 Q376 1338 772 1342','#693817',5);
  for(let i=0;i<11;i++){
    const x=[69,196,308,350,536,590,658,211,362,533,700][i], y=i>6?1367:1310;
    at(x,y,sin(i*3)*.2,i>6?1.12:1,i===3?.7:.93);
    oval(0,0,21+cos(i*9)*3,18,'#ffecb887','#714119bf',4.4);
    if(i===2||i===6)oval(-1,0,5,4,null,'#654221bd',5);
    else line(i===9?'M0 -9V9 M-8 0H7':'M-6 -2L0 -5L7 -2L-2 0L3 3L-2 5','#70421aba',5);
    rest();
  }
  save();g.clip(new Path2D('M29 15H692V1265H29Z'));
  for(const [x,y,a,b] of [[29,15,1,1],[692,15,-1,1],[29,1265,1,-1],[692,1265,-1,-1]]){
    at(x,y,0,1.025*a,1.025*b);
    wheel(true);
    oval(0,0,91,91,'#f3c271','#8f4019',5);
    brushed(oval(0,0,75,75,'#c27b27','#8c3812',5));
    rest();
  }
  rest();
  line('M29 15Q255 12 430 16 T692 15 Q694 201 691 378 T693 871 Q692 1060 692 1266Q494 1264 266 1267L29 1265 Q32 1140 30 971T31 527Q25 233 29 15Z','#954915',6);
  line('M34 14L32 218 M692 603L694 1001 M29 1261Q233 1268 332 1263','#75290888',2);
  line('M25 51L26 535M696 171L695 391M29 1270H550','#f9dc9aaa',3);
},1.5);
const halo=layer(780,780,()=>{
  g.translate(390,390);
  shine(0,0,302,'#fffff8','#fffceadb','#fffce448','#fff7db00');
  for(let i=0;i<16;i++){
    at(0,0,i*PI/8);
    const l= i%2 ? range(192,244):range(230,291);
    for(let n=0;n<11;n++){
      const b=14+n*3.1,q=l+n*2;
      path(`M50 ${-b}Q125 ${-b} ${q} 0 Q140 ${b} 50 ${b}Z`,linear(113,0,q,0,'#fffef656','#fffef63d','#fff9ec00'));
    }
    rest();
  }
  shine(0,0,223,'#fffdebff','#fff8e6e5','#fffced00');
});
const gilding=layer(500,500,()=>{
  g.translate(250,250);
  oval(0,0,225,225,radial(-24,17,280,'#e8bd6d','#e2aa4f','#cc7c30'));
  save();
  const mask=new Path2D();mask.arc(0,0,224,0,Tau);g.clip(mask);
  for(let i=0;i<100;i++){
    at(range(-18,20),range(-12,10),rand()*Tau);
    const r=range(3,260),length=range(.25,2.1);
    const q=new Path2D();
    q.arc(0,0,r,0,length);q.quadraticCurveTo(cos(length)*r*.65,sin(length)*r*.68,cos(length*.36)*r*.76,sin(length*.36)*r*.72);
    q.closePath();
    fade(range(.04,.44));
    paint(q,rand()>.49?'#fcdd8c45':'#b6652033');
    rest();rest();
  }
  path('M-141 11Q-145 98 -34 147L-86 94Z M-126 123 L-76 147L-44 168Z','#ffeaa440');
  path('M-19 -15Q-22 -63 5 -67L47 -71Q-14 -73 -19 -15M121 -38Q142 37 81 99L112 78Z','#ae581537');
  coarseNoise(275,270,24,.10,[152,73,4]);
  rest();
});
function sun(t,k){
  at(361,347);
  const blaze=1-smooth(8.11,8.77,t);
  const pulse=sin(4.5*t)*.025;
  fade(.89+blaze*.10+pulse);stamp(halo,-392,-392,784,784);rest();
  fade(.44+.54*blaze);
  shine(0,0,285,'#fffbed','#fffceea8','#fff9dd00');rest();
  wheel();
  oval(.2,-.4,88.4,88.8,'#fff6d7','#9e441d',5.5);
  stamp(gilding,-76,-76,152,152);
  oval(.1,-.3,69,69.5,null,'#a34a24',6.3);
  if(blaze){
    fade(blaze);
    shine(0,0,212,'#fffef6fa','#fffbe658','#ffe89a00');
    shine(0,0,86,'#fff','#fffeef','#fff7aadd','#fff2a700');
    rest();
  }
  rest();
}
function symbols(t){
  let b=smooth(7.21,7.63,t);
  if(b>0){
    fade(b);at(579,264+103*(1-b),key(t,[7.1,-.12,7.42,.09,7.84,.77,8.32,1.16,8.85,1.00,9.3,.99,10.2,1.03]),.62+.38*b);
    path('M17 -5L119 -5Q127 -5 125 3L124 6L116 6L116 22L106 22L106 12L97 12L97 22L87 22L87 6L16 6Z','#d08a34','#80310d',4);
    oval(0,0,21.5,28,'#ce8532','#85320e',4,-.14);oval(0,0,10.3,16,'#f8dd8e','#8d3916',3.6,-.14);
    line('M24 -1H118 M-16 -5Q-14 -21 -2 -22','#fac868c4',2.2);rest();rest();
  }
  b=smooth(7.38,7.83,t);
  if(b>0){
    fade(b);at(604,572-107*(1-b),0,b,b);
    const s=6*sin(8*t),r=4*sin(12*t-1);
    tempera(`M0 0 C-46 -2 -69 -53 -42 -96 Q-44 -75 -35 -68 C-38 -100 -14 -105 -22 -132 Q-10 -119 -13 -100 C7 -123 1 -136 ${-8+s} -165 C27 -134 9 -106 21 -83 Q34 -103 ${29+r} -121 C53 -99 35 -86 42 -71 L49 -81 C61 -38 40 -1 0 0Z`,'#b85c26','#78240a',5);
    path(`M0 -2 C-28 -4 -36 -30 -17 -51 Q-18 -38 -10 -34 Q-4 -63 ${3+s*.6} -91 C3 -65 21 -52 10 -30 Q22 -32 21 -45 C31 -26 22 -6 0 -2Z`,'#ffe095','#852a0e',3.6);
    rest();rest();
  }
  b=smooth(8.02,8.81,t);
  if(b){
    fade(min(1,b*3));at(121-51*(1-b),499+34*(1-b),0,.2+.8*b,.2+.8*b);
    const fill='#f8dc92',stroke='#792709';
    path('M-6 -24 Q-25 -22 -32 -36 Q-34 -58 -45 -68 Q-73 -99 -50 -130 Q-54 -99 -38 -74 Q-68 -92 -68 -108 Q-76 -82 -45 -53 Q-69 -62 -77 -77 Q-72 -50 -45 -39 Q-61 -38 -73 -47 Q-66 -30 -40 -22 L-60 -20 Q-49 -10 -32 -9 L-43 -1 Q-29 5 -18 -3 L-27 4 Q-23 13 -7 4Z',fill,stroke,3.8);
    path('M17 -25 Q24 -34 48 -45 Q85 -63 89 -80 Q94 -52 67 -32 Q90 -40 101 -56 Q98 -28 66 -16 Q81 -16 94 -21 Q86 -5 58 -3 Q70 4 80 2 Q72 14 48 10 L59 18 Q43 20 32 13 L42 23 Q25 23 14 11Z',fill,stroke,3.6);
    path('M-20 -17 Q-5 -24 4 -26 Q8 -29 9 -47 Q0 -46 -4 -53 L7 -53 L0 -63 Q9 -59 15 -59 Q25 -66 31 -60 Q40 -60 44 -54 Q23 -54 27 -32 L32 -16 Q35 12 10 29 Q-9 43 5 69 Q15 87 12 105 Q7 88 -6 70 Q8 109 -11 131 Q-9 105 -17 78 Q-13 128 -37 144 Q-22 115 -30 80 Q-33 113 -55 121 Q-41 110 -41 86 Q-39 69 -26 57 Q-44 65 -53 86 Q-51 54 -26 38 Q-7 25 -11 4 L-20 1',fill,stroke,3.6);
    path('M-23 -20L-2 -26Q15 -23 28 -21L30 -6L11 9L-16 0Z',fill);
    dot(24,-55,2.4,stroke);rest();rest();
  }
}

