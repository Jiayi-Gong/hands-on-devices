// The sounds of Hands-on Devices: only what the real thing makes, at the moment it happens on the bench. Some are made here, from plain tones and noise; the others are the recordings in sound-clips.js (not in the repository: README).
// learning.js loads this file in the app only, and gives play and quiet to a page as B.sound and B.quiet. device-tools/sound_test.cjs tests it.
//   B.sound('click')                        a sound, now. Nothing happens while the sound is off, before the first touch or key press, or when the browser refuses; and nothing here ever throws
//     rate       higher or lower than usual: 1 as it is, .7 duller and larger, 1.4 smaller
//     loud       0 to 1: quieter than usual. Nothing can be louder than the recipe itself
//     seconds    how long a beep, a rattle, a breath, a whirr or a recording lasts. A click and a puff have a length of their own, and a recording is never longer than it is: cut short, it fades out
//     times      a click only: so many of them, 40 ms apart. Clicks never come faster than 25 a second; one that would come more than LATE seconds after its moment is left out, or more than ALONE if it is the only one that waited for the browser's sound to wake
//     on         true: it goes on until the same name is given on: false, at any moment. Saying it again changes nothing, so a page may say on every picture how things stand. For the whirr, and for a recording, which then goes round and round:
//                const whirr = on => B.sound('whirr', { on });
//                on: false also ends a recording that was begun without on
//   Of the recordings begun without on, only one is heard at a time: the next one fades out the one before
//   B.sound gives back false outside the app, and true in it, whether or not anything was heard: a page that has a sound of its own knows by that which to make
//   B.quiet()                               is the sound off? Always false outside the app
const APP = window.name.startsWith('hands-on'), GAP = .04, LATE = .1, ALONE = .2, MOST = 15;       // MOST: of the clicks asked for at one time, no more than these are heard

// ---- what the recipes are made of. Every part starts from nothing and ends at nothing, so there is no tick at either end ----
const HISS = new WeakMap(), hiss = ctx => {       // 2 s of noise, always the same, which can go round and round
  let b = HISS.get(ctx); if (!b) { b = ctx.createBuffer(1, 2 * ctx.sampleRate, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0, n = 1; i < d.length; i++) { n = n * 48271 % 2147483647; d[i] = n / 1073741823.5 - 1; } HISS.set(ctx, b); } return b;
};
const level = (ctx, to, v = 0) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; }, filter = (ctx, to, type, hz, Q = .7) => { const f = ctx.createBiquadFilter(); Object.assign(f, { type }); f.frequency.value = hz; f.Q.value = Q; f.connect(to); return f; };
const struck = (g, t, loud, fall, rise = .001) => { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + rise); g.gain.exponentialRampToValueAtTime(loud / 500, t + rise + fall); g.gain.linearRampToValueAtTime(0, t + rise + fall + .002); return t + rise + fall + .002; };
const tone = (ctx, to, t, end, hz, type = 'sine') => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = hz; o.connect(to); o.start(t); if (end) o.stop(end); return o; }, air = (ctx, to, t, end, from = 0) => { const n = ctx.createBufferSource(); n.buffer = hiss(ctx); n.loop = true; n.connect(to); n.start(t, from); if (end) n.stop(end); return n; };
const ping = (ctx, to, t, hz, loud, fall) => { const g = level(ctx, to); tone(ctx, g, t, struck(g, t, loud, fall), hz); }, dab = (ctx, to, t, hz, loud, fall, from) => { const g = level(ctx, to); air(ctx, filter(ctx, g, 'bandpass', hz, 1), t, struck(g, t, loud, fall), from); };
const swell = (g, t, long, loud, peak) => g.gain.setValueCurveAtTime(Float32Array.from({ length: 65 }, (_, i) => { const x = i / 64; return loud * Math.sin(Math.PI / 2 * (x < peak ? x / peak : (1 - x) / (1 - peak))) ** 2; }), t, long);       // rises until peak, a share of its length, and falls again

const ticks = (ctx, to, t, rate, all) => { for (const [hz, loud, fall] of all) ping(ctx, to, t, hz * rate, loud, fall); };

const knocks = (ctx, to, t, rate, loud, from) => { for (const [late, k, hz] of [[0, 1, 1], [.017, .5, 1.13], [.031, .28, .92]]) { ping(ctx, to, t + late, 2300 * hz * rate, .09 * k * loud, .03); ping(ctx, to, t + late, 3900 * hz * rate, .04 * k * loud, .018); dab(ctx, to, t + late, 1700 * hz * rate, .22 * k * loud, .014, from); } };

