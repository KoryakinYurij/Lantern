'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const positive = value => Number.isFinite(value) && value > 0;
const dimension = value => Number.isInteger(value) && value > 0;
const own = (value, key) => Object.hasOwn(value, key);
const message = error => String(error.message || error);
function requireThat(condition, message) { if (!condition) throw Error(message); }

function validateSpec(spec) {
  requireThat(isRecord(spec), 'Missing LanternPlayer.spec metadata');
  const { duration, width = 720, height = 1280, scale = 1, shots, checks } = spec;
  requireThat(positive(duration), 'film.duration must be positive and finite');
  requireThat(dimension(width) && dimension(height), 'film.width and film.height must be positive integers');
  requireThat(positive(scale), 'film.scale must be positive and finite');
  for (const [entries, kind] of [[shots, 'shots'], [checks, 'checks']]) {
    requireThat(Array.isArray(entries) && entries.length > 0, `film.${kind} must contain at least one entry`);
    const used = new Set();
    for (const [i, entry] of entries.entries()) {
      requireThat(isRecord(entry), `film.${kind}[${i}] must be an object`);
      const { id, t, crop } = entry;
      requireThat(typeof id === 'string' && /^[a-z0-9][a-z0-9_-]{0,63}$/i.test(id),
        `film.${kind}[${i}].id must be 1–64 safe ASCII letters, numbers, underscores or hyphens, beginning with a letter/number`);
      const field = `film.${kind}[${id}]`;
      requireThat(!used.has(id.toLowerCase()), `${field}: duplicate id`);
      used.add(id.toLowerCase());
      requireThat(Number.isFinite(t) && t >= 0 && t <= duration, `${field}.t: time must be in [0, ${duration}]`);
      if (kind === 'shots' && crop !== undefined) {
        requireThat(Array.isArray(crop) && crop.length === 4 && crop.every(Number.isFinite),
          `${field}.crop must be [x, y, width, height] in logical pixels`);
        const [x, y, w, h] = crop;
        requireThat(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= width && y + h <= height,
          `${field}.crop must fit within the ${width} × ${height} logical canvas`);
      }
      if (kind === 'checks') {
        const { expected, tolerance } = entry;
        requireThat(Number.isFinite(expected) && Number.isFinite(tolerance) && tolerance >= 0,
          `${field}: expected and tolerance must be finite numbers, with tolerance >= 0`);
        const name = key => typeof entry[key] === 'string' && entry[key].trim() !== '';
        if (own(entry, 'value')) {
          requireThat(name('value') && !['a','b','axis'].some(key => own(entry,key)),
            `${field}: provide either a value name, or a point pair and axis, not both`);
        } else {
          requireThat(name('a') && name('b') && ['x','y'].includes(entry.axis),
            `${field}: provide a and b point names and axis x or y`);
        }
      }
    }
  }
  return { width, height, scale, duration, shots, checks };
}

function checkSnapshot(snapshot) {
  requireThat(isRecord(snapshot) && isRecord(snapshot.points) && isRecord(snapshot.values),
    'seek(t) must return { points, values } records');
  for (const [name, point] of Object.entries(snapshot.points)) {
    requireThat(Array.isArray(point) && point.length === 2 && Number.isFinite(point[0]) && Number.isFinite(point[1]),
      `Point "${name}" must contain two finite coordinates`);
  }
  for (const [name, value] of Object.entries(snapshot.values)) {
    requireThat(Number.isFinite(value), `Value "${name}" must be finite`);
  }
  if (own(snapshot, 'bounds')) {
    requireThat(isRecord(snapshot.bounds), 'snapshot.bounds must be a record');
    for (const [name, box] of Object.entries(snapshot.bounds)) {
      requireThat(Array.isArray(box) && box.length === 4
        && [box[0],box[1],box[2],box[3]].every(Number.isFinite) && box[2] >= 0 && box[3] >= 0,
        `Bounds "${name}" must contain finite coordinates and nonnegative dimensions`);
    }
  }
  return snapshot;
}

function assertBacking(actual, expected) {
  requireThat(actual[0] === expected[0] && actual[1] === expected[1],
    `Canvas backing is ${actual.join(' × ')}, expected ${expected.join(' × ')} from width, height and scale`);
}

