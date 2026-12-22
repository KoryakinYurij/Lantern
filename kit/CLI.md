# Build and inspect

Build with Node.js 22+:

```sh
node kit/build.cjs path/to/scene.js path/to/new-film.html
```

Open the film HTML directly; no server or connection is needed. It loops on ordinary opening, or starts paused on reduced-motion devices. Open with `#t=1.25` to pause at exactly 1.25 seconds. Tap the film, use the transport buttons or use Space to play/pause. The slider seeks and pauses. Arrow keys move 0.1 seconds (Shift: 1 second); Home and End find the boundaries. The restart button retains the current play/pause state.

Run the inspector with Playwright and its Chromium installed (`npx playwright install chromium` from the project). If you already have a compatible Chromium, set `LANTERN_CHROMIUM` to its executable path instead:

```sh
node kit/qa.cjs path/to/new-film.html path/to/new-evidence
```

Both commands require a new destination inside an existing folder. The inspector runs offline and writes `report.json`, `index.html` (an offline gallery of available stills), `still-<id>.png`, and `crop-<id>.png` where requested. Failure exits nonzero and keeps the evidence. It requires at least one shot and one numeric check. IDs must be unique within shots or checks, 1–64 ASCII letters/digits/underscores/hyphens, starting with a letter or digit. Times must be within `[0,duration]`. A crop `[x,y,w,h]` must fit wholly inside the logical canvas. Crop pixels are the backing pixels covering that rectangle, rounded outward if an edge falls between pixels; browser padding, zoom, and device pixel ratio are not included.

A point check measures `b - a` on its axis; a value check measures the single named value. Success means the absolute distance from `expected` is at most `tolerance` and every requested still/check succeeded. A missing point/value is a failure, not zero. Each shot records its named screen-space points, values, and any bounds defined by the author. Bounds are axis-aligned approximations of authored extents, not a traced silhouette or a collision result. An author may compare their overlap as a named numeric value with `L.value(name, L.intersectionArea(a, b))`. Visual judgments like silhouette, readability, and timing feel still need a human viewing the film.