// ---- the recipes. seconds: how long it lasts if a page does not say. make() puts it on a clock at the time t; what goes on until it is stopped gives back stop(t), and is silent END seconds after that ----
export const END = .12, RECIPES = {
  click: { seconds: .06, make(ctx, to, t, { rate }) { ping(ctx, to, t, 430 * rate, .1, .04); ping(ctx, to, t, 1900 * rate, .11, .018); ping(ctx, to, t, 3300 * rate, .05, .01); dab(ctx, to, t, 2600 * rate, .3, .007, .3); } },       // two pieces of plastic: a short snap, and the shell round it
  beep: { seconds: .12, make(ctx, to, t, { rate, seconds }) { const g = level(ctx, to), end = t + seconds; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.13, t + .008); g.gain.setValueAtTime(.13, end - .015); g.gain.linearRampToValueAtTime(0, end); tone(ctx, g, t, end, 2100 * rate); } },
  knock: { seconds: .07, make: (ctx, to, t, { rate }) => knocks(ctx, to, t, rate, 1, .1) },       // something small and hard thrown to one end: what is heard at one turn of a shake
  rattle: { seconds: 1.3, make(ctx, to, t, { rate, seconds }) {       // something small and hard thrown from end to end: once each time the shake turns, about six times a second
    const n = Math.max(2, Math.round(seconds / .1625)); for (let i = 1; i < n; i++) knocks(ctx, to, t + seconds * i / n, rate * (i % 2 ? 1 : 1.07), i % 2 ? 1 : .8, i * .1);
  } },
  puff: { seconds: .585, make(ctx, to, t, { rate }) {       // a spray can pressed once: high hiss only, that swells, stays a moment and fades. A start of 12 ms with low noise in it sounded like a fire cracker
    const up = .035, hold = .25, down = .3, long = up + hold + down, g = level(ctx, to), high = filter(ctx, g, 'peaking', 7500 * rate, .8); high.gain.value = 5;
    g.gain.setValueCurveAtTime(Float32Array.from({ length: 129 }, (_, i) => { const at = i / 128 * long; return i === 128 ? 0 : .17 * (at < up ? Math.sin(Math.PI / 2 * at / up) ** 2 : at < up + hold ? 1 - .25 * (at - up) / hold : .75 * Math.cos(Math.PI / 2 * (at - up - hold) / down) ** 2); }), t, long);
    air(ctx, filter(ctx, filter(ctx, high, 'highpass', 3800 * rate), 'highpass', 3800 * rate), t, t + long, .5);
  } },
  breathIn: { seconds: .9, make(ctx, to, t, { rate, seconds }) { const g = level(ctx, to), f = filter(ctx, g, 'bandpass', 700 * rate, .9); f.frequency.setValueAtTime(700 * rate, t); f.frequency.linearRampToValueAtTime(1250 * rate, t + seconds); swell(g, t, seconds, .4, .6); air(ctx, f, t, t + seconds, .2); } },       // it gets brighter as the chest fills
  breathOut: { seconds: .6, make(ctx, to, t, { rate, seconds }) { const g = level(ctx, to), f = filter(ctx, g, 'bandpass', 720 * rate, .9); f.frequency.setValueAtTime(720 * rate, t); f.frequency.linearRampToValueAtTime(420 * rate, t + seconds); swell(g, t, seconds, .5, .3); air(ctx, f, t, t + seconds, 1.1); } },       // lower, and it fades
  load: { seconds: .06, make: (ctx, to, t, { rate }) => ticks(ctx, to, t, rate, [[1350, .16, .008], [2150, .08, .006]]) },       // the lancing device, loaded and fired: a small plastic pen with a spring. No noise and nothing low, or it sounds like a blast.
  fire: { seconds: .06, make: (ctx, to, t, { rate }) => ticks(ctx, to, t, rate, [[1750, .195, .008], [2850, .12, .006], [4100, .045, .004]]) },
  whirr: { seconds: 2, make(ctx, to, t, { rate, seconds }) {       // a capsule spinning in its chamber: a light, fast flutter, with no hum under it. Without seconds it goes on until it is stopped
    const low = 4200, high = 6200, flutter = 130, loud = .17, g = level(ctx, to, 1), up = level(ctx, g), beat = level(ctx, filter(ctx, up, 'highpass', low * rate * .6), .55), a = filter(ctx, beat, 'bandpass', low * rate, 3), b = filter(ctx, level(ctx, beat, .4), 'bandpass', high * rate, 3), depth = level(ctx, beat.gain, .45), turn = tone(ctx, depth, t, 0, flutter * rate), all = [air(ctx, a, t), air(ctx, b, t, 0, .7), turn];
    up.gain.setValueAtTime(0, t); up.gain.linearRampToValueAtTime(loud, t + .12); for (const [q, hz] of [[turn, flutter], [a, low], [b, high]]) { q.frequency.setValueAtTime(hz * rate * .6, t); q.frequency.linearRampToValueAtTime(hz * rate, t + .25); }       // it takes a moment to get up to speed
    const stop = at => { g.gain.setValueAtTime(1, at); g.gain.linearRampToValueAtTime(0, at + END - .02); for (const o of all) o.stop(at + END); }; if (seconds) stop(t + seconds - END); return stop;
  } }
};
// One sound of a recipe on a clock, at the time t. The tests and a WAV to listen to are made by this too.
export const sing = (ctx, to, t, name, { rate = 1, loud = 1, seconds, on } = {}) => { const q = RECIPES[name], quiet = Math.min(1, Math.max(.01, loud)); return q.make(ctx, level(ctx, to, quiet), t, { rate, seconds: on ? 0 : seconds || q.seconds }); };

