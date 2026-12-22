const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const { chromium } = require('playwright');

const root = path.join(__dirname, '..');
const source = path.resolve(process.env.LANTERN_TEST_ENGINE || path.join(root, 'kit/engine.js'));
const legacy = path.join(root, 'experiments/01/B');

test('Lantern 0.2 engine in offline Chromium', async t => {
  const browser = await chromium.launch({ headless: true,
    executablePath: process.env.LANTERN_CHROMIUM || undefined });
  try {
    const page = await browser.newPage({ offline: true });
    await page.addScriptTag({ path: source });
    await page.addScriptTag({ content:
      '(function(){' + fs.readFileSync(path.join(legacy, 'lantern.js'), 'utf8') +
      ';window.LegacyLantern=Lantern;})();' });
    // B's builder wraps its scene so helper functions close over that engine's own L.
    await page.addScriptTag({ content:
      'function createLegacyFilm(L){"use strict";\n' +
      fs.readFileSync(path.join(legacy, 'scene.js'), 'utf8') + '\nreturn draw;}' });

    await t.test('legacy B frames remain pixel-identical before, during and after the action', async () => {
      const match = await page.evaluate(() => {
        const a = document.createElement('canvas'), b = document.createElement('canvas');
        a.width = b.width = 720;
        a.height = b.height = 1280;
        const old = LegacyLantern(a), current = Lantern(b);
        const oldDraw = createLegacyFilm(old.L), currentDraw = createLegacyFilm(current.L);
        return [0, 3.35, 7.90, 0].map(t => {
          old.render(t, oldDraw); current.render(t, currentDraw);
          return a.toDataURL() === b.toDataURL();
        });
      });
      assert.deepEqual(match, [true, true, true, true]);
    });

    await t.test('pin preserves nested, rotated and zoomed contact after a local dimension edit', async () => {
      const { size, before, revised, bad } = await page.evaluate(() => {
        const canvas = document.createElement('canvas');
        const player = Lantern(canvas, { width: 200, height: 100, scale: 1.5 });
        function frame(width, pinAt) {
          return player.render(0, (t, L) => L.camera(40, 20, 2, () => {
            L.group({ x: 30, y: 25, turn: 90, scale: .5 }, () => {
              L.point('target', 24, 10);
              L.pin({ at: [24, 10], anchor: [pinAt, 4], turn: -90, scale: 1.5 }, () => {
                L.rect(0, 0, width, 8, '#203050');
                L.point('contact', width, 4);
                L.point('mark', width + 4, 4);
              });
            });
          }));
        }
        return { size: [canvas.width, canvas.height], before: frame(10, 10),
          revised: frame(12, 12), bad: frame(12, 10) };
      });
      assert.deepEqual(size, [300, 150]);
      for (const { points, values } of [before, revised]) {
        assert.ok(Math.hypot(points.target[0] - 70, points.target[1] - 84) < 1e-8);
        assert.ok(Math.hypot(points.contact[0] - 70, points.contact[1] - 84) < 1e-8);
        assert.ok(Math.hypot(points.mark[0] - 76, points.mark[1] - 84) < 1e-8);
        assert.deepEqual(values, {});
      }
      assert.ok(Math.abs((bad.points.contact[0] - bad.points.target[0]) - 3) < 1e-8);
    });

    await t.test('author extent boxes include rotated corners; edge contact has zero intersection', async () => {
      const result = await page.evaluate(() => {
        const player = Lantern(document.createElement('canvas'), { width: 200, height: 100, scale: 1.5 });
        const snapshot = player.render(0, (t, L) => L.camera(40, 20, 2, () => {
          L.group({ x: 30, y: 25, turn: 90, scale: .5 }, () => {
            L.bounds('base', 0, 0, 10, 8);
            L.bounds('touch', 10, 0, 5, 8);
            L.bounds('cross', 8, 2, 5, 4);
            L.value('touchArea', L.intersectionArea('base', 'touch'));
            L.value('crossArea', L.intersectionArea('base', 'cross'));
          });
        }));
        let missing = '';
        try { player.L.intersectionArea('base', 'missing'); } catch (e) { missing = e.message; }
        return { snapshot, missing, next: player.render(1, () => {}) };
      });
      const { bounds, values } = result.snapshot;
      assert.deepEqual(bounds, { base: [72, 60, 8, 10], touch: [72, 70, 8, 5], cross: [74, 68, 4, 5] });
      assert.deepEqual(values, { touchArea: 0, crossArea: 8 });
      assert.match(result.missing, /missing/);
      assert.equal(Object.hasOwn(result.next, 'bounds'), false);
    });

    await t.test('non-finite and ambiguous metrics reject, and frame diagnostics never leak across seeks', async () => {
      const result = await page.evaluate(() => {
        const player = Lantern(document.createElement('canvas'), { width: 21, height: 17, scale: 1.25 });
        const good = player.render(0, (t, L) => { L.point('edge', 21, 17); L.value('zero', 0); });
        const failures = [];
        for (const bad of [L => L.value('broken', Infinity), L => L.value('string', '2'),
          L => L.point('broken', NaN, 0), L => { L.point('same'); L.point('same'); }]) {
          try { player.render(1, (t, L) => bad(L)); failures.push('missed'); }
          catch (e) { failures.push(e.message); }
        }
        return { good, failures, next: player.render(0, () => {}) };
      });
      assert.ok(Math.hypot(result.good.points.edge[0] - 21, result.good.points.edge[1] - 17) < 1e-5);
      assert.deepEqual(result.good.values, { zero: 0 });
      assert.deepEqual(result.next, { points: {}, values: {} });
      assert.equal(result.failures.length, 4);
      assert.match(result.failures[0], /broken.*finite/);
      assert.match(result.failures[1], /string.*finite/);
      assert.match(result.failures[2], /broken.*finite/);
      assert.match(result.failures[3], /same.*already/i);
    });

    await t.test('repeat keeps existing keys stable under sibling insertion, count change and seek', async () => {
      const { original, longer, later, back } = await page.evaluate(() => {
        const player = Lantern(document.createElement('canvas'), { width: 40, height: 40 });
        function sample(t, append) {
          return player.render(t, (t, L) => {
            if (append) L.repeat('unrelated', 6, (_, r) => r());
            L.repeat('indexed', append ? 5 : 2, (i, r) => L.value('i/' + i, r() + t));
            L.repeat('keyed', append ? ['new', 'b', 'a'] : ['a', 'b'],
              (_, r, id) => L.value(id, r() + L.noise(id, t)));
          }).values;
        }
        return { original: sample(.4, false), longer: sample(.4, true),
          later: sample(2.1, true), back: sample(.4, false) };
      });
      for (const k of Object.keys(original)) assert.equal(original[k], longer[k], k);
      assert.deepEqual(original, back);
      assert.notEqual(original['i/0'], later['i/0']);
    });

    await t.test('event uses onset-inclusive and stop-exclusive boundaries; spin coasts to a fixed angle', async () => {
      const { events, revised, spins, bad, trail } = await page.evaluate(() => {
        const { L } = Lantern(document.createElement('canvas'));
        const range = { on: 2, off: 4 };
        const revised = L.event(4.5, { on: 2, off: 5 });
        const events = [1.5, 2, 3.5, 4, 4.5].map(t => L.event(t, range));
        const spins = [0, 2, 3, 4, 5, 6, 8, 3].map(t => L.spin(t,
          { ...range, speed: 90, coast: 2, angle: 10 }));
        let bad = '';
        try { L.event(4, { on: 4, off: 3 }); } catch (e) { bad = e.message; }
        const trail = [];
        L.trail(1, { count: 3, step: .25 }, (t, alpha, i) => trail.push([t, alpha, i]));
        return { events, revised, spins, bad, trail };
      });
      assert.deepEqual(events, [
        { active: false, age: 0, tail: 0 }, { active: true, age: 0, tail: 0 },
        { active: true, age: 1.5, tail: 0 }, { active: false, age: 2, tail: 0 },
        { active: false, age: 2.5, tail: .5 }
      ]);
      assert.deepEqual(revised, { active: true, age: 2.5, tail: 0 });
      assert.deepEqual(spins, [ { angle: 10, speed: 0 }, { angle: 10, speed: 90 },
        { angle: 100, speed: 90 }, { angle: 190, speed: 90 }, { angle: 257.5, speed: 45 },
        { angle: 280, speed: 0 }, { angle: 280, speed: 0 }, { angle: 100, speed: 90 } ]);
      assert.match(bad, /off.*on/);
      assert.deepEqual(trail.map(([t, , i]) => [t, i]), [[.25, 3], [.5, 2], [.75, 1]]);
      assert.ok(trail[0][1] > 0 && trail[0][1] < trail[1][1] && trail[1][1] < trail[2][1] && trail[2][1] < 1);
    });

    await t.test('static layer caches only its matching variant, paints at output resolution and respects draw order', async () => {
      const result = await page.evaluate(() => {
        const canvas = document.createElement('canvas');
        const player = Lantern(canvas, { width: 24, height: 24, scale: 2 });
        const sizes = [];
        const paint = (variant, color) => {
          player.render(0, (t, L) => {
            L.rect(0, 0, 24, 24, '#00ff00');
            L.staticLayer('field', variant, (cached) => {
              sizes.push([cached.ctx.canvas.width, cached.ctx.canvas.height]);
              cached.rect(0, 0, 12, 12, color);
            });
            L.rect(1, 1, 2, 2, '#ffffff');
          });
          return [[4, 4], [16, 16], [36, 36]].map(([x, y]) =>
            Array.from(player.L.ctx.getImageData(x, y, 1, 1).data));
        };
        const a = paint('A', '#ff0000'), retained = paint('A', '#0000ff'), b = paint('B', '#0000ff');
        const again = paint('A', '#ff0000');
        let bad = '';
        try {
          player.render(0, (t, L) => L.staticLayer('bad', 'A', () => L.point('wrong')));
        } catch (e) { bad = e.message; }
        return { a, retained, b, again, sizes, bad };
      });
      const red = [[255, 255, 255, 255], [255, 0, 0, 255], [0, 255, 0, 255]];
      assert.deepEqual(result.a, red);
      assert.deepEqual(result.retained, red);
      assert.deepEqual(result.b, [red[0], [0, 0, 255, 255], red[2]]);
      assert.deepEqual(result.again, red);
      assert.deepEqual(result.sizes, [[48, 48], [48, 48], [48, 48]]);
      assert.match(result.bad, /point.*staticLayer/);
    });

    await t.test('explicit stops, degree arc, glow and masked shadow affect the intended pixels', async () => {
      const result = await page.evaluate(() => {
        const canvas = document.createElement('canvas');
        const player = Lantern(canvas, { width: 80, height: 40 });
        player.render(0, (t, L) => {
          L.rect(0, 0, 80, 40, '#000');
          L.rect(0, 0, 40, 4, L.linear(0, 0, 40, 0, [0, '#f00'], [.8, '#f00'], [1, '#00f']));
          L.arc(12, 20, 8, 0, 90, '#fff', 3);
          L.glow(8, '#f00', () => L.rect(28, 15, 5, 5, '#fff'));
          L.maskedShadow('M52 12H66V30H52Z', 8, 0, 0, '#00f', () => L.rect(46, 16, 18, 8, '#fff'));
        });
        return [[24, 2], [38, 2], [20, 20], [4, 20], [26, 17], [65, 20], [68, 20]]
          .map(([x, y]) => Array.from(player.L.ctx.getImageData(x, y, 1, 1).data).slice(0, 3));
      });
      assert.deepEqual(result[0], [255, 0, 0]);
      assert.ok(result[1][2] > result[1][0]);
      assert.ok(result[2][0] > 200 && result[3][0] === 0);
      assert.ok(result[4][0] > 0 && result[4][1] === 0);
      assert.deepEqual(result[5], [0, 0, 255]);
      assert.deepEqual(result[6], [0, 0, 0]);
    });
  } finally { await browser.close(); }
});
