# Lantern 0.2 · Canvas API

Write ordinary JavaScript: a plain `const film = {title,duration,width,height,scale,shots,checks}` and `function draw(t,L){…}`. Time is seconds. Each frame redraws from time, not from the previous frame. Use a modern browser with Canvas 2D and Path2D.

```js
const film = {
  title: 'Anchor study', duration: 2, width: 720, height: 1280, scale: 1.5,
  shots: [{id:'contact',t:1,crop:[210,460,300,340]}],
  checks: [{id:'aligned',t:1,a:'target',b:'joined',axis:'x',expected:0,tolerance:.01}]
};

function draw(t,L) {
  L.staticLayer('backdrop', 'cream', layer => layer.rect(0,0,L.W,L.H,'#f1e7d8'));
  const joint = [120,0];  // Update this when the geometry changes.
  const at = [360,640];
  L.point('target', ...at);
  L.pin({at,anchor:joint,turn:25*t,scale:1.2}, () => {
    L.rect(0,-14,joint[0],28,'#222e39',null,0,14);
    L.point('joined', ...joint);
    L.bounds('body', 0, -14, joint[0], 28);
  });
}
```

`node kit/build.cjs scene.js film.html` builds one offline HTML. `node kit/qa.cjs film.html new-output-folder` captures the named stills/crops and checks the measurements. The player exposes `window.LanternPlayer.seek(t)` (pauses and returns measurements), `.spec`, `.time()`, `.play()` and `.pause()`.

For direct use, `Lantern(canvas,{width,height,scale})` returns `{L,render(t,draw)}`. Defaults: 720×1280 logical pixels and physical multiplier 1. `scale:1.5` makes 1080×1920 without changing logical coordinates (backing size is rounded). `L.W`, `L.H` are logical dimensions; `L.ctx` is the current native 2D context. The player uses canvas id `screen`. The backing canvas is limited to 16,384 px per side and 16,777,216 pixels total.

## Shapes and paint

- `path(d,fill,stroke,width=2)` draws an SVG path string or Path2D. `rect(x,y,w,h,fill,stroke,width,radius=0)`, `oval(x,y,rx,ry,fill,stroke,width)`, `line(x1,y1,x2,y2,stroke,width)`, and `arc(x,y,r,start,end,stroke,width,{ccw,fill})` return Path2D objects. Arc and group angles are in degrees; zero faces right, positive turns are clockwise. Use `null` to skip fill or stroke.
- `linear(x1,y1,x2,y2,...colors)` and `radial(x,y,r,...colors)` accept CSS colors at equal distances **or** explicit `[position,color]` stops from 0 to 1. For example, `L.linear(0,0,80,0,[0,'#2d3842'],[.2,'#ced4cb'],[1,'#283641'])`.
- `material(fill,amount=.32,kind='paper')` adds deterministic procedural grain inside a fill; use `'paper'` or `'brush'`. `clip(path,fn)` limits the callback to a Path2D or SVG outline.
- `shadow(dx,dy,blur,color,fn)` paints the callback with a native Canvas shadow. `glow(blur,color,fn)` centers it; `maskedShadow(mask,dx,dy,blur,color,fn)` clips **both** the painted source and its shadow to a receiving outline. Shadow offsets and blur are logical screen pixels; they do not follow a group's rotation or camera zoom.
- `staticLayer(id,variant,fn)` caches a transparent full-frame screen-space layer at the current backing resolution. Use it at the layer's normal place in draw order. The callback receives L with its context temporarily redirected; read `L.ctx` inside the callback, not from a saved reference to the main context. Change the variant when any input to the paint changes. A variant is a string, finite number, boolean or null. Layers are screen-space even when called under a camera; call the camera inside the callback and include it in the variant for a frozen world layer. Do not mark measurements or nest another static layer inside the callback. Up to four layer IDs are retained, with one variant per ID. This is a cache, not a way to store animation state.

## Local coordinates and checks

- `group({x=0,y=0,turn=0,scale=1,sx=1,sy=1,ax=0,ay=0,alpha=1},fn)` maps the local anchor `[ax,ay]` to the parent-local `[x,y]`. `sx` and `sy` multiply the common scale. `pin({at:[x,y],anchor:[ax,ay],scale:1,turn:0},fn)` names the same attachment more directly. `camera(centerX,centerY,zoom,fn)` maps the given world position to the center of the logical screen.
- `point('id',x=0,y=0)` returns and records the current transformed logical screen point `[x,y]`, including any camera but not backing scale. `value('id',n)` returns and records a finite number. A name may be recorded only once per frame per category. `gap('a','b')` gives the distance between two marked points in logical screen pixels. Each render returns fresh `{points,values}` records; nothing carries over to another seek.
- `bounds('id',x,y,w,h)` marks the screen-aligned extent of an author-provided rectangle after transforming all four corners, recorded as `snapshot.bounds.id = [x,y,w,h]`. `intersectionArea('a','b')` returns the overlap of two recorded extents in squared logical pixels (edge contact is zero). Emit it with `L.value` for a numeric check. These are bounding boxes, not exact outlines, visibility tests or object collisions.
- `shots`: `{id,t,crop?:[x,y,w,h]}` in logical screen pixels. `checks`: `{id,t,a,b,axis:'x'|'y',expected,tolerance}` measures **b minus a**, or `{id,t,value,expected,tolerance}` checks a named number. Name the actual edge or pivot, not the bounding-box guess. Check relevant poses and both axes when needed. The inspector does not judge silhouette, lighting or story.

## Time and variation

- `mix(a,b,u)` is linear; `ease(start,end,t)` gives smooth 0…1; `key(t,[t0,v0,t1,v1,…])` takes strictly increasing times and holds the ends. `spring(age,k=130,damping=14)` returns a precomputed step response; pass the age from a trigger and multiply by the intended displacement.
- `event(t,{on,off})` returns `{active,age,tail}`: active on `[on,off)`, age since on even after off, tail since off, both floored at zero. Omit off for an ongoing event. Reuse the same event window for related cues rather than keying their switch times separately.
- `spin(t,{on,off,speed=360,coast=0,angle=0})` returns an unwrapped `{angle,speed}` in degrees and degrees per second. It starts at the given speed, then linearly slows to zero during coast, holding the final angle. It works in any seek order. Use `trail(t,{count=4,step=1/60},(previousTime,alpha,i)=>…)` to draw older poses before the main pose; use alpha explicitly for the ghost, and mark diagnostic points only on the main pose. Samples before time zero are skipped.
- `random(id)` is repeatable; `noise(id,t)` is smooth signed noise. `repeat(id,n,(i,rand,identity)=>…)` gives each index its own deterministic sequence. Appending new items does not change existing ones. Use `repeat(id,['stable-a','stable-b'],…)` if inserting or reordering inside a group; seed and returned `identity` then follow the key, not the callback's `i`. For persistent time-dependent variation use `noise(identity,t)`, not fresh randomness per frame.

## Verification

Run the film's QA, then inspect the stills and the motion. Look at least before, during and after contact. The engine regression suite in the full project is separate from this author kit.

Source: Canvas/transform/texture primitives originated in `experiments/01/B/lantern.js`. The retained Papermotion adaptations carry the original MIT notice inline in `engine.js`. No new rendering or physics library is needed.
