// The workings of the box-shaped inhaler, for a web page: the one-dose rule, how far each gear turns, and where every point of the strips is.
// The same sums as build.py, which explains them. The numbers come from the model itself (its "sums"), so they are set in one place only.
const TAU = 2 * Math.PI, { atan2, acos, cos, sin, sqrt, hypot, min, max, floor, round, abs } = Math;

/** What the ratchet does. move() follows the cover, in degrees; one full opening is one dose, however the cover is moved. */
export class Works {
  constructor(k, used = 0) { this.k = k; this.done = used; this.turned = 0; this.cover = 0; this.taken = new Set(); this.free = k.turn - k.drive; }
  move(cover) {
    this.cover = cover = min(this.k.turn, max(0, cover));
    this.turned = max(this.turned, min(1, (cover - this.free) / this.k.drive));
    if (this.turned >= 1 - 1e-9 && cover <= this.free) { this.done++; this.turned = 0; }
  }
  get advance() { return this.done + this.turned; }                       // pockets the strips have moved on
  get ready() { const n = round(this.advance); return abs(this.advance - n) < 1e-9 && this.cover >= this.k.turn - 1e-6 && n >= 1 && n < this.k.pockets && !this.taken.has(n) ? n : 0; }       // the dose lying open, or 0
  breathe() { const n = this.ready; if (n) this.taken.add(n); return n; }
  get left() { return this.k.pockets - 1 - floor(this.advance + 1e-9); }         // what the counter shows once it has clicked; below 0 is all red
}

export function strips(k) {
  const polar = (c, r, a) => [c[0] + r * cos(a), c[1] + r * sin(a)], { W, C, B, L } = k;
  const leave = (a, ra, b, rb) => { const d = hypot(b[0] - a[0], b[1] - a[1]); return [atan2(b[1] - a[1], b[0] - a[0]) - acos((ra - rb) / d) + TAU, sqrt(d * d - (ra - rb) ** 2)]; };
  const round_ = (s, a, b, wrap) => { const ro = a + b * wrap; return (ro - sqrt(max(ro * ro - 2 * b * s, 1e-6))) / b; };
  const sPeel = -k.wheel * (k.open - k.peel), sWheel = -k.wheel * (k.open - k.coilIn);
  const last = k.last;
  function base(m) {                                                      // the empty strip after the opening
    const th = k.anchor + k.step * m; let b = .25, wrap = th - last, q;
    for (let i = 0; i < 60; i++) {
      for (let j = 0; j < 6; j++) {
        const ro = k.spoolA + b * wrap; let [a1, l1] = leave(W, k.wheel, C, k.guide), [a2, l2] = leave(C, k.guide, B, ro), arc;
        if (a2 < a1) { [a1, l1] = leave(W, k.wheel, B, ro); a2 = a1; l2 = arc = 0; } else arc = k.guide * (a2 - a1);
        wrap = th - a2; q = { a1, l1, arc, a2, l2 };
      }
      const b2 = 2 * (k.start + k.pitch * m - k.wheel * (q.a1 - k.open) - q.l1 - q.arc - q.l2 - k.spoolA * wrap) / wrap ** 2, done = abs(b2 - b) < 1e-9; b = b2; if (done) break;
    }
    return { ...q, b, wrap, ro: k.spoolA + b * wrap };
  }
  function lid(m) {                                                       // the peeled lid, from the beak to its hub
    const wrap = (sqrt(k.hubA ** 2 + 2 * k.hubC * (k.lidStart + k.pitch * m)) - k.hubA) / k.hubC, ro = k.hubA + k.hubC * wrap, p = polar(W, k.wheel + .16, k.peel), d = hypot(p[0] - L[0], p[1] - L[1]);
    return { p, at: atan2(p[1] - L[1], p[0] - L[0]) - acos(ro / d), l: sqrt(d * d - ro * ro), wrap, ro };
  }
  const ring = (c, r, a, h) => [c[0] + (r + h) * cos(a), c[1] + (r + h) * sin(a)], line = (c, r, a, t, h) => [c[0] + (r + h) * cos(a) - t * sin(a), c[1] + (r + h) * sin(a) + t * cos(a)];
  function onBase(s, h, q) {
    if (s < sWheel - k.run) { const back = (k.coil - sqrt(max(k.coil ** 2 - 2 * k.gap * (sWheel - k.run - s), .01))) / k.gap; return ring(C, k.coil - k.gap * back, k.coilIn - back, h); }
    if (s < sWheel) return line(W, k.wheel, k.coilIn, s - sWheel, h);
    let e = k.wheel * (q.a1 - k.open); if (s < e) return ring(W, k.wheel, k.open + s / k.wheel, h);
    if (s < e + q.l1) return line(W, k.wheel, q.a1, s - e, h); e += q.l1;
    if (s < e + q.arc) return ring(C, k.guide, q.a1 + (s - e) / k.guide, h); e += q.arc;
    if (s < e + q.l2) return line(C, k.guide, q.a2, s - e, h); e += q.l2;
    const f = round_(s - e, k.spoolA, q.b, q.wrap); return ring(B, q.ro - q.b * f, q.a2 + f, h * (1 - (1 - k.squash) * min(1, max(0, f / 1.2))));
  }
  function onLid(s, h, q, l) {
    if (s <= sPeel) return onBase(s, h + .16, q);
    const t = s - sPeel; if (t >= l.l) { const f = round_(t - l.l, k.hubA, k.hubC, l.wrap); return ring(L, l.ro - k.hubC * f, l.at - f, -h); }
    const end = polar(L, l.ro, l.at); return [l.p[0] + (end[0] - l.p[0]) * t / l.l - cos(l.at) * h, l.p[1] + (end[1] - l.p[1]) * t / l.l - sin(l.at) * h];
  }
  return {
    at: (kind, m) => { const q = base(m), l = lid(m); return kind === 'lid' ? (s, h) => onLid(s, h, q, l) : (s, h) => onBase(s, h, q); },       // along the line and out from it, to x and z on the right-hand side
    hub: m => { const a = lid(m), b = lid(0); return a.at - a.wrap - b.at + b.wrap; },
    gears: m => { const t = { drive: -k.drive * m * Math.PI / 180 }; for (const [a, b] of k.train) t[b] = -t[a] * k.teeth[a.split('_')[0]] / k.teeth[b.split('_')[0]]; return t; },       // anticlockwise from the front
    counter: m => { m = min(m, k.pockets); const whole = floor(m + 1e-9), part = m - whole; let kick = min(1, max(0, (part - .5) / .5)); kick = kick * kick * (3 - 2 * kick);
      return [-(whole + kick) * TAU / 10, (Math.ceil(whole / 10) + (whole % 10 === 0 && part > 0 ? kick : 0)) * TAU / 5]; },
    legs: (cover, m) => min(1, max(0, (9 - (8 + 1.1 * ((((cover - k.drive * m - k.face) % 72) + 72) % 72) / 72 - .1)) / 1.15)),
    pawl: m => min(1, max(0, (10.3 - .7 * ((((-k.drive * m - .6) % 72) + 72) % 72) / 72 + .1 - 9.72) / .68)),
  };
}
