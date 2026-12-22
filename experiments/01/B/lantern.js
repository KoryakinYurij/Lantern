// Lantern / independent 2D experiment. No external files.
function Lantern(canvas) {
  'use strict';
  const ctx=canvas.getContext('2d',{alpha:false}),W=720,H=1280;
  const mix=(a,b,t)=>a+(b-a)*t,clamp=x=>Math.max(0,Math.min(1,x));
  const ease=(a,b,t)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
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
/* Adapted to plain JS from Papermotion, src/core/random.ts and src/core/Spring.ts
   https://github.com/francozanardi/papermotion/tree/1c2e56658e2514f7341ab9912c3df7afc2832daf
MIT License

Copyright (c) 2026 Franco Zanardi

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

*/
/** Integer hash to [0, 1): stateless randomness for things that must not depend on history (rain drops). */
function hash(n) {
  let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

/** Smooth 1D value noise in [-1, 1]. */
function noise1(x, seed = 0) {
  const i = Math.floor(x), f = x - i;
  const u = f * f * (3 - 2 * f);
  const a = hash(i * 374761 + seed * 668265);
  const b = hash((i + 1) * 374761 + seed * 668265);
  return (a + (b - a) * u) * 2 - 1;
}

function fbm1(x, seed = 0, octaves = 3) {
  let sum = 0, amp = 0.5, freq = 1, norm = 0;
  for (let o = 0; o < octaves; o++) {
    sum += noise1(x * freq, seed + o * 17) * amp;
    norm += amp; amp *= 0.5; freq *= 2;
  }
  return sum / norm;
}

/** Seeded PRNG (mulberry32). Every random choice in a scene should come from one of these. */
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class Spring {
  vel = { x: 0, y: 0 };
  constructor(pos,stiffness,damping){this.pos=pos;this.stiffness=stiffness;this.damping=damping}
  step(target,dt) {
    const ax = this.stiffness * (target.x - this.pos.x) - this.damping * this.vel.x;
    const ay = this.stiffness * (target.y - this.pos.y) - this.damping * this.vel.y;
    this.vel.x += ax * dt; this.vel.y += ay * dt;
    this.pos.x += this.vel.x * dt; this.pos.y += this.vel.y * dt;
    return this.pos;
  }
}
  // Stable identity is independent of paint order.
  function seed(id) {
    let v=2166136261;
    for(const ch of String(id)) v=Math.imul(v^ch.codePointAt(0),16777619);
    return v>>>0;
  }
  function repeat(id,count,paint){
    for(let i=0;i<count;i++)paint(i,rng(seed(id+'/'+i)));
  }
  // Unit step response. Bake common curves once at a fixed 120 Hz.
  const responses=new Map();
  function spring(age,k=130,damping=14){
    if(age<=0)return 0;
    if(!(k>0&&k<=2000&&damping>=0&&damping<=100))throw Error('spring: 0 < k <= 2000, 0 <= damping <= 100');
    const id=k+':'+damping;
    if(!responses.has(id)){
      const s=new Spring({x:0,y:0},k,damping),p=new Float64Array(120*8+2);
      for(let i=1;i<p.length;i++)p[i]=s.step({x:1,y:0},1/120).x;
      responses.set(id,p);
    }
    const p=responses.get(id),f=Math.min(8,age)*120,i=Math.floor(f);
    return mix(p[i],p[i+1],f-i);
  }
  function scope(fn){ctx.save();try{return fn()}finally{ctx.restore()}}
  function group({x=0,y=0,turn=0,scale=1,sx=1,sy=1,ax=0,ay=0,alpha=1},fn){
    return scope(()=>{
      ctx.translate(x,y);ctx.rotate(turn*Math.PI/180);ctx.scale(scale*sx,scale*sy);
      ctx.translate(-ax,-ay);ctx.globalAlpha*=clamp(alpha);return fn()
    });
  }
  const camera=(x,y,zoom,fn)=>group({x:W/2,y:H/2,ax:x,ay:y,scale:zoom},fn);
  const asPath=d=>typeof d==='string'?new Path2D(d):d;
  function clip(d,fn){return scope(()=>{ctx.clip(asPath(d));return fn()})}
  function shadow(dx,dy,blur,color,fn){
    return scope(()=>{ctx.shadowBlur=blur;ctx.shadowOffsetX=dx;ctx.shadowOffsetY=dy;ctx.shadowColor=color;return fn()})
  }
  function stops(p,colors){
    if(colors.length<2)throw Error('A gradient needs at least two colors');
    colors.forEach((v,i)=>p.addColorStop(i/(colors.length-1),v));return p
  }
  const linear=(x,y,x2,y2,...colors)=>stops(ctx.createLinearGradient(x,y,x2,y2),colors);
  const radial=(x,y,r,...colors)=>stops(ctx.createRadialGradient(x,y,0,x,y,r),colors);
  const textures=new Map();
  function grain(kind){
    if(textures.has(kind))return textures.get(kind);
    const tile=document.createElement('canvas'),s=320,r=rng(seed('surface/'+kind));
    tile.width=tile.height=s;
    const g=tile.getContext('2d'),img=g.createImageData(s,s);
    for(let i=0;i<img.data.length;i+=4){
      const v=r()-.5,shade=v>0?255:24;
      img.data[i]=shade;img.data[i+1]=shade;img.data[i+2]=shade;
      img.data[i+3]=Math.floor(Math.abs(v)*145)
    }
    g.putImageData(img,0,0);
    for(let i=0;i<1000;i++){
      const x=r()*s,y=r()*s,dist=2+r()*(kind==='brush'?42:6);
      g.strokeStyle=r()>.5?'#fffbd730':'#200d0626';g.lineWidth=.25+r()*(kind==='brush'?2:.65);
      g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+dist*.45,y+2*r(),x+dist,y+(kind==='brush'?-dist*.38:r()*4-2));g.stroke()
    }
    const texture=ctx.createPattern(tile,'repeat');textures.set(kind,texture);return texture;
  }
  const material=(color,amount=.32,kind='paper')=>({color,amount,kind,texture:true});
  function path(d,fill,stroke,width=2){
    const p=asPath(d);
    if(fill!=null){
      ctx.fillStyle=fill.texture?fill.color:fill;ctx.fill(p);
      if(fill.texture&&fill.amount>0)scope(()=>{
        ctx.globalAlpha*=clamp(fill.amount);ctx.shadowColor='transparent';ctx.fillStyle=grain(fill.kind);ctx.fill(p)
      })
    }
    if(stroke!=null&&width>0){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke(p)}
    return p;
  }
  function rect(x,y,w,h,fill,stroke,width,r=0){
    const p=new Path2D();p.roundRect(x,y,w,h,r);return path(p,fill,stroke,width)
  }
  function oval(x,y,rx,ry,fill,stroke,width){
    const p=new Path2D();p.ellipse(x,y,rx,ry,0,0,Math.PI*2);return path(p,fill,stroke,width)
  }
  function line(x1,y1,x2,y2,stroke,width=2){
    const p=new Path2D();p.moveTo(x1,y1);p.lineTo(x2,y2);return path(p,null,stroke,width)
  }
  const points=new Map();
  function point(name,x=0,y=0){
    const p=ctx.getTransform().transformPoint({x,y});
    points.set(name,[p.x,p.y]);return [p.x,p.y]
  }
  function gap(a,b){
    const p=points.get(a),q=points.get(b);
    if(!p||!q)throw Error('Mark both points before measuring');
    return Math.hypot(p[0]-q[0],p[1]-q[1])
  }
  const L=Object.freeze({ctx,W,H,mix,ease,key,spring,repeat,
    random:id=>hash(seed(id)),noise:(id,t)=>noise1(t,seed(id)),
    group,camera,clip,shadow,linear,radial,material,path,rect,oval,line,point,gap});
  function render(t,draw){
    points.clear();
    ctx.reset();ctx.lineJoin='round';ctx.lineCap='round';
    ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);
    scope(()=>draw(t,L));
    return Object.fromEntries(points)
  }
  return {render,L};
}
