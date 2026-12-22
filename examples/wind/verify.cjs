#!/usr/bin/env node
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '../..');
const base = path.resolve(process.argv[2] || root + '/outputs/Workshop/v02/wind-100.html');
const edit = path.resolve(process.argv[3] || root + '/outputs/Workshop/v02/wind-125.html');
const evidence = path.resolve(process.argv[4] || root + '/outputs/Workshop/v02/wind-comparison');
const old = root + '/experiments/01/C/film.html';
const stills = [
  ['opening',0,[260,934,560,1166]], ['wind',2.85,[270,930,585,1166]],
  ['before-off',5.32,[420,930,720,1166]], ['after-off',5.60,[440,930,720,1166]],
  ['edge-contact',6.65,[465,930,720,1170]], ['final',7.90,[214,615,640,934]]
];

function requirePlaywright() {
  for (const candidate of ['playwright', '/opt/codex/cua_node/lib/node_modules/playwright']) {
    try { return require(candidate); } catch (error) { if (error.code !== 'MODULE_NOT_FOUND') throw error; }
  }
  throw Error('Playwright unavailable; install the repo dependency or set NODE_PATH.');
}

// Observe the actual filled hull Path2D. In CSS/physical-independent logical
// pixels: rerasterize that very path, with the drawing transform (including
// the actual scale) and, separately, with only its rotation removed.
async function installHullRecorder(page) {
  await page.addInitScript(() => {
    const nativeFill = CanvasRenderingContext2D.prototype.fill;
    CanvasRenderingContext2D.prototype.fill = function (shape, rule) {
      if (this.canvas.id === 'screen' && this.fillStyle === '#f4ecd8' && shape instanceof Path2D) {
        window.__windHullDraw = {shape,m:this.getTransform(),w:this.canvas.width};
      }
      return nativeFill.apply(this, arguments);
    };
    window.__measureWindHull = (planeEdge) => {
      const o = window.__windHullDraw;
      if (!o) throw Error('Did not intercept the actual cream-paper hull fill');
      const {shape,m,w} = o, density = w / 720;
      const scale = Math.hypot(m.a,m.b) / density;
      const q = 6;
      const tile = document.createElement('canvas');
      tile.width = Math.ceil(232*q*scale); tile.height = Math.ceil(155*q*scale);
      const ctx = tile.getContext('2d',{willReadFrequently:true});
      const cx = tile.width / 2, cy = tile.height * 0.79;
      const limits = posed => {
        ctx.resetTransform(); ctx.clearRect(0,0,tile.width,tile.height);
        if (posed) ctx.setTransform(q*m.a/density,q*m.b/density,q*m.c/density,q*m.d/density,cx,cy);
        else ctx.setTransform(q*scale,0,0,q*scale,cx,cy);
        nativeFill.call(ctx,shape);
        const {data} = ctx.getImageData(0,0,tile.width,tile.height);
        let x0=tile.width,x1=-1,y0=tile.height,y1=-1, underEdgeBottom=-1;
        for (let y=0;y<tile.height;y++) for (let x=0;x<tile.width;x++) {
          if (data[(y*tile.width+x)*4+3]<128) continue;
          x0=Math.min(x0,x); x1=Math.max(x1,x); y0=Math.min(y0,y); y1=Math.max(y1,y);
          if ((x+.5-cx)/q+m.e/density <= planeEdge) underEdgeBottom=Math.max(underEdgeBottom,y);
        }
        if (x0===0 || y0===0 || x1===tile.width-1 || y1===tile.height-1 || x1<0)
          throw Error('Hull mask clipped or empty');
        return {width:(x1-x0+1)/q, height:(y1-y0+1)/q, bottom:(y1+.5-cy)/q + m.f/density,
          supportedBottom: underEdgeBottom<0?null:(underEdgeBottom+.5-cy)/q + m.f/density};
      };
      return {unrotated:limits(false), posed:limits(true)};
    };
  });
}
async function capture(page,file,id,t) {
  const result = await page.evaluate(async ({t, original}) => {
    let snap, geometry;
    if (original) {
      // The C player reads its paused time only on load. Use the same engine
      // and original global author function to seek the original independently.
      const screen = document.querySelector('#screen');
      Lantern(screen).render(t, createFilm());
    } else {
      window.__windHullDraw = null;
      snap = window.LanternPlayer.seek(t);
    }
    geometry = window.__measureWindHull(snap?.points.tablePlaneEdge[0]);
    return {snap,geometry,png:document.querySelector('#screen').toDataURL('image/png')};
  }, {t,original:id==='original'});
  fs.writeFileSync(file,Buffer.from(result.png.split(',')[1],'base64'));
  delete result.png;
  return result;
}
async function main() {
  for (const target of [base,edit,old]) assert(fs.existsSync(target), 'Missing built film: '+target);
  fs.mkdirSync(evidence,{recursive:false});
  const browser = await requirePlaywright().chromium.launch({
    executablePath:process.env.LANTERN_CHROMIUM || process.env.CHROMIUM || undefined,
    args:['--no-sandbox']
  });
  const result={browser:browser.version(), viewport:{width:720,height:1280}, films:{},locality:{}};
  try {
    for (const [id,file] of [['original',old],['base',base],['edit',edit]]) {
      const context=await browser.newContext({viewport:result.viewport, offline:true});
      const page=await context.newPage(), errors=[], requests=[];
      page.on('pageerror', e=>errors.push(String(e)));
      page.on('request', r=>{if (/^https?:/.test(r.url())) requests.push(r.url());});
      await installHullRecorder(page);
      await page.goto(pathToFileURL(file).href + '#t=0');
      result.films[id]={};
      for (const [name,t] of stills) {
        result.films[id][name]=await capture(page,path.join(evidence,id+'-'+name+'.png'),id,t);
      }
      if (id!=='original') {
        result.films[id].timeline=await page.evaluate(() => {
          const player=window.LanternPlayer;
          const sample = t => {
            const {points,values}=player.seek(t);
            return {
              t, supportY:points.hullSupport[1], tableY:points.tableSupport[1],
              signedGap:points.tableEdge[0]-points.hullBaseRight[0],
              supportMargin:points.tablePlaneEdge[0]-points.hullSupport[0],
              values
            };
          };
          const range=Array.from({length:161},(_,i)=>sample(i*.05));
          return {
            duration:player.spec.duration,
            maxSupportGap:Math.max(...range.map(f=>Math.abs(f.supportY-f.tableY))),
            minSupportMargin:Math.min(...range.map(f=>f.supportMargin)),
            rangeBeforeOff:sample(5.379), atOff:sample(5.38), settledOff:sample(5.65),
            repeat:JSON.stringify(player.seek(2.85))===JSON.stringify((player.seek(7.90),player.seek(2.85)))
          };
        });
        const mobile=await context.newPage({viewport:{width:390,height:844}});
        await mobile.setViewportSize({width:390,height:844});
        mobile.on('pageerror', e=>errors.push(String(e)));
        mobile.on('request', r=>{if (/^https?:/.test(r.url())) requests.push(r.url());});
        await mobile.goto(pathToFileURL(file).href);
        const mobileInitial=await mobile.evaluate(() => { const p=window.LanternPlayer; p.seek(0); p.play(); return p.time(); });
        await mobile.waitForFunction(t=>window.LanternPlayer.time()>t+.08,mobileInitial);
        await mobile.evaluate(()=>window.LanternPlayer.pause());
        const paused=await mobile.evaluate(()=>window.LanternPlayer.time());
        await mobile.waitForTimeout(140);
        assert.equal(await mobile.evaluate(()=>window.LanternPlayer.time()),paused, id+' failed to hold pause offline');
        assert.equal(await mobile.evaluate(()=>window.LanternPlayer.spec.duration),8);
        await mobile.locator('#restart').click();
        assert.equal(await mobile.evaluate(()=>window.LanternPlayer.time()),0,id+' restart did not reset position');
        await mobile.evaluate(()=> {const p=window.LanternPlayer;p.seek(7.94);p.play();});
        await mobile.waitForFunction(()=>window.LanternPlayer.time()<.7);
        await mobile.evaluate(()=>window.LanternPlayer.pause());
        result.films[id].mobile={viewport:[390,844],offline:true,pause:true,restart:true,loop:true,pageErrors:0,externalRequests:0};
        for (const [shot,t] of [['opening',0],['wind',2.85],['after-off',5.60],['final',7.90]]) {
          await mobile.evaluate(t=>window.LanternPlayer.seek(t),t);
          await mobile.screenshot({path:path.join(evidence,id+'-mobile-'+shot+'.png')});
        }
      }
      assert.deepEqual(errors,[],id+' page errors');
      assert.deepEqual(requests,[],id+' external requests');
      await context.close();
    }
  } finally {await browser.close();}
  for (const [name] of stills) {
    const a=result.films.base[name], b=result.films.edit[name];
    const byDimension=Object.fromEntries(['width','height'].map(d=>[d,b.geometry.unrotated[d]/a.geometry.unrotated[d]]));
    for (const [d,r] of Object.entries(byDimension)) assert(Math.abs(r-1.25)<.004,name+' actual hull '+d+' ratio '+r);
    result.locality[name]={actualHullRatios:byDimension};
    for (const f of [a,b]) {
      assert(f.geometry.posed.supportedBottom!==null,name+' actual hull completely off tabletop');
      const discrepancy=Math.abs(f.geometry.posed.supportedBottom-f.snap.points.tableSupport[1]);
      assert(discrepancy<=.18,name+' true raster hull support displacement '+discrepancy);
    }
  }
  for (const id of ['base','edit']){
    const frames=result.films[id], timeline=frames.timeline;
    assert(timeline.maxSupportGap<.001,id+' declared support gap '+timeline.maxSupportGap);
    assert(timeline.minSupportMargin>=-.001,id+' declared contact off table '+timeline.minSupportMargin);
    assert(timeline.repeat,id+' non-repeatable seek');
    assert.equal(timeline.duration,8);
    assert.equal(timeline.rangeBeforeOff.values.motorActive,1);
    assert.equal(timeline.atOff.values.motorActive,0);
    assert(timeline.atOff.values.fanSpeed>0,'No blade coast');
    assert(timeline.settledOff.values.fanSpeed<timeline.atOff.values.fanSpeed,'Blade speed did not decay');
    assert.equal(timeline.settledOff.values.knobAngle,-42);
    const p=frames.final.snap.points, signed=p.tableEdge[0]-p.hullBaseRight[0];
    assert(Math.abs(signed - (-5.84)) < .12,id+' lost original signed overhang: '+signed);
  }
  // An independently decoded pixel comparison; every difference must remain
  // inside the per-shot conservative hull + penumbra envelope.
  const pixel=spawnSync('python',['-c',`
import json,sys
from PIL import Image,ImageChops
from pathlib import Path
out={}
for name,_,box in json.loads(sys.argv[1]):
    p=Path(sys.argv[2]); a=Image.open(p/('base-'+name+'.png')).convert('RGB'); b=Image.open(p/('edit-'+name+'.png')).convert('RGB')
    diff=ImageChops.difference(a,b)
    delta=diff.getbbox()
    assert delta is not None, f'{name}: edit is a visual no-op'
    assert all(v>=bound for v,bound in zip(delta[:2],box[:2])) and all(v<=bound for v,bound in zip(delta[2:],box[2:])), f'{name}: unexpected nonlocal pixel changes {delta} outside {box}'
    masks={'room':(14,32,570,460),'fan':(83,591,293,927)}
    if name=='final': masks={'room':(14,32,570,460),'neighboring tabletop':(10,640,185,900)}
    unchanged={}
    for label,region in masks.items():
        d=diff.crop(region)
        assert not d.getbbox(),f'{name}: {label} pixels changed'
        unchanged[label]=(region[2]-region[0])*(region[3]-region[1])
    out[name]={'diffBBox':delta,'allowedEditBounds':box,'unchangedOutsideAllowedBounds':a.width*a.height-(box[2]-box[0])*(box[3]-box[1]),'unchangedPixelsByRegion':unchanged}
print(json.dumps(out))
`,JSON.stringify(stills),evidence],{encoding:'utf8'});
  assert.equal(pixel.status,0,pixel.stderr||pixel.stdout);
  for(const [name,data] of Object.entries(JSON.parse(pixel.stdout))) Object.assign(result.locality[name],data);
  fs.writeFileSync(path.join(evidence,'comparison.json'),JSON.stringify(result,null,2)+'\n');
  console.log('PASS actual drawn hull dimensions, support, switch-off and pixel locality; '+evidence);
}
main().catch(e=>{console.error(e);process.exitCode=1;});
