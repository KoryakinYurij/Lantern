import sys, os, json, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = Path(__file__).resolve().parent / "shots"
OUT.mkdir(parents=True, exist_ok=True)
FILM = (ROOT / "film.html").as_uri()

times = [0.0, 0.75, 1.2, 1.65, 2.2, 2.8, 3.5, 4.15, 4.6, 5.3, 5.8, 6.6, 7.9]
if len(sys.argv) > 1:
    times = [float(x) for x in sys.argv[1].split(",")]

chrome = r"C:\Program Files\Google\Chrome\Application\chrome.exe"

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=chrome, headless=True, args=["--allow-file-access-from-files"])
    ctx = browser.new_context(viewport={"width": 540, "height": 960}, device_scale_factor=2)
    page = ctx.new_page()
    logs = []
    page.on("console", lambda m: logs.append(f"{m.type}: {m.text}"))
    page.on("pageerror", lambda e: logs.append(f"PAGEERROR: {e}"))
    for t in times:
        page.goto(f"{FILM}?t={t}", wait_until="load")
        page.wait_for_timeout(120)
        page.evaluate("(t)=>window.__film && window.__film.seek(t)", t)
        page.wait_for_timeout(60)
        name = f"t{t:05.2f}.png".replace(".", "_", 1)
        page.screenshot(path=str(OUT / name))
        print("shot", name)
    if logs:
        print("LOGS:")
        for l in logs[:40]:
            print("  ", l)
    else:
        print("NO CONSOLE ERRORS")
    browser.close()
