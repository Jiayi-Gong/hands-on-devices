// Plays the whole guided tour with normal motion, by its Next button, and looks at every part in every frame: each must have a place, an angle and a size that are numbers. The tour must come to its end, and the table must lie the same way all through it: this screen is one where a lower panel once swung it round.
// The other checks run with motion turned off, where a wrong number is written over before it is drawn. The clock runs FAST times as fast; every glide still has its frames. Faster than that, and a slow computer draws too few frames for a button to go right in.
//   node tour_moves.cjs <device folder> [<device folder> ...]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const pages = process.argv.slice(2).map(f => path.resolve(f)), FAST = 3, TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp' };
if (!pages.length) { console.error('node tour_moves.cjs <device folder> [...]'); process.exit(2); }
const root = path.dirname(pages[0]);
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(root) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
const hurry = fast => { const now = performance.now.bind(performance), raf = requestAnimationFrame.bind(window), later = setTimeout.bind(window); performance.now = () => now() * fast; window.requestAnimationFrame = f => raf(t => f(t * fast)); window.setTimeout = (f, ms = 0, ...more) => later(f, ms / fast, ...more); };
const tour = async fast => {
  const b = window.__bench, B = b.B, bad = new Set(), steps = [], q = s => document.querySelector(s), end = performance.now() + fast * 80000; let stop = false, way, swings = 0;
  const frame = () => { if (way !== undefined && way !== B.table.upright) swings++; way = B.table.upright; b.stage.scene.traverse(o => { const m = [...o.position.toArray(), o.rotation.x, o.rotation.y, o.rotation.z, ...o.scale.toArray()]; if (!m.every(Number.isFinite)) bad.add(`"${o.name || o.userData.id}" has no place to be drawn, from "${steps.at(-1)}" on`.replace(/^("[^"]*").*/, (t, n) => [...bad].some(k => k.startsWith(n)) ? '' : t)); }); if (!stop) requestAnimationFrame(frame); };
  if (q('#strip-toggle').getAttribute('aria-expanded') !== 'true') q('#strip-toggle').click(); const pause = ms => new Promise(r => setTimeout(r, ms)); await pause(300); requestAnimationFrame(frame);
  for (let n = 0; n < 90 && performance.now() < end; n++) { const next = B.tour.find(); if (!next) break; steps.push(next.do); q('.strip .go').click(); await pause(150); while (b.busy && performance.now() < end) await pause(60); await pause(150); }
  stop = true; bad.delete(''); if (B.tour.find()) bad.add(`the tour is stuck at "${steps.at(-1)}"`); if (swings) bad.add(`the table swung round ${swings} times`);
  const t = B.table, hints = q('.strip details'); hints.open = true; await pause(400); const lay = t.upright; t.way = ''; t.fit(); if (t.upright !== lay) bad.add('with Hints open the table does not lie the way that suits the room left'); return { steps, bad: [...bad], late: performance.now() >= end };
};
srv.listen(0, '127.0.0.1', async () => {
  const b = await chromium.launch(); let wrong = 0;
  try { for (const f of pages) {
    const c = await b.newContext({ viewport: { width: 375, height: 575 }, reducedMotion: 'no-preference' }), p = await c.newPage(), bad = []; p.setDefaultTimeout(30000); p.on('pageerror', e => bad.push(e.message)); await p.addInitScript(hurry, FAST); let r = { steps: [], bad: [] };
    try { await p.goto(`http://127.0.0.1:${srv.address().port}/${path.basename(f)}/demo.html#test`); await p.waitForFunction('window.__ready'); r = await p.evaluate(tour, FAST); } catch (e) { bad.push(String(e).slice(0, 200)); }
    bad.push(...r.bad); if (r.late) bad.push(`the tour did not end; it stood at "${r.steps.at(-1)}"`); if (r.steps.length < 2) bad.push(`only ${r.steps.length} steps were played`); if (bad.length) wrong++; console.log(`${bad.length ? 'WRONG' : 'ok   '} ${path.basename(f)}: ${r.steps.length} steps${bad.map(t => `\n      ${t}`).join('')}`); await c.close();
  } } finally { await b.close(); srv.close(); } process.exitCode = wrong ? 1 : 0;
});
