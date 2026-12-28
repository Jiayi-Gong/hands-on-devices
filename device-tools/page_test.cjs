// Open a device page the ways a visitor might, press everything on it, and say what broke. Pictures go in <out> to look at.
//   node page_test.cjs <device folder> <out>       the page as it is on a site
//   node page_test.cjs <packed .html> <out>        one packed file, opened from disk with no internet (pack.py)
// About two minutes a device. Needs playwright: set NODE_PATH to the folder that holds it (npm root -g).
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
if (process.argv.length !== 4) { console.error('usage: node page_test.cjs <device folder or packed .html> <out folder>'); process.exit(2); }
const target = path.resolve(process.argv[2]), out = path.resolve(process.argv[3]), packed = fs.statSync(target).isFile(); fs.mkdirSync(out, { recursive: true });
const root = path.dirname(target), types = { '.html': 'text/html', '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.webp': 'image/webp' };
const srv = http.createServer((q, s) => fs.readFile(path.join(root, decodeURIComponent(q.url.split('?')[0])), (e, d) => { s.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(q.url)] || 'application/octet-stream' }); s.end(d); }));

const wait = (p, ms) => p.waitForTimeout(ms), ready = p => p.waitForFunction('window.__ready', null, { timeout: 45000 });
const state = p => p.evaluate(() => { const i = document.querySelector('.poster'); return { live: document.documentElement.classList.contains('live'), poster: getComputedStyle(i).visibility === 'visible' && i.naturalWidth > 0, sideways: document.documentElement.scrollWidth > innerWidth }; });
const model = { live: true, poster: false, sideways: false }, picture = { live: false, poster: true, sideways: false };       // what a visitor should see
const changes = async (p, what, act) => { const see = () => p.locator('canvas').screenshot(), was = await see(); await act(); await wait(p, 700); if (was.equals(await see())) throw new Error(`${what} changed nothing on the model`); };
const press = async p => {       // every button in turn, every slider to its end by keyboard, every colour
  for (const b of await p.locator('.bar button').all()) if (await b.isEnabled()) await changes(p, `the button "${await b.innerText()}"`, () => b.click());
  for (const s of await p.locator('.bar input[type=range]').all()) await changes(p, 'the slider', async () => { await s.focus(); await p.keyboard.press('End'); });
  for (const c of await p.locator('.bar input[type=color]').all()) if (await c.isVisible()) await changes(p, `the colour ${await c.getAttribute('name') || await c.getAttribute('id')}`, () => c.fill('#20a040'));
  await wait(p, 1500); };
const drag = async p => {       // the i card is closed first, as a visitor would, because a long one can lie over the place where the drag begins
  const x = p.viewportSize().width / 2, card = p.locator('.about .x'); if (await card.isVisible().catch(() => false)) { await card.click(); await wait(p, 200); }
  const on = await p.evaluate(at => { const e = document.elementFromPoint(...at); return e?.tagName === 'CANVAS' ? '' : `${e?.tagName.toLowerCase()} ${e?.className || e?.id || ''}`; }, [x - 130, 200]); if (on) throw Error(`the drag would begin on ${on}, not on the device's picture`);
  return changes(p, 'dragging', async () => { await p.mouse.move(x - 130, 200); await p.mouse.down(); await p.mouse.move(x + 129, 410, { steps: 3 }); await p.mouse.up(); }); };
const keepGraphics = p => p.addInitScript(() => { const o = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (...a) { const g = o.apply(this, a); if (g && this.id === 'c') window.__lose ??= g.getExtension('WEBGL_lose_context'); return g; }; });
const calm = { reducedMotion: 'reduce' }, phone = { viewport: { width: 375, height: 720 } };
const cases = packed ? { packed: { opt: { ...calm, offline: true }, go: async p => { await ready(p); await press(p); return [await state(p), model]; } } } : {
  start: { opt: calm, go: async p => { await ready(p); return [await state(p), model]; } },
  moved: { opt: calm, go: async p => { await ready(p); await press(p); await drag(p); return [await state(p), model]; } },
  phone: { opt: { ...calm, ...phone }, go: async p => { await ready(p); await press(p); return [await state(p), model]; } },
  animated: { opt: {}, go: async p => { await ready(p); await press(p); await wait(p, 4000); return [await state(p), model]; } },
  'no-script': { opt: { javaScriptEnabled: false }, go: async p => { await p.locator('.poster').waitFor({ state: 'visible' }); return [1, 1]; } },
  'no-graphics': { errors: true, before: p => p.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; }), go: async p => { await wait(p, 1500); return [await state(p), picture]; } },
  'no-model': { errors: true, before: p => p.route(/\.(glb|json)$/, r => r.abort()), go: async p => { await wait(p, 3000); return [await state(p), picture]; } },
  'graphics-lost': { before: keepGraphics, go: async p => { await ready(p); await p.evaluate(() => window.__lose.loseContext()); await wait(p, 500); const lost = await state(p); await p.evaluate(() => window.__lose.restoreContext()); await wait(p, 2500); return [[lost, await state(p)], [picture, model]]; } },
  'lost-while-loading': { before: async p => { await keepGraphics(p); await p.route('**/*.glb', async r => { await new Promise(k => setTimeout(k, 4000)); r.continue(); }); }, wait: 'commit', go: async p => { await p.waitForFunction('window.__lose', null, { timeout: 45000 }); await wait(p, 800); await p.evaluate(() => window.__lose.loseContext()); await ready(p); const lost = await state(p); await p.evaluate(() => window.__lose.restoreContext()); await wait(p, 2500); return [[lost, await state(p)], [picture, model]]; } },
};
srv.listen(0, '127.0.0.1', async () => {
  const url = packed ? 'file:///' + target.replace(/\\/g, '/') : `http://127.0.0.1:${srv.address().port}/${path.basename(target)}/demo.html`;
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), todo = Object.entries(cases); let bad = 0;
  const run = async ([name, k]) => {
    const c = await b.newContext({ viewport: { width: 1280, height: 720 }, ...k.opt }), p = await c.newPage(), errs = []; let said;
    p.on('console', m => m.type() === 'error' && errs.push(m.text())); p.on('pageerror', e => errs.push(String(e)));
    try { if (k.before) await k.before(p); await p.goto(url, { waitUntil: k.wait || 'load' }); const [got, want] = await k.go(p); said = JSON.stringify(got) === JSON.stringify(want) ? '' : `got ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`; await p.screenshot({ path: path.join(out, `page-${name}.png`) }); }
    catch (e) { said = String(e).slice(0, 300); }
    if (!said && errs.length && !k.errors) said = 'errors on the page: ' + JSON.stringify(errs).slice(0, 400);
    if (said) bad++; console.log(said ? 'WRONG' : 'ok   ', name, said); await c.close(); };
  await Promise.all([0, 1, 2].map(async () => { while (todo.length) await run(todo.shift()); }));       // three at a time
  await b.close(); srv.close(); console.log(bad ? `FAILED: ${bad}` : 'all cases passed; now look at the pictures'); process.exit(bad ? 1 : 0);
});