function measurement(entry, snapshot) {
  const { points, values } = checkSnapshot(snapshot);
  if (own(entry, 'value')) {
    requireThat(own(values, entry.value), `Missing value "${entry.value}"`);
    return { measured: values[entry.value] };
  }
  const { a, b, axis } = entry;
  requireThat(own(points, a), `Missing point "${a}"`);
  requireThat(own(points, b), `Missing point "${b}"`);
  const i = axis === 'x' ? 0 : 1;
  return { measured: points[b][i] - points[a][i], coordinates: { a: points[a], b: points[b] } };
}

async function shotAt(page, shot, width, height) {
  return page.evaluate(({ t, crop, width, height }) => {
    const snapshot = window.LanternPlayer.seek(t);
    const canvas = document.getElementById('screen');
    if (window.LanternPlayer.time() !== t || !(canvas instanceof HTMLCanvasElement) || !canvas.width || !canvas.height) {
      throw Error('Could not render #screen at requested time');
    }
    const result = { snapshot, still: canvas.toDataURL('image/png'), backing: [canvas.width,canvas.height] };
    if (crop) {
      // Read backing pixels, not a viewport screenshot. CSS dimensions, padding, borders
      // and deviceScaleFactor have no bearing on the logical-to-backing mapping.
      const [x, y, w, h] = crop;
      const sx = canvas.width / width, sy = canvas.height / height;
      const left = Math.floor(x * sx), top = Math.floor(y * sy);
      const right = Math.min(canvas.width, Math.ceil((x + w) * sx));
      const bottom = Math.min(canvas.height, Math.ceil((y + h) * sy));
      const sliced = document.createElement('canvas');
      const sw = sliced.width = right - left, sh = sliced.height = bottom - top;
      const g = sliced.getContext('2d');
      g.drawImage(canvas, left, top, sw, sh, 0, 0, sw, sh);
      result.crop = sliced.toDataURL('image/png');
      result.backingCrop = [left, top, sw, sh];
    }
    return result;
  }, { t: shot.t, crop: shot.crop, width, height });
}

async function savePng(dir, filename, data) {
  const prefix = 'data:image/png;base64,';
  requireThat(typeof data === 'string' && data.startsWith(prefix), `Could not encode ${filename} as PNG`);
  await fs.writeFile(path.join(dir, filename), Buffer.from(data.slice(prefix.length), 'base64'), { flag: 'wx' });
}

