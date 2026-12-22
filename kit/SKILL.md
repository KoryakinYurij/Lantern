---
name: lantern-direct
description: Use when directing or revising a new short vertical Canvas animation with Lantern 0.2.
---

# Lantern director

Make the object and its action legible before adding finish. The scene owns the shapes, motion and cuts. Keep the kit unchanged.

1. **Frame the action.** Name the object, visible cause and visible result in one sentence. Find the first frame where a viewer can tell each one. Block the main silhouette at phone size in flat color. If the action is unclear, change the outline, framing or timing before adding texture.
2. **Attach parts where they meet.** Derive working edges and pivots from local dimensions. Use `L.pin` to place a child anchor on its parent's target. Register each edge where it actually draws with `L.point`. Two copied coordinates can agree while the picture is wrong.
3. **Model the event once.** Use one `{on, off}` for the cause, then derive each response from it with any deliberate delay or decay. Record the finite value that actually drives visible state, such as a drawn gap or opacity, not the intended event label. Compute frames from `t`; key repeated parts by stable IDs, not sibling order.
4. **Review the action, not just the finish.** Build and run QA as in [README.md](README.md). Sample the opening, just before contact, at contact, just after, and the end. Read the full frames at phone size and the contact crop at detail size. Check silhouette, direction of force, changes in light and continuity across the cut. Replay and seek to tell motion problems from composition problems. A numeric pass proves only the named measurements; if you cannot see the film, say which judgments are pending.
5. **Make the test catch a real break.** In a separate scratch copy, break the link or delay the visible response while leaving the expectation fixed. Expect a nonzero QA result for that exact check. Restore it and check the pass in a new destination. When revising, compare the same moments and framing before and after; look for changes outside the requested edit.

Return the scene and standalone HTML, plus the inspector report and relevant still or crop. Separate measured results from visual judgments and open questions.
