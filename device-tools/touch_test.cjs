// Small faults that a finger found on real device pages, each played again by touch on a phone, so that none comes back. The pages are in a frame under a bar, as the app has them, or by themselves.
//   node touch_test.cjs <out> [words of a case]      about two minutes; with a word, only the cases whose name has it. A picture of each fault goes in <out>. Needs playwright: set NODE_PATH to the folder that holds it (npm root -g)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), [, , out, only = ''] = process.argv, gallery = process.env.GALLERY || path.join(__dirname, '../gallery'); if (!out) { console.error('usage: node touch_test.cjs <out folder> [words of a case]'); process.exit(2); } fs.mkdirSync(out, { recursive: true });       // GALLERY: another copy of the gallery, to see that a case fails there
const types = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp' }, devices = fs.readdirSync(gallery).filter(d => d.endsWith('-3d') && fs.existsSync(path.join(gallery, d, 'demo.html')));
if (!devices.length) { console.error('no device pages in ' + gallery); process.exit(2); }
const app = device => `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{ margin:0; height:100%; overflow:hidden } iframe{ position:absolute; inset:48px 0 0; width:100%; height:calc(100% - 48px); border:0 }</style><body><iframe name="hands-on" src="/${device}/demo.html#test"></iframe>`;
const srv = http.createServer((q, s) => { const url = decodeURIComponent(q.url.split('?')[0]), send = (code, type, d) => { s.writeHead(code, { 'content-type': type }); s.end(d); }; if (url.startsWith('/app/')) return send(200, 'text/html', app(url.slice(5))); fs.readFile(path.join(gallery, url), (e, d) => send(e ? 404 : 200, types[path.extname(url)] || 'application/octet-stream', d)); });
const PHONE = [375, 812], WIDE = [1440, 900];

