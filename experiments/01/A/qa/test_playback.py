import sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = Path(__file__).resolve().parent / "shots"
OUT.mkdir(parents=True, exist_ok=True)
FILM = (ROOT / "film.html").as_uri()
chrome = r"C:\Program Files\Google\Chrome\Application\chrome.exe"

results = []
def check(name, ok, detail=""):
    results.append((name, ok, detail))
    print(("PASS " if ok else "FAIL ") + name + (" :: " + detail if detail else ""))

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=chrome, headless=True, args=["--allow-file-access-from-files"])
    ctx = browser.new_context(viewport={"width": 540, "height": 960}, device_scale_factor=2)
    page = ctx.new_page()
    reqs = []
    errors = []
    page.on("request", lambda r: reqs.append(r.url))
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append("console." + m.type + ": " + m.text) if m.type == "error" else None)

    page.goto(FILM, wait_until="load")
    page.wait_for_timeout(1200)

    info = page.evaluate("""() => {
      const c = document.getElementById('film');
      const r = c.getBoundingClientRect();
      return {
        t: window.__film.time, playing: window.__film.playing, dur: window.__film.duration,
        cw: c.width, ch: c.height, cssW: r.width, cssH: r.height,
        title: document.title,
        text: (document.body.innerText || '').trim(),
        buttons: document.querySelectorAll('button,input,select,textarea').length
      };
    }""")
    print("INFO", info)
    check("autoplay running on load", info["playing"] is True and info["t"] > 0.5, f"t={info['t']:.3f} after 1.2s")
    check("duration = 8s", abs(info["dur"] - 8) < 1e-9)
    check("canvas 9:16 internal", info["cw"] == 1080 and info["ch"] == 1920)
    check("canvas 9:16 css", abs(info["cssW"] / info["cssH"] - 9 / 16) < 0.002, f"{info['cssW']}x{info['cssH']}")
    check("no visible text / controls", info["text"] == "" and info["buttons"] == 0)

    # advance rate
    t0 = page.evaluate("window.__film.time")
    w0 = page.evaluate("performance.now()")
    page.wait_for_timeout(700)
    t1 = page.evaluate("window.__film.time")
    w1 = page.evaluate("performance.now()")
    wall = (w1 - w0) / 1000
    check("timeline advances near real time", (t1 - t0) > wall * 0.75, f"dt={t1 - t0:.3f}s over wall {wall:.3f}s")

    # Space pause
    page.keyboard.press("Space")
    page.wait_for_timeout(120)
    paused1 = page.evaluate("[window.__film.time, window.__film.playing]")
    page.wait_for_timeout(450)
    paused2 = page.evaluate("[window.__film.time, window.__film.playing]")
    check("Space pauses", paused1[1] is False and paused2[1] is False)
    check("time frozen while paused", abs(paused2[0] - paused1[0]) < 0.001, f"{paused1[0]:.4f} vs {paused2[0]:.4f}")
    page.screenshot(path=str(OUT / "paused.png"))

    # Space resume
    page.keyboard.press("Space")
    page.wait_for_timeout(400)
    res = page.evaluate("[window.__film.time, window.__film.playing]")
    check("Space resumes", res[1] is True and res[0] > paused2[0] + 0.05, f"{paused2[0]:.3f} -> {res[0]:.3f}")

    # R restart and wall-clock loop measurement
    page.keyboard.press("KeyR")
    wr = page.evaluate("""() => new Promise(res => {
      const start = performance.now();
      let tStart = window.__film.time, prev = window.__film.time, wrapped = false;
      const iv = setInterval(() => {
        const t = window.__film.time;
        if (!wrapped && prev > 6.5 && t < 1.5) wrapped = true;
        prev = t;
        if (wrapped) { clearInterval(iv); res({ wrapMs: performance.now() - start, t, playing: window.__film.playing, tStart }); }
        if (performance.now() - start > 12000) { clearInterval(iv); res({ wrapMs: -1, t, playing: window.__film.playing, tStart }); }
      }, 16);
    })""")
    print("LOOP", wr)
    check("R restarts and loop wraps ~8s later", wr["wrapMs"] > 7400 and wr["wrapMs"] < 9200 and wr["playing"] is True,
          f"wrap after {wr['wrapMs']:.0f} ms, time at wrap {wr['t']:.3f}")

    # fps rough sample (headless; not a device measurement)
    fps = page.evaluate("""() => new Promise(res => {
      let n = 0; const start = performance.now();
      function f(now){ n++; if (now - start < 2000) requestAnimationFrame(f); else res({frames: n, ms: now - start}); }
      requestAnimationFrame(f);
    })""")
    print("RAF-SAMPLE", fps, "approx fps", round(fps["frames"] / (fps["ms"] / 1000), 1))

    page.screenshot(path=str(OUT / "live_after_loop.png"))

    check("no external network requests", all(u.startswith("file:") for u in reqs), str(reqs[:5]))
    check("no page/console errors", len(errors) == 0, "; ".join(errors[:5]))
    browser.close()

fails = [r for r in results if not r[1]]
print("SUMMARY", len(results) - len(fails), "passed,", len(fails), "failed")
sys.exit(1 if fails else 0)
