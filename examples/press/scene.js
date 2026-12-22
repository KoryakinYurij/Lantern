/* Vesper / No. 06. All marks and castings are original Canvas artwork. */
const PRESS = { pivot:[333,473], railX:442, crank:85, rod:143, rest:-27, closed:40, paperY:774,
  feed:[.58,2.38], strike:{on:4.04,off:4.44}, retract:5.52, eject:[4.98,6.52], cut:6.42 };
const film = {
  title:"Vesper No. 06", duration:9.5, width:720, height:1280, scale:1.5,
  shots:[
    {id:"01-feed",t:1.5}, {id:"02-approach",t:3.23,crop:[307,449,368,385]},
    {id:"03-contact",t:4.22,crop:[309,694,265,151]},
    {id:"04-release",t:5.19,crop:[309,630,386,208]},
    {id:"05-exit",t:5.83,crop:[333,669,387,203]},
    {id:"06-rake",t:7.42,crop:[75,348,570,563]}, {id:"07-relief",t:8.61,crop:[105,422,503,423]}
  ],
  checks:[
    {id:"contact-face-to-stock",t:4.22,a:"die.face",b:"ticket.seal",axis:"y",expected:0,tolerance:.15},
    {id:"contact-seal-register",t:4.22,a:"die.face",b:"ticket.seal",axis:"x",expected:0,tolerance:.15},
    {id:"pin-joints-stay-seated",t:3.58,a:"lever.pin",b:"link.top",axis:"y",expected:0,tolerance:.15},
    {id:"die-clears-the-moving-card",t:5.19,a:"die.face",b:"ticket.seal",axis:"y",expected:67,tolerance:4},
    {id:"stock-still-blank-before-pressure",t:3.90,value:"paper.impression",expected:0,tolerance:.01},
    {id:"impression-retained-on-exit",t:5.83,value:"paper.impression",expected:1,tolerance:.01},
    {id:"macro-retains-the-same-impression",t:8.61,value:"paper.impression",expected:1,tolerance:.01}
  ]
};
const PI=Math.PI, rad=a=>a*PI/180, lerp=(a,b,u)=>a+(b-a)*u;
const clamp=v=>Math.max(0,Math.min(1,v));
const ease=(a,b,t)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
const P=new Map();
function path(c,d,f,s,w=1){
  if(!P.has(d)) P.set(d,new Path2D(d));
  const p=P.get(d); if(f){c.fillStyle=f;c.fill(p)} if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke(p)}
}
function line(c,a,b,x,y,s,w=1){
  c.beginPath();c.moveTo(a,b);c.lineTo(x,y);c.strokeStyle=s;c.lineWidth=w;c.stroke();
}
function oval(c,x,y,rx,ry,f,s,w=1){
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,2*PI);
  if(f){c.fillStyle=f;c.fill()} if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke()}
}
function rect(c,x,y,w,h,r,f,s,sw=1){
  c.beginPath();c.roundRect(x,y,w,h,r);
  if(f){c.fillStyle=f;c.fill()} if(s){c.strokeStyle=s;c.lineWidth=sw;c.stroke()}
}
function gr(c,x,y,a,b,...colors){
  const g=c.createLinearGradient(x,y,a,b);
  colors.forEach((v,i)=>g.addColorStop(Array.isArray(v)?v[0]:i/(colors.length-1),Array.isArray(v)?v[1]:v));return g;
}
function spot(c,x,y,r,...colors){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  colors.forEach((v,i)=>g.addColorStop(Array.isArray(v)?v[0]:i/(colors.length-1),Array.isArray(v)?v[1]:v));return g;
}
function type(c,str,x,y,size,color,spacing=0,style="serif"){
  c.fillStyle=color;c.font=size+"px "+style;c.textBaseline="alphabetic";
  if(!spacing){c.fillText(str,x,y);return}
  for(const char of str){c.fillText(char,x,y);x+=c.measureText(char).width+spacing}
}
function bolt(c,x,y,r,a=0){
  oval(c,x+.6,y+1.5,r+1,r+.8,"#101412");oval(c,x,y,r,r,gr(c,x-r,y-r,x+r,y+r,"#8b8064","#393d31","#272b22"),"#a09678",.65);
  c.save();c.translate(x,y);c.rotate(a);line(c,-r*.55,0,r*.55,0,"#171a13",1.3);line(c,-r*.5,1.1,r*.48,1.1,"#a09778",.68);c.restore();
}
function hash(n){let a=(n*2654435761)>>>0;a=Math.imul(a^(a>>>13),0x5bd1e995);return ((a^(a>>>15))>>>0)/4294967296}
let textures;
function surfaces(){
  if(textures)return textures;
  const tile=(kind,w,h)=>{
    const a=document.createElement("canvas");a.width=w;a.height=h;const c=a.getContext("2d");
    for(let i=0;i<4700;i++){
      const n=i*8,x=hash(n)*w,y=hash(n+1)*h;
      const fiber=kind==="paper" && i%5===0;
      c.strokeStyle=(i%2?"rgba(255,230,174,":"rgba(32,18,16,")+(hash(n+2)*.14)+")";
      c.lineWidth=.25+hash(n+3)*.65;c.beginPath();c.moveTo(x,y);
      c.lineTo(x+(fiber?3.5:1.3)*hash(n+4),y+(fiber?2.1:1.3)*(hash(n+5)-.5));c.stroke();
    }
    return a;
  };
  return textures={paper:tile("paper",285,227),stone:tile("stone",291,271)};
}
function texture(c,kind,x,y,w,h,opacity=1){
  c.save();c.globalAlpha*=opacity;c.fillStyle=c.createPattern(surfaces()[kind],"repeat");c.fillRect(x,y,w,h);c.restore();
}
function mechanics(angle){
  const [px,py]=PRESS.pivot,a=rad(angle);
  const x=px+PRESS.crank*Math.cos(a),y=py+PRESS.crank*Math.sin(a);
  return {x,y, slide:y+Math.sqrt(PRESS.rod**2-(PRESS.railX-x)**2)};
}
const OFFSET=PRESS.paperY-mechanics(PRESS.closed).slide;
const FOOT="M23 843 Q43 829 80 825 L578 825 Q623 826 649 849 L662 924 Q656 956 634 965 L57 965 Q36 961 26 944 Z";
const BODY="M59 793 L59 536 C57 383 111 283 203 242 C249 222 308 216 361 226 L492 232 Q530 232 550 258 L578 306 Q592 329 578 349 L556 378 Q546 389 520 390 L422 383 C330 368 268 398 237 461 C217 501 214 553 213 607 L214 788 Z";
const SEAL_LEFT="M0 -91 Q-11 -45 -33 -28 Q-56 -10 -105 0 Q-55 10 -32 29 Q-10 48 0 91 L-11 13 L-30 0 L-11 -13 Z";
const SEAL_RIGHT="M0 -91 Q11 -44 33 -28 Q55 -11 105 0 Q55 11 32 29 Q10 48 0 91 L11 13 L30 0 L11 -13 Z";
const CARD="M-224 -130 H224 L224 -100 C208 -93 208 -76 224 -67 V67 C208 76 208 93 224 100 V130 H-224 L-224 100 C-208 93 -208 76 -224 67 V-67 C-208 -76 -208 -93 -224 -100 Z";
function paper(c,mark,glint,macro){
  c.save();c.translate(2.4,6);path(c,CARD,"#564137",null);c.restore();
  c.save();c.translate(.45,3.8);path(c,CARD,"#94775b","#4b3529",1.3);c.restore();
  c.save();c.translate(.25,1.8);path(c,CARD,"#b7a283","#dbbd93",1);c.restore();
  const base=macro?
    gr(c,-240,-147,245,170,[0,"#8f634e"],[.28,"#d4ac85"],[.54,"#e6c6a1"],[.79,"#d9b38b"],[1,"#a06c53"]):
    gr(c,-245,-120,185,170,"#a78969","#e5d1a7","#dfc49a","#ac8461");
  path(c,CARD,base,macro?"#eed4ac":"#f2dcab",macro?.7:1.3);
  c.save();c.clip(P.get(CARD));texture(c,"paper",-235,-143,470,286,macro?.96:.77);
  if(macro){
    const sw=lerp(-350,368,glint);
    c.fillStyle=gr(c,sw-120,-37,sw+135,29,[0,"#fff0c800"],[.41,"#fff0c809"],[.58,"#fff0c849"],[.69,"#fff0c815"],[1,"#fff0c800"]);
    c.fillRect(-235,-141,470,282);
  }
  if(mark>0){
    c.globalAlpha*=mark;
    for(const shape of [SEAL_LEFT,SEAL_RIGHT]){
      c.save();c.translate(1,4.2);path(c,shape,macro?"#926147":"#826751",macro?"#9c745a":"#9d866a",macro?2.1:3.3);c.restore();
      c.save();c.translate(-1,-1.7);
      path(c,shape,macro?"#ecc393":"#f1dab0",macro?"#fbe1ae":"#ffe6b7",macro?1.6:2.4);c.restore();
      const p=macro?lerp(-195,196,glint):5;
      const face=gr(c,p-118,-37,p+117,46,[0,"#c39870"],[.35,macro?"#d5a77f":"#bca07a"],[.61,macro?"#f5d4a0":"#ebd3a9"],[.82,"#dfb68a"],[1,"#c89570"]);
      path(c,shape,face,null);
      c.save();c.clip(P.get(shape));texture(c,"paper",-113,-93,226,186,.81);c.restore();
    }
    path(c,"M0 -16 L9 0 L0 16 L-9 0 Z","#a47d61","#f8daaa",macro?.9:1.7);
  }
  c.restore();
}
function room(c){
  c.fillStyle=gr(c,0,0,720,1280,"#211e1d","#4a3e34","#2c2d29","#141a17");c.fillRect(0,0,720,1280);
  c.fillStyle=spot(c,203,308,680,[0,"#af624c56"],[.45,"#623e3644"],[1,"#17181900"]);c.fillRect(0,0,720,1115);
  for(const x of [115,308,687]){
    c.fillStyle=gr(c,x-12,0,x+13,0,"#0d131100","#1018154f","#c4a68319","#91826800");c.fillRect(x-12,0,25,928);
  }
  path(c,"M575 0 H720 V250 L425 196 Z",gr(c,605,30,572,246,"#bebc8324","#ceaa7d00"));
  line(c,0,921,720,916,"#c0a37630",2);
  c.fillStyle=gr(c,0,898,160,1190,"#4d483b","#37352c","#292624","#1e211e");c.fillRect(0,925,720,355);
  for(let i=0;i<22;i++){
    const x=hash(i+89)*720,y=948+hash(i+131)*322;
    line(c,x,y,x+44+hash(i+39)*121,y+hash(i+96)*4,i%3?"#d3b18a0d":"#11181329",1+hash(i+9)*2);
  }
  texture(c,"stone",0,0,720,1280,.68);
  oval(c,341,974,373,80,spot(c,341,974,362,"#0d1312","#111818a8","#151b1800"));
}
function casing(c){
  c.save();c.translate(19,5);
  path(c,BODY,gr(c,71,217,450,777,"#334038","#23322e","#111d1d"),"#101a19",3);c.restore();
  path(c,BODY,gr(c,82,306,416,721,[0,"#58645a"],[.29,"#384e47"],[.57,"#203b36"],[1,"#162b2a"]),"#122223",4);
  c.save();c.clip(P.get(BODY));texture(c,"stone",46,203,548,605,.7);
  path(c,"M64 538 C66 383 118 283 207 245 C263 222 345 229 369 234 L493 241 Q527 239 541 265 L565 306",null,"#bdab7867",2.5);
  path(c,"M73 536 C78 390 121 304 204 265 C249 245 298 244 354 246 L486 252 Q519 253 530 271 L553 307",null,"#22352d",4);
  path(c,"M134 385 C172 319 236 292 295 291 L396 293",null,"#a5a07b4f",2);
  path(c,"M215 673 V594 C212 523 232 458 283 412 C341 360 412 367 453 373 L543 374",null,"#8399775d",2.4);
  for(let i=0;i<43;i++){
    const x=74+hash(i+624)*510,y=233+hash(i+738)*560;
    line(c,x,y,x+hash(i+832)*2.6,y+.55,i%2?"#bba46d4a":"#1224258e",.6+hash(i+935));
  }
  c.restore();
}
function badge(c){
  const plate="M278 268 H476 L487 279 V328 L476 339 H278 L267 328 V279 Z";
  c.save();c.translate(0,2);path(c,plate,"#172723");c.restore();
  path(c,plate,gr(c,276,269,478,342,"#a39163","#665941","#4b4230"),"#203226",1.1);
  path(c,"M279 271 H474 L483 281 V326 L475 335 H279 L271 326 V281 Z",null,"#d5bc83",.85);
  bolt(c,277,303,3.6,.47);bolt(c,478,303,3.6,-.4);
  type(c,"V E S P E R",296,303,23,"#f0d7a2",1);
  type(c,"P R E S S   W O R K S",306,322,9.25,"#ecd5a2",1.05,"sans-serif");
}
function stand(c){
  c.save();c.translate(18,-7);path(c,FOOT,gr(c,20,843,630,970,"#364036","#101c1b"),"#17231f",3);c.restore();
  path(c,FOOT,gr(c,0,827,0,977,[0,"#546056"],[.21,"#2d473c"],[.40,"#263e38"],[.73,"#294039"],[1,"#172724"]),"#152723",3.3);
  c.save();c.clip(P.get(FOOT));texture(c,"stone",15,819,657,167,.73);
  path(c,"M40 937 L72 935 H615 L640 929",null,"#9f97714a",1.9);
  c.restore();
  rect(c,297,863,123,53,4,"#152723","#616350",1.6);rect(c,302,866,113,47,3,gr(c,300,868,411,914,"#7c7354","#524634","#584a35"),"#b2a079",1.2);
  bolt(c,309,889,3.25,.25);bolt(c,406,889,3.25,-.4);
  type(c,"No. 06",324,899,24,"#edd3a0",.7);
}
function wheel(c,t,motion){
  const x=163,y=511,r=125;
  c.save(); c.translate(x+9,y+6);
  oval(c,0,0,r+7,r+7,"#241c1b","#151b17",4);
  c.restore(); c.save(); c.translate(x,y);
  c.rotate(rad(-19-162*motion-248*ease(4.98,6.47,t)));
  for(let i=0;i<5;i++){
    c.save();c.rotate(i*2*PI/5);
    path(c,"M-15 -19 Q-11 -50 -17 -80 L-22 -110 L8 -115 Q9 -79 13 -59 L22 -22 Z",gr(c,-19,-65,21,-65,"#af6f55","#744638","#482b2a"),"#442d29",1.3);
    path(c,"M-12 -22 Q-6 -68 -19 -105",null,"#dfa2817d",1.2);
    c.restore();
  }
  oval(c,0,0,r,r,null,"#401f20",19);
  oval(c,0,-1,r-2,r-2,null,gr(c,-107,-88,99,145,"#a56951","#94503e","#673629","#7a3d32"),13);
  oval(c,0,-2,r-9,r-9,null,"#e6a0796c",1);
  oval(c,0,0,r+3,r+3,null,"#dcac857d",1.4);
  oval(c,0,0,37,37,gr(c,-28,-36,38,33,"#9b614b","#69382e","#3b2425"),"#b17b62",1.4);
  oval(c,0,0,22,22,gr(c,-18,-22,15,19,"#867855","#4d4a37","#272e27"),"#968361",1.4);
  bolt(c,0,0,10,.4); c.restore();
}
function bed(c){
  path(c,"M53 749 H665 L717 797 H94 Z",gr(c,129,750,171,801,"#5e6859","#778071","#50594e","#414c43"),"#1e2b27",2);
  path(c,"M94 797 H717 V819 L683 835 H92 Z",gr(c,0,797,0,837,"#657466","#3d5047","#263930","#1a2e28"),"#1b2d26",2);
  path(c,"M106 782 L658 778 L678 789 L116 794 Z",gr(c,157,779,151,793,"#2d3e35","#35493f","#829178","#38483d"));
  path(c,"M351 755 H506 L535 791 H381 Z",gr(c,399,754,459,792,"#313c34","#626553","#5b6355","#333c33"),"#89947b",1);
  path(c,"M360 758 H502 L525 788 H386 Z",null,"#222f28",1.3);
  for(let i=0;i<28;i++){
    const q=hash(i+1921),x=52+q*560,y=751+hash(i+1917)*38,len=6+hash(i+1871)*55;
    line(c,x,y,x+len,y+hash(i+1828)*1.1,i%3?"#b6b5942b":"#272e268c",.7);
  }
  line(c,102,800,710,800,"#c2af8a8c",1.25);
  line(c,117,820,680,820,"#87927756",1);
  for(const xy of [[154,810],[271,810],[614,810],[681,808]]) bolt(c,xy[0],xy[1],3.7,1);
}
function rollers(c,w){
  const x=112,y=740;
  path(c,"M80 747 V686 L97 672 H140 L151 687 V747 Z",gr(c,87,681,148,748,"#4e5e54","#29433a","#1c2927"),"#22332d",2);
  path(c,"M87 697 L117 690 L121 710 L91 726 Z",gr(c,89,697,123,721,"#a28b64","#776043","#4e4335"),"#443b32",1.2);
  oval(c,x,y,24,16,gr(c,x,y-17,x,y+14,"#d0b989","#8d7756","#5b4935","#242620"),"#7f6a4e",1);
  oval(c,x+18,y+3,12,16,gr(c,x+12,y-11,x+26,y+16,"#958262","#514938","#33372d"),"#b49b70",1.1);
  line(c,x+18,y+3,x+18+7*Math.cos(w*9),y+3+9*Math.sin(w*9),"#e2bf8c",1.6);
}
function rodAndLever(c,L,angle,link){
  const [px,py]=PRESS.pivot;
  L.pin({at:[link.x,link.y],anchor:[0,0],turn:Math.atan2(link.slide-link.y,PRESS.railX-link.x)*180/PI},()=>{
    path(c,`M0 -16 H${PRESS.rod} Q${PRESS.rod+17} -16 ${PRESS.rod+17} 0 Q${PRESS.rod+17} 16 ${PRESS.rod} 16 H0 Q-17 16 -17 0 Q-17 -16 0 -16 Z`,
      gr(c,0,-17,0,17,"#9a9677","#676e56","#3b4a3b","#212d26"),"#1b2d25",2);
    line(c,5,-11,PRESS.rod-9,-11,"#ccb99183",1.2);
    L.point("link.top",0,0);L.point("link.bottom",PRESS.rod,0);
    bolt(c,PRESS.rod,0,10,.44);
  });
  L.pin({at:[px,py],anchor:[0,0],turn:angle},()=>{
    path(c,"M-14 -25 Q-1 -41 22 -41 L195 -133 Q224 -148 249 -147 L254 -137 Q216 -122 187 -100 L91 4 Q80 22 63 17 L15 24 Q-6 28 -19 13 Z",
      gr(c,-12,-30,229,-116,"#694338","#ab7059","#9e6049","#69392f"),"#3b2927",2.7);
    path(c,"M10 -33 L182 -125 Q223 -143 239 -142",null,"#e7a5849c",2.3);
    path(c,"M29 15 L71 12 L174 -94",null,"#3d2927a1",2.1);
    line(c,220,-136,251,-149,"#403328",12);
    c.save();c.translate(258,-149);c.rotate(-.43);
    rect(c,-9,-18,72,37,17,gr(c,0,-21,0,20,"#7b3734","#512625","#2e2222","#3b2220"),"#2b2020",2);
    for(let i=0;i<6;i++)line(c,3+i*8,-11,11+i*8,-11,"#c38b704c",1.1);
    c.restore();
    oval(c,0,0,30,29,gr(c,-20,-24,24,22,"#75806a","#576251","#283b34"),"#273b32",2);
    oval(c,0,0,19,19,gr(c,-8,-14,14,18,"#a59668","#746748","#383a2d"),"#a89369",1);
    bolt(c,0,0,9,.55);bolt(c,PRESS.crank,0,10,-.3);
    L.point("lever.pin",PRESS.crank,0);
  });
}
function guide(c){
  path(c,"M367 349 L509 354 L533 380 L517 450 L375 450 L350 425 L352 379 Z",gr(c,354,362,496,442,"#738173","#48665e","#263e37","#263a34"),"#20332e",2.5);
  path(c,"M377 368 H498 L507 385 V438 H376 Q361 429 365 411 V388 Z",gr(c,377,374,507,437,"#728170","#465d50","#354f40"),"#a5a88794",1.3);
  rect(c,414,417,56,48,5,gr(c,414,0,470,0,"#525843","#9a8f69","#5a5844","#27362e"),"#29352a",2);
  for(const x of [381,492]){bolt(c,x,388,6.5,x*.19);bolt(c,x,424,6.5,x*.39)}
}
function die(c,L,y,slide){
  L.pin({at:[PRESS.railX,slide],anchor:[0,0]},()=>{
    rect(c,-14,-204,28,232,4,gr(c,-15,0,15,0,"#313c31","#9b9873","#666b55","#3e4c40"),"#2f3c32",1.3);
    rect(c,-20,11,40,26,4,gr(c,-22,0,22,0,"#4c5546","#9f9873","#6c6c54","#323f36"),"#2d3a2f",1.1);
    L.point("slider.pin",0,0);
  });
  L.pin({at:[PRESS.railX,y],anchor:[0,0]},()=>{
    rect(c,-20,-83,40,61,3,gr(c,-22,0,22,0,"#4a3f31","#a78b59","#d0aa67","#6f5539","#4c3f31"),"#443425",1.6);
    path(c,"M-70 -47 L-82 -61 H60 L73 -47 Z",gr(c,-81,-61,71,-48,"#a78e5f","#c6ab77","#846547"),"#c1a473",1);
    rect(c,-70,-47,143,50,3,gr(c,-70,0,73,0,[0,"#7f633e"],[.17,"#b39763"],[.45,"#d3b480"],[.49,"#d9ba84"],[.73,"#ad8d58"],[1,"#625033"]),"#493b2b",1.6);
    path(c,"M-64 2 H67 V14 H-64 Z",gr(c,-66,0,70,0,"#775637","#b38e55","#ad8249","#654b34"),"#48392c",1);
    line(c,-65,-43,67,-43,"#f3d09a",1.35);
    line(c,-65,-2,68,-2,"#5f4b39",1.15);
    // The projected front lip overlaps the front slope of the paper.
    // The registration point is centered under it, on the paper plane.
    line(c,-63,13,66,13,"#af8b53",.8);
    for(let i=0;i<35;i++){
      const xx=-67+hash(i+306)*134, yy=-41+hash(i+967)*27;
      line(c,xx,yy,xx+1+hash(i+411)*8,yy+.1,i%2?"#4d3e234a":"#f1d09c64",.65);
    }
    bolt(c,-55,-28,4.4,-.7);bolt(c,56,-28,4.4,.63);
    L.point("die.face",0,0);
  });
}
function vignette(c,amount=1){
  c.save();c.globalAlpha*=amount;
  c.fillStyle=spot(c,350,582,791,[0,"#090d0d00"],[.52,"#090d0d00"],[.79,"#080a0b38"],[1,"#080a0bd9"]);
  c.fillRect(0,0,720,1280);c.restore();
}
function wide(c,L,t,p,mark){
  room(c);stand(c);casing(c);badge(c);
  const feed=ease(...PRESS.feed,t),out=ease(...PRESS.eject,t);
  wheel(c,t,feed);bed(c);rollers(c,feed+2*out);
  const cardX=lerp(-184,PRESS.railX,feed)+out*470;
  const y=PRESS.paperY;
  const angle=lerp(PRESS.rest,PRESS.closed,p),slide=mechanics(angle);
  const dieY=slide.slide+OFFSET;
  if(cardX>-210){
    c.save();c.globalAlpha=.78;
    oval(c,cardX+16,y+11,180,21,spot(c,cardX,y+12,177,"#121c16aa","#121c1600"));
    c.restore();
  }
  L.pin({at:[cardX,y],anchor:[224,130]},()=>{
    // Paper lives in its own local plane; the (0,0) center is the registration mark.
    c.translate(224,130);c.transform(.67,.018,.273,.142,0,0);
    paper(c,mark,0,false);L.point("ticket.seal",0,0);
  });
  die(c,L,dieY,slide.slide);
  guide(c);
  rodAndLever(c,L,angle,slide);
  vignette(c,.83);
}
function closeup(c,L,t,mark){
  const r=ease(PRESS.cut,9.14,t),g=ease(6.65,8.35,t);
  c.fillStyle=gr(c,75,220,597,1210,"#2f2220","#6f483d","#543a32","#252027");c.fillRect(0,0,720,1280);
  c.fillStyle=spot(c,250,546,675,[0,"#ba7c5462"],[.57,"#b06a5544"],[1,"#a55b3400"]);c.fillRect(0,0,720,1280);
  for(let i=0;i<102;i++){
    const x=hash(i+201)*1000-140,y=hash(i+388)*1420-71;
    line(c,x,y,x+25+hash(i+192)*100,y-18-hash(i+107)*18,i%5?"#bc886913":"#211b1a3b",1+hash(i+43)*1.7);
  }
  texture(c,"stone",0,0,720,1280,.92);
  L.pin({at:[lerp(364,355,r),lerp(654,638,r)],anchor:[0,0],scale:lerp(1.43,1.65,r),turn:lerp(-18,-16,r)},()=>{
    c.transform(1,.02,.165,1,0,0);
    c.save();c.translate(16,28);c.filter="blur(22px)";path(c,CARD,"#1b1515c4");c.restore();
    c.save();c.translate(8,15);c.filter="blur(10px)";path(c,CARD,"#241a18b4");c.restore();
    paper(c,mark,g,true);
    L.point("macro.seal",0,0);
  });
  vignette(c,1);
}
function draw(t,L){
  const c=L.ctx;
  const stroke=L.event(t,PRESS.strike);
  const down=ease(2.56,PRESS.strike.on,t), up=ease(PRESS.strike.off,PRESS.retract,t);
  const press=stroke.active?1:down*(1-up);
  const impression=ease(0,.27,stroke.age);
  L.value("paper.impression",impression);
  if(t<PRESS.cut)wide(c,L,t,press,impression);
  else closeup(c,L,t,impression);
}
