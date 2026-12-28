// Use the device library page the way a visitor would, at phone and computer size, and say what broke. Pictures go in <out>.
//   node library_test.cjs <gallery folder, or the folder share_devices.py made> <out> [phone | tablet | computer]
// About a minute. If it says "Target crashed", run one size at a time (it did once, with five devices on a busy laptop). Needs playwright: set NODE_PATH to the folder that holds it (npm root -g).
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
if (process.argv.length < 4) { console.error('usage: node library_test.cjs <folder> <out folder> [size]'); process.exit(2); }
const [root, out] = process.argv.slice(2, 4).map(p => path.resolve(p)), page = fs.existsSync(path.join(root, 'devices.html')) ? 'devices.html' : 'index.html'; fs.mkdirSync(out, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webp': 'image/webp' };
const srv = http.createServer((q, s) => fs.readFile(path.join(root, decodeURIComponent(q.url.split('?')[0])), (e, d) => { s.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(q.url.split('?')[0])] || 'application/octet-stream' }); s.end(d); }));
let bad = 0; const check = (ok, what) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };

srv.listen(0, '127.0.0.1', async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), url = `http://127.0.0.1:${srv.address().port}/${page}`;
  const visit = async (size, w, h, hasTouch) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch, reducedMotion: 'reduce' }), p = await c.newPage(); p.on('pageerror', e => check(false, `${size}: ${e.message}`));
    const hit = s => hasTouch ? p.locator(s).tap() : p.locator(s).click(), bench = () => p.locator('#bench').boundingBox(), open = id => p.locator(`#${id} .edge`).getAttribute('aria-expanded').then(v => v === 'true');
    const marker = () => p.evaluate(() => document.activeElement !== document.body && document.activeElement.matches(':focus-visible'));       // a yellow box after a tap is distracting
    const live = async () => { const f = await (await p.waitForSelector('#bench iframe')).contentFrame(); await f.waitForFunction('window.__ready', null, { timeout: 45000 }); return f.evaluate(() => document.documentElement.classList.contains('live')); };
    const covered = () => p.evaluate(() => { const r = e => document.querySelector(e).getBoundingClientRect(), m = r('#bench'); return ['#devices', '#hints'].some(s => { const t = r(s); return t.left < m.right - 1 && t.right > m.left + 1 && t.top < m.bottom - 1 && t.bottom > m.top + 1; }) || document.documentElement.scrollWidth > innerWidth; });
    const shot = n => p.screenshot({ path: path.join(out, `${size}-${n}.png`) });
    await p.goto(url); check(await live(), `${size}: opens on the first device`); check(!await open('devices') && !await open('hints'), `${size}: both strips start closed`);
    await shot('0-first'); const ours = p.locator('li:has(template) > a[data-page]'), hinted = await ours.count() > 0; if (hinted) { await p.goto(url + await ours.first().getAttribute('href')); await live(); } else check(!await p.locator('#hints').isVisible(), `${size}: no hints strip of ours, because every device has its own tour`);       // a device with its own tour strip hides ours, so test ours on one that has none, if there is one
    const small = await p.locator('.edge').evaluateAll(es => es.filter(e => e.offsetWidth && Math.min(e.offsetWidth, e.offsetHeight) < 44).length); check(!small, `${size}: both strips are at least 44 px to touch`);
    const full = await bench(); await shot('1-closed');
    for (const id of hinted ? ['hints', 'devices'] : ['devices']) {
      await hit(`#${id} .edge`); await p.waitForTimeout(600); const now = await bench(), other = id === 'hints' ? 'devices' : 'hints';
      check(await open(id) && now.width * now.height < full.width * full.height, `${size}: ${id} opens and the bench shrinks`); check(!await covered(), `${size}: ${id} covers nothing`); check(now.width * now.height >= w * h / 2, `${size}: the bench keeps at least half the page with ${id} open`); check(!await marker(), `${size}: no focus marker after opening ${id}`);
      check(w >= 1100 ? true : !await open(other), `${size}: one strip at a time on a small screen`); await shot(`2-${id}`);
    }
    const links = p.locator('a[data-page]'), n = await links.count();
    for (let i = n - 1; i >= 0; i--) {
      if (!await open('devices')) await hit('#devices .edge');
      const l = links.nth(i), name = await l.locator('span').innerText(); await (hasTouch ? l.tap() : l.click()); await p.waitForFunction(t => document.querySelector('#bench iframe').title === t, name);       // the old frame goes first
      check(await live() && await p.locator('#text h2').textContent() === name && await l.getAttribute('aria-current') === 'page' && await p.locator('#hints').isVisible() === await l.evaluate(a => !!a.parentElement.querySelector('template')), `${size}: ${name} loads with one hints strip`);
      check(await open('devices') === w >= 768, `${size}: choosing it ${w >= 768 ? 'leaves the strip open' : 'closes the strip'}`); check(!await marker(), `${size}: no focus marker after choosing it`); await shot(`3-${(await l.getAttribute('href')).slice(1)}`);
    }
    if (n > 1) { const last = await links.nth(1).locator('span').innerText(); await p.goBack(); await p.waitForTimeout(300); check(await p.locator('#bench iframe').getAttribute('title') === last, `${size}: Back goes to the device before`); }
    await p.goto(url + '?k'); await live(); await p.keyboard.press('Tab'); check(await marker(), `${size}: Tab shows the marker`); await p.keyboard.press('Enter'); await p.keyboard.press('Tab'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
    check(await marker(), `${size}: the marker stays after choosing by keyboard`); await c.close();
  };
  await Promise.all([['phone', 375, 812, true], ['tablet', 820, 1180, true], ['computer', 1280, 800, false]].filter(a => !process.argv[4] || a[0] === process.argv[4]).map(a => visit(...a).catch(e => check(false, `${a[0]}: ${e.message}`))));
  await b.close(); srv.close(); console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
});
