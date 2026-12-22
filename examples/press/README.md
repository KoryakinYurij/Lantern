# The Vesper press

An open Lantern 0.2 author example, not a held-out benchmark. Plan: fit the side-profile action around the press throat; derive the slider from a fixed-length linkage and place the die by its working face. The same contact window holds the lever and develops the seal from pressure. Keep the ticket unmarked until that event. A matching angle and raking light on the paper carry the hard cut into the macro.

Verify the blank/feed, actual dwell, visible gap before the ticket moves, exit with the same mark, and readable raised relief in the macro. Named anchors check where the drawn parts meet; they do not prove any visual criterion. The highest-risk visual is that the macro looks printed rather than embossed: confirm a rising highlight, a darker opposite shoulder and a matching pre-cut seal, not a bright color change.

Open the [released offline film](../../outputs/Workshop/v02/press-film.html) directly in a browser. The [stills](../../outputs/Workshop/v02/press-sheet.jpg) and [verification record](../../outputs/Workshop/v02/press-results.json) are separate.

To build your own copy from the repository root, use paths that do not already exist. Change the suffix on a second run; neither tool overwrites evidence:

```sh
node kit/build.cjs examples/press/scene.js press-local-01.html
node kit/qa.cjs press-local-01.html press-local-qa-01
```

The optional browser-only regression is `python examples/press/behavior.py press-local-01.html` (Python Playwright required).