// ---- the recordings: how loud each is played, and how long it lasts from the first moment that can be heard. The clicks come out as loud as the click above, and what lasts longer lies under them ----
const CLIPS = { ampoule: [.35, .07], breathInPlain: [.4, 2.78], breathOutLong: [.37, 3.86], breathWhirr: [.4, 3.73], clip: [.3, 1.33], cuffPump: [.3, 7.83], cuffRelease: [.35, 5.88], foil: [.22, 4.34], lever: [.29, .17], needleCap: [.34, .11], pierce: [.38, .14], tabletPop: [.33, 1.59], twist: [.34, .035], vialCap: [.3, .08], waterWash: [.25, 2.81] }, CUT = new Map();       // CUT: each one decoded, where in it the sound begins, and whole: just what is heard of it, with its short fades already in it. One that is not there, not yet or not at all, is silent
for (const [name, [loud, seconds]] of Object.entries(CLIPS)) RECIPES[name] = { seconds, make(ctx, to, t, { rate, seconds: want }) {       // without a length it goes round, between two places away from its ends, until it is stopped
  const cut = CUT.get(name); if (!cut) return; const g = level(ctx, to, 1), up = level(ctx, g), o = ctx.createBufferSource(), whole = seconds / rate, long = Math.min(want, whole), fade = Math.min(.3, long / 3); let over = false; o.playbackRate.value = rate; o.connect(up);
  // Played whole, it has nothing to do at any set moment but begin. A phone can be some 40 ms late with that, and a fade or an end set on the clock would then be over before a click of 35 ms had begun: nothing at all would be heard
  if (long === whole) { up.gain.value = loud; o.buffer = cut.whole; o.start(t); } else { o.buffer = cut.sound; up.gain.setValueAtTime(0, t); up.gain.linearRampToValueAtTime(loud, t + .002); o.start(t, cut.from); }
  if (long === whole); else if (long) { up.gain.setValueAtTime(loud, t + long - fade); up.gain.linearRampToValueAtTime(0, t + long); o.stop(t + long); } else Object.assign(o, { loop: true, loopStart: cut.from + seconds * .1, loopEnd: cut.from + seconds * .85 });
  return at => { if (over) return; over = true; g.gain.setValueAtTime(1, at); g.gain.linearRampToValueAtTime(0, at + END - .02); o.stop(at + END); };
} };
// Decoded once, as the page opens, in the app only, and nothing waits for it but the tests
export const decoded = APP ? import('./sound-clips.js').then(({ CLIPS: all }) => { const c = new OfflineAudioContext(1, 1, 48000); return Promise.all(Object.keys(CLIPS).map(async name => { try {
  const sound = await c.decodeAudioData(Uint8Array.from(atob(all[name]), q => q.charCodeAt(0)).buffer), d = sound.getChannelData(0), top = d.reduce((m, v) => Math.max(m, Math.abs(v)), 0);  const hz = sound.sampleRate, from = Math.max(0, d.findIndex(v => Math.abs(v) > top * .05) / hz - .002), n = Math.round(CLIPS[name][1] * hz), up = .002 * hz, down = Math.min(.02 * hz, n / 4), whole = c.createBuffer(1, n, hz); whole.getChannelData(0).set(d.subarray(Math.round(from * hz), Math.round(from * hz) + n).map((v, i) => v * Math.min(1, i / up, (n - i) / down))); CUT.set(name, { sound, from, whole });
} catch { /* this one stays silent */ } })); }).then(() => {}, () => {}) : Promise.resolve();

