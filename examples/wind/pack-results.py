"""Extract a compact JSON report from actual Wind browser and kit QA files."""
from hashlib import sha256
import json
from pathlib import Path
import re
import sys

run, raw, negative_log, output = map(Path, sys.argv[1:5])
suite = json.loads((raw / "comparison.json").read_text())
assert suite["viewport"] == {"width": 720, "height": 1280}
digest = lambda p: sha256(p.read_bytes()).hexdigest()
original = Path("experiments/01/C/film.html")
negative_text = negative_log.read_text()
negative_match = re.search(r"opening true raster hull support displacement ([\d.]+)", negative_text)
assert negative_match, "The negative test must fail the actual raster support check"
old_geometry = json.loads(Path("outputs/Workshop/experiment-01/first/geometry.json").read_text())
result = {
    "purpose": "Known-film regression, not a held-out test",
    "browser": suite["browser"],
    "viewport": suite["viewport"],
    "sampledTimecodesSeconds": [0, 2.85, 5.32, 5.60, 6.65, 7.90],
    "originalC": {
        "sha256": digest(original),
        "visualReviewAt": "outputs/Workshop/experiment-01/review.md",
        "signedGapAt7_90Px": old_geometry["C"][-1]["rightBaseGapAt720"],
        "drawnOpeningHull": suite["films"]["original"]["opening"]["geometry"]["unrotated"]
    },
    "variants": {},
    "pixelAndDrawGeometryComparison": suite["locality"],
    "negativeControl": {"onlyRenderedHullDisplacedLocalY": 4,
                        "firstRasterSupportErrorPx": float(negative_match.group(1)),
                        "detected": True}
}
for id, scale in (("base", "100"), ("edit", "125")):
    meta = suite["films"][id]
    kit = json.loads((run/f"wind-{scale}-qa"/"report.json").read_text())
    assert kit["passed"] and len(kit["checks"])==10
    key = {c["id"]: c for c in kit["checks"]}
    independentlyMeasured = {}
    for shot in suite["locality"]:
        frame = meta[shot]
        p = frame["snap"]["points"]
        metrics = frame["geometry"]["unrotated"]
        independentlyMeasured[shot] = {
            "hullWidthPx": metrics["width"], "hullHeightPx": metrics["height"],
            "rasterSupportedBottomVsTableYPx": frame["geometry"]["posed"]["supportedBottom"] - p["tableSupport"][1],
        }
    result["variants"][scale] = {
        "filmSha256": digest(run/f"wind-{scale}.html"), "kitNumericChecksPassed": len(kit["checks"]),
        "finalSignedGapPx": key["final-signed-overhang"]["measured"],
        "supportSweep": {"count": 161, "stepSeconds": .05,
                         "maxVerticalGapPx": meta["timeline"]["maxSupportGap"],
                         "minInsideTableMarginPx": meta["timeline"]["minSupportMargin"]},
        "motor": {event: meta["timeline"][event] for event in ("rangeBeforeOff", "atOff", "settledOff")},
        "mobile": meta["mobile"], "seekRepeatable": meta["timeline"]["repeat"],
        "actualDrawnHull": independentlyMeasured
    }
output.write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n")