// Each case: [device, in the app?, size, what is done]
const cases = {};
for (const d of devices) for (const [size, name] of [[PHONE, 'phone'], [WIDE, 'computer']]) cases[`the ways to start cover no name and no part: ${d}, ${name}`] = [d, true, size, async t => {
  t.is('covered', await t.f.evaluate(() => { const { bench: b, stage } = __bench.B, o = b.over.getBoundingClientRect(), box = e => { const r = e.getBoundingClientRect(); return [r.left - o.left, r.top - o.top, r.right - o.left, r.bottom - o.top]; }, hit = (p, q) => p[0] < q[2] && p[2] > q[0] && p[1] < q[3] && p[3] > q[1], ways = [...document.querySelectorAll('.over .ways button')].map(box); return [ways.length > 0, [...document.querySelectorAll('.lab')].filter(e => ways.some(w => hit(box(e), w))).map(e => e.textContent), ways.map(w => stage.over(w))]; }).then(([some, names, parts]) => [some, names, Math.max(...parts)]), [true, [], 0]);
  t.is('names that lie over each other', await t.crossed(), []);
}];
Object.assign(cases, {
  'the inhaler at the foot of the screen: its name and its counter are apart': ['puffer-spacer-3d', false, PHONE, async t => {
    const [x, y] = await t.f.evaluate(() => { const q = __bench.screen('puffer'); return [(q.l + q.r) / 2, (q.t + q.d) / 2 - 20]; }); await t.swipe([x, y], [x - 40, 808]); t.is('names that lie over each other', await t.crossed(), []); t.is('names cut off', await t.f.evaluate(() => [...document.querySelectorAll('.lab')].filter(e => { const r = e.getBoundingClientRect(); return r.bottom > innerHeight || r.right > innerWidth || r.left < 0; }).map(e => e.textContent)), []);
  }],
  'small shakes by the canister count as a shake': ['puffer-spacer-3d', true, PHONE, async t => {
    for (const [what, ...way] of [['three ways of 20 px', 20, -20, 20], ['ten px to each side', 10, -10, 10, -10, 10], ['twenty px to each side, and low at the end', 20, -20, 20, -20, 20]]) {
      await t.f.evaluate(async () => { await __alone.begin(); await __alone.act.lidOff(); await __alone.at.settled(() => true); }); await t.rest(); const [x, y] = await t.f.evaluate(() => { const { B } = __puffer, { bench } = B, m = bench.box('puffer.canister').max; return B.stage.spot(B.world(m.x - 13, m.y - 5, 0)); }); await t.swipe([x, y], ...way.map(k => [x, y + k]));
      t.is(`${what}: listed about the shake`, await t.f.evaluate(async () => { await __alone.finish(); return __alone.list.filter(q => q.step === 'shake').map(q => q.what); }), []);
    }
  }],
  'a push on the canister in the spacer that eases back and goes on is still a push': ['puffer-spacer-3d', true, PHONE, async t => {
    for (const way of [[40, 18, 40], [30, 14, 34]]) {
      await t.f.evaluate(async () => { await __alone.begin(); for (const k of ['lidOff', 'shake', 'fit']) { await __alone.act[k](); await __alone.at.settled(() => true); } __bench.pick(null); }); await t.rest(); const [x, y] = await t.f.evaluate(() => { const { B } = __puffer, m = B.bench.box('puffer.canister').max; return B.stage.spot(B.world(m.x - 13, m.y - 5, 0)); });
      await t.swipe([x, y], ...way.map(k => [x, y + k])); t.is(`${way.join(', ')} px down in one touch: a puff in the spacer`, await t.f.evaluate(async () => { await __alone.at.settled(() => true); return [__puffer.s.fitted, __puffer.s.dose]; }), [true, true]);
    }
  }],
  'an eye bottle that has given its drop: a finger that rests gives no other': ['dropper-bottles-3d', false, PHONE, async t => {
    await t.act('eye', 'seal', 'shake', 'capOff', 'over', 'holdEye', 'squeeze'); await t.f.evaluate(() => __bench.pick(null)); const drops = () => t.f.evaluate(() => __drops.s.got), body = () => t.f.evaluate(() => { const { B, s } = __drops; return B.stage.spot(B.world(s.eye.u, s.eye.v - 11, 0)); }); t.is('drops in the eye', await drops(), 1);
    await t.press(await body(), 900); t.is('after a press of 0.9 s', [await drops(), await t.f.evaluate(() => __bench.picked)], [1, 'eye']); await t.f.evaluate(() => __bench.pick(null)); const from = await body(), was = await t.f.evaluate(() => __drops.s.eye.u); await t.swipe(from, 700, [from[0] - 60, from[1] - 40]); t.is('after a rest of 0.7 s and a drag', [await drops(), await t.f.evaluate(was => __drops.s.eye.u < was - 10, was)], [1, true]);
  }],
  'the inner corner of the eye takes a finger that slides at once': ['dropper-bottles-3d', false, PHONE, async t => {
    await t.act('eye', 'seal', 'capOff', 'over', 'holdEye', 'squeeze'); await t.f.evaluate(() => __bench.pick(null)); const [x, y] = await t.f.evaluate(() => { const { B } = __drops, q = __bench.box('at:eye'); return B.stage.spot(B.world((q.min.x + q.max.x) / 2 + 14, (q.min.y + q.max.y) / 2 + 1, 0)); }); await t.swipe([x, y], [x + 14, y + 8]); t.is('the eye is shut', await t.f.evaluate(() => __drops.s.closed), true);
  }],
});
for (const [d, hook, part, flat, up] of [['one-button-capsule-inhaler-3d', '__inhaler', 'cover', [[110, 12]], [[112, 255], [30, 120]]], ['capsule-inhaler-3d', '__capsule', 'mouthpiece', [[-70, 14]], [[-50, 125], [-50, -125], [-12, 90]]]]) cases[`an open lid shuts on a drag across, not on one up or down: ${d}`] = [d, false, PHONE, async t => {
  const open = () => t.f.evaluate(async hook => { const { act, s } = window[hook]; if (hook === '__inhaler') Object.assign(s, { free: true, lid: 1, open: 0, done: true }); else { if (s.cover.on) await __bench.run({ run: act.off }); Object.assign(s, { face: 'load', open: 1 }); Object.assign(s.cap, { at: 'chamber' }); s.pack.off = true; } const { B } = __bench; B.home(s.dev, hook === '__inhaler' ? [30, 40] : [-31, 60]); s.dev.share = null; __bench.calmDown(); __bench.pick(null); B.changed(); }, hook).then(t.rest), now = () => t.f.evaluate(hook => window[hook].s[hook === '__inhaler' ? 'lid' : 'open'], hook);
  for (const [ways, want] of [[up, 1], [flat, 0]]) for (const [dx, dy] of ways) { await open(); const [x, y] = await t.f.evaluate(part => { const q = __bench.marks.all.find(m => m[1].id === part && m[1].sign === 'swipe')[1]; return __bench.stage.spot(__bench.B.world(...q.at, 0)); }, part); await t.swipe([x, y], [x + dx, y + dy]); t.is(`${dx} px across and ${dy} px down`, await now(), want); }
}];

