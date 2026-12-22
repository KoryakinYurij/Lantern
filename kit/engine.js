// Lantern 0.2 / Canvas 2D runtime. Derived from experiments/01/B; no external runtime files.
function Lantern(canvas, options) {
  'use strict';
  const {width: W = 720, height: H = 1280, scale: pixelScale = 1} = options ?? {};
  function finite(n, label) {
    if (!Number.isFinite(n)) throw new TypeError(label + ' must be a finite number');
    return n;
  }
  function positive(n, label) {
    if (finite(n, label) <= 0) throw new RangeError(label + ' must be positive');
    return n;
  }
  positive(W, 'width'); positive(H, 'height'); positive(pixelScale, 'scale');
  const pixelW = Math.round(W * pixelScale), pixelH = Math.round(H * pixelScale);
  if (!pixelW || !pixelH || pixelW > 16384 || pixelH > 16384 || pixelW * pixelH > 16777216) {
    throw new RangeError('width × height × scale: backing canvas must fit 16384 px per side and 16777216 pixels total');
  }
  canvas.width = pixelW; canvas.height = pixelH;
  const screen = canvas.getContext('2d', {alpha: false});
  if (!screen) throw new Error('Lantern needs a Canvas 2D context');
  let ctx = screen;
  // Rounding backing dimensions can make the X and Y physical multipliers slightly different.
  const px = pixelW / W, py = pixelH / H;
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
  function repeat(id, countOrKeys, paint) {
    if (Array.isArray(countOrKeys)) {
      const keys = new Set();
      for (const key of countOrKeys) {
        if (typeof key !== 'string' || !key || keys.has(key)) {
          throw new TypeError('repeat: keys must be distinct nonempty strings');
        }
        keys.add(key);
      }
      countOrKeys.forEach((key, index) => {
        const identity = JSON.stringify([String(id), key]);
        paint(index, rng(seed(identity)), identity);
      });
    } else {
      if (!Number.isSafeInteger(countOrKeys) || countOrKeys < 0) {
        throw new RangeError('repeat: count must be a nonnegative safe integer');
      }
      for (let i = 0; i < countOrKeys; i++) {
        const identity = id + '/' + i;
        paint(i, rng(seed(identity)), identity);
      }
    }
  }

  function event(t, {on, off = Infinity}) {
    finite(t, 'event time'); finite(on, 'event on');
    if (off !== Infinity) finite(off, 'event off');
    if (off < on) throw new RangeError('event off must not precede on');
    return {active: t >= on && t < off, age: finite(Math.max(0, t - on), 'event age'),
      tail: finite(Math.max(0, t - off), 'event tail')};
  }

  // Integral of constant drive followed by a linear coast. No state accumulated between frames.
  function spin(t, {on, off, speed = 360, coast = 0, angle = 0}) {
    const e = event(t, {on, off});
    finite(speed, 'spin speed'); finite(angle, 'spin angle');
    if (finite(coast, 'spin coast') < 0) throw new RangeError('spin coast must be nonnegative');
    if (t < on || on === off) return {angle, speed: 0};
    const run = Math.min(e.age, (off ?? Infinity) - on);
    if (e.active) return {angle: finite(angle + speed * run, 'spin angle'), speed};
    const dt = Math.min(coast, e.tail), fraction = coast ? dt / coast : 1;
    return {
      angle: finite(angle + speed * (run + dt * (1 - fraction / 2)), 'spin angle'),
      speed: speed * (1 - fraction)
    };
  }

  function trail(t, {count = 4, step = 1 / 60} = {}, paint) {
    finite(t, 'trail time'); positive(step, 'trail step');
    if (!Number.isInteger(count) || count < 0 || count > 64) {
      throw new RangeError('trail count must be an integer from 0 to 64');
    }
    for (let i = count; i > 0; i--) {
      const previous = t - i * step;
      if (previous >= 0) paint(previous, 1 - i / (count + 1), i);
    }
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
  const radians = turn => Math.abs(turn) <= Number.MAX_VALUE / Math.PI ? turn * Math.PI / 180 : turn * (Math.PI / 180);
  function group({x=0,y=0,turn=0,scale=1,sx=1,sy=1,ax=0,ay=0,alpha=1},fn){
    finite(x, 'group x'); finite(y, 'group y'); finite(turn, 'group turn');
    finite(scale, 'group scale'); finite(sx, 'group sx'); finite(sy, 'group sy');
    finite(ax, 'group ax'); finite(ay, 'group ay'); finite(alpha, 'group alpha');
    const mx = finite(scale * sx, 'group x scale'), my = finite(scale * sy, 'group y scale');
    return scope(()=>{
      ctx.translate(x,y);ctx.rotate(radians(turn));ctx.scale(mx,my);
      ctx.translate(-ax,-ay);ctx.globalAlpha*=clamp(alpha);return fn()
    });
  }
  function pin({at, anchor = [0, 0], scale = 1, turn = 0}, fn) {
    if (!Array.isArray(at) || at.length !== 2 || !Array.isArray(anchor) || anchor.length !== 2 ||
        ![at[0], at[1], anchor[0], anchor[1]].every(Number.isFinite)) {
      throw new TypeError('pin at and anchor must be [x, y] pairs of finite numbers');
    }
    return group({x: at[0], y: at[1], ax: anchor[0], ay: anchor[1], scale, turn}, fn);
  }
  const camera=(x,y,zoom,fn)=>group({x:W/2,y:H/2,ax:x,ay:y,scale:zoom},fn);
  const asPath=d=>typeof d==='string'?new Path2D(d):d;
  function clip(d,fn){return scope(()=>{ctx.clip(asPath(d));return fn()})}
  function shadow(dx,dy,blur,color,fn){
    return scope(()=>{
      // Native shadows ignore the current transform; offsets/blur are in logical SCREEN pixels.
      ctx.shadowBlur=blur*pixelScale;ctx.shadowOffsetX=dx*px;ctx.shadowOffsetY=dy*py;
      ctx.shadowColor=color;return fn()
    })
  }
  const glow = (blur, color, fn) => shadow(0, 0, blur, color, fn);
  const maskedShadow = (mask, dx, dy, blur, color, fn) => clip(mask, () => shadow(dx, dy, blur, color, fn));
  function stops(p,colors){
    if (colors.length < 2) throw new Error('A gradient needs at least two colors');
    if (colors.every(v => typeof v === 'string')) {
      colors.forEach((v, i) => p.addColorStop(i / (colors.length - 1), v));
    } else {
      for (const stop of colors) {
        if (!Array.isArray(stop) || stop.length !== 2 || !Number.isFinite(stop[0]) ||
            stop[0] < 0 || stop[0] > 1 || typeof stop[1] !== 'string') {
          throw new TypeError('Gradient stops must all be [position, CSS color], with positions from 0 to 1');
        }
        p.addColorStop(stop[0], stop[1]);
      }
    }
    return p;
  }
  const linear=(x,y,x2,y2,...colors)=>stops(ctx.createLinearGradient(x,y,x2,y2),colors);
  const radial=(x,y,r,...colors)=>stops(ctx.createRadialGradient(x,y,0,x,y,r),colors);
  const textures=new Map();
  function grain(kind){
    if(textures.has(kind))return textures.get(kind);
    const tile=canvas.ownerDocument.createElement('canvas'),s=320,r=rng(seed('surface/'+kind));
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
  function arc(x, y, radius, start, end, stroke, width = 2, {ccw = false, fill = null} = {}) {
    const p = new Path2D();
    p.arc(x, y, radius, radians(start), radians(end), ccw);
    return path(p, fill, stroke, width);
  }

  const layers = new Map();
  function staticLayer(id, variant, paint) {
    if (ctx !== screen) throw new Error('staticLayer cannot be nested');
    if (typeof id !== 'string' || !id.trim()) throw new TypeError('staticLayer needs a nonempty id');
    if (variant !== null && typeof variant !== 'string' && typeof variant !== 'boolean' &&
        !Number.isFinite(variant)) {
      throw new TypeError('staticLayer variant must be a string, finite number, boolean or null');
    }
    let entry = layers.get(id);
    if (!entry || !Object.is(entry.variant, variant)) {
      const surface = canvas.ownerDocument.createElement('canvas');
      surface.width = pixelW; surface.height = pixelH;
      ctx = surface.getContext('2d');
      try {
        frameTransform();
        paint(L);
      } finally {
        ctx = screen;
      }
      entry = {variant, surface};
    }
    // One variant per id, four full-size layers maximum. Eviction changes effort, not pixels.
    layers.delete(id);
    layers.set(id, entry);
    if (layers.size > 4) layers.delete(layers.keys().next().value);
    scope(() => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(entry.surface, 0, 0);
    });
  }

  const points = new Map(), values = new Map(), boxes = new Map();
  function metric(kind, collection, name) {
    if (ctx !== screen) throw new Error(kind + ' cannot be marked inside staticLayer');
    if (typeof name !== 'string' || !name.trim()) throw new TypeError(kind + ' needs a nonempty name');
    if (collection.has(name)) throw new Error(kind + ' "' + name + '" was already marked this frame');
  }
  function screenPoint(transform, x, y, label) {
    finite(x, label + ' x'); finite(y, label + ' y');
    const p = transform.transformPoint({x,y});
    return [finite(p.x / px, label + ' screen x'), finite(p.y / py, label + ' screen y')];
  }
  function point(name, x = 0, y = 0) {
    metric('point', points, name);
    const p = screenPoint(ctx.getTransform(), x, y, 'point "' + name + '"');
    points.set(name, p);
    return [...p];
  }
  function bounds(name, x, y, width, height) {
    metric('bounds', boxes, name);
    const label = 'bounds "' + name + '"';
    if (finite(width, label + ' width') < 0 || finite(height, label + ' height') < 0) {
      throw new RangeError(label + ' dimensions must be nonnegative');
    }
    const transform = ctx.getTransform(), p = screenPoint(transform, x, y, label);
    const corners = [p, screenPoint(transform, x + width, y, label),
      screenPoint(transform, x, y + height, label), screenPoint(transform, x + width, y + height, label)];
    const xs = corners.map(c => c[0]), ys = corners.map(c => c[1]);
    const left = Math.min(...xs), top = Math.min(...ys);
    const box = [left, top, finite(Math.max(...xs) - left, label + ' screen width'),
      finite(Math.max(...ys) - top, label + ' screen height')];
    boxes.set(name, box);
    return [...box];
  }
  function intersectionArea(a, b) {
    if (!boxes.has(a)) throw new Error('Missing bounds "' + a + '"');
    if (!boxes.has(b)) throw new Error('Missing bounds "' + b + '"');
    const [x,y,w,h] = boxes.get(a), [u,v,r,s] = boxes.get(b);
    const width = Math.max(0, Math.min(x+w, u+r) - Math.max(x, u));
    const height = Math.max(0, Math.min(y+h, v+s) - Math.max(y, v));
    return finite(width * height, 'intersection area');
  }
  function value(name, n) {
    metric('value', values, name);
    values.set(name, finite(n, 'value "' + name + '"'));
    return n;
  }
  function gap(a,b){
    const p=points.get(a),q=points.get(b);
    if(!p||!q)throw Error('Mark both points before measuring');
    return Math.hypot(p[0]-q[0],p[1]-q[1])
  }

  const L=Object.freeze({
    get ctx() { return ctx; }, W,H,mix,ease,key,spring,repeat,
    random:id=>hash(seed(id)),noise:(id,t)=>noise1(t,seed(id)),
    group,camera,pin,clip,shadow,glow,maskedShadow,linear,radial,material,path,rect,oval,line,arc,
    point,value,gap,bounds,intersectionArea,event,spin,trail,staticLayer
  });
  function frameTransform() {
    ctx.setTransform(px, 0, 0, py, 0, 0);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  }
  let drawing = false;
  function render(t, draw) {
    finite(t, 'render time');
    if (drawing) throw new Error('render cannot be called from inside draw');
    points.clear(); values.clear(); boxes.clear();
    ctx.reset();
    frameTransform();
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    drawing = true;
    try {
      scope(() => draw(t, L));
      const snapshot = {points: Object.fromEntries(points), values: Object.fromEntries(values)};
      if (boxes.size) snapshot.bounds = Object.fromEntries(boxes);
      return snapshot;
    } finally {
      drawing = false;
    }
  }
  return {render,L};
}
