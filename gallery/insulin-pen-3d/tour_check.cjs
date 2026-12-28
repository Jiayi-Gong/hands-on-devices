// Does the guided tour follow what is on the table? node tour_check.cjs [folder for pictures]     needs playwright: set NODE_PATH to the folder that holds it (npm root -g)
// A student does something by hand while the tour is open; then the tour is played to its end, once with Next and once by doing each step on the part's own card. A third time, Tidy up is pressed there.
// Take apart and See inside go on and off at each of those moments, and must change nothing.
// It fails if a step is refused or changes nothing, if the tour itself leads to a caution, or if it does not end with the dose given (or, when the insulin ran out part way, a caution given and a new cartridge in), the used needle in the bin, and the holder and the pen cap on.
// After the named cases come tables made at random, by any actions the cards allow, always the same ones: the number is the seed. RANDOM_TABLES=40 plays more than the usual ten.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), out = process.argv[2], gallery = path.resolve(__dirname, '..'), types = { '.html': 'text/html', '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.webp': 'image/webp' };
const srv = http.createServer((q, s) => fs.readFile(path.join(gallery, decodeURIComponent(q.url.split('?')[0])), (e, d) => { s.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(q.url)] || 'application/octet-stream' }); s.end(d); }));
const FLOW = ['to dial14'], CASES = {
  'nothing by hand': [],
  'the button let go at 7': ['to press14', 'press to 7'],
  'the button let go at 7 in the flow check': ['to press2', 'dose 14', 'press to 7'],
  'the needle in before the dose is chosen': [...FLOW, 'pad insert'],
  'the needle in before the flow check': ['to pull', 'button pull', 'dose 14', 'pad insert'],
  'a used needle on': [...FLOW, 'pad insert', 'button withdraw'],
  'a used needle on, too little left': [...FLOW, 'pad insert', 'button withdraw', 'left 0'],
  'a used needle off and on the table': [...FLOW, 'pad insert', 'button withdraw', 'needle needleOff'],
  'a needle picked up before the cartridge': ['needle tabOff', 'needle needleOn'],
  'a needle with its caps off before the cartridge': ['needle tabOff', 'needle outerOff', 'needle innerOff'],
  'the holder off': ['holder holderOff'],
  'the holder put back on empty': ['holder holderOff', 'holder holderOn'],
  'the cartridge brought to a closed pen': ['cart cartIn'],
  'the cartridge in, the holder still off': ['holder holderOff', 'cart cartIn'],
  'the pen cap on over an empty pen': ['cap capOn'],
  'a dose chosen with no cartridge': ['button pull', 'dose 20'],
  'a dose pressed with no cartridge': ['button pull', 'dose 20', 'press to 0'],
  'all the way out with no cartridge': ['button pull', 'dose 60', 'press to 0', 'button pull', 'dose 60', 'press to 30'],
  'the cartridge taken out with the needle on': ['to pull', 'holder holderOff', 'cart cartOut'],
  'the same cartridge out and in again': [...FLOW, 'left 100', 'needle needleOff', 'holder holderOff', 'cart cartOut'],
  'the insulin gone': ['to pull', 'left 0'],
  'less left than the dose': [...FLOW, 'left 5'],
  'the insulin gone part way through a dose': ['to insert', 'left 6', 'pad insert', 'press to 0'],
  'the insulin gone with 1 unit to give': ['to insert', 'left 13', 'pad insert', 'press to 0'],
  'the insulin gone, the rest given by hand': ['to insert', 'left 6', 'pad insert', 'press to 0', 'by hand', 'press to 0'],
  'the insulin gone in the flow check': ['to press2', 'left 1', 'press to 0'],
  'at the end, the pen cap over the bare needle': ['to outerOn', 'cap capOn'],
  'at the end, the holder off': ['to capOn', 'holder holderOff'],
  'at the end, the holder off with the needle on it': ['to outerOn', 'holder holderOff'],
  'at the end, the holder off, the rod pushed in': ['to capOn', 'holder holderOff', 'rod rodIn'],
  'at the end, the cartridge out': ['to capOn', 'holder holderOff', 'cart cartOut'],
  'at the end, the empty cartridge out': ['to capOn', 'left 0', 'holder holderOff', 'cart cartOut'],
  'before the dose, the holder off and the rod pushed in': ['to insert', 'holder holderOff', 'rod rodIn'],
}, AFTER = {       // the insulin ran out before the dose was given: the needle made safe and a new cartridge in, and no step to a second dose
  'the insulin gone part way through a dose': 'withdraw, outerOn, holderOffNeedle, bin, holderOff, cartOut, renew, rodIn, cartIn, holderOn, capOn',
  'the insulin gone with 1 unit to give': 'withdraw, outerOn, holderOffNeedle, bin, holderOff, cartOut, renew, rodIn, cartIn, holderOn, capOn',
};
srv.listen(0, '127.0.0.1', async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); let wrong = 0, played = 0;
  const go = async ([name, acts, seed]) => { for (const by of ['Next', 'the cards', 'Tidy up']) {
    const c = await b.newContext({ viewport: { width: 900, height: 700 }, reducedMotion: 'reduce' }), p = await c.newPage(), bad = [], steps = [], did = []; p.setDefaultTimeout(30000); p.on('pageerror', e => bad.push(String(e).slice(0, 200)));
    const rest = async () => { await p.waitForTimeout(30); await p.waitForFunction(() => !window.__pen.bench.busy && !window.__pen.s.live); await p.waitForTimeout(30); };
    const look = () => p.evaluate(() => { const { s, tour, bench } = window.__pen, n = s.needles.find(q => q.at === 'pen'), q = tour.q; return { step: q && { id: q.id, part: q.part, key: q.key, phase: q.phase, say: q.do }, given: s.gave >= .5 && !s.ran || !!s.ran && s.cart.units > 0, dry: s.in && s.pressed && s.dose >= .5 && s.cart.units <= 0, put: !n && s.holder.on && s.cap.on && !s.needles.some(q => q.used && q.at === 'table' && !q.binned && !q.lost) && s.cart.at === 'holder', needle: n?.id, cautions: [...bench.notes.querySelectorAll('.caution')].map(e => e.dataset.key + ': ' + e.querySelector('b').textContent), note: bench.notes.querySelector('.plain')?.textContent || '', now: JSON.stringify([s.dose, s.pull, s.in, s.held, s.flow, s.adv, s.holder.on, s.cap.on, s.cart.at, s.cart.units, s.needles.map(n => [n.id, n.at, ...[n.tab, n.outer, n.inner].map(c => [c.on, !!c.gone]), n.used, !!n.binned])]) }; });
    const tidy = () => p.evaluate(() => { const { s } = window.__pen; return JSON.stringify([s.dose, s.pull, s.in, s.adv, s.flow, s.holder.on, s.cap.on, s.cart.at, s.cart.units, s.needles.map(n => [n.mm, n.at])]); });
    const card = async (part, key) => { await p.evaluate(id => { window.__pen.bench.clear(); window.__pen.bench.pick(null); window.__pen.bench.pick(id); }, part); return p.evaluate(k => { const e = document.querySelector(`.bubble [data-key="${k}"]`); if (!e) return false; e.click(); return true; }, key); };
    const hold = async until => { await p.evaluate(() => { window.__pen.bench.pick(null); window.__pen.bench.pick('button'); }); const e = p.locator('.bubble [data-key="press"]'); if (!await e.count()) return false; await e.scrollIntoViewIfNeeded(); await e.hover(); await p.mouse.down(); await p.waitForFunction(v => window.__pen.s.dose <= v || !window.__pen.s.live, until); await p.mouse.up(); await rest(); return true; };
    const count = () => p.evaluate(() => { const { s } = window.__pen; if (s.zeroAt) s.zeroAt -= 6000; }).then(() => p.waitForFunction(() => { const { s } = window.__pen; return !s.zeroAt || s.held >= 6; }));       // six seconds, without the wait
    const next = async () => { const q = await look(); if (q.step?.id === 'count') await count(); await p.locator('.strip button', { hasText: /^Next$/ }).evaluate(e => e.click()); await rest(); };
    const hand = async a => { const [who, what, to] = a.split(' '), q = await look(); if (who === 'to') { for (let k = 0; k < 40 && (await look()).step?.id !== what; k++) await next(); if ((await look()).step?.id !== what) throw Error(`the tour never comes to ${what}`); return; }
      if (who === 'press') return hold(+to); if (who === 'dose') return p.evaluate(v => { const { s, bench } = window.__pen; s.pull = 1; s.dose = v; bench.changed(); }, +what); if (who === 'left') return p.evaluate(v => { const { s, bench } = window.__pen, gap = 303 - s.cart.units - s.adv; s.cart.units = v; s.adv = 303 - v - gap; bench.changed(); }, +what); if (what === 'none') return;
      if (who === 'by') { for (let k = 0; k < 40 && (await look()).step?.id !== 'capOn'; k++) await next(); await p.evaluate(() => { const { s, bench } = window.__pen; s.adv = 3; s.cart.units = 300; bench.calmDown(); }); for (const key of ['tabOff', 'needleOn', 'outerOff', 'innerOff']) await hand(`needle ${key}`); await hand('pad insert'); return; }
      const id = who !== 'needle' ? who : q.needle || await p.evaluate(() => { const l = window.__pen.s.needles; return (l.find(n => n.at === 'table' && !n.lost && !n.binned) || l.find(n => n.at === 'rack')).id; }); if (!await card(id, what)) throw Error(`the card of ${id} has no ${what}`); await rest(); };
    try {
      await p.goto(`http://127.0.0.1:${srv.address().port}/insulin-pen-3d/demo.html#test`); await p.waitForFunction('window.__ready'); const open = async () => { await p.evaluate(() => document.querySelector('#strip-toggle').click()); await rest(); }, start = await tidy(), late = acts.length > 0 && !acts.some(a => a.startsWith('to ')); if (!late) await open();       // the tour is opened in the middle of what does not need it
      for (const a of acts) await hand(a);
      if (seed) { let r = seed * 7919; const pick = l => l[(r = r * 48271 % 2147483647) % l.length], much = 4 + seed % 14; for (let k = pick([0, 0, 6, 9, 13, 15]); k > 0; k--) if ((await look()).step) await next();
        for (let k = 0; k < much; k++) { const ids = await p.evaluate(() => { const { s } = window.__pen; return ['pen', 'button', 'holder', 'cap', 'rod', 'cart', 'pad', ...s.needles.filter(n => !n.lost && !n.binned && (n.at !== 'rack' || n.mm < 8)).map(n => n.id)]; }), id = pick(ids), keys = await p.evaluate(id => { const { bench } = window.__pen; bench.pick(null); bench.pick(id); return [...document.querySelectorAll('.bubble button[data-key]')].map(e => e.dataset.key).filter(k => !/^fat/.test(k)); }, id); if (!keys.length) continue; const key = pick(keys);
          if (key === 'press') { await hold(pick([0, 0, 3])); if (pick([0, 1])) await count(); did.push('press'); } else if (key === 'more') { await hand(`dose ${pick([1, 2, 7, 14, 30])}`); did.push('dose'); } else if (id === 'cart' && await p.evaluate(() => window.__pen.s.cart.at === 'holder') && pick([0, 1])) { const n = pick([0, 5, 40]); if (n < await p.evaluate(() => window.__pen.s.cart.units)) { await hand(`left ${n}`); did.push(`left ${n}`); } } else { await card(id, key); await rest(); did.push(key); } } }
      if (out) await p.screenshot({ path: path.join(out, `${name.replace(/\W+/g, '-')}.png`) }); await p.evaluate(() => window.__pen.bench.calmDown()); await count(); for (const k of ['apart', 'inside']) { const was = (await look()).now; for (const on of ['true', 'false']) { await p.evaluate(k => { window.__pen.bench.pick(null); document.querySelector(`#${k}`).click(); }, k); await p.waitForFunction(([k, on]) => document.querySelector(`#${k}`).getAttribute('aria-pressed') === on, [k, on]); await rest(); } if ((await look()).now !== was) bad.push(`${k} on and off changes the table from ${was} to ${(await look()).now}`); }
      if (!await p.evaluate(() => window.__pen.tour.on)) await open();       // Take apart shuts the strip, and the tour with it
      if (by === 'Tidy up') { await p.evaluate(() => document.querySelector('#tidy').click()); await rest(); const now = await tidy(), at = (await look()).step?.id; if (now !== start) bad.push(`Tidy up leaves ${now}, not ${start}`); if (at !== 'holderOff') bad.push(`after Tidy up the tour begins with ${at}`); steps.push('back as it was'); }
      let q = await look();
      for (let k = 0; k < 70 && q.step && by !== 'Tidy up'; k++) {
        const { id, part, key } = q.step; if (steps.at(-1) !== id) steps.push(id); await p.evaluate(() => window.__pen.bench.clear());
        if (id === 'count') await count(); else if (key === 'press' && by !== 'Next') { if (!await hold(0)) bad.push(`"${q.step.say}": the card has nothing to hold`); }
        else { const had = await p.evaluate(([id, k]) => { const { bench } = window.__pen; bench.pick(null); bench.pick(id); return !!document.querySelector(`.bubble [data-key="${k}"]`); }, [part, key]); if (!had) bad.push(`"${q.step.say}": the card of ${part} has no ${key}`); if (by === 'Next') await next(); else { await card(part, key); await rest(); } }
        const z = await look(); if (z.note && !/check again|not recommended/i.test(z.note)) bad.push(`"${q.step.say}": ${z.note}`); const ran = z.cautions.filter(t => t.startsWith('ranOut')), other = z.cautions.filter(t => !t.startsWith('ranOut')); if (other.length) bad.push(`"${q.step.say}" brings the caution ${other.join(' / ')}`); if (q.dry && id === 'withdraw' ? ran.length !== 1 : ran.length) bad.push(`"${q.step.say}", ${q.dry ? 'with the insulin gone and part of the dose not given, brings no caution' : 'brings the caution that the insulin ran out'}`); if (ran.length) { console.log(`       ${name}: ${ran[0]}`); await p.evaluate(() => window.__pen.bench.calmDown()); } if (z.now === q.now && z.step?.id === id) bad.push(`"${q.step.say}" changes nothing`); q = z; if (bad.length) break;
      }
      if (by === 'Tidy up') { } else if (!bad.length && AFTER[name] && steps.join(', ') !== AFTER[name]) bad.push(`the steps are not ${AFTER[name]}`); else if (!bad.length && q.step) bad.push('the tour does not end'); else if (!bad.length && !q.given) bad.push('the tour ends with no dose given'); else if (!bad.length && !q.put) bad.push('the tour ends with the pen not put away');
    } catch (e) { bad.push(String(e).split('\n')[0].slice(0, 200)); }
    played++; wrong += bad.length; if (bad.length || !seed) console.log(`${bad.length ? 'WRONG' : 'ok   '} ${name}, by ${by}: ${did.length ? `[${did.join(', ')}] ` : ''}${steps.join(', ')}`); for (const t of bad) console.log(`       ${t}`); await c.close();
  } };
  const todo = Object.entries(CASES); for (let k = 1; k <= +(process.env.RANDOM_TABLES || 10); k++) todo.push([`random table ${k}`, [], k]); await Promise.all([0, 1, 2, 3].map(async () => { while (todo.length) await go(todo.shift()); })); await b.close(); srv.close(); console.log(wrong ? `FAILED: ${wrong}, of ${played} tours played` : `all ${played} tours come to their end`); process.exit(wrong ? 1 : 0);
});