function gallery(report) {
  const cards = report.shots.filter(shot => shot.still).map(({id, t, still, cropFile}) => `
    <figure><figcaption>${id} · ${t} s</figcaption><div>
      <a href="${still}"><img src="${still}" alt="${id} full frame"></a>
      ${cropFile ? `<a href="${cropFile}"><img src="${cropFile}" alt="${id} closeup"></a>` : ''}
    </div></figure>`).join('');
  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Lantern QA stills</title><style>
html{color-scheme:dark;font:16px system-ui}body{max-width:1080px;margin:auto;padding:16px}
main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:18px}
figure{margin:0;border:1px solid #625645;padding:8px}figure div{display:flex;align-items:flex-start;gap:8px}
a{min-width:0}img{display:block;max-width:100%;max-height:60vh;object-fit:contain}figcaption{margin-bottom:6px}
</style><h1>Lantern QA stills</h1><p>Inspector verdict: ${report.passed ? 'PASS' : 'FAIL'} · <a href="report.json">report.json</a></p>
<main>${cards}</main>`;
}

async function inspect(input, output, report) {
  const { chromium } = require('playwright');
  const executablePath = process.env.LANTERN_CHROMIUM || undefined;
  const browser = await chromium.launch({ headless: true, executablePath });
  try {
    const context = await browser.newContext({
      offline: true, serviceWorkers: 'block', viewport: { width:390, height:844 },
      deviceScaleFactor: 3, isMobile: true, hasTouch: true, reducedMotion: 'reduce',
    });
    const page = await context.newPage();
    const localUrl = pathToFileURL(input).href;
    const externalAttempts = new Set();
    const allowed = request => /^(data:|blob:)/.test(request.url()) || (
      request.url().split('#')[0] === localUrl
      && request.isNavigationRequest() && request.frame() === page.mainFrame()
    );
    await context.route('**/*', route => allowed(route.request()) ? route.continue() : route.abort());
    page.on('request', request => { if (!allowed(request)) externalAttempts.add(request.url()); });
    page.on('websocket', socket => externalAttempts.add(socket.url()));
    page.on('pageerror', error => report.errors.push(`Browser: ${message(error)}`));

    try {
      await page.goto(localUrl + '#t=0', { waitUntil: 'load', timeout: 15_000 });
      const { width, height, scale, duration, shots, checks } = validateSpec(
        await page.evaluate(() => window.LanternPlayer?.spec)
      );
      const expectedBacking = [Math.round(width * scale), Math.round(height * scale)];
      report.canvas = { width, height, scale, duration, pixelWidth: expectedBacking[0], pixelHeight: expectedBacking[1] };
      for (const shot of shots) {
        const item = { id: shot.id, t: shot.t, ...(shot.crop ? { logicalCrop: shot.crop } : {}) };
        report.shots.push(item);
        try {
          const image = await shotAt(page, shot, width, height);
          const { points, values, bounds } = checkSnapshot(image.snapshot);
          Object.assign(item, { points, values }, bounds === undefined ? {} : { bounds });
          assertBacking(image.backing, expectedBacking);
          const still = `still-${shot.id}.png`;
          await savePng(output, still, image.still);
          item.still = still;
          if (shot.crop) {
            const cropFile = `crop-${shot.id}.png`;
            await savePng(output, cropFile, image.crop);
            item.cropFile = cropFile;
            item.backingCrop = image.backingCrop;
          }
        } catch (error) {
          item.error = message(error);
        }
      }
      for (const check of checks) {
        const item = { ...check, measured: null, delta: null, passed: false };
        report.checks.push(item);
        try {
          const {snapshot, backing} = await page.evaluate(t => {
            const snapshot = window.LanternPlayer.seek(t);
            if (window.LanternPlayer.time() !== t) throw Error('Could not seek to exact check time');
            const canvas = document.getElementById('screen');
            return { snapshot, backing: [canvas.width,canvas.height] };
          }, check.t);
          assertBacking(backing, expectedBacking);
          const measured = measurement(check, snapshot);
          const delta = measured.measured - check.expected;
          requireThat(Number.isFinite(measured.measured) && Number.isFinite(delta), 'Measurement and delta must be finite');
          Object.assign(item, measured, { delta, passed: Math.abs(delta) <= check.tolerance });
          if (!item.passed) item.error = 'Measurement is outside tolerance';
        } catch (error) {
          item.error = message(error);
        }
      }
    } finally {
      for (const url of externalAttempts) report.errors.push(`External asset or network request: ${url}`);
    }
  } finally {
    await browser.close();
  }
}

async function main() {
  requireThat(process.argv.length === 4, 'Usage: node kit/qa.cjs <film.html> <new-output-folder>');
  const [input, output] = process.argv.slice(2).map(p => path.resolve(p));
  requireThat((await fs.stat(input)).isFile(), 'Film must be a regular file');
  await fs.mkdir(output); // No recursive creation, and never replace evidence.
  const report = { version: '0.2', film: path.basename(input), passed: false, canvas: null, shots: [], checks: [], errors: [] };
  try { await inspect(input, output, report); }
  catch (error) { report.errors.push(message(error)); }
  report.passed = !report.errors.length
    && report.shots.length > 0 && report.shots.every(x => !x.error)
    && report.checks.length > 0 && report.checks.every(x => x.passed);
  await fs.writeFile(path.join(output, 'report.json'), JSON.stringify(report,null,2) + '\n', { flag: 'wx' });
  if (report.shots.some(x => x.still)) await fs.writeFile(path.join(output, 'index.html'), gallery(report), { flag: 'wx' });

  const count = report.checks.filter(x => x.passed).length;
  console[report.passed ? 'log' : 'error'](`Lantern QA ${report.passed ? 'PASS' : 'FAIL'} · ${count}/${report.checks.length} numeric checks · ${path.join(output,'report.json')}`);
  if (!report.passed) {
    for (const error of [...report.errors, ...[...report.shots, ...report.checks].filter(x => x.error).map(x => `${x.id}: ${x.error}`)]) console.error(error);
    process.exitCode = 1;
  }
}

main().catch(error => {
  console.error(`Lantern QA: ${message(error)}`);
  process.exitCode = 1;
});