// ---- in the app ----
const heard = location.hash === '#test' ? window.__sounds = [] : null, held = new Map(); let off = /\bquiet\b/.test(window.name), ear = null, out = null, free = 0, next = 0, last = null, waiting = null;       // waiting: { n }, how many clicks have been asked for while the browser's sound sleeps. last: the recording begun last without on. next: the same as free, on the sound's own clock. ear: the browser's own sound, from the first touch on. held: what goes on until it is stopped. free: when the next click may come
export function quiet(on) { if (on !== undefined && APP) { off = !!on; if (ear) { out.gain.cancelScheduledValues(0); out.gain.setTargetAtTime(off ? 0 : 1, ear.currentTime, .01); } } return off && APP; }
// Wake the browser's sound; it may answer at once, only at the next touch, or not at all. Then begin what is held and has not begun: go() sees to it that nothing begins twice, however many have asked meanwhile
const rise = () => ear.resume().then(() => { for (const q of held.values()) q.go(); }).catch(() => {});
export function play(name, { on, times = 1, ...more } = {}) {
  if (!APP) return false;
  try {
    if (on === false) { const q = held.get(name); held.delete(name); if (q) { q.over = true; if (q.told) q.told.until = performance.now() / 1000; q.stop?.(ear.currentTime + .01); } if (last?.name === name) last.stop?.(ear.currentTime + .01); return true; }
    if (off || !ear || document.hidden || on && held.has(name)) return true; const asked = performance.now() / 1000, q = {}, late = [];
    if (name === 'click') for (let k = 0; k < times; k++) { const at = Math.max(asked, free); if (at - asked > Math.max(LATE, GAP * Math.min(times, MOST)) + 1e-6) break; free = at + GAP; late.push(at - asked); } else late.push(0);
    if (ear.state === 'running') waiting = null; else if (name === 'click') (waiting ||= { n: 0 }).n += late.length; const group = waiting;
    if (on) held.set(name, q); if (heard) for (const wait of late) heard.push(q.told = { name, ...more, at: asked + wait });
    // A sound that the browser lets through only much later has missed its moment, and is left out; what goes on is still true
    const go = q.go = () => { if (document.hidden || q.stop || (on ? q.over : name !== 'click' && performance.now() / 1000 - asked > .2)) return; const most = group?.n === 1 ? ALONE : LATE;
      for (const wait of late) {       // due: where its moment lies on the sound's clock. Clicks that waited together for the browser to wake come one after another, and those whose moment has passed not at all
        const now = ear.currentTime + Math.max(.01, Math.min(.05, (ear.baseLatency || 0) + .005)), due = now + asked + wait - performance.now() / 1000; let at = Math.max(now, due); if (name === 'click') { at = Math.max(at, next); if (at - due > most) continue; next = at + GAP; } if (CLIPS[name] && !on) last?.stop?.(at); q.stop = sing(ear, out, at, name, { ...more, on }); if (CLIPS[name] && !on) last = { name, stop: q.stop };
      } };
    ear.state === 'running' ? go() : on ? rise() : ear.resume().then(go).catch(() => {});
  } catch { /* no sound here; what it tells is on the page as well */ }
  return true;
}
// A browser lets a page make sound only from a touch or a key press on, some of them only as the finger lifts; and a phone may stop it again after a call. So every touch asks.
if (APP) {
  const wake = () => { if (off) return; try { if (!ear) { const c = new AudioContext(); out = level(c, c.destination, 1); ear = c; } if (ear.state !== 'running') rise(); } catch { /* refused */ } };
  for (const n of ['pointerdown', 'pointerup', 'click', 'keydown']) addEventListener(n, wake, true);
  // Out of sight, the page is still: what is playing ends there and does not go on when the student comes back. Only what is held, such as the whirr, begins again then, if it has not been stopped meanwhile
  const hidden = () => {
    if (!ear) return; if (!document.hidden) return void rise();
    const was = out, t = ear.currentTime; was.gain.cancelScheduledValues(0); was.gain.setTargetAtTime(0, t, .005); out = level(ear, ear.destination, off ? 0 : 1); for (const q of held.values()) { q.stop?.(t + .01); q.stop = null; } setTimeout(() => { was.disconnect(); if (document.hidden) ear.suspend().catch(() => {}); }, 40);
  };
  document.addEventListener('visibilitychange', () => { try { hidden(); } catch { /* no sound to end */ } }); addEventListener('message', e => { if (e.source === parent && e.data?.handsOn === 'sound' && typeof e.data.on === 'boolean') quiet(!e.data.on); });       // the button in the bar over the device
  parent.postMessage({ handsOn: 'sound' }, '*');       // how does it stand now? It may have been pressed while the device was loading, before anything listened
}
