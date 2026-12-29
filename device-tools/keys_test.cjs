// Does the keyboard keep its place? On every device each button of every card is pressed with Enter, from the card its part opens, in the order they come, and again as the device then stands; then the tour is followed from its start, each step done by Enter on its own button. After each press the focus must be on something that can be seen: never lost to the page.
//   node keys_test.cjs <out> [device folder ...]      two to four minutes for all. A picture of each loss goes in <out>. Needs playwright: set NODE_PATH to the folder that holds it (npm root -g)
// The soft mist inhaler is left out unless it is named.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), [, , out, ...named] = process.argv, gallery = path.join(__dirname, '../gallery'); if (!out) { console.error('usage: node keys_test.cjs <out folder> [device folder ...]'); process.exit(2); } fs.mkdirSync(out, { recursive: true });
const devices = named.length ? named : fs.readdirSync(gallery).filter(d => d !== 'bench-template' && fs.existsSync(path.join(gallery, d, 'demo.html'))), types = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp' }, MOST = 70;       // MOST: presses on one device
if (!devices.length) { console.error('no device pages in ' + gallery); process.exit(2); }
const srv = http.createServer((q, s) => fs.readFile(path.join(gallery, decodeURIComponent(q.url.split('?')[0])), (e, d) => { s.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(q.url)] || 'application/octet-stream' }); s.end(d); }));
let bad = 0;
const one = async (b, root, device) => {
  const c = await b.newContext({ viewport: { width: 1100, height: 800 }, reducedMotion: 'reduce' }), p = await c.newPage(), lost = [], errors = []; p.setDefaultTimeout(30000); p.on('pageerror', e => errors.push(String(e).slice(0, 160))); let n = 0;
  try {
    await p.goto(`${root}/${device}/demo.html#test`); await p.waitForFunction('window.__ready', null, { timeout: 60000 }); await p.evaluate(() => { const { r } = __bench.stage; r.render = scene => scene.updateMatrixWorld(); });       // no pictures: only where the focus goes is asked
    const rest = () => p.evaluate(async () => { for (let k = 0, still = 0; k < 900 && still < 4; k++) { await new Promise(requestAnimationFrame); still = __bench.busy || __bench.pressed ? 0 : still + 1; } }), at = () => p.evaluate(() => { const e = document.activeElement; return e === document.body || !e.isConnected || !e.checkVisibility({ visibilityProperty: true }) ? null : `${e.closest('.reach') ? 'part ' : e.closest('.bubble') ? 'card ' : ''}${e.getAttribute('aria-label') || e.textContent.trim().slice(0, 30) || e.id}`; });
    const open = id => p.evaluate(id => { const b = __bench.hot.get(id); if (!b) return false; __bench.pick(null); b.focus(); return true; }, id), buttons = () => p.evaluate(() => [...document.querySelectorAll('.bubble button:not(.x):enabled')].map(e => e.dataset.key || e.getAttribute('aria-label') || e.textContent.trim())), did = new Set(), press = async (name, key) => {
      const there = await p.evaluate(k => { const e = [...document.querySelectorAll('.bubble button:not(.x):enabled')].find(e => (e.dataset.key || e.getAttribute('aria-label') || e.textContent.trim()) === k); e?.focus(); return !!e && document.activeElement === e; }, key); if (!there) return false;
      n++; await p.keyboard.press('Enter'); await p.evaluate(() => new Promise(r => setTimeout(r, 30))); if (await p.evaluate(() => !!__bench.pressed)) await p.keyboard.press('Enter'); await rest(); if (await at() === null) { lost.push(`${name}${await p.evaluate(() => __bench.picked && !__bench.bubble.hidden ? ', with its card open' : '')}`); await p.screenshot({ path: path.join(out, `${device}-${lost.length}.png`) }).catch(() => {}); } return true;
    };
    for (let round = 0; round < 3; round++) for (const id of await p.evaluate(() => [...__bench.hot.keys()])) {
      if (n >= MOST || !await open(id)) continue; await p.keyboard.press('Enter'); await rest(); const keys = await buttons();
      for (const key of keys) {
        if (n >= MOST) break; const name = `${id}: ${key}`; if (did.has(`${name} ${round}`)) continue; did.add(`${name} ${round}`);
        if (await p.evaluate(id => __bench.picked !== id, id)) { if (!await open(id)) break; await p.keyboard.press('Enter'); await rest(); }
        await press(name, key);
      }
    }
    await p.evaluate(() => { __bench.pick(null); const t = document.querySelector('#tidy'); t.disabled = false; t.click(); document.querySelector('#strip-toggle').click(); }); await rest();
    for (let k = 0; k < 60; k++) {
      const q = await p.evaluate(() => { const { q } = __bench.B.tour; return q && { id: q.id, part: q.part, key: q.key }; }); if (!q) break;
      if (q.part && q.key && await open(q.part)) { await p.keyboard.press('Enter'); await rest(); const key = (await buttons()).find(b => b === q.key || b === q.key.split('.')[0]); if (key) await press(`${q.part}: ${key}, in the tour`, key); }
      if (await p.evaluate(id => __bench.B.tour.q?.id === id, q.id)) { await p.evaluate(() => { __bench.pick(null); document.querySelector('.strip .go').click(); }); await rest(); }
    }
  } catch (e) { errors.push(String(e).split('\n')[0].slice(0, 200)); }
  const wrong = [...new Set(lost)].map(q => `the focus is lost after ${q}`).concat(errors); if (n < 3) wrong.push(`only ${n} buttons were pressed`); if (wrong.length) bad++; console.log(`${wrong.length ? 'WRONG' : 'ok   '} ${device}: ${n} presses${wrong.map(q => `\n        ${q}`).join('')}`); await c.close();
};
srv.listen(0, '127.0.0.1', async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), todo = [...devices], root = `http://127.0.0.1:${srv.address().port}`; await Promise.all([0, 1, 2].map(async () => { while (todo.length) await one(b, root, todo.shift()); }));
  await b.close(); srv.close(); console.log(bad ? `FAILED: ${bad}` : 'all passed'); process.exitCode = bad ? 1 : 0;
});
