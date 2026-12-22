function crystal(t,flash){
  const x=key(t,[12,437,12.18,397,12.41,360,12.82,356,13.07,359,15.57,359]);
  const y=key(t,[12,352,12.2,430,12.48,615,12.67,600,13.06,540,13.44,565,14.48,624,15.57,624]);
  const a=key(t,[12,.073,12.45,.017,13.2,-.007,14.8,.002]);
  const heat=key(t,[12,.9,12.44,1,12.75,.93,13.08,.24,13.88,.37,14.4,.51,14.87,.91,15.57,.82]);
  at(x,y,a);
  fade(.16+.51*heat);
  for(let i=0;i<16;i++){
    const s=i*3;
    g.beginPath();g.roundRect(-75-s,-130-s,150+2*s,260+2*s,s*.85+5);
    g.fillStyle='#ffce231b';g.fill();
  }
  rest();
  const shape=path('M-74 -133L74 -130L73 130L-75 132Z',linear(-72,0,76,0,'#cd8c21','#efd067','#c18920'),'#b06a1e',4);
  path('M-73 -132L74 -130L29 -85L-29 -84Z',linear(0,-132,0,-80,'#f8d86a','#c79623'));
  path('M-73 131L-29 85L29 85L74 131Z',linear(0,84,0,134,'#d59d2b','#eec351','#b67515'));
  path('M-29 -85L29 -84L29 85L-29 85Z',linear(0,-85,0,86,'#e7bd4d','#ffe991','#f9d464'));
  brushed(shape,1-heat*.9);
  fade(heat*.46);paint(shape,'#ffec5a');rest();
  const facet='M-74 -133L74 -130L73 130L-75 132Z M-74 -133L-29 -85L29 -84L74 -130M73 130L29 85L-29 85L-75 132M-29 -85V85M29 -84V85';
  fade(heat);
  for(let i=1;i<=5;i++)line(facet,'#fff78b30',5+i*i*1.14);
  rest();
  fade(.49+.51*heat);line(facet,'#fffcc1',3+3.1*heat);rest();
  line('M-73 -77L-74 130L-28 85V-79 M29 84V-82L73 -130 M-71 -131L53 -129','#fffceaaf',1.8);
  rest();
}
function burst(t,flash){
  if(t<14.19)return;
  at(361,599);
  fade(flash);
  shine(0,0,324,'#fff','#fffde8ad','#fff7cc69','#fff6b100');
  shine(0,0,111,'#fff','#fffefa','#fff8dc96','#fff8da00');
  rest();
  const f=smooth(14.55,14.95,t);
  const a=key(t,[14.52,0,14.94,.97,15.09,1,15.4,.57,15.57,.38]);
  const rays=[-.25,-.11,.16,.34,.67,1.08,1.41,1.67,1.98,2.29,2.72,3.04,3.24,3.46,3.67,4.14,4.52,4.91,5.25];
  for(let i=0;i<rays.length;i++){
    at(0,0,rays[i]+.014*sin(i*1.7+t*2));
    const L=(411+178*abs(sin(rays[i]))+71*sin(i*45))*f, w=(.6+pow(sin(i+7),2)*.5);
    for(let j=0;j<5;j++){
      const b=(1.34+j*j*.19)*a*w;
      fade(a*(j===0?1:.44));
      if(L>1)path(`M61 0L${L*.77} ${-b*3.1}L${L} 0L${L*.72} ${b*3.1}Z`,linear(61,0,L+61,0,'#fffde6','#fffed6','#fffaccab','#fff7b500'));
      rest();
    }
    rest();
  }
  rest();
}
function secondScene(t){
  stamp(temple);
  const flash=key(t,[14.22,0,14.53,.1,14.78,.79,15.04,1,15.15,.85,15.36,.15,15.55,.09]);
  save();g.beginPath();g.rect(81,78,559,1127);g.clip();
  fade(smooth(13.45,14.29,t)*.68);
  oval(360,526,193,253,null,'#fff4c4',25);rest();
  crystal(t,flash);
  palms(t);
  rest();
  if(t<13.13){
    for(let i=0;i<3;i++){
      const p=smooth(12.09+i*.075,12.56+i*.13,t)*(1-smooth(12.55+i*.105,12.86+i*.11,t));
      if(p>0){
        fade(p);shine([112,136,99][i],[100,330,728][i],rangeGlow(p),'#fff','#fff9ecbb','#fffee93d','#fffdea00');rest();
      }
    }
  }
  burst(t,flash);
}
function rangeGlow(p){return 21+59*p}
