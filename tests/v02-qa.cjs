'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { test } = require('node:test');
const { chromium } = require('playwright');

const project = path.resolve(__dirname, '..');
const chromiumPath = process.env.LANTERN_CHROMIUM;
const childEnv = { ...process.env, ...(chromiumPath ? { LANTERN_CHROMIUM: chromiumPath } : {}) };
const standIn = `'use strict';
globalThis.Lantern = (canvas, { width, height, scale }) => {
  canvas.width = width * scale;
  canvas.height = height * scale;
  const g = canvas.getContext('2d');
  return { L: g, render(t, draw) { g.setTransform(scale,0,0,scale,0,0); return draw(t, g); } };
};`;
const scene = `
const film = {
  title: 'Lamp literal </script><script>unexpected</script> <!--',
  duration: 2, width: 720, height: 1280, scale: 1.5,
  shots: [{id:'first', t:0}, {id:'contact', t:1, crop:[24,36,32,40]}, {id:'end', t:2}],
  checks: [
    {id:'relative', t:1, a:'a', b:'b', axis:'y', expected:-5, tolerance:0},
    {id:'signal', t:2, value:'signal', expected:2, tolerance:0}
  ]
};
function draw(t,L) {
  L.fillStyle = '#123456';
  L.fillRect(0,0,720,1280);
  L.fillStyle = '#ef7744';
  L.fillRect(24,36,32,40);
  L.fillStyle = 'white';
  L.fillRect(100+50*t,100,10,10);
  return {points:{a:[10,20],b:[23,15]}, values:{signal:t}, bounds:{card:[24,36,32,40]}};
}`;
const run = (cmd, ...args) => spawnSync(process.execPath, [cmd, ...args], { encoding: 'utf8', env: childEnv, timeout: 60_000 });
const pngSize = bytes => [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];

async function fixture(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'lantern-v02-qa-'));
  t.after(() => fs.rm(root, { recursive:true, force:true }));
  const kit = path.join(root, 'kit');
  await fs.mkdir(kit);
  for (const name of ['build.cjs','qa.cjs','player.html']) {
    await fs.copyFile(path.join(project,'kit',name), path.join(kit,name));
  }
  await fs.writeFile(path.join(kit,'engine.js'), standIn);
  const sceneFile = path.join(root,'scene.js');
  const filmFile = path.join(root,'film.html');
  const build = (src = scene) => fs.writeFile(sceneFile, src).then(() => run(path.join(kit,'build.cjs'),sceneFile,filmFile));
  const qa = (suffix = 'proof') => {
    const reportDir = path.join(root,suffix);
    return { result: run(path.join(kit,'qa.cjs'),filmFile,reportDir), reportDir,
      report: () => fs.readFile(path.join(reportDir,'report.json'),'utf8').then(JSON.parse) };
  };
  return { root, sceneFile, filmFile, build, qa };
}

test('standalone film opens and seeks deterministically offline on a high-DPR touch viewport', async t => {
  const f = await fixture(t);
  assert.notEqual((await f.build('const ;')).status, 0);
  await assert.rejects(fs.access(f.filmFile), /ENOENT/);
  const result = await f.build();
  assert.equal(result.status, 0, result.stderr);
  const bytes = await fs.readFile(f.filmFile);
  assert.notEqual((await f.build()).status, 0);
  assert.deepEqual(await fs.readFile(f.filmFile), bytes);
  await fs.rm(path.join(f.root,'kit'), {recursive:true});
  await fs.rm(f.sceneFile);
  const browser = await chromium.launch({executablePath:chromiumPath || undefined, headless:true});
  t.after(() => browser.close());
  const page = await browser.newPage({viewport:{width:390,height:844}, deviceScaleFactor:3, isMobile:true, hasTouch:true, offline:true});
  const requests = [], errors = [];
  page.on('request', req => requests.push(req.url()));
  page.on('pageerror', err => errors.push(err.message));
  const filmUrl = pathToFileURL(f.filmFile).href;
  await page.goto(filmUrl+'#t=0');
  assert.equal(await page.title(), 'Lamp literal </script><script>unexpected</script> <!--');
  assert.equal(await page.evaluate(() => LanternPlayer.time()), 0);
  const frame = t => page.evaluate(t => {
    const snapshot = LanternPlayer.seek(t);
    return { snapshot, png: document.querySelector('#screen').toDataURL() };
  },t);
  const first = await frame(0), contact = await frame(1), end = await frame(2), again = await frame(1);
  assert.deepEqual(contact, again);
  assert.notEqual(first.png, contact.png);
  assert.notEqual(end.png, contact.png);
  assert.equal(contact.snapshot.values.signal, 1);
  const canvas = page.locator('#screen');
  const box = await canvas.boundingBox();
  assert.ok(Math.abs(box.width / box.height - 720 / 1280) < .001);
  assert.ok(box.x >= 0 && box.x + box.width <= 390 && box.y + box.height <= 844);
  await canvas.tap();
  await page.waitForFunction(() => LanternPlayer.time() > 1, null, {timeout:3000});
  await canvas.tap();
  const stopped = await page.evaluate(() => LanternPlayer.time());
  await page.waitForTimeout(100);
  assert.equal(await page.evaluate(() => LanternPlayer.time()), stopped);
  const seek = page.getByRole('slider');
  assert.ok(await seek.isVisible());
  assert.equal(await seek.evaluate(el => el.getBoundingClientRect().height >= 44), true);
  await seek.fill('0.625');
  assert.equal(await page.evaluate(() => LanternPlayer.time()), .625);
  await canvas.focus();
  await page.keyboard.press('End');
  assert.equal(await page.evaluate(() => LanternPlayer.time()), 2);
  await page.keyboard.press('Home');
  assert.equal(await page.evaluate(() => LanternPlayer.time()), 0);
  await page.keyboard.press('ArrowRight');
  assert.ok(await page.evaluate(() => LanternPlayer.time() > 0));
  await page.keyboard.press('Space');
  await page.waitForFunction(() => LanternPlayer.time() > .2, null, {timeout:3000});
  await page.keyboard.press('Space');
  assert.deepEqual(errors, []);
  assert.deepEqual(requests, [filmUrl]);
  await page.getByRole('button',{name:'Restart'}).click();
  assert.equal(await page.evaluate(() => LanternPlayer.time()), 0);
  await page.goto('about:blank');
  await page.goto(filmUrl+'#t=1');
  const direct = await page.evaluate(() => document.getElementById('screen').toDataURL());
  assert.equal(direct, contact.png);
  await page.goto(filmUrl+'#t=1.98');
  await page.evaluate(() => LanternPlayer.play());
  await page.waitForFunction(() => LanternPlayer.time() < 1, null, {timeout:3000});
  await page.goto('about:blank');
  await page.goto(filmUrl);
  await page.waitForFunction(() => LanternPlayer.time() > .04, null, {timeout:3000});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.reload();
  await page.waitForTimeout(100);
  assert.equal(await page.evaluate(() => LanternPlayer.time()), 0);
});

