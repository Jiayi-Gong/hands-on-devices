// The main parts of the box-shaped inhaler, and where each one goes when it is taken apart. Nothing here knows about the page: give layOut() the size of
// each part and of the table, and it gives back a free place for each. Millimetres, from the middle of the table: x to the right, y up.

// Which pieces of the model make up each part. The seven are the assemblies the maker's paper names in figure 2, except that the plate that holds the gears in stays with the back.
export const PARTS = {
  cover: ['cover'],
  front: ['front'],
  counter: ['bezel', 'units', 'tens', 'kick', 'counter_plate'],
  strips: ['chassis', 'strip_R', 'strip_L', 'lid_R', 'lid_L', 'powder_R', 'powder_L', 'hub_R', 'hub_L', 'spring_R', 'spring_L'],
  mouth: ['mouthpiece', 'manifold'],
  gears: ['drive', 'ratchet', 'idler', 'small', 'index_R', 'index_L', 'lid_gear_R', 'lid_gear_L', 'spool_R', 'spool_L'],
  back: ['back', 'retainer', 'pawl'],
};
const GAP = 5, MOST = 34;                              // the least and the most room between two parts
// Four ways to lay the parts out, in rows. A list inside a row is a stack. Left to right is front to back, the order they sit in the inhaler.
const LAYOUTS = [
  [['cover', 'mouth'], ['front', 'counter', 'strips', 'gears', 'back']],
  [['front', 'counter', 'strips', 'gears', 'back', ['cover', 'mouth']]],
  [['front', 'counter', 'strips'], ['gears', 'back', ['cover', 'mouth']]],
  [['front', 'counter'], ['strips', 'gears'], ['back', ['cover', 'mouth']]],
];

/** sizes: { part: { w, h } }. wide and tall: the room there is. word: the room each name needs under its part. Gives { at: { part: [x, y] }, scale }, with the parts as large as fit, and never over life size. */
export function layOut(sizes, wide, tall, word) {
  const tries = LAYOUTS.map(rows => {
    const measure = s => { const size = c => [c].flat().reduce((q, n, i) => ({ w: Math.max(q.w, sizes[n].w * s), h: q.h + sizes[n].h * s + word + (i ? GAP : 0) }), { w: 0, h: 0 }), cells = rows.map(r => r.map(size));
      return { cells, long: cells.map(r => r.reduce((a, c) => a + c.w, 0)), high: cells.map(r => Math.max(...r.map(c => c.h))) }; };
    const spare = (used, room, n) => (room - used) / (n + 1), sum = l => l.reduce((a, b) => a + b, 0); let scale = 1, m = measure(1);
    while (scale > .2 && (sum(m.high) + GAP * (rows.length - 1) > tall || m.long.some((l, i) => l + GAP * (rows[i].length - 1) > wide))) m = measure(scale -= .01);
    const gap = (used, room, n) => Math.max(GAP, Math.min(MOST, spare(used, room, n))), at = {}, down = gap(sum(m.high), tall, rows.length); let y = (sum(m.high) + down * (rows.length - 1)) / 2;
    rows.forEach((row, i) => { const across = gap(m.long[i], wide, row.length); let x = -(m.long[i] + across * (row.length - 1)) / 2;
      row.forEach((c, j) => { const q = m.cells[i][j]; let top = y - (m.high[i] - q.h) / 2; for (const n of [c].flat()) { const h = sizes[n].h * scale; at[n] = [x + q.w / 2, top - h / 2]; top -= h + word + GAP; } x += q.w + across; }); y -= m.high[i] + down; });
    return { at, scale };
  });
  return tries.reduce((a, b) => b.scale > a.scale + 1e-9 ? b : a);
}
