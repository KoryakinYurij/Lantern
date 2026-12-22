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

// Two serial masses per garment. Sampling a precomputed trajectory makes seeks order independent.
function bakeCloth(shot,actor,index){
  const hz=120, count=Math.ceil(shot.seconds*hz)+2;
  const mid=new Spring({x:0,y:0},170,19), hem=new Spring({x:0,y:0},116,12);
  const samples=new Float32Array(count*3);
  const phase=actor.phase??index*.081, id=film.seed+index;
  for(let i=-hz;i<count;i++){
    const t=i/hz,u=t+phase;
    const wind=value(shot.wind, Math.max(0,t),.64);
    const gust=clamp(.53+.33*sin(6.6*u)+.115*sin(10.3*u+1.6)+.19*noise1(1.7*u,id));
    const a=mid.step({x:wind*gust,y:wind*sin(7.7*u)},1/hz);
    const b=hem.step(a,1/hz);
    if(i>=0)samples.set([clamp(a.x),clamp(b.x),b.y],3*i);
  }
  return time=>{
    const f=clamp(time/shot.seconds)*shot.seconds*hz,i=Math.floor(f),p=i*3;
    return [0,1,2].map(j=>mix(samples[p+j],samples[p+j+3],f-i));
  };
}