test('QA writes full exact backing frames, scale-correct crops and signed numeric evidence', async t => {
  const f = await fixture(t);
  const result = await f.build(`${scene}
document.querySelector('#screen').style.cssText = 'padding:13px;border:9px solid green;margin:11px;width:143px;height:212px';
`);
  assert.equal(result.status, 0, result.stderr);
  const {result:qa, reportDir, report} = f.qa();
  assert.equal(qa.status, 0, qa.stderr);
  const data = await report();
  assert.equal(data.passed, true);
  assert.deepEqual(data.checks.map(x => [x.id,x.measured,x.passed]), [['relative',-5,true],['signal',2,true]]);
  assert.deepEqual(pngSize(await fs.readFile(path.join(reportDir,'still-first.png'))), [1080,1920]);
  assert.deepEqual(pngSize(await fs.readFile(path.join(reportDir,'still-contact.png'))), [1080,1920]);
  assert.deepEqual(pngSize(await fs.readFile(path.join(reportDir,'still-end.png'))), [1080,1920]);
  const crop = await fs.readFile(path.join(reportDir,'crop-contact.png'));
  assert.deepEqual(pngSize(crop), [48,60]);
  assert.deepEqual(data.shots[1].backingCrop, [36,54,48,60]);
  assert.deepEqual(data.shots[1].points, {a:[10,20],b:[23,15]});
  assert.deepEqual(data.shots[1].bounds, {card:[24,36,32,40]});
  const gallery = await fs.readFile(path.join(reportDir,'index.html'),'utf8');
  assert.match(gallery, /src="crop-contact.png"/);
  assert.match(gallery, /href="report.json"/);
  const browser = await chromium.launch({executablePath: chromiumPath || undefined, headless:true});
  t.after(() => browser.close());
  const page = await browser.newPage({offline:true});
  const pixels = await page.evaluate(async url => {
    const img = new Image();
    img.src=url; await img.decode();
    const c=document.createElement('canvas');
    c.width=img.width; c.height=img.height;
    const g=c.getContext('2d'); g.drawImage(img,0,0);
    return Array.from({length:3},(_,i) => Array.from(g.getImageData(i*23,i*29,1,1).data));
  }, `data:image/png;base64,${crop.toString('base64')}`);
  assert.deepEqual(pixels, Array(3).fill([239,119,68,255]));
  assert.notEqual(f.qa().result.status, 0, 'must refuse existing output folder');
  assert.deepEqual(await report(), data);
});

for (const [label, change, reason] of [
  ['out of tolerance',s=>s.replace('expected:-5','expected:-6'),/tolerance/i],
  ['missing named point',s=>s.replace("b:'b'","b:'ghost'"),/ghost/],
  ['missing named event',s=>s.replace("value:'signal'","value:'nonexistent'"),/nonexistent/],
  ['nonfinite event',s=>s.replace('signal:t','signal:NaN'),/finite/i],
  ['invalid bounds',s=>s.replace('card:[24,36,32,40]','card:[24,36,-32,40]'),/bounds/i],
  ['wrong backing scale',s=>s.replace('L.fillStyle =','if(t===1) L.canvas.width=1000; L.fillStyle ='),/backing/i],
  ['malformed crop',s=>s.replace('crop:[24,36,32,40]','crop:[700,36,32,40]'),/crop/i],
  ['invalid time',s=>s.replace("id:'contact', t:1","id:'contact', t:3"),/time|duration/i],
  ['empty assertions',s=>s.replace(/checks: \[[\s\S]*?\n  \]/,'checks: []'),/check/i],
  ['network attempt',s=>s+"\nfetch('https://example.invalid/blocked').catch(()=>{});",/network|external/i],
  ['drawing exception',s=>s.replace('L.fillStyle =','if(t===1) throw Error("cannot draw contact"); L.fillStyle ='),/cannot draw contact/],
]) {
  test(`QA fails closed with a readable report on ${label}`, async t => {
    const f = await fixture(t);
    const result = await f.build(change(scene));
    assert.equal(result.status, 0, result.stderr);
    const proof = f.qa();
    assert.notEqual(proof.result.status, 0);
    const data = await proof.report();
    assert.equal(data.passed, false);
    assert.match(JSON.stringify(data), reason);
  });
}
