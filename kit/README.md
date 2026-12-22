# Lantern 0.2 author kit

Author a short vertical animation as one ordinary JavaScript file. The build embeds it and the Canvas engine into one HTML file that plays offline. No catalog, art assets or sample films are included. Read [SKILL.md](SKILL.md) for the directing workflow, [API.md](API.md) for drawing operations and [CLI.md](CLI.md) for detailed commands.

## Start in a fresh folder

Read the included `lantern-direct` skill directly; nothing needs to be registered. If your host discovers skills by directory name, expose the intact kit as `lantern-direct` in its skills directory so the linked references stay with it. These commands assume the working copy is named `kit`.

Copy only `kit/` into an empty working folder. Put your brief and `scene.js` beside it, not inside it. The build needs Node.js 22+ and no packages. The inspector additionally needs Playwright and Chromium:

```sh
cd kit
npm ci
npx playwright install chromium
cd ..
node kit/build.cjs scene.js film.html
node kit/qa.cjs film.html evidence
```

If Chromium is already installed, you can skip the download and set `LANTERN_CHROMIUM` to its executable path before QA (shell: `export LANTERN_CHROMIUM=/path/to/chromium`; PowerShell: `$env:LANTERN_CHROMIUM = 'C:\path\to\chrome.exe'`). Installation may require network access; the resulting film does not. Choose unused names for the film and evidence folder, with existing parent folders. Open `film.html` directly and `evidence/index.html` to inspect stills and crops; `report.json` records measurements and failures.

## Scene syntax in one operation

This is a geometry probe, not a plot or a visual template. To try it, paste it into `scene.js` alongside the kit.

```js
const film = {
  title: 'Anchor probe', duration: 1, scale: 1.5,
  shots: [{id: 'edge', t: .5, crop: [298, 596, 68, 28]}],
  checks: [{id: 'aligned', t: .5, a: 'target', b: 'edge', axis: 'x', expected: 0, tolerance: .01}],
};
function draw(t, L) {
  const x = 340, y = 610, width = 32 + 16 * t, height = 8;
  L.rect(0, 0, 720, 1280, '#172126');
  L.rect(x, y - 16, 2, 32, '#9ba9ad');
  L.point('target', x, y);
  L.pin({at: [x, y], anchor: [width, height / 2]}, () => {
    L.rect(0, 0, width, height, '#f2d794');
    L.point('edge', width, height / 2);
  });
}
```

Change `anchor: [width, height / 2]` to `anchor: [32, height / 2]` in a scratch copy. At .5 s the observed edge should now be 8 px to the right of the target and the check should fail. Build into a new HTML and QA into a new evidence folder. A number is not a visual check: open the crop and see the difference.

## What the engine sees

- `const film = {title, duration, width, height, scale, shots, checks}` and `function draw(t, L)` are classic-script globals. Use seconds and logical pixels. The defaults are 720 × 1280 at scale 1; scale 1.5 gives 1080 × 1920 backing pixels at those dimensions.
- Draw using `L.rect`, `L.path`, transforms and other [drawing operations](API.md), or Canvas 2D via `L.ctx`. A named point becomes a logical screen coordinate after transforms. Use Lantern transforms, or keep the Canvas transform active when recording the point.
- `L.event(t, {on, off})` gives `{active, age, tail}`; `on` is inclusive and `off` exclusive. A numeric state is `L.value(name, number)`. Observe the same quantity you draw, then set an independent expected value in the check.
- A shot captures a full still and an optional `crop: [x, y, width, height]`. Point checks measure signed `b - a` on one axis; value checks use `{id,t,value,expected,tolerance}`. Missing or nonfinite observations fail QA. It does not infer collisions, material appearance or story clarity from pixels.
- Use only embedded/procedural assets and deterministic time-based drawing. Do not load scripts, fonts or images from the network or neighboring files. Keep finished HTML, review reports and any evaluator-only inputs out of the kit.
