# Wind regression — visual parity plan

**Immutable input:** C at ee1b741, original 720×1280; the reviewed flat-bottom gap (table edge X minus flat-bottom-right X) is −5.84 logical px at 7.90 s. Existing opening, fan, air, room, drift keys, final zoom and 8 s chronology define the film. Use identical logical viewport and seek times; C uses the original deterministic procedural seeds.

**Highest-risk claim:** One scale change really changes the drawn hull and not just reporting, while support and signed overhang do not drift. Prove this first with Chrome capture of the actual filled hull Path2D and actual canvas pixels; the engine's declared named point checks are a useful independent cross-check but not sufficient on their own.

- [x] Write the comparison before migrating. It must reject missing output, a no-op scale edit, and a deliberately loose contact. Keep original C unchanged.
- [x] Build one author-side scene. Declare the tabletop line from its rendered endpoints; generate hull, contact support, artwork, shadows and probes from shared data; use one motor event for switch, spin and wind. Preserve the normalized wind, fan body, motion order, final camera and old C scale.
- [x] Build 100% and 125% using the same single scalar line and run kit QA separately. Require on-table support throughout (including rocking extrema), a switch-off shared with the event at 5.38 s, and both signed final gaps near −5.84. Require true filled hull width and height in the expected 1.25 ratio.
- [x] Render original, 100% and 125% at 0, 2.85, 5.32, 5.60, 6.65, 7.90. Compare identical pixels outside a conservative boat-and-shadow rectangle in the edited films and inspect first/contact/end on mobile. Check seek repeatability and restart/play while offline. No aesthetic pass from geometry alone.
- [x] Record local edit versus intentional parity exceptions and unmeasured art judgements in one evidence note. If a probe and a raster disagree, stop and fix the rig/probe relation, not the threshold.