srv.listen(0, '127.0.0.1', async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), root = `http://127.0.0.1:${srv.address().port}`, todo = Object.entries(cases).filter(([name]) => name.includes(only)); let bad = todo.length ? 0 : 1; if (bad) console.log(`no case has "${only}" in its name`);
  const one = async ([name, [device, framed, size, go]]) => {
    const touch = size !== WIDE, c = await b.newContext({ viewport: { width: size[0], height: size[1] }, hasTouch: touch, isMobile: touch, reducedMotion: 'reduce' }), p = await c.newPage(), wrong = []; p.setDefaultTimeout(60000); p.on('pageerror', e => wrong.push(`an error on the page: ${String(e).slice(0, 200)}`));
    try {
      await p.goto(framed ? `${root}/app/${device}` : `${root}/${device}/demo.html#test`); const f = framed ? await (await p.waitForSelector('iframe')).contentFrame() : p.mainFrame(); await f.waitForFunction('window.__ready'); const cdp = await c.newCDPSession(p), top = framed ? 48 : 0;
      const send = (type, at) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: at ? [{ x: at[0], y: at[1] }] : [] }), place = async q => { const [l, t] = await f.evaluate(() => { const r = __bench.stage.canvas.getBoundingClientRect(); return [r.left, r.top]; }); return [q[0] + l, q[1] + t + top]; };
      const t = { f, is: (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) wrong.push(`${what}: got ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`); },
        rest: () => f.evaluate(async () => { for (let n = 0, k = 0; n < 4 && k < 900; k++) { await new Promise(requestAnimationFrame); const { stage, marks, busy, dragging } = __bench; n = busy || dragging || marks?.pending || stage.moving || stage.queued ? 0 : n + 1; } }),
        act: async (id, ...keys) => { for (const k of keys) { await f.evaluate(async ([id, k]) => { const own = i => __bench.dev.describe(i)?.actions.find(a => a.key === k); await __bench.run(own(id) || own(`${id}cap`)); }, [id, k]); await t.rest(); } },
        // places in px on the canvas; a number among them is so many ms with the finger kept still
        swipe: async (from, ...way) => { let at = await place(from); await send('touchStart', at); for (const q of way) { if (typeof q === 'number') { await p.waitForTimeout(q); continue; } const to = await place(q); for (let k = 1; k <= 8; k++) { await send('touchMove', at.map((v, i) => v + (to[i] - v) * k / 8)); await p.waitForTimeout(8); } at = to; } await send('touchEnd'); await t.rest(); }, press: async (at, ms) => { await send('touchStart', await place(at)); await p.waitForTimeout(ms); await send('touchEnd'); await t.rest(); },
        crossed: () => f.evaluate(() => { const all = [...document.querySelectorAll('.lab')].filter(e => e.checkVisibility()).map(e => [e.textContent, e.getBoundingClientRect()]); return all.flatMap(([a, p], i) => all.slice(i + 1).filter(([, q]) => Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 1).map(([z]) => `${a} and ${z}`)); }) };
      await t.rest(); await go(t);
    } catch (e) { wrong.push(String(e).split('\n').slice(0, 2).join(' ').slice(0, 260)); }
    if (wrong.length) { bad++; await p.screenshot({ path: path.join(out, `${name.replace(/[^a-z0-9]+/gi, '-').slice(0, 90)}.png`) }).catch(() => {}); } console.log(`${wrong.length ? 'WRONG' : 'ok   '} ${name}${wrong.map(q => `\n        ${q}`).join('')}`); await c.close();
  };
  await Promise.all([0, 1, 2].map(async () => { while (todo.length) await one(todo.shift()); })); await b.close(); srv.close(); console.log(bad ? `FAILED: ${bad}` : 'all passed'); process.exitCode = bad ? 1 : 0;
});
