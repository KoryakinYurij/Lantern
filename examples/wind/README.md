# Wind on the table · 0.2 regression

[100% film](../../outputs/Workshop/v02/wind-100.html) · [125% film](../../outputs/Workshop/v02/wind-125.html) · [matched visual sheet](../../outputs/Workshop/v02/wind-sheet.jpg) · [measurements](../../outputs/Workshop/v02/wind-results.json)

**Edit one number:** `BOAT_SCALE` is the only author-facing boat-size control. `make-variants.cjs` builds standard 100% and 125% copies from the same source; it replaces that one literal only, and writes to a new folder. It intentionally refuses to overwrite an existing folder. The room, fan, air, timing and camera are shared.

The painted bottom and the support solver use the same local cubic segments. When the hull rocks over the rim, only the part still over the tabletop can carry it. The table's actual visible edge is the same line used by the arrival pose. The boat, paper folds, clipped shadow and registered probes consequently move together (there are no size-specific positional keys). The shared motor event at 5.38 s drives the return of the switch as the rotor coasts and airflow decays. An analytic spin-up preserves C's original ramp.

### What changed (and what did not)

- **Frozen C → 0.2 at 100%.** Art and shot language stay recognizable: teal room/light beam, brass fan, wooden plane, original glide cues, original close-up. The paper now rocks around its supported geometry rather than a separate height track; the shadow follows that named contact and cannot spill into the void. Flutter stays inside a single revised paper contour. The floating sail highlight is gone; a small clipped paper fold replaces it. The switch now visibly returns off without an abrupt blade stop. Those are intentional parity exceptions, not claims of pixel equality.
- **0.2 at 100% → 125%.** The literal edit scales the actual paper path, folds and shadow. The immutable C final gap was −5.84 logical screen px; the two new signed gaps are both −5.84 px to two decimals. The sign means the *right end of the flat bottom* projects beyond the rim, not that the whole hull has lost its footing. Pixel comparisons in all six matched frames show no changes outside the boat and shadow envelope, including separate room, fan and neighboring tabletop regions.
- **Scope.** Chromium snapshots and a 390×844 mobile layout were inspected by the author. Both films passed offline playback/hold/restart/loop, the 10 kit checks, a 161-position support sweep, and an independent 6-frame measurement of the actual filled Path2D. This is a known regression, not a blind audience or cross-browser test. The painted hull mask was captured/rerasterized; shadow shape was reviewed visually, not judged by a perceptual metric. A negative fixture drops only the actual hull fill 4 local pixels: the registered checks still pass, but the raster check detects ≈4.955 px at opening and rejects it.

### Reproduce

From the repository root with Node 22+, installed Playwright Chromium (or set `LANTERN_CHROMIUM` to an existing executable), and Python with Pillow. The dimension/pixel comparisons are against native Canvas output, not against browser screenshot scaling.

```text
node examples/wind/make-variants.cjs my-wind-run
node kit/qa.cjs my-wind-run/wind-100.html my-wind-run/wind-100-qa
node kit/qa.cjs my-wind-run/wind-125.html my-wind-run/wind-125-qa
node examples/wind/verify.cjs my-wind-run/wind-100.html my-wind-run/wind-125.html my-wind-run/comparison
python examples/wind/make-sheet.py my-wind-run/comparison my-wind-run/wind-sheet.jpg
```

Generate and catch the negative control (the independent verifier should **exit nonzero**):

```text
node examples/wind/make-negative.cjs my-wind-run/negative.js
node kit/build.cjs my-wind-run/negative.js my-wind-run/negative.html
node kit/qa.cjs my-wind-run/negative.html my-wind-run/negative-qa
node examples/wind/verify.cjs my-wind-run/wind-100.html my-wind-run/negative.html my-wind-run/negative-frames > my-wind-run/negative.log 2>&1
python examples/wind/pack-results.py my-wind-run my-wind-run/comparison my-wind-run/negative.log my-wind-run/wind-results.json
```
