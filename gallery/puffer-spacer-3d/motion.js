// The droplets and the counter's wheels, and nothing about the page. The numbers (m) come from the model, so build.py stays the only place to
// change them; drift() here repeats the one there. Millimetres: back is along the breath, away from the mouth, and up is up.
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (t, a = 0, b = 1) => { t = clamp((t - a) / (b - a)); return t * t * (3 - 2 * t); };

/** The droplets: each(i, side, back, up, size). spray: they leave the nozzle and hang in the chamber. breath: they go out through the open valve. */
export function drift(m, spray, breath, each) {
  m.drops.forEach(([x, y, z, r, when], i) => {
    let k = clamp((spray - .45 * when) / .55); k = 1 - (1 - k) ** 2.2;
    let p = [x * k, m.nozzle + (y - m.nozzle) * k, z * k], size = spray > .45 * when ? r * (.35 + .65 * k) : 0;
    if (breath > 0) {
      const a = [x * .12, m.end + 36, z * .2], go = Math.max(0, breath * 1.9 * 125 - 25 * when) * (.4 + .6 * breath), first = Math.hypot(a[0] - p[0], a[1] - p[1], a[2] - p[2]), near = Math.min(1, go / first);
      p = near < 1 ? p.map((v, j) => v + (a[j] - v) * near) : [a[0], a[1] - 42 * Math.min(1, (go - first) / 42), a[2]];
      size = go >= first + 42 ? 0 : size + (Math.min(size, .6) - size) * near;
    }
    each(i, ...p, size);
  });
}

/** The number each counter wheel has turned to, when the counter shows n (which may be part way between two). */
export function wheels(n) {
  const tens = Math.floor(n / 10) + Math.max(0, n % 10 - 9), hundreds = Math.floor(n / 100) + Math.max(0, n % 100 - 99);
  return { units: n % 10, tens: tens % 10, hundreds: hundreds % 10 };
}
