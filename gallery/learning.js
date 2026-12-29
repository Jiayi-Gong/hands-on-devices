// The page every device shares: a table with the device on it, to be played with. openBench() builds all of it; nothing in here knows about any one device.
// Copy bench-template/demo.html to start, and see insulin-pen-3d/demo.html for a full one. device-tools/bench_test.cjs checks that a page still has this layout.
//
// STARTING A PAGE
//   1  const B = openBench({ ... })     builds the page. It takes:
//        heading, alt       the page's title, and what the picture shows, for a screen reader
//        least              { long, wide, mid }: the smallest table, in mm, that everything fits on. u runs along the device and v across it; mid is the middle of the table along u
//        turns              true (usual): a long device stands up on an upright screen. false: u always runs from left to right
//        comfort            how large the parts are drawn, 1 for a device the size of a pen
//        floor              how far the table lies below the middle of the device, in mm
//        hints, about       the device's own hints and "About this page" lines; the ones that are the same for every device are added here
//        start              the page's own opening line, in place of "Touch or drag anything on the table.": one line on a computer, two at most on a phone. Best when it names the first step
//        links              [{ name, url }]: patient information from New Zealand, shown last under the i button. This is for patients; what the page itself rests on goes in the private device notes and is not named to students
//        phases, finished   the names of the tour's parts ("fit a needle"), and what the tour says at its end
//   2  Add the model to B.rig, along x.
//   3  B.start({ ... })     what the device supplies. Only the first nine are needed:
//        spots()            work out where each part belongs from B.table (lo, hi, side, more, px, upright) and keep the places
//        reset()            the device as it is at the start
//        lay(step)          B.put(object, u, v, z, rx, { ry, hinge, s, sx, hide }) for every part, as the state now has it; it glides there
//                           { on: other } puts it at u, v, z from another part put down before it, at once: for parts that must stay in step, such as teeth. Smooth the number that drives them with step (0 to 1), and give back true while it still changes
//        nodes(id)          the objects that make up a part. They must be pieces that can be seen: the green line is drawn round them, and an invisible touch box has no shape to follow
//        parts()            [id, name] of everything that can be reached now. Each object carries its id in userData.id
//        describe(id)       the part's card: { name, job, info, lens, extra, actions: [{ key, label, why, run or hold }] }. why: the words that say it cannot be done now.
//                           hold(on) in place of run is for a button that is kept pressed; it gives back false when the device refuses, so that the button does not stay lit. A device that stops by itself says B.bench.stopped()
//        labels()           [{ id, text, at: [u, v], side: [0, 1], colour }]
//        next()             the tour's next step { id, part, key, phase, do, why, run }, worked out from how the table stands; null at the end
//        colours            at most two of { name, value, paint: [materials] }
//        loose()            things lying by themselves: { it: { u, v }, foot, home: [u, v] or near: [u, v], words }. foot and words: the ground a thing and its label cover
//        ground()           ground nothing may be put down on, as [u from, u to, v from, v to]
//        pieces()           like lay(), taken apart. Ids are then the device's own, such as part:lid
//        grab(hit)          what a finger can do with the part under it, see touch() below. B.carry() moves a loose thing
//        tapped(hit), keep(id), moved(), stop(), begin(), hint()       which card a tap opens; what a card should not cover; the table changed size; let go of everything; the tour begins; near where the opening line should stand on a phone: it takes the clear place nearest to that
//        marks()            touch marks: [{ id, sign: 'tap', 'hold', 'swipe', 'turn' or 'open', at: [u, v], to: [along, across], both, key }] for what can be moved now, the likeliest first; three show at a time.
//                           at: where the sign starts, or the part's middle. to: the way the finger goes (for open, all the way to where the edge ends up). both: it turns either way. key: the card's action it stands for, when a part has several.
//                           A Swipe or an Open needs the key of one of the part's actions: a drag along the arrow does that action if the device has not done it by itself. It shows until the device no longer offers it.
//                           A move that can be made twice, such as a second needle coming off, needs a new key the second time (off.0, off.1), or its mark counts as used. The part of a key before the dot is the action's
//        leads              true when marks() always gives the next step to take, first mark first: then none counts as used, and one shows for as long as it is given
//        breath()           for an inhaler: while specks of breath show, { way: 'out' or 'in', area: [u from, u to, v from, v to], to: [along, across], z: [low, high] }, else null. area: the ground the specks cover in all, the same from
//                           the first picture to the last, so that the words stand still. to: the way the air goes. z: how high the specks lie, when that is not at 0. "Breathe out" or "Breathe in" then stands beside them, with an arrow.
//                           Give it with reduced motion too, for as long as the specks or the picture of them stay
//        read()             numbers and windows no mark may cover, as [u from, u to, v from, v to]
//        takes(id)          where the part being dragged can go now, as part ids or [u, v]; a dashed line goes round it, or a dashed ring stands there
//        inside             { cut: () => meshes }: a See inside button cuts these open through their middle. What is not shown, and why, goes in about. B.inside says whether it is on; a card's lens can take wide: mm in place of mm
//        alone              "Try it without help": the device's task, its steps, and what counts as a mistake. The block is described in alone.js; one thing more is read here: afterHeading, the small heading over its after lines.
//                           A device without it has only the tour. B.alone.on: is a run on? Always there, and false on every page outside the app. While it is on, the bench draws nothing that points at the next step, keeps back
//                           refusals, coaching and the cautions that count, and leaves out Take apart and every action whose label starts with "What if". What a device writes by itself must do the same: a card's info or a line that names the next step, and a choice that has no place in a run
//      To use on the way: B.sound (the real device's own sounds, in the app only: sound.js) and B.app (is this the app?), B.bench.note(why, part, refused), B.bench.caution(key, what, why, part), B.settle(thing), B.home(thing, place), B.attempt(why, run, aside), B.changed(). part: what the note is about, which it then never covers.
//      For the tests, B.finger(id, at, way, { rest, steps, soon }) is one real drag or tap, and B.px([u, v]) a place on the table in px on the canvas. It is described where it is made, near the end of openBench(). A page's alone.act uses it for every move of a finger, and makes none of its own.
//      refused: true when the words say why something cannot be done now. It matters only in a run: a refusal then shows without its reason, and any other note that the device's shows() does not take is coaching, and does not show. B.attempt and a card's why say it by themselves.
//
// grab(hit) gives { free, turn, dial, slide, hold }, all optional.
//   free(du, dv)  the first movement across the table; gives { move(x, y), drop() } or null when that thing cannot move
//   turn, dial    { axis: [x, y, z], set(k) or by(steps), end(), wrong() }; the surface facing you follows the finger. wrong() is a turn the other way
//   slide         { dir: [x, y, z], reach: mm, set(k), end(k, turns) }       turns: how often the finger turned back on the way, for a slide that has shook() or turned()
//   hold          (on) => {}   pressed and kept still
//   turned()      may stand beside move and drop, or in a slide: told each time the finger turns back in one drag, in a run or not. For a sound
//   shook()       may stand there too: in a run, told once when the finger has turned back three times in one drag. A slide that has it ends at 0 once the finger has turned back twice: that was no push
import * as THREE from 'three';
import { RoomEnvironment } from './three/addons/environments/RoomEnvironment.js';
import { colourSlider } from './colour-slider.js';

export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t, a = 0, b = 1) => { t = clamp((t - a) / (b - a)); return t * t * (3 - 2 * t); };
export const el = (tag, text, more = {}) => Object.assign(document.createElement(tag), text == null ? {} : { textContent: text }, more);
const EDGE = 30;                                       // px: nothing to touch sits nearer the screen's edge, where a phone takes the finger for its own "go back"
const small = matchMedia('(max-width:499px), (max-height:499px)'), RIM = 6, HOLD = 44;       // a phone: the table runs to within RIM px of the screen's edge, and a part near it always reaches HOLD px in, where a finger can take it again
const root = document.documentElement.classList;
// The app, Hands-on Devices, names the frame it opens a device in: 'hands-on', or 'hands-on toured' once that device's tour has been finished there. With any other name nothing of "Try it without help" is on the page, or asked for.
const APP = window.name.startsWith('hands-on'), { Run, FORM } = APP ? await import('./alone.js') : {};
// Its sounds: a page has them as B.sound(name, options) and B.quiet(), see sound.js. Outside the app nothing sounds, and B.sound gives back false. A name with the word quiet starts with the sound off.
const { play: sound = () => false, quiet: muted = () => false } = APP ? await import('./sound.js') : {};
// Run a change over time; with reduced motion it is done at once.
let going = 0;       // how many of them, and of the waits between them, are under way
export const play = (ms, set) => new Promise(done => { if (calm) { set(1); return done(); } const t0 = performance.now(), go = t => { const k = clamp((t - t0) / ms); try { set(ease(k)); } catch (e) { going--; throw e; } k < 1 ? requestAnimationFrame(go) : (going--, done()); }; going++; requestAnimationFrame(go); });
export const heard = (on, ms) => calm && on ? new Promise(r => setTimeout(r, ms)) : undefined;       // with reduced motion a step still lasts as long as its sound. on: what B.sound gave back
export const wait = ms => new Promise(r => { going++; setTimeout(() => { going--; r(); }, calm ? 0 : ms); });

class Stage {
  constructor(canvas) {
    this.canvas = canvas; this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    Object.assign(this.r, { toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: .82, autoClear: true }); this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFSoftShadowMap; this.r.shadowMap.autoUpdate = false;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(22, 1, 20, 4000); this.near = new THREE.PerspectiveCamera(22, 1, 5, 2000); this.light();
    const sun = new THREE.DirectionalLight(0xfff4e6, 2.1); sun.position.set(-150, 190, 330); sun.castShadow = true;
    Object.assign(sun.shadow.camera, { left: -190, right: 190, top: 190, bottom: -190, far: 900 }); sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.002; this.scene.add(sun); this.sun = sun;
    this.want = { x: 0, y: 0, zoom: 1, spin: 0, tilt: 0 }; this.now = null; this.whole = { x: 0, y: 0, wide: 200, tall: 200 }; this.inset = { top: EDGE, bottom: EDGE, side: EDGE }; this.before = []; this.after = []; this.lens = null; this.queued = false; this.last = 0; this.most = 9;
    canvas.addEventListener('webglcontextlost', () => root.remove('live'));       // the poster stands in until the browser gives the graphics back
    canvas.addEventListener('webglcontextrestored', () => { this.light(); if (this.open) { root.add('live'); this.stir(); } });
    new ResizeObserver(() => { this.sized?.(); this.stir(); }).observe(canvas);
  }
  light() { this.scene.environment = new THREE.PMREMGenerator(this.r).fromScene(new RoomEnvironment(), .04).texture; }
  ready() { this.open = true; this.frame(0); window.__ready = true; if (!this.r.getContext().isContextLost()) root.add('live'); }
  size() { return [this.canvas.clientWidth || 1, this.canvas.clientHeight || 1]; }
  scale(zoom = this.want.zoom) { const [w, h] = this.size(), i = this.inset; return Math.min((w - 2 * i.side) / this.whole.wide, (h - i.top - i.bottom) / this.whole.tall) * zoom; }       // px for each mm on the table
  look(v) {
    Object.assign(this.want, v); const q = this.want; q.zoom = clamp(q.zoom, 1, this.most); q.spin = clamp(q.spin, -1.3, 1.3); q.tilt = clamp(q.tilt, -1.3, 1.3);
    const [w, h] = this.size(), k = this.scale(), slack = (full, half) => Math.max(0, full / 2 - half + 12), a = slack(this.whole.wide, w / 2 / k), b = slack(this.whole.tall, h / 2 / k);       // the table cannot be pushed out of sight
    q.x = clamp(q.x, this.whole.x - a, this.whole.x + a); q.y = clamp(q.y, this.whole.y - b, this.whole.y + b); this.looked?.(); this.draw();
  }
  all() { this.look({ x: this.whole.x, y: this.whole.y, zoom: 1, spin: 0, tilt: 0 }); }
  zoomAt(px, py, zoom) { const [w, h] = this.size(), c = [px - w / 2, h / 2 + this.shift() - py], a = this.scale(), z = clamp(zoom, 1, this.most), b = this.scale(z); this.look({ zoom: z, x: this.want.x + c[0] / a - c[0] / b, y: this.want.y + c[1] / a - c[1] / b }); }       // the spot under the finger stays under it
  shift() { return (this.inset.top - this.inset.bottom) / 2; }
  stir() { this.stirred = true; this.draw(); }       // something on the table has moved, so its shadow has too; looking round needs no new shadows, which are the slowest part of a picture
  draw() { if (this.open && !this.queued) { this.queued = true; requestAnimationFrame(t => this.frame(t)); } }
  frame(t) {
    this.queued = false; const dt = this.last ? Math.min(120, t - this.last) : 16, step = 1 - Math.exp(-9 * dt / 1000); let moving = false;       // by the clock, so every screen runs at one speed
    if (!this.now) this.now = { ...this.want };
    for (const k in this.want) { const d = this.want[k] - this.now[k]; if (calm || this.held || Math.abs(d) < .002) this.now[k] = this.want[k]; else { this.now[k] += d * step; moving = true; } }
    for (const f of this.before) if (f(dt, step)) moving = this.stirred = true;
    const [w, h] = this.size(), v = this.now, half = Math.tan(this.cam.fov * Math.PI / 360), far = h / this.scale(v.zoom) / 2 / half, r = this.r;
    r.setPixelRatio(Math.min(devicePixelRatio, 2)); if (this.was !== `${w} ${h}`) { r.setSize(w, h, false); this.was = `${w} ${h}`; }
    this.cam.aspect = w / h; this.cam.setViewOffset(w, h, 0, -this.shift(), w, h); this.cam.position.set(v.x + far * Math.sin(v.spin) * Math.cos(v.tilt), v.y + far * Math.sin(v.tilt), far * Math.cos(v.spin) * Math.cos(v.tilt)); this.cam.up.set(0, 1, 0); this.cam.lookAt(v.x, v.y, 0); this.cam.updateMatrixWorld();
    if (this.lens) this.close(half); this.seen = null; r.shadowMap.needsUpdate = this.stirred !== false; this.stirred = false; r.render(this.scene, this.cam); const did = this.moving; this.moving = moving; for (const f of this.after) f();       // they are told of this picture, not of the one before
    if (did && !moving) this.draw(); this.last = moving ? t : 0; if (moving) this.draw();
  }
  // The close-up: the same scene from straight above one spot, copied into its own small canvas.
  close(half) {
    const { canvas, at, wide } = this.lens, c = canvas.clientWidth, d = canvas.clientHeight; if (!c) return; const mm = wide ? wide * Math.min(1, d / c) : this.lens.mm, r = this.r, p = r.getPixelRatio(), n = this.near, W = Math.round(c * p), H = Math.round(d * p);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } n.aspect = c / d; n.updateProjectionMatrix(); n.up.copy(this.lens.up || new THREE.Vector3(0, 1, 0)); n.position.set(at.x, at.y, at.z + mm / 2 / half / Math.min(1, c / d)); n.lookAt(at.x, at.y, at.z);
    const [, h] = this.size(); r.setViewport(0, 0, c, d); r.setScissor(0, 0, c, d); r.setScissorTest(true); r.render(this.scene, n); const g = canvas.getContext('2d'); g.clearRect(0, 0, W, H); g.drawImage(r.domElement, 0, Math.round(h * p) - H, W, H, 0, 0, W, H); r.setScissorTest(false); r.setViewport(0, 0, ...this.size());
  }
  spot(p) { const q = p.clone().project(this.cam), [w, h] = this.size(); return [(q.x + 1) / 2 * w, (1 - q.y) / 2 * h]; }       // a point in the world, in pixels on the canvas
  ray(x, y) { const b = this.canvas.getBoundingClientRect(), q = new THREE.Raycaster(); q.setFromCamera(new THREE.Vector2((x - b.left) / b.width * 2 - 1, 1 - (y - b.top) / b.height * 2), this.cam); return q; }
  on(x, y) { return this.ray(x, y).ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), new THREE.Vector3()) || new THREE.Vector3(); }       // the place on the table under a finger
  // The thing under a finger: the nearest part whose ancestor carries userData.id. near: how many pixels a miss is forgiven.
  hit(x, y, near = 0) {
    const tries = [[0, 0]];
    for (let r = 8; r <= near; r += 8) for (let a = 0; a < 8; a++) tries.push([r * Math.cos(a * Math.PI / 4), r * Math.sin(a * Math.PI / 4)]);
    for (const [dx, dy] of tries) { const q = this.first(this.ray(x + dx, y + dy)); if (q) return q; }
    return null;
  }
  // Which part shows at each pixel: every part is drawn once, unseen, in a colour of its own. Asked for only when something must find a clear place; hit() asks the same about one spot.
  chart() {
    if (this.seen) return this.seen; const { r, scene, cam } = this, [w, h] = this.size(), ids = [''], kept = [], paints = this.paints ||= new Map(), was = [cam.layers.mask, r.autoClear, r.getClearAlpha(), r.getClearColor(new THREE.Color())]; if (this.flat?.width !== w || this.flat.height !== h) { this.flat?.dispose(); this.flat = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); }
    scene.traverseVisible(m => { if (!m.isMesh || m.userData.ghost) return; let o = m; while (o && !o.userData.id) o = o.parent; if (!o) return; let k = ids.indexOf(o.userData.id); if (k < 0) k = ids.push(o.userData.id) - 1; const planes = m.material.clippingPlanes, name = `${k} ${m.material.side}`; let paint = !planes?.length && paints.get(name); if (!paint) { paint = new THREE.MeshBasicMaterial({ side: m.material.side ?? THREE.FrontSide, toneMapped: false, clippingPlanes: planes || null }); if (!planes?.length) paints.set(name, paint); } paint.color.setRGB((k & 255) / 255, (k >> 8) / 255, 1); kept.push([m, m.material, paint]); });
    for (const [m, , paint] of kept) { m.layers.enable(LAYER); m.material = paint; } cam.layers.set(LAYER); r.autoClear = true; r.setClearColor(0, 0); r.setRenderTarget(this.flat); r.render(scene, cam); const data = new Uint8Array(w * h * 4); r.readRenderTargetPixels(this.flat, 0, 0, w, h, data);
    r.setRenderTarget(null); for (const [m, old, paint] of kept) { m.layers.disable(LAYER); m.material = old; if (paint.clippingPlanes) paint.dispose(); } cam.layers.mask = was[0]; r.autoClear = was[1]; r.setClearColor(was[3], was[2]); return this.seen = { w, h, ids, data };
  }
  // How many pixels of a box on the canvas lie over a part, but for those that own() says do not matter. most: stop counting there.
  over([l, t, r, d], most = Infinity, own) { const { w, h, ids, data } = this.chart(), mine = own && ids.map(own); let n = 0; for (let y = Math.max(0, Math.floor(t)); y < Math.min(h, d); y++) for (let x = Math.max(0, Math.floor(l)); x < Math.min(w, r); x++) { const i = ((h - 1 - y) * w + x) * 4; if (data[i + 2] && !mine?.[data[i] + data[i + 1] * 256] && ++n >= most) return n; } return n; }
  above(p) { return this.first(new THREE.Raycaster(new THREE.Vector3(p.x, p.y, 500), new THREE.Vector3(0, 0, -1))); }       // what lies uppermost at a place on the table
  first(ray) {
    const all = []; this.scene.traverseVisible(o => { if (o.isMesh && !o.userData.ghost) all.push(o); });
    for (const h of ray.intersectObjects(all, false)) if (!h.object.material.clippingPlanes?.some(q => q.distanceToPoint(h.point) < 0)) for (let o = h.object; o; o = o.parent) if (o.userData.id) return { id: o.userData.id, mesh: h.object, point: h.point };
    return null;
  }
}

function touch(stage, { grab, tap, begin, finish, turnable, shakes }) {
  const c = stage.canvas, down = new Map(), STEP = 9; let g = null, two = null, lastTap = null;
  // Has the finger now turned back for the third time? a: where it last turned; b: the furthest it has come since. A turn is a way of WAY px or more, and then as many back and at least half as far, more or less the way it came, so that a drag that only wobbles has none; the third shows as soon as it starts back. A swing to both sides of where the finger went down can come less than WAY px from there: its first way is then measured from its first far point. WAY is 12 px, or the way a push gives, where a shake counts for nothing and a finger that eases back and pushes on is still pushing.
  const shook = (q, p) => {
    const WAY = q.as === 'slide' && q.can.slide.way || 12, w = q.sway ||= { a: [q.x, q.y], b: [q.x, q.y], n: 0 }, { a, b } = w, far = Math.hypot(b[0] - a[0], b[1] - a[1]), back = Math.hypot(p[0] - b[0], p[1] - b[1]);
    if (far < WAY && back >= WAY) { Object.assign(w, { a: b, b: p }); return false; }
    if (far >= WAY && back >= (w.n < 2 ? Math.max(WAY, far / 2) : STEP) && (p[0] - b[0]) * (a[0] - b[0]) + (p[1] - b[1]) * (a[1] - b[1]) > .5 * far * back) { Object.assign(w, { a: b, b: p, n: w.n + 1 }); return w.n === 3; }
    if (Math.hypot(p[0] - a[0], p[1] - a[1]) > far) w.b = p; return false;
  };
  const aim = (point, dir, turn) => {                         // a direction in the world as pixels on the screen
    const v = new THREE.Vector3(...dir); if (turn) v.cross(stage.cam.position.clone().sub(point).normalize()).normalize(); const a = stage.spot(point), b = stage.spot(point.clone().add(v.multiplyScalar(10))), n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { x: (b[0] - a[0]) / n, y: (b[1] - a[1]) / n, mm: n / 10 }; };
  const spread = () => { const [a, b] = [...down.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) || 1 }; };
  const local = e => { const b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  const let_go = lifted => { if (!g) return; clearTimeout(g.timer); const q = g; g = null; stage.held = false; if (q.as === 'hold') q.can.hold(false); else if (q.as === 'free') q.free?.drop(); else if (q.as === 'turn') q.can.turn.end(q.k || 0); else if (q.as === 'dial') q.can.dial.end(); else if (q.as === 'slide') q.can.slide.end(shakes() && q.can.slide.shook && q.sway?.n > 1 ? 0 : q.k || 0, q.sway?.n || 0); if (q.as && q.as !== 'none') { const [x, y] = local({ clientX: q.at?.[0] ?? q.x, clientY: q.at?.[1] ?? q.y }); finish?.(q.as, q.hit?.id, q.k === undefined || Math.abs(q.k) > .4, { lifted: lifted === true, dx: (q.at?.[0] ?? q.x) - q.x, dy: (q.at?.[1] ?? q.y) - q.y, x, y }); } return q; };
  addEventListener('blur', () => { if (g && (!g.as || g.as === 'hold')) let_go(); });       // the lift would not be heard in another window, and a hold must never go on by itself
  c.addEventListener('pointerdown', e => {
    c.setPointerCapture(e.pointerId); down.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (down.size === 2) { let_go(); two = { ...spread(), zoom: stage.want.zoom }; lastTap = null; return; } if (down.size > 2) return;
    const hit = stage.hit(e.clientX, e.clientY, e.pointerType === 'mouse' ? 8 : 24); g = { x: e.clientX, y: e.clientY, hit, can: hit ? grab(hit) || {} : {}, view: { ...stage.want } };
    if (g.can.hold) g.timer = setTimeout(() => { if (g && !g.as && !g.far) { g.as = 'hold'; begin?.('hold', g.hit?.id); g.can.hold(true); } }, 220);
  });
  c.addEventListener('pointermove', e => {
    if (!down.has(e.pointerId)) return; down.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (two && down.size === 2) { const n = spread(), b = c.getBoundingClientRect(); stage.held = true; stage.zoomAt(two.x - b.left, two.y - b.top, stage.want.zoom * n.d / two.d); const k = stage.scale(); stage.look({ x: stage.want.x - (n.x - two.x) / k, y: stage.want.y + (n.y - two.y) / k }); two = n; return; }
    if (!g) return; g.at = [e.clientX, e.clientY]; const dx = e.clientX - g.x, dy = e.clientY - g.y, far = Math.hypot(dx, dy); if (far > 7) g.far = true;
    if (g.as === 'hold' && far > 9 && shakes() && g.can.undo?.()) g.as = null;       // in a run, a page whose hold has an undo() may let a finger that rested first still drag: true takes the hold back, and hold(false) is not called
    if (!g.as && far > 9) {
      clearTimeout(g.timer); const can = g.can, fit = [];
      if (g.hit) for (const kind of ['turn', 'dial', 'slide']) if (can[kind]) { const a = aim(g.hit.point, can[kind].axis || can[kind].dir, kind !== 'slide'), s = (dx * a.x + dy * a.y) / far; fit.push([kind === 'slide' ? s : Math.abs(s), kind, a, s]); }
      const best = fit.sort((a, b) => b[0] - a[0])[0];
      if (best && best[0] > .72) { g.as = best[1]; g.aim = best[2]; g.from = [e.clientX, e.clientY]; if (g.as === 'turn' && best[3] < 0) { can.turn.wrong?.(); g.as = 'none'; } }
      else if (can.free) { const a = stage.on(g.x, g.y), b = stage.on(e.clientX, e.clientY); g.start = a; g.free = can.free(b.x - a.x, b.y - a.y); g.as = g.free ? 'free' : 'none'; }
      else g.as = g.hit && !can.look ? 'none' : 'look'; if (g.as !== 'look' && g.as !== 'none') begin?.(g.as, g.hit?.id);
    }
    if (g.as === 'look') { stage.held = true; if (turnable() || stage.want.zoom < 1.05) stage.look({ spin: g.view.spin - dx * .006, tilt: g.view.tilt + dy * .006 }); else { const k = stage.scale(); stage.look({ x: g.view.x - dx / k, y: g.view.y + dy / k }); } }
    if (g.as === 'free') { const p = stage.on(e.clientX, e.clientY); g.free.move(p.x - g.start.x, p.y - g.start.y); }
    const go = g.aim && (dx * g.aim.x + dy * g.aim.y); if (g.as === 'turn') g.can.turn.set(g.k = clamp(go / 100)); if (g.as === 'dial') g.can.dial.by(Math.round((go - Math.sign(go) * 6) / STEP)); if (g.as === 'slide') g.can.slide.set(g.k = clamp(go / clamp(g.can.slide.reach * g.aim.mm, 40, 200)));
    const to = g.as === 'free' ? g.free : g.as === 'slide' && g.can.slide; if (to?.shook || to?.turned) { const was = g.sway?.n || 0, third = shook(g, [e.clientX, e.clientY]); if (g.sway.n > was) to.turned?.(); if (third && shakes()) to.shook?.(); }
  });
  const up = e => {
    if (!down.delete(e.pointerId)) return; if (two) { if (!down.size) { two = null; stage.held = false; stage.draw(); } return; }
    const q = let_go(e.type === 'pointerup'); if (!q || q.as || q.far || e.type !== 'pointerup') return; const [x, y] = local(e), t = e.timeStamp;
    if (lastTap && t - lastTap.t < 350 && Math.hypot(x - lastTap.x, y - lastTap.y) < 28) { lastTap = null; stage.all(); return; } lastTap = { t, x, y }; tap(q.hit);
  };
  c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  c.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = local(e); stage.zoomAt(x, y, stage.want.zoom * Math.exp(-clamp(e.deltaY * (e.deltaMode ? 16 : 1), -120, 120) * (e.ctrlKey ? .01 : .0025))); }, { passive: false });
  for (const n of ['touchstart', 'touchmove', 'gesturestart', 'contextmenu', 'dblclick']) c.addEventListener(n, e => e.preventDefault(), { passive: false });       // the phone's own zoom, text selection and long-press menu stay out of the way
}

// The table under a device that lies along it. Places are in mm: u along the device, v across it; on an upright screen u runs up and v to the left.
// The parts are drawn at a comfortable size and the table is whatever fits round them, never less than { long, wide }, the smallest layout the device can live with.
// A footprint is [u0, u1, v0, v1], the ground a thing covers, measured from its own origin.
const COMFORT = [2.6, 3.36];                                  // px a mm on a phone, and on a tablet or a computer
const apartFrom = (a, b, gap = 0) => Math.max(0, Math.min(a[1], b[1]) - Math.max(a[0], b[0]) + gap) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[2], b[2]) + gap);
export const lies = ([u, v], f) => [u + f[0], u + f[1], v + f[2], v + f[3]];
class Table {
  constructor(stage, { long, wide, mid = 0 }, turns, comfort) { Object.assign(this, { stage, least: { long, wide }, mid, turns, comfort, turned: turns, upright: true, buttons: [] }); this.size(long, wide); }       // buttons: always empty, for pages made when some buttons lay on the table
  size(long, wide) { Object.assign(this, { long, wide, lo: this.mid - long / 2, hi: this.mid + long / 2, side: wide / 2, more: { long: Math.max(0, long - this.least.long), wide: Math.max(0, wide - this.least.wide) } }); }
  fit() {
    const st = this.stage, [w, h] = st.size(), { long, wide } = this.least, at = st.inset, H = h - at.top - at.bottom, W = w - 2 * at.side;
    const way = `${innerWidth} ${innerWidth > innerHeight} ${!!document.querySelector('.strip.open')} ${!!document.querySelector('.strip.open details[open]')}`; if (way !== this.way) { this.way = way; this.upright = H + (st.row || 0) > .85 * W; } this.turned = this.turns && this.upright;       // by the screen alone, so every device stands the same way up; leaning to upright. Chosen anew only when the strip or its hints open or shut, or the screen is turned: a panel that grows and shrinks with its words must not swing the table round
    const [a, b] = this.turned ? [H, W] : [W, H], [least, cross] = this.upright && !this.turns ? [wide, long] : [long, wide], k = this.k = Math.min(a / least, b / cross, this.comfort * (COMFORT[0] + (COMFORT[1] - COMFORT[0]) * clamp((Math.min(innerWidth, innerHeight) - 420) / 320))); this.size(a / k, b / k);
    st.whole = this.turned ? { x: 0, y: this.mid, wide: this.wide, tall: this.long } : { x: this.mid, y: 0, wide: this.long, tall: this.wide }; const o = st.canvas.getBoundingClientRect(), sun = st.sun.shadow.camera, far = Math.hypot(this.long, this.wide) / 2 + 40;
    Object.assign(sun, { left: -far, right: far, top: far, bottom: -far }); sun.updateProjectionMatrix();
  }
  at(px, py) { const st = this.stage, [w, h] = st.size(), x = (px - w / 2) / this.k + st.whole.x, y = st.whole.y - (py - h / 2 - st.shift()) / this.k; return this.turned ? [y, -x] : [x, y]; }       // the place under a pixel when the whole table is in view
  px(n) { return n / this.k; }                                // so many pixels, in mm: how much of the table a label covers
  limit([a, b], f) { const hold = this.px(Math.max(0, HOLD - this.stage.inset.side)), keep = (x, from, to, p, q) => clamp(x, Math.max(from - p, from + hold - q), Math.min(to - q, to - hold - p)); return [keep(a, this.lo, this.hi, f[0], f[1]), keep(b, -this.side, this.side, f[2], f[3])]; }
  // The nearest place where the whole footprint is on the table: where a dragged thing stops.
  clear(at, f) { return this.limit(at, f); }
  // The free place nearest to the one asked for. taken: the ground already covered; words: the ground its own label needs. With no room left, the place that covers least.
  free(at, f, taken, words) {
    const all = taken, own = words ? [f, words] : [f], start = this.clear(at, f), sill = this.px(Math.max(0, this.stage.inset.side - 8)), cost = p => { let c = 0; if (words) { const a = lies(p, words); c += (Math.max(0, a[3] - this.side - sill) + Math.max(0, -this.side - sill - a[2]) + Math.max(0, a[1] - this.hi - sill) + Math.max(0, this.lo - sill - a[0])) * 10; } for (const o of own) { const a = lies(p, o); for (const b of all) c += apartFrom(a, b, 1.5); } return c; }; let best = [cost(start) * 100, start]; if (!best[0]) return start;
    const [u0, v0] = this.limit([-1e4, -1e4], f), [u1, v1] = this.limit([1e4, 1e4], f); for (let u = u0; u <= u1; u += 2) for (let v = v0; v <= v1; v += 2) { const far = Math.hypot(u - at[0], v - at[1]); if (far >= best[0]) continue; const c = cost([u, v]) * 100 + far; if (c < best[0]) best = [c, [u, v]]; }
    return best[1];
  }
  // Where on the table, as a share of it, so that a thing the student has put down keeps its place when the table changes size.
  share([u, v]) { return [(u - this.lo) / this.long, v / this.side]; }
  back([a, b], f) { return this.clear([this.lo + a * this.long, b * this.side], f); }
}

const NEAR = 30;                                               // px that a name may move from its own place
class Bench {
  // over: the layer above the canvas. describe(id) gives { name, job, info, lens, extra: [nodes], actions: [{ key, label, run, hold, why }] }. box(id) gives the part's Box3
  constructor(stage, over, { describe, box, words, parts }) {
    Object.assign(this, { stage, over, describe, box, words, parts, picked: null, hot: new Map(), labs: new Map(), busy: false, runs: 0 });
    this.bubble = el('div', null, { className: 'bubble', hidden: true }); this.bubble.setAttribute('role', 'group'); this.notes = el('div', null, { className: 'notes' }); this.notes.setAttribute('role', 'status'); this.reach = el('div', null, { className: 'reach' }); this.cue = el('div', '\u25BE', { className: 'cue', hidden: true }); this.cue.setAttribute('aria-hidden', 'true'); over.append(this.reach, this.bubble, this.notes, this.cue); this.notes.addEventListener('scroll', () => this.below());
    this.pressed = null; this.held = new Map(); this.keyDown = null;       // see hold() below. keyDown: the key that went down on a held button, until it is up again
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => this.lift(e.pointerId, e.timeStamp, n === 'pointercancel'), true);
    // The browser follows a press with mouse events and a click of its own, and they land on whatever has taken the button's place by then. Refusing pointerdown stops the mouse events. A click whose own press began on a held button is dropped here.
    const mine = new Set(); let last = null; addEventListener('pointerdown', e => { last = e.pointerId; e.target.closest?.('.hold') ? mine.add(last) : mine.delete(last); }, true);
    addEventListener('click', e => { if (e.detail && mine.has(e.pointerId ?? last)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
    addEventListener('keyup', e => { if (e.code === this.keyDown) { this.keyDown = null; e.preventDefault(); } this.lift(e.code, e.timeStamp); }, true); addEventListener('blur', () => { this.keyDown = null; const p = this.pressed; if (p && !p.latched) this.end(); });       // a key or a finger let go in another window is never heard; what a quick press left on stays on
    addEventListener('keydown', e => { if (e.code !== this.keyDown) return; if (!e.repeat) { this.keyDown = null; return; } e.preventDefault(); e.stopPropagation(); }, true);       // a key kept down repeats; it must not press what has taken the button's place
    this.bubble.addEventListener('keydown', e => { if (e.key === 'Escape') { this.pick(null); this.left = null; } }); stage.after.push(() => this.place()); stage.looked = () => { this.moved = true; };
  }
  // A card that closes with the focus inside it leaves the focus on its part's own button, or on its neighbour once the part has gone (heir), so that the keyboard keeps its place; and a card that opens later in the same step takes it from there (left), unless the student has closed a card since. The cross takes the focus first: a screen reader's press leaves it elsewhere
  pick(id, focus) { const on = document.activeElement; if (id !== this.picked) this.end(); this.picked = id; this.refresh(focus || id && this.busy && on === this.left); this.onpick?.(id); this.stage.draw(); }
  refresh(focus) {       // write the bubble again: what can be done changes with every step
    const id = this.picked, b = this.bubble; let d = id && this.describe(id); if (d && this.B.alone.on) d = { ...d, actions: d.actions.filter(a => !/^What if\b/.test(a.label)) }; this.held = new Map(d ? d.actions.filter(a => a.hold).map(a => [a.key, a]) : []); if (!this.may()) { this.end(); return this.refresh(focus); }
    const here = b.contains(document.activeElement) ? document.activeElement : null, kept = here && (here.dataset.key || ''), said = e => e.getAttribute('aria-label') || e.textContent; b.hidden = !d; this.stage.lens = null; this.moved = true; if (!d) { b.replaceChildren(); const n = kept !== null && (this.hot.get(this.drawn) || this.heir); if (n) (this.left = n).focus({ preventScroll: true }); return; }
    const x = el('button', '\u00D7', { type: 'button', className: 'x', onclick: () => { x.focus({ preventScroll: true }); this.pick(null); this.left = null; } }); x.setAttribute('aria-label', this.words.close); x.dataset.key = 'x'; const h = el('h2', d.name); h.id = 'bubble-name'; b.setAttribute('aria-labelledby', h.id);
    const row = el('div', null, { className: 'row' }); for (const a of d.actions) { const q = el('button', a.label, { type: 'button' }); if (a.say) q.setAttribute('aria-label', a.say); if (a.small) q.classList.add('small'); if (this.guide?.part === id && this.guide.key === a.key) q.classList.add('next'); q.dataset.key = a.key; a.hold ? this.hold(q, a) : q.onclick = () => this.run(a, true); row.append(q); }
    const kids = [h, x]; if (d.lens) { const c = el('canvas', null, { className: 'lens' }); c.setAttribute('aria-hidden', 'true'); kids.push(c); this.stage.lens = { canvas: c, ...d.lens }; } if (d.job) kids.push(el('p', d.job)); this.info = el('p', d.info || '', { className: 'info' }); kids.push(this.info, ...(d.extra || []), ...(row.firstChild ? [row] : [])); const y = this.drawn === id ? b.scrollTop : 0; b.replaceChildren(...kids); b.scrollTop = y; if (this.drawn !== id) this.heir = null; this.drawn = id; this.light();
    // The focus stays on the button it was on, known by its key or by what it says; if that can no longer be pressed, it goes to the one beside it, and if it has gone, to the first in the card
    const first = () => b.querySelector('input:enabled, .row button:enabled') || x; let at = focus ? first() : here && ((kept ? b.querySelector(`[data-key="${kept}"]`) : [...b.querySelectorAll('button')].find(e => said(e) === said(here))) || first()); if (at?.disabled) at = [...at.parentElement.querySelectorAll('button:enabled')].at(0) || first(); at?.focus({ preventScroll: true });
  }
  // For a page that changes the card once more after refresh(), such as one that puts each button in a line of its own: a button that is moved loses the focus, so it is given back
  steady(change) { const on = document.activeElement; change(); if (on !== document.activeElement && this.bubble.contains(on)) on.focus({ preventScroll: true }); }
  // A held button works while it is kept down; a quick tap leaves it on until the next, for anyone who cannot keep pressing. The press is remembered here and not by the button, which may be drawn anew at any moment:
  // pressed is { id, key, hold, by, t, latched }, set once the device has accepted hold(true). by is the pointer or key that began it, and only that one's own lift ends it.
  hold(q, a) {
    q.classList.add('hold'); q.oncontextmenu = e => e.preventDefault(); const down = (by, t) => { const p = this.pressed; if (p && !p.latched) return; this.end(); if (p?.key !== a.key) this.begin(a, by, t); };
    q.onpointerdown = e => { e.preventDefault(); this.bubble.setPointerCapture(e.pointerId); q.focus({ preventScroll: true }); down(e.pointerId, e.timeStamp); };
    q.onkeydown = e => { if (e.key !== ' ' && e.key !== 'Enter') return; e.preventDefault(); if (e.repeat) return; this.keyDown = e.code; down(e.code, e.timeStamp); };
    q.onclick = e => { if (!e.detail) down(null, e.timeStamp); };       // a screen reader's press arrives as a bare click: one starts it, the next stops it
  }
  begin(a, by, t) {       // a held button is pressed
    if (a.why) { this.note(a.why, null, true); return; } const id = this.picked; this.used?.(); this.done = false; const list = this.marks?.all; if (a.hold(true) === false) return; if (this.done) { this.marks?.made(id, 'hold', list); return; }       // refused, or over already
    this.pressed = { id, key: a.key, hold: a.hold, by, t, latched: by === null, list }; this.may() ? this.light() : this.end();
  }
  lift(by, t, lost) { const p = this.pressed; if (!p || p.latched || p.by !== by) return; if (!lost && t - p.t < 260) p.latched = true; else this.end(); }       // timed by the touch itself, so a slow phone does not turn a tap into a hold
  end() { const p = this.pressed; if (!p) return; this.stopped(); p.hold(false); }
  stopped() { const p = this.pressed; this.pressed = null; this.done = true; this.light(); if (p) this.marks?.made(p.id, 'hold', p.list); }       // for a device that stops by itself: nothing is pressed any more
  may() { const p = this.pressed, a = p && this.held.get(p.key); return !p || p.id === this.picked && !!a && !a.why; }       // can what is pressed still be done?
  light() { for (const b of this.bubble.querySelectorAll('.hold')) b.classList.toggle('on', b.dataset.key === this.pressed?.key); }
  async run(a, focus, on = this.picked) { if (this.busy) return; const list = this.marks?.all; if (a.why) { this.note(a.why, null, true); return; } this.busy = true; this.left = null; this.runs++; this.used?.(); this.clear(); this.over.classList.add('busy');       // the bubble steps aside, so the student sees the thing move
    try { await a.run(); if (a.key) this.marks?.did(on, a.key, list); } finally { this.busy = false; this.over.classList.remove('busy'); this.moved = true; this.refresh(focus && !this.bubble.contains(document.activeElement) && document.activeElement === document.body); this.changed?.(); } }
  // plain: why something cannot move, gone at the next touch. caution: a sign, a word and a colour; stays until it is closed, and never blocks play
  // part: what the note is about, so that it does not lie over it; without one, the part the tour or the card is about
  // refused: these words are why something cannot be done. In a run without help a refusal shows without its reason, and coaching not at all
  note(text, part, refused) { this.clear(); if (text && this.B.alone.on) text = this.B.alone.heard(text, refused); if (text) { const n = el('p', text, { className: 'note plain' }); this.notes.prepend(n); this.notes.scrollTop = 0; this.told(n, part || this.guide?.part || this.picked); } }
  clear() { const n = this.notes.querySelector('.plain'); if (n) { n.remove(); this.told(); } }
  told(note, part) { if (note) { Object.assign(note, { about: part, told: this.count = (this.count || 0) + 1 }); note.classList.add('unplaced'); } this.moved = true; this.stage.draw(); }       // each note keeps its own part, and is not seen before it has its place
  caution(key, what, why, part) { if (this.B.alone.on && this.B.alone.run.slip(key, what, why)) return; this.notes.querySelector(`[data-key="${key}"]`)?.remove(); const all = [...this.notes.querySelectorAll('.caution')]; for (const n of all.slice((this.many || 2) - 1)) n.remove();       // the newest first, and few enough to leave the table in sight
    const d = el('div', null, { className: 'note caution' }), t = el('p'), x = el('button', '\u00D7', { type: 'button', className: 'x', onclick: () => { d.remove(); this.told(); } }); d.dataset.key = key; x.setAttribute('aria-label', this.words.close); const s = el('span', '\u26A0', { className: 'sign' }); s.setAttribute('aria-hidden', 'true'); t.append(el('b', `${this.words.caution}. ${what}`), ' ', why || ''); d.append(s, t, x); this.notes.prepend(d); this.notes.scrollTop = 0; this.told(d, part); }
  calmDown() { this.notes.replaceChildren(); }
  // labels that stay beside things: [{ id, text, at: Vector3, colour }]
  // One that would run off the screen is kept on it; if that puts it over another, such as a second line under the same part, the one further in makes room.
  label(list) { const seen = new Set(), set = []; for (const q of list) { seen.add(q.id); let n = this.labs.get(q.id); if (!n) { n = el('div', null, { className: 'lab' }); this.labs.set(q.id, n); this.over.prepend(n); } if (n.dataset.text !== q.text + q.colour) { n.dataset.text = q.text + q.colour; n.replaceChildren(...(q.colour ? [el('i', null, { style: `background:${q.colour}` })] : []), q.text); } const [x, y] = this.stage.spot(q.at), [ax, ay] = q.side || [0, 0]; const w = n.offsetWidth, h = n.offsetHeight, [W, H] = this.stage.size(), X = x - w / 2 + ax * w / 2, Y = y - h / 2 + ay * h / 2, on = x > -20 && x < W + 20 && y > -20 && y < H + 20; set.push({ id: q.id, n, w, h, want: Y, x: on ? clamp(X, 2, W - w - 2) : X, y: on ? clamp(Y, 4, H - (this.stage.row || 0) - h - 4) : Y }); }
    for (const q of set) q.n.home = { x: q.x, y: q.y, w: q.w, h: q.h };       // its own place
    const over = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; for (const way of [1, -1]) { const all = set.filter(q => (q.want - q.y) * way > 0).sort((a, b) => (b.want - a.want) * way), done = new Set(); for (const q of all) { done.add(q); for (const k of set) if (!done.has(k) && over(k, q)) { k.y = way > 0 ? q.y - k.h - 1 : q.y + q.h + 1; if (!all.includes(k)) all.push(k); } } }       // way: 1 at the foot, -1 at the head. all: those kept in, the furthest out first, then those they moved
    // No name shows cut in half by a note, the card or a button, nor over another name: it goes to a clear place near its own, one that covers little more of the parts if there is one. A name beside the wrong part is worse than none, so one with no clear place within NEAR px of its own waits out of sight until there is room. Only the name of the part that the tour asks for, which chooses first, may go further
    const [W, H] = this.stage.size(), rest = !this.stage.moving && !this.stage.held, lies = p => rest ? this.stage.over([p.x, p.y, p.x + p.w, p.y + p.h]) / (p.w * p.h) : 0, o = this.over.getBoundingClientRect(), solid = [...this.over.querySelectorAll('.note:not(.unplaced),.bar button:not([hidden])' + (this.busy || this.dragging ? '' : ',.bubble:not([hidden])'))].map(e => { const r = e.getBoundingClientRect(); return { x: r.left - o.left + 1, y: r.top - o.top + 1, w: r.width - 2, h: r.height - 2 }; }), stood = [];
    for (const q of this.first(set, q => q.id)) {
      if (q.x + q.w < 0 || q.y + q.h < 0 || q.x > W || q.y > H) { q.n.style.visibility = ''; continue; } const home = q.n.home, most = this.reachOf(q.id), clash = p => [...solid, ...stood].filter(k => over(p, k)), away = p => Math.hypot(p.x - home.x, p.y - home.y), at = clash(q); let to = q;
      if (at.length || away(q) > most) { const tries = [home, ...at.flatMap(k => [[q.x, k.y - q.h - 2], [q.x, k.y + k.h + 2], [k.x - q.w - 2, q.y], [k.x + k.w + 2, q.y]]).map(([x, y]) => ({ x, y, w: q.w, h: q.h }))].filter(p => away(p) <= NEAR && p.x >= 2 && p.y >= 4 && p.x + p.w <= W - 2 && p.y + p.h <= H - 4 && !clash(p).length).sort((p, k) => away(p) - away(k)), own = tries.length && lies(home); to = tries.find(p => lies(p) <= own + .4) || rest && this.nearest(home, p => !clash(p).length, most); }
      q.n.style.visibility = to ? '' : 'hidden'; Object.assign(q, to && { x: to.x, y: to.y }); if (to) stood.push({ x: q.x + 1, y: q.y + 1, w: q.w - 2, h: q.h - 2 });
    }
    for (const { n, x, y } of set) n.style.transform = `translate(${x}px,${y}px)`; for (const [k, n] of this.labs) if (!seen.has(k)) { n.remove(); this.labs.delete(k); } }
  // The same things, those of the part that the tour asks for first
  first(all, id) { const part = this.guide?.part, mine = q => id(q) === part; return part ? [...all.filter(mine), ...all.filter(q => !mine(q))] : all; }
  // How far a name may go from its own place, in px
  reachOf(id) { return this.guide && id === this.guide.part ? Infinity : NEAR; }
  // The clear place nearest to a name's own, home, and at most so many px from it: the bare table rather than a part, if that is not much further. None: null
  nearest(home, clear, most) {
    const [W, H] = this.stage.size(), { w, h } = home, all = [], STEP = 5; let best = null, least = Infinity; for (let i = Math.ceil((2 - home.x) / STEP); home.x + i * STEP + w <= W - 2; i++) for (let j = Math.ceil((4 - home.y) / STEP); home.y + j * STEP + h <= H - 4; j++) { const far = Math.hypot(i, j) * STEP; if (far <= most) all.push([far, home.x + i * STEP, home.y + j * STEP]); }
    for (const [far, x, y] of all.sort((a, b) => a[0] - b[0])) { if (far >= least) break; const p = { x, y, w, h }; if (!clear(p)) continue; const c = far + 60 * this.stage.over([x, y, x + w, y + h]) / (w * h); if (c < least) { least = c; best = p; } } return best;
  }
  screen(id) { const b = this.box(id); if (!b || b.isEmpty()) return null; let l = 1e9, t = 1e9, r = -1e9, d = -1e9; for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) { const [a, c] = this.stage.spot(new THREE.Vector3(x, y, 0)); l = Math.min(l, a); r = Math.max(r, a); t = Math.min(t, c); d = Math.max(d, c); } return { l, t, r, d }; }
  // An arrow on the notes for as long as there is more to read further down.
  below() { const n = this.notes, more = !!n.firstChild && n.scrollHeight - n.scrollTop - n.clientHeight > 13; n.classList.toggle('more', more); this.cue.hidden = !more; if (more) Object.assign(this.cue.style, { left: `${n.offsetLeft + n.offsetWidth - 25}px`, top: `${n.offsetTop + n.offsetHeight - 30}px` }); }       // 13: a note's own blank edge below its last line, so no words are hidden. bench_test.cjs has the same limit
  // The notes take a strip that is clear of the part they are about, and leave room for the card; what does not fit there scrolls.
  shelve() {
    const n = this.notes, b = this.bubble; if (!n.firstChild) return this.below(); const [w, h] = this.stage.size(), top = this.stage.inset.top + (small.matches ? 4 : 0), foot = h - EDGE, room = foot - top, near = (q, a) => q.l < a.l + a.w && q.r > a.l && q.t < a.t + a.h && q.d > a.t;
    const parts = [...n.children].sort((p, q) => q.told - p.told).map(e => e.about && this.screen(e.about)).filter(Boolean), next = this.guide?.key && this.guide.part, touch = next && this.screen(next); if (!this.moved && ![parts[0], touch].some(q => q && this.shelf && near(q, this.shelf))) return;       // the newest first
    const m = touch && this.marks?.dev.marks?.().find(m => m.id === next && m.key === this.guide.key && m.at), [x0, y0] = m ? this.stage.spot(this.B.world(...m.at, 0)) : touch ? [(touch.l + touch.r) / 2, (touch.t + touch.d) / 2] : [], [x1, y1] = m?.to ? this.stage.spot(this.B.world(m.at[0] + m.to[0], m.at[1] + m.to[1], 0)) : [x0, y0], dot = touch && { l: Math.min(x0, x1) - 24, r: Math.max(x0, x1) + 24, t: Math.min(y0, y1) - 24, d: Math.max(y0, y1) + 24 };       // where the mark of the tour's next step lies on the part it is done with
    const at = n.scrollTop, full = Math.min(430, w - 2 * EDGE), card = b.hidden ? 0 : Math.min(this.tall(b), 200) + 8, share = (x, W) => card && !this.beside(x, W) ? Math.max(room * .4, room - card) : room; let best = null;       // beside the card if there is room, else each has its share
    // Clear of every note's part and of the part to touch next, if that can be; else of the newest note's part and of as much of the next one as can be, for a note must not hide what is to be touched. If no place at all is clear of a part that fills the table, at least clear of the mark on it.
    for (const [k, solid] of [[...parts, touch], [parts[0], touch], [parts[0], dot], [parts[0]], [dot]].map(q => q.filter(Boolean)).entries()) {
      if (k === 4 && best) break;
      // The widths to try: the usual one, and what is left at one side of the part. A pixel to spare: cut to fit exactly, a rounding error counts as touching.
      const beside = q => Math.floor(Math.max(q.l, w - q.r)) - EDGE - 9, widths = [full, ...[parts[0]].filter(Boolean).map(beside).filter(W => W >= 120 && W < full)]; if (best?.[4] >= 90 || best?.[0] > 90) break;
      for (const W of widths) {
        n.style.width = `${W}px`; const tall = this.tall(n);
        for (const [k, x] of [(w - W) / 2, EDGE, w - EDGE - W].entries()) {
          let from = top; for (const q of [...solid.filter(q => q.l - 8 < x + W && q.r + 8 > x).sort((p, q) => p.t - q.t), { t: foot + 8, d: foot }]) { const gap = Math.min(q.t - 8, foot) - from, H = Math.min(tall, gap, share(x, W)), like = H / tall * 100 - (k ? 4 : 0) - (from > top ? 2 : 0) - (W < full ? 10 : 0); if (gap >= Math.min(44, tall) && (!best || like > best[0])) best = [like, x, q.t > foot && from > top ? foot - H : from, W, H]; from = Math.max(from, q.d + 8); }
        }
      }
    }
    const [, l, y, W, H] = best || [0, (w - full) / 2, top, full, Math.max(44, share((w - full) / 2, full))]; Object.assign(n.style, { left: `${l}px`, top: `${y}px`, width: `${W}px`, maxHeight: `${H}px` }); for (const e of n.children) e.classList.remove('unplaced'); n.scrollTop = at;       // trying a width can lose the place they were scrolled to
    n.classList.toggle('many', n.scrollHeight > H + 1); this.shelf = { l, t: y, w: W, h: Math.min(H, n.offsetHeight) }; this.moved = true; this.below();
  }
  beside(x, W) { const w = this.stage.size()[0]; return Math.max(x, w - x - W) - EDGE - 8 >= this.bubble.offsetWidth; }       // is there room for the card at one side of the notes?
  tall(e) { return e.scrollHeight + e.offsetHeight - e.clientHeight; }       // how high it would like to be
  place() {
    const list = this.parts(), seen = new Set(list.map(q => q[0])), { reach } = this; let last = null; const spot = () => last ? last.nextSibling : reach.firstChild;
    // A button that is moved or taken out loses the focus. So those of parts that have gone go first, and one with the focus hands it to its neighbour (and so do the card's own part, and left unless the student has moved on, see pick); then what lies before the one with the focus is moved, never that one itself
    for (const [id, b] of this.hot) if (!seen.has(id)) { const n = b.nextSibling || b.previousSibling; if (this.left === b) this.left = b === document.activeElement ? n : null; if (this.heir === b || id === this.drawn) this.heir = n; if (b === document.activeElement) n?.focus({ preventScroll: true }); b.remove(); this.hot.delete(id); }
    for (const [id, name] of list) { let b = this.hot.get(id); if (!b) { b = el('button', null, { type: 'button', onclick: () => { this.pick(id, true); } }); this.hot.set(id, b); } if (b.textContent !== name) b.textContent = name; if (b === document.activeElement) while (spot() !== b) reach.append(spot()); if (spot() !== b) reach.insertBefore(b, spot()); last = b; const s = this.screen(id); if (s) Object.assign(b.style, { left: `${(s.l + s.r) / 2 - Math.max(44, s.r - s.l) / 2}px`, top: `${(s.t + s.d) / 2 - Math.max(44, s.d - s.t) / 2}px`, width: `${Math.max(44, s.r - s.l)}px`, height: `${Math.max(44, s.d - s.t)}px` }); }
    this.shelve();
    const b = this.bubble; if (b.hidden || this.dragging) { this.moved = false; return; } const s = this.screen(this.picked); if (!s) return; const key = [s.l, s.t, s.r, s.d, b.offsetHeight].map(v => Math.round(v / 6)).join(); if (key === this.key && !this.moved) return; this.key = key; this.moved = false;
    // beside the part, clear of the part and the notes, and never nearer the edge than EDGE
    const [w, h] = this.stage.size(), note = this.notes.firstChild && this.shelf, taken = []; let top = this.stage.inset.top, foot = h - EDGE, most = ''; const W = b.offsetWidth; if (note && !this.beside(note.l, note.w)) { if (note.t - top > foot - note.t - note.h) foot = note.t - 8; else top = note.t + note.h + 8; most = `${Math.max(60, foot - top)}px`; } else if (note) taken.push({ l: note.l - 8, t: note.t - 8, r: note.l + note.w + 8, d: note.t + note.h + 8, cost: 1000 });       // no room side by side: the card has what the notes leave, and scrolls
    if (b.style.maxHeight !== most) b.style.maxHeight = most; const H = b.offsetHeight; taken.push({ ...s, cost: 40 }, ...(this.keep?.(this.picked) || []).map((i, k) => { const q = this.screen(i); return q && { ...q, cost: k ? 1 : 3 }; }).filter(Boolean));
    const mx = clamp((s.l + s.r) / 2, 0, w), my = clamp((s.t + s.d) / 2, 0, h), spots = [[s.r + 12, my - H / 2], [s.l - 12 - W, my - H / 2], [mx - W / 2, s.d + 12], [mx - W / 2, s.t - 12 - H], [s.r + 12, s.t], [s.l - 12 - W, s.t], [EDGE, top], [w, top], [EDGE, h], [w, h]]; let best = null;
    for (const [x0, y0] of spots) { const x = clamp(x0, EDGE, Math.max(EDGE, w - EDGE - W)), y = clamp(y0, top, Math.max(top, foot - H)); let cost = Math.hypot(x + W / 2 - mx, y + H / 2 - my) * 12; for (const q of taken) cost += q.cost * Math.max(0, Math.min(x + W, q.r) - Math.max(x, q.l)) * Math.max(0, Math.min(y + H, q.d) - Math.max(y, q.t)); if (!best || cost < best[0]) best = [cost, x, y]; }
    b.style.transform = `translate(${Math.round(best[1])}px,${Math.round(best[2])}px)`;
  }
}

// The common controls, in the same places on every device: one row of buttons along the top, so that the table and its corners belong to the parts; the invitation to touch wherever it covers nothing.
// do: { apart(on), tidy() }; about: what goes in the "about" box. Sets the room the camera must leave for them.
function furnish(stage, words, { apart, inside, tidy, about, still, wait }) {
  let asked = 0;       // Take apart has been pressed and is waiting; pressing it again, or anything else that decides the matter, calls it off
  try { const f = parent !== window && parent.document.querySelector('link[href*="fonts.googleapis"]'); if (f) document.head.append(f.cloneNode()); } catch { /* a frame from another site: the plain typeface does */ }
  const over = el('div', null, { className: 'over' }), bar = el('div', null, { className: 'bar top' }), box = el('div', null, { className: 'about', hidden: true }), start = el('div', words.start, { className: 'start' }), wide = matchMedia('(min-width:768px), (orientation:landscape) and (max-height:480px)');
  const add = (to, id, text, name, run) => { const b = el('button', text, { type: 'button', id, onclick: run }); if (name) { b.setAttribute('aria-label', name); b.title = name; } to.append(b); return b; };
  const waiting = n => { asked = n; ui.apart.classList.toggle('waits', !!n); return n; }, ui = { over, start, about: box, apart: add(bar, 'apart', words.apart, null, () => { if (asked) return waiting(0); const on = ui.apart.getAttribute('aria-pressed') !== 'true'; if (!on || still()) return ui.takeApart(on); const me = waiting(performance.now()); wait(() => asked === me).then(yes => { if (yes) ui.takeApart(true); }); }), inside: add(bar, 'inside', words.inside, null, () => ui.lookInside(ui.inside.getAttribute('aria-pressed') !== 'true')),
    callOff: () => waiting(0), takeApart: on => { waiting(0); ui.apart.setAttribute('aria-pressed', on); ui.apart.textContent = on ? words.together : words.apart; box.hidden = true; apart(on); }, lookInside: on => { waiting(0); ui.inside.setAttribute('aria-pressed', on); box.hidden = true; inside(on); }, tidy: add(bar, 'tidy', words.tidy, null, () => { (ui.apart.hidden ? info : ui.apart).focus({ preventScroll: true }); tidy(); }) }; for (const b of [ui.apart, ui.inside]) b.setAttribute('aria-pressed', false); ui.inside.hidden = ui.inside.disabled = true;
  const info = add(bar, 'info', 'i', words.aboutLabel, () => { box.hidden = !box.hidden; if (!box.hidden) x.focus(); }), zout = add(bar, 'zout', '\u2212', words.zoomOut, () => stage.look({ zoom: stage.want.zoom / 1.6 })), all = add(bar, 'zall', '\u2922', words.whole, () => stage.all()), zin = add(bar, 'zin', '+', words.zoomIn, () => stage.look({ zoom: stage.want.zoom * 1.6 }));
  const x = el('button', '\u00D7', { type: 'button', className: 'x', onclick: () => { box.hidden = true; document.getElementById('info').focus(); } }); x.setAttribute('aria-label', words.close); box.append(el('h2', words.aboutLabel), x, ...about); over.append(bar, box, start); stage.canvas.after(over);
  // On a phone, and wherever else the row is too short for all of them, one button opens the zoom buttons in the same row, for anyone who cannot pinch.
  let open = false, tight = false; const lens = add(bar, 'zoom', '', words.zoom, () => { open = !open; dress(); }), off = (b, no) => { b.hidden = no; if (no) b.disabled = true; else if (b !== ui.tidy && b !== zout && b !== all && b !== zin) b.disabled = false; };
  lens.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="M14.5 14.5 20 20"/></svg>';
  const BACK = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 4.5v5h5"/><path d="M5 9.5a8 8 0 1 1-.9 4.5"/></svg>';       // an arrow going back to the start: everything returns to its place
  // Is there room for every button in its longest words? See inside always counts, so that the same width gives the same row on every page.
  const fits = () => { let long = 0; for (const [b, ...say] of [[ui.apart, words.apart, words.together], [ui.inside, words.inside], [ui.tidy, words.tidy]]) { const n = b.cloneNode(); n.hidden = false; n.removeAttribute('id'); n.style.position = 'absolute'; n.style.visibility = 'hidden'; bar.append(n); long += Math.max(...say.map(q => { n.textContent = q; return n.offsetWidth; })) + 8; n.remove(); } return long + 4 * 44 + 3 * 8 <= over.clientWidth - 2 * EDGE; };
  const dress = ui.dress = () => {
    const slim = small.matches; over.classList.toggle('slim', slim); tight = slim || !fits(); if (!tight) open = false;
    off(ui.apart, open || !!ui.alone); off(ui.inside, open || !ui.opens); over.classList.toggle('opens', !!ui.opens && !open); ui.tidy.hidden = open; if (ui.tidy.slim !== slim) { ui.tidy.slim = slim; if (slim) ui.tidy.innerHTML = BACK; else ui.tidy.textContent = words.tidy; ui.tidy.title = slim ? words.tidy : ''; ui.tidy.setAttribute('aria-label', words.tidy); } off(info, open); for (const b of [zin, zout, all]) off(b, tight && !open); lens.hidden = !tight; lens.disabled = !tight; lens.setAttribute('aria-expanded', open); stage.draw();
  };
  const room = () => { const slim = small.matches; Object.assign(stage.inset, { top: ui.head = slim ? 58 : wide.matches ? 84 : 62, bottom: ui.foot = slim ? RIM : 36, side: slim ? RIM : EDGE }); dress(); }; room(); wide.addEventListener('change', room); small.addEventListener('change', room);
  over.addEventListener('click', () => { start.hidden = true; }, true);
  const zoom = by => stage.look({ zoom: stage.want.zoom * by });
  stage.after.push(() => { const v = stage.want, on = document.activeElement, end = [zin, zout, all].includes(on); zout.disabled = all.disabled = zout.hidden || v.zoom <= 1.001 && Math.abs(v.spin) + Math.abs(v.tilt) < .01; zin.disabled = zin.hidden || v.zoom >= stage.most - .01; if (end && on.disabled && !on.hidden) (on === zin ? zout : zin).focus({ preventScroll: true }); });       // at the end of its way a zoom button hands the focus to the one that goes back
  addEventListener('keydown', e => { if (e.target.matches?.('input') || e.ctrlKey || e.metaKey || e.altKey) return; const v = stage.want, d = 20 / v.zoom, k = { '+': () => zoom(1.6), '=': () => zoom(1.6), '-': () => zoom(1 / 1.6), 0: () => stage.all(), ArrowLeft: () => stage.look({ x: v.x - d }), ArrowRight: () => stage.look({ x: v.x + d }), ArrowUp: () => stage.look({ y: v.y + d }), ArrowDown: () => stage.look({ y: v.y - d }) }[e.key]; if (k) { e.preventDefault(); k(); } });
  return ui;
}

// "Tour and hints". It knows nothing about the bench: opening it makes the bench smaller, and the stage refits itself as it does whenever its room changes.
class Strip {
  constructor(host, { words, hints, toggled }) {
    const b = this.button = el('button', null, { type: 'button', className: 'edge', id: 'strip-toggle' }), body = this.body = el('div', null, { className: 'inside', id: 'strip-body', hidden: true }), more = el('details'), arrow = el('span', '', { className: 'arrow' }); arrow.setAttribute('aria-hidden', 'true'); b.append(this.name = el('span', words.title), arrow); b.setAttribute('aria-expanded', false); b.setAttribute('aria-controls', body.id); this.host = host; this.words = words;
    this.at = el('p', null, { className: 'at' }); this.say = el('p', null, { className: 'say' }); this.why = el('p', null, { className: 'why' }); const live = el('div'); live.setAttribute('aria-live', 'polite'); live.append(this.at, this.say, this.why); const row = el('div', null, { className: 'pair' }); this.back = el('button', words.back, { type: 'button' }); this.next = el('button', words.next, { type: 'button', className: 'go' }); row.append(this.back, this.next);
    const list = el('ul'); for (const h of hints) list.append(el('li', h)); more.append(el('summary', words.hints), list); more.open = matchMedia('(min-width:768px), (orientation:landscape) and (max-height:480px)').matches; const small = el('div', null, { className: 'foot' }); small.append(row, more); body.append(live, small, el('p', words.nextHelp, { className: 'why help' })); host.append(b, body); this.add = l => { for (const h of l) list.append(el('li', h)); }; b.onclick = () => this.set(!this.open); this.toggled = toggled; this.open = false;
  }
  set(open) { this.open = open; this.host.classList.toggle('open', open); this.button.setAttribute('aria-expanded', open); this.body.hidden = !open; this.toggled(open); }
  show({ at, say, why, back, next }) { this.at.textContent = at; this.say.textContent = say; this.why.textContent = why || ''; if (!back && document.activeElement === this.back) this.next.focus({ preventScroll: true }); this.back.disabled = !back; this.next.textContent = next; }
}

// A tour that works out its next step from how the table stands, so it can be left, and picked up again, anywhere.
//   next() gives { id, part, key, do, why, phase, run } or null at the end. key names the action in the part's bubble that does it; run does it for the student.
//   Next does the step if the student has not; Back only shows the step before again, and changes nothing on the table.
const wordsOf = q => q ? `${q.part} ${q.do}` : '';       // a step is told apart by its words, because an id may end in a count that goes up with everything done
const ENOUGH = 3;
class Tour {
  constructor(bench, strip, { next, phases, words, start }) { Object.assign(this, { bench, strip, find: next, phases, words, start, on: false, past: [], behind: 0, q: undefined }); strip.back.onclick = () => { this.behind = Math.min(this.past.length, this.behind + 1); this.draw(); }; strip.next.onclick = () => this.forward(); }
  open() { this.on = true; if (this.q === undefined || this.q === null) this.begin(); else this.step(); }
  begin() { this.past = []; this.behind = 0; this.q = undefined; this.start(); this.step(); }
  // In the app, ended() is told, once until the device is as at the start again, that the tour came to its end and has shown ENOUGH different steps since then. seen: their words. Shutting the strip loses none of them: on a phone a student reads a
  // step, shuts the strip, does it and opens the strip again. One who did nearly all of it by hand, and pressed Next for the rest, has not followed the tour.
  fresh() { this.seen = new Set(); this.told = false; }
  leave() { this.on = false; this.bench.guide = null; this.bench.refresh(); }
  async forward() { if (this.behind) { this.behind--; return this.draw(); } if (!this.q) return this.begin(); const q = this.q; if (q.run) await this.bench.run({ run: q.run }); this.step(); }
  step() {
    if (!this.on) return; const q = this.find(), was = this.q; if (was && q?.id !== was.id) { this.past.push(was); this.behind = 0; } this.q = q; if (q) this.seen.add(wordsOf(q)); if (was && !q && this.seen.size >= ENOUGH && !this.told) { this.told = true; this.ended?.(); } const b = this.bench, key = q && q.part + q.key; if (key !== this.key || !b.guide) { this.key = key; b.guide = q && { part: q.part, key: q.key }; if (b.picked && b.picked !== q?.part) b.pick(null); else b.refresh(); } this.draw();
  }
  draw() { const q = this.behind ? this.past[this.past.length - this.behind] : this.q, W = this.words, n = this.phases.length; this.strip.show(q ? { at: W.step.replace('{n}', q.phase + 1).replace('{all}', n).replace('{name}', this.phases[q.phase]), say: q.do, why: q.why, back: this.behind < this.past.length, next: W.next } : { at: W.title, say: W.finished, back: this.past.length, next: W.again }); this.strip.host.classList.toggle('going', !!q && this.behind < this.past.length); this.bench.stage.draw(); }       // going: on its way, so on a phone the panel gives up what is not needed for the step
}

// Touch marks: a small sign on a part for each kind of move it can make now, as in phone games. They show how a part moves; only the tour says which one is next.
// The word stands beside a sign until that kind of move has been made once. A mark goes once its part has been used; Tidy up, or a quiet while, brings it back. pressed on, they let every touch through.
const mark = m => `${m.id} ${m.sign} ${m.key || ''}`;       // two marks with the same name are the same mark
const SIGNS = { tap: 'Tap', hold: 'Hold', swipe: 'Swipe', turn: 'Turn', open: 'Open' }, MADE = { tap: ['tap'], hold: ['hold'], swipe: ['slide', 'free'], turn: ['turn', 'dial'], open: ['slide', 'free', 'turn'] }, QUIET = 25000;
const SIGN_HINTS = ['Tap: touch the dot once.', 'Hold: press the dot and keep pressing. The ring fills while you hold.', 'Swipe: drag along the arrow.', 'Turn: drag across the part, the way the arrow curves.', 'Open: drag the dot along the curve.', 'While you drag a part, a dashed green line shows where it can go.'];
// "Breathe out" or "Breathe in", beside the specks that show it. It keeps clear of the specks, the parts, the names, the notes, the card and the buttons, and stays where it is while that place is free.
const BREATH = { out: 'Breathe out', in: 'Breathe in' };
class Breath {
  constructor(bench, B, dev) { Object.assign(this, { bench, B, dev }); this.tag = el('div', null, { className: 'lab breath', hidden: true }); bench.reach.after(this.tag); }
  draw() {
    const q = this.B.apart ? null : this.dev.breath(), { tag, bench, B } = this, st = bench.stage; tag.hidden = !q; if (!q) { this.at = null; return; }
    const [u0, u1, v0, v1] = q.area, tall = q.z || [0, 0], spread = list => list.reduce((r, [x, y]) => [Math.min(r[0], x), Math.min(r[1], y), Math.max(r[2], x), Math.max(r[3], y)], [1e9, 1e9, -1e9, -1e9]), specks = spread([u0, u1].flatMap(u => [v0, v1].flatMap(v => tall.map(z => st.spot(B.world(u, v, z)))))), mid = [(u0 + u1) / 2, (v0 + v1) / 2];
    const a = st.spot(B.world(...mid, tall[1])), b = st.spot(B.world(mid[0] + q.to[0], mid[1] + q.to[1], tall[1])), deg = Math.round(Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI), art = `${q.way} ${deg}`;
    if (tag.art !== art) { tag.art = art; tag.innerHTML = `<svg viewBox="-9 -9 18 18" width="18" height="18" aria-hidden="true" style="rotate:${deg}deg"><path d="M-7 0H6M1-5L6 0L1 5"/></svg>`; tag.append(BREATH[q.way]); }
    const [W, H] = st.size(), w = tag.offsetWidth, h = tag.offsetHeight, o = bench.over.getBoundingClientRect(), taken = [[specks, 60]]; for (const e of bench.over.querySelectorAll('.note,.about:not([hidden]),.bar button:not([hidden]),.lab:not(.breath),.start:not([hidden])' + (bench.busy ? '' : ',.bubble:not([hidden])'))) { const r = e.getBoundingClientRect(); taken.push([[r.left - o.left, r.top - o.top, r.right - o.left, r.bottom - o.top], e.matches('.lab') ? 30 : 100]); }
    for (const [id] of bench.parts()) { const k = bench.box(id); if (!k.isEmpty()) taken.push([spread([k.min.x, k.max.x].flatMap(x => [k.min.y, k.max.y].flatMap(y => [k.min.z, k.max.z].map(z => st.spot(new THREE.Vector3(x, y, z)))))), 8]); }
    const cost = (x, y) => taken.reduce((s, [r, k]) => s + k * Math.max(0, Math.min(x + w + 6, r[2]) - Math.max(x - 6, r[0])) * Math.max(0, Math.min(y + h + 6, r[3]) - Math.max(y - 6, r[1])), 0), away = (x, y) => Math.hypot(Math.max(0, specks[0] - x - w, x - specks[2]), Math.max(0, specks[1] - y - h, y - specks[3])), inside = (x, y) => [clamp(x, 6, Math.max(6, W - w - 6)), clamp(y, 6, Math.max(6, H - h - 6))];
    let best = null; if (this.at) { const [x, y] = inside(...this.at); if (!cost(x, y) && away(x, y) < 90) best = [0, x, y]; }
    if (!best) for (let x = specks[0] - w - 100; x <= specks[2] + 100; x += 9) for (let y = specks[1] - h - 100; y <= specks[3] + 100; y += 9) { const [i, j] = inside(x, y), c = cost(i, j) + away(i, j) + Math.hypot(i + w / 2 - (specks[0] + specks[2]) / 2, j + h / 2 - (specks[1] + specks[3]) / 2) * .3; if (!best || c < best[0]) best = [c, i, j]; }
    if (!best) { const [i, j] = inside((specks[0] + specks[2]) / 2, specks[3] + 8); best = [0, i, j]; } this.at = best.slice(1); tag.style.transform = `translate(${best[1].toFixed(1)}px,${best[2].toFixed(1)}px)`;
  }
}
class Marks {
  constructor(bench, B, dev) { Object.assign(this, { bench, B, dev, shown: new Map(), rings: [], used: new Set(), open: new Set(), known: new Set(), drag: null, held: null, idle: false, sides: new Map(), last: new Map() }); this.box = el('div', null, { className: 'marks' }); this.box.setAttribute('aria-hidden', 'true'); bench.reach.after(this.box); document.fonts?.ready.then(() => { this.widths = {}; }); for (const n of ['pointerdown', 'keydown']) addEventListener(n, () => this.wake(), true); this.wake(); }
  wake() { clearTimeout(this.timer); this.timer = setTimeout(() => { this.idle = true; this.bench.stage.draw(); }, QUIET); if (this.idle) { this.idle = false; this.bench.stage.draw(); } }
  reset() { this.used.clear(); this.open.clear(); this.known.clear(); }
  // Its word goes once a move has been made. A tapped or turned mark is then used. A hold's mark stays as long as the device offers it. A Swipe or an Open is used only if, with everything at rest, the
  // device no longer offers it: until then the move is not finished, and the mark comes back. list: what could be done when the move began.
  made(id, as, list = this.all) { for (const [k, m] of list || []) if ((id === m.id || id?.startsWith(`${m.id}.`)) && MADE[m.sign].includes(as)) { this.known.add(m.sign); if (m.sign === 'tap' || m.sign === 'turn') this.used.add(k); else if (m.sign !== 'hold') this.open.add(k); } this.bench.stage.draw(); }
  did(id, key, list) { for (const [k, m] of list || []) { const own = id === m.id || id?.startsWith(`${m.id}.`); if (m.sign !== 'hold' && (m.key ? m.key === key || m.key.split('.')[0] === key : own)) (own && (m.sign === 'tap' || m.sign === 'turn') ? this.used : this.open).add(k); } this.bench.stage.draw(); }       // a card's button did it: only the marks that stand for that action are used, and those on another part only if the device no longer offers them
  begun() { this.was = { all: this.all, shown: new Set(this.B.alone.on ? this.all.map(q => q[0]) : this.shown.keys()), runs: this.bench.runs }; }       // in a run no mark shows, and a swipe along any of them counts
  // A finger has let go. path: how it went, in px, and where it ended. Along a Swipe or Open mark, for about the arrow's length, it does what the mark says, whatever the device itself made of the drag.
  ended(id, as, enough, path) {
    const was = this.was; this.was = null; if (!was) return; if (enough) this.made(id, as, was.all); if (!path?.lifted || !['free', 'slide', 'turn'].includes(as)) return;
    const { bench, dev } = this, far = Math.hypot(path.dx, path.dy) || 1, along = q => (path.dx * q.f[0] + path.dy * q.f[1]) / far, [k, m] = (was.all || []).filter(([k, m]) => ['swipe', 'open'].includes(m.sign) && m.key && m.arrow && was.shown.has(k) && (id === m.id || id?.startsWith(`${m.id}.`)) && along(m.arrow) > .766 && along(m.arrow) * far > .85 * m.arrow.long).sort((a, b) => along(b[1].arrow) - along(a[1].arrow))[0] || []; if (!k) return;
    for (const to of dev.takes?.(id) || []) { const [x, y] = Array.isArray(to) ? bench.stage.spot(this.B.world(...to)) : [], q = Array.isArray(to) ? { l: x - 34, r: x + 34, t: y - 34, d: y + 34 } : bench.screen(to); if (!q || path.x < q.l || path.x > q.r || path.y < q.t || path.y > q.d) continue; const a = (q.l + q.r) / 2 - path.x + path.dx, b = (q.t + q.d) / 2 - path.y + path.dy; if ((a * m.arrow.f[0] + b * m.arrow.f[1]) / (Math.hypot(a, b) || 1) < .766) return; }       // dropped on something that lies another way
    this.finish(k, m, was.runs);
  }
  async finish(k, m, runs) {
    this.pending = true; try { await this.follow(k, m, runs); } finally { this.pending = false; this.bench.stage.draw(); }
  }
  async follow(k, m, runs) {
    const { bench, B, dev } = this; for (let n = 0; n < 240 && (n < 2 || bench.busy || going); n++) await new Promise(requestAnimationFrame);       // what the device does by itself comes first; with reduced motion that is over at once, but not before the next picture
    if (bench.runs !== runs || bench.busy || bench.dragging || this.was || B.apart || !dev.marks().some(q => mark(q) === k)) return; this.pending = false; const a = dev.describe(m.id)?.actions?.find(q => q.key === m.key || q.key === m.key.split('.')[0]); if (a?.run) await bench.run(a, false, m.id);
  }
  // Which side of its mark a word takes: the one where it covers no name and no other part, on the bare table sooner than on its own part, which may have its name on it, and near sooner than far. The last places to try are beside the part itself. Looking costs time, so it is done once for each place, and not while the table moves.
  // How wide a sign's word is on the screen, measured once.
  wide(sign) { const all = this.widths ||= {}; if (!all[sign]) { const e = this.box.appendChild(el('span', SIGNS[sign], { className: 'word' })); all[sign] = Math.ceil(e.getBoundingClientRect().width); e.remove(); } return all[sign] || 52; }
  side(key, m, places, wide, named, same) {
    const st = this.bench.stage, moves = st.moving || st.held, box = ([i, j]) => [i - wide / 2, j - 10, i + wide / 2, j + 10], last = this.last.get(key), at = `${key} ${places.map(q => q.map(Math.round))} ${Object.values(st.now).map(v => v.toFixed(2))}`; if (!places.length) return null; if (moves) { this.sides.clear(); return places[last] || places[0]; }
    let k = this.sides.get(at); if (k === undefined) { let best = Infinity; for (let i = 0; i < places.length; i++) { const q = box(places[i]), all = st.over(q), others = all && st.over(q, Infinity, id => same(id, m.id)), c = (named(q) ? 1e6 : 0) + others * 100 + (all - others) / 50 + Math.hypot(places[i][0] - places[0][0] + wide / 2, places[i][1] - places[0][1]) / 20 + i * .01; if (c < best) { best = c; k = i; } } this.sides.set(at, k); } this.last.set(key, k); return places[k];
  }
  // A name that a mark had to lie over goes to the nearest place that is clear of everything, as near to its own place as label() asks, or waits out of sight.
  aside(labs, rect, owns, covered, full, hits) {
    const { bench } = this, st = bench.stage; if (st.moving || st.held) return; full = [...full, ...covered.filter(q => !owns.some(z => hits(q, z)))]; const ids = new Map([...bench.labs].map(([k, e]) => [e, k])), box = p => [p.x, p.y, p.x + p.w, p.y + p.h];
    for (const e of bench.first(labs, e => ids.get(e))) { const q = rect(e); if (!owns.some(z => hits(q, z))) continue; const p = bench.nearest(e.home, p => !full.some(f => hits(box(p), f)), bench.reachOf(ids.get(e))); e.style.visibility = p ? '' : 'hidden'; if (p) { e.style.transform = `translate(${p.x}px,${p.y}px)`; full.push(box(p)); } }
  }
  draw() {
    const { bench, B, dev } = this, tour = B.tour, press = bench.pressed, stage = bench.stage, [w, h] = stage.size(), old = new Set(this.shown.keys()), guide = tour.on && !tour.behind && bench.guide, alone = B.alone.on; if (!dev.marks) return;
    this.all = B.apart ? [] : dev.marks().map(m => [mark(m), m]); if (this.open.size && !bench.busy && !bench.dragging && !going) { for (const k of this.open) if (!this.all.some(q => q[0] === k)) this.used.add(k); this.open.clear(); } let list = this.all; const running = m => m.sign === 'hold' && (this.held === m.id || press && (m.key ? m.key === press.key : m.id === press.id));
    if (bench.busy || bench.dragging || this.pending) list = []; else if (guide) list = list.filter(([, m]) => running(m) || m.id === guide.part && (!m.key || m.key === guide.key)); else if (!this.idle && !dev.leads && !alone) list = list.filter(([k, m]) => running(m) || !this.used.has(k));
    const o = bench.over.getBoundingClientRect(), rect = e => { const q = e.getBoundingClientRect(); return [q.left - o.left, q.top - o.top, q.right - o.left, q.bottom - o.top]; }, hits = (p, q) => p[0] < q[2] && p[2] > q[0] && p[1] < q[3] && p[3] > q[1], place = (p, z = 0) => stage.spot(B.world(p[0], p[1], z)), tilted = Math.abs(stage.now.spin) + Math.abs(stage.now.tilt) > .02, same = (p, q) => p === q || p?.startsWith(`${q}.`) || q?.startsWith(`${p}.`), full = !list.length ? [] : [...bench.over.querySelectorAll('.bubble:not([hidden]),.about:not([hidden]),.note,.bar button:not([hidden]),.ways button,.lab')].filter(e => e.style.visibility !== 'hidden').map(rect);       // not the opening line: it goes where the marks leave room
    for (const [u0, u1, v0, v1] of list.length && dev.read?.() || []) { const a = place([u0, v0]), b = place([u1, v1]); full.push([Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]); }
    if (!list.length) { this.sides.clear(); this.last.clear(); } let n = 0, covered = []; const owns = [], labs = alone || !dev.leads || !list.length ? [] : [...bench.labs.values()].filter(e => e.style.visibility !== 'hidden'), names = labs.map(e => rect(e).join()), pass = () => { for (const [key, m] of list) {
      if (n === 3) break; const s = bench.screen(m.id); if (!s) continue; const at = m.at || null, mid0 = [(s.l + s.r) / 2, (s.t + s.d) / 2], c = at || B.where(...mid0), top = tilted ? stage.above(B.world(...c)) : null, z = m.sign !== 'turn' && top?.point.z || 0, [x, y] = tilted || at ? place(c, z) : mid0, e = m.to ? place([c[0] + m.to[0], c[1] + m.to[1]], z) : [x, y + 1],       // seen at an angle, a dot stands at the height of what lies under it. A Turn starts at the side of a round part, so it stays at the middle's height
        far = Math.hypot(e[0] - x, e[1] - y) || 1, f = [(e[0] - x) / far, (e[1] - y) / far], a = [-f[1], f[0]], P = (i, j) => [f[0] * i + a[0] * j, f[1] * i + a[1] * j], on = running(m);
      const half = Math.abs(f[0]) > Math.abs(f[1]) ? (s.r - s.l) / 2 : (s.d - s.t) / 2, r = clamp(half + 8, 24, 46), fits = z => { const q = [x + f[0] * z, y + f[1] * z]; return q[0] > 8 && q[1] > 8 && q[0] < w - 8 && q[1] < h - 8; }, L = m.sign === 'open' ? (z => z > 110 && !fits(z) ? 110 : z)(Math.max(40, far)) : clamp(17 * stage.scale(), 32, 46), foot = ((z, q) => { while (tilted && m.sign === 'turn' && z > 9 && (q = P(-z, 0), !same(stage.hit(x + q[0] + o.left, y + q[1] + o.top)?.id, m.id))) z -= 4; return z; })(Math.min(r, Math.max(6, half - 4))), end = Math.max(r, 58 - foot), tip = m.sign === 'turn' ? P(end, 0) : P(L, 0), bend = m.sign === 'turn' ? P((end - foot) / 2, -r * .8) : P(L / 2, -L * .45), pts = { tap: [[-16, -16], [16, 16]], hold: [[-20, -20], [20, 20]], swipe: [P(0, 7), P(L, -7)], turn: [P(-foot, 4), P(end, 4), P((end - foot) / 2, -r * .45)], open: [[-6, -6], [6, 6], tip, P(L / 2, -L * .25)] }[m.sign];
      m.arrow = { f, long: L }; if (alone) continue;       // the way it goes is worked out, and nothing drawn
      if (tilted && !on) { const q = m.sign === 'turn' ? P(-foot, 0) : [0, 0], got = stage.hit(x + q[0] + o.left, y + q[1] + o.top)?.id; if (!same(got, m.id) && !same(got, top?.id)) continue; }       // turned so far that something else lies there: no mark
      const wide = this.known.has(m.sign) ? 0 : this.wide(m.sign), own = [x + Math.min(...pts.map(q => q[0])) - 4, y + Math.min(...pts.map(q => q[1])) - 4, x + Math.max(...pts.map(q => q[0])) + 4, y + Math.max(...pts.map(q => q[1])) + 4]; if (!on && full.some(q => hits(own, q)) || own[0] < 2 || own[1] < 2 || own[2] > w - 2 || own[3] > h - 2) continue;
      const mid = [(own[0] + own[2]) / 2, (own[1] + own[3]) / 2], word = !wide ? null : this.side(key, m, [0, 9, 18].flatMap(g => { const right = own[2] + 2 + g + wide / 2, left = own[0] - 2 - g - wide / 2, foot = own[3] + 12 + g, head = own[1] - 12 - g; return [[right, mid[1]], [left, mid[1]], ...[foot, head].flatMap(j => [mid[0], own[2], own[2] + 12, right, own[0], own[0] - 12, left].map(i => [i, j]))]; }).concat([[s.r + 5 + wide / 2, mid[1]], [s.l - 5 - wide / 2, mid[1]], [mid[0], s.d + 15], [mid[0], s.t - 15]].filter(([i, j]) => Math.hypot(i - mid[0], j - mid[1]) < 130 && !hits(own, [i - wide / 2, j - 10, i + wide / 2, j + 10]))).filter(([i, j]) => { const q = [i - wide / 2, j - 10, i + wide / 2, j + 10]; return q[0] > 2 && q[1] > 2 && q[2] < w - 2 && q[3] < h - 2 && !full.some(z => hits(q, z)); }), wide, q => q && covered.some(z => hits(q, z)), same); if (wide && !word && !on) continue;
      const keep = m.sign === 'swipe' ? [Math.min(own[0], x - 8), Math.min(own[1], y - 8), Math.max(own[2], x + 8), Math.max(own[3], y + 8)] : own; n++; full.push(keep); owns.push(keep);       // keep: what names stay clear of, the dot at the start of the arrow too
      if (word) full.push([word[0] - wide / 2, word[1] - 10, word[0] + wide / 2, word[1] + 10]); old.delete(key);
      const p = q => q.map(z => z.toFixed(1)).join(' '), head = (q, d) => { const g = Math.hypot(...d) || 1, i = d[0] / g * 9, j = d[1] / g * 9; return `M${p([q[0] - i - j * .7, q[1] - j + i * .7])}L${p(q)}L${p([q[0] - i + j * .7, q[1] - j - i * .7])}`; }, from = P(-foot, 0), dot = '<circle r="5" class="dot"/>';
      const art = { tap: `<circle r="14" class="ring1"/>${dot}`, hold: `<circle r="16" class="track"/><circle r="16" class="fill" pathLength="100" transform="rotate(-90)"/>${dot}`, swipe: `<path d="M${p(P(9, 0))}L${p(tip)}${head(tip, f)}"/>${dot}`,
        turn: `<path d="M${p(from)}Q${p(bend)} ${p(tip)}${head(tip, [tip[0] - bend[0], tip[1] - bend[1]])}${m.both ? head(from, [from[0] - bend[0], from[1] - bend[1]]) : ''}"/>`, open: `<path d="M0 0Q${p(bend)} ${p(tip)}${head(tip, [tip[0] - bend[0], tip[1] - bend[1]])}"/>${dot}` }[m.sign];
      let q = this.shown.get(key); if (!q) { q = el('div'); this.shown.set(key, q); this.box.append(q); } q.className = `mark ${m.sign}${on ? ' on' : ''}`; q.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; q.style.setProperty('--x', `${(f[0] * 20).toFixed(1)}px`); q.style.setProperty('--y', `${(f[1] * 20).toFixed(1)}px`);
      const all = `<svg><g class="halo">${art}</g><g>${art}</g></svg>${word ? `<span class="word">${SIGNS[m.sign]}</span>` : ''}`; if (q.art !== all) { q.art = all; q.innerHTML = all; } if (word) q.lastChild.style.transform = `translate(-50%,-50%) translate(${(word[0] - x).toFixed(1)}px,${(word[1] - y).toFixed(1)}px)`;
    } };
    pass(); if (!n && names.length) { for (let k = full.length; k--;) if (names.includes(full[k].join())) covered.push(...full.splice(k, 1)); pass(); this.aside(labs, rect, owns, covered, full, hits); }       // the one next step may lie over a name, if there is no other room for it: the name then moves beside the mark
    for (const k of old) { const q = this.shown.get(k); this.shown.delete(k); q.classList.add('gone'); setTimeout(() => q.remove(), calm ? 0 : 400); }
    const spots = this.drag && !alone ? (dev.takes?.(this.drag) || []).filter(Array.isArray).map(t => place(t)) : []; while (this.rings.length > spots.length) this.rings.pop().remove(); spots.forEach((q, k) => { const e = this.rings[k] ||= this.box.appendChild(el('div', null, { className: 'take' })); Object.assign(e.style, { left: `${q[0] - 34}px`, top: `${q[1] - 34}px` }); });
  }
}

// The green line round a part. What can be seen of the part is drawn alone as a white shape (its mask); two passes then find how far each pixel beside it lies from its edge, first along the rows and
// then down the columns, and the line is painted by that distance. So it is equally wide on any shape and at any zoom, one line goes round a part made of many pieces, and it moves with the part.
// Bands in px from the edge: a light one, the green line, a light one. twice: a second thin line outside, for the part the tour asks for. dashed: where a dragged part can go.
// A small hole in the part, such as a window, gets no line of its own; the ground inside a loop of tube does. A part that is hidden behind others is drawn as if they were not there.
// Nothing is drawn or kept in memory until something is marked, and then only the part's own patch of the screen is worked on.
const LAYER = 5, REACH = 9, CELL = 4;
class Outline {
  constructor(stage) {
    const flat = (fragmentShader, uniforms, more) => new THREE.ShaderMaterial({ uniforms: { map: { value: null }, ...uniforms }, fragmentShader, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }', depthTest: false, depthWrite: false, toneMapped: false, ...more }), n = v => ({ value: v }), far = REACH * 2, area = this.area = new THREE.Vector2(), plain = (color, more) => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, toneMapped: false, ...more });
    Object.assign(this, { stage, own: plain('#fff'), other: plain('#000', { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: 8 }), cut: new WeakMap(), cam: new THREE.Camera(), scene: new THREE.Scene(), drawn: [], hidden: new Map() });
    // Specks: what shows of a part through a hair-thin gap in another is no part of its shape. bulk says, cell by cell, whether enough of the part lies round about; with least below 0 it draws only the cells that are well filled, which tells whether more than a sliver is to be seen.
    this.bulk = flat(`uniform sampler2D map; uniform float least; uniform ivec2 size; void main(){ ivec2 p = (ivec2(gl_FragCoord.xy) - 1) * ${CELL}; float c = 0.; for (int i = 0; i < ${CELL * 3}; i++) for (int j = 0; j < ${CELL * 3}; j++) { ivec2 q = p + ivec2(i, j); if (q.x >= 0 && q.y >= 0 && q.x < size.x && q.y < size.y) c += texelFetch(map, q, 0).r; } if (least < 0. && c < -least) discard; gl_FragColor = vec4(c > least ? 1. : 0.); }`, { least: n(0), size: n(area) });
    // Along the rows: how far to the nearest pixel of the part, on which side, and how much of that pixel it fills, which makes the edge smooth.
    this.rows = flat(`uniform sampler2D map, bulk; uniform float reach; uniform ivec2 size; void main(){ ivec2 p = ivec2(gl_FragCoord.xy); float best = 1e3; vec3 o; for (int i = -${far}; i <= ${far}; i++) { if (abs(float(i)) > reach || p.x + i < 0 || p.x + i >= size.x) continue; float c = texelFetch(map, p + ivec2(i, 0), 0).r, d = abs(float(i)) - c; if (c > .3 && d < best && texelFetch(bulk, (p + ivec2(i, 0)) / ${CELL}, 0).r > .5) { best = d; o = vec3(abs(float(i)) / 32., i < 0 ? 0. : 1., c); } } if (best > 1e2) discard; gl_FragColor = vec4(o, 1.); }`, { bulk: n(null), reach: n(0), size: n(area) });
    // In cells of a few pixels: how far to the part going left, right, down and up. first makes the cells; each later pass looks twice as far as the one before.
    this.first = flat(`uniform sampler2D map, bulk; uniform ivec2 size; void main(){ ivec2 p = ivec2(gl_FragCoord.xy) * ${CELL}; float c = 0.; for (int i = 0; i < ${CELL}; i++) for (int j = 0; j < ${CELL}; j++) c = max(c, texelFetch(map, min(p + ivec2(i, j), size - 1), 0).r); gl_FragColor = vec4(c > .5 && texelFetch(bulk, ivec2(gl_FragCoord.xy), 0).r > .5 ? 0. : 1.); }`, { bulk: n(null), size: n(area) });
    this.grow = flat(`uniform sampler2D map; uniform float by; uniform ivec2 size; float at(vec2 d, int k){ vec2 q = gl_FragCoord.xy + d * by; if (q.x < 0. || q.y < 0. || q.x > float(size.x) || q.y > float(size.y)) return 1.; return texelFetch(map, ivec2(q), 0)[k] + by / 255.; } void main(){ gl_FragColor = min(texelFetch(map, ivec2(gl_FragCoord.xy), 0), vec4(at(vec2(-1., 0.), 0), at(vec2(1., 0.), 1), at(vec2(0., -1.), 2), at(vec2(0., 1.), 3))); }`, { by: n(1), size: n(new THREE.Vector2()) });
    this.paint = flat(`uniform sampler2D map, holes; uniform float reach, px, twice, dashed, small; uniform vec3 colour; uniform vec2 corner; uniform ivec2 size; void main(){ vec2 here = gl_FragCoord.xy - corner; ivec2 p = ivec2(here); float d = 1e3; vec2 n = vec2(0.);
      for (int i = -${far}; i <= ${far}; i++) { if (abs(float(i)) > reach || p.y + i < 0 || p.y + i >= size.y) continue; vec3 q = texelFetch(map, p + ivec2(0, i), 0).rgb; if (q.b < .04) continue; vec2 v = vec2(floor(q.r * 32. + .5) * (q.g < .5 ? -1. : 1.), float(i)); float e = length(v) + .5 - q.b; if (e < d) { d = e; n = v; } }
      float s = .6 / px; d /= px; float end = twice > .5 ? 8. : 5., all = smoothstep(-s, s, d) * (1. - smoothstep(end - s, end + s, d)), line = smoothstep(.8 - s, .8 + s, d) * (1. - smoothstep(3.8 - s, 3.8 + s, d)); if (twice > .5) line += smoothstep(5.4 - s, 5.4 + s, d) * (1. - smoothstep(7. - s, 7. + s, d)); if (all < .01) discard;
      vec2 away = length(n) > 0. ? normalize(n) * max(0., ${CELL * 2}. - length(n)) : vec2(0.); vec4 h = texelFetch(holes, clamp(ivec2(here - away), ivec2(0), size - 1) / ${CELL}, 0) * 255.; if (max(max(h.x, h.y), max(h.z, h.w)) < 254.5 && min(h.x + h.y, h.z + h.w) < small && h.x + h.y < .82 * float(size.x) / ${CELL}. && h.z + h.w < .82 * float(size.y) / ${CELL}.) discard;
      if (dashed > .5) line *= step(fract((abs(n.y) >= abs(n.x) ? gl_FragCoord.x : gl_FragCoord.y) / px / 11.), .62);
      float a = all * mix(.85, 1., line); gl_FragColor = vec4(mix(vec3(1.), colour, line) * a, a); }`, { holes: n(null), corner: n(new THREE.Vector2()), size: n(area), reach: n(0), px: n(1), twice: n(0), dashed: n(0), small: n(0), colour: n(new THREE.Color().setStyle(getComputedStyle(document.documentElement).getPropertyValue('--mark').trim(), THREE.LinearSRGBColorSpace)) }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    stage.canvas.addEventListener('webglcontextrestored', () => { this.hidden.clear(); this.mask = null; });       // what was asked of the lost graphics is never answered
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.rows); this.quad.frustumCulled = false; this.scene.add(this.quad);
  }
  size(w, h) {       // room for the largest patch so far
    if (this.mask && this.mask.width >= w && this.mask.height >= h) return; [w, h] = [Math.max(w, this.mask?.width || 0), Math.max(h, this.mask?.height || 0)].map(v => Math.ceil(v / 64) * 64); this.drop(); const make = (a, b, more) => { const q = new THREE.WebGLRenderTarget(a, b, { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, ...more }); q.scissorTest = true; return q; };
    this.mask = make(w, h, { depthBuffer: true, format: THREE.RedFormat, samples: 4 }); this.near = make(w, h); this.cells = [0, 1, 2].map(() => make(w / CELL, h / CELL));
  }
  drop() { if (this.mask) for (const q of [this.mask, this.near, ...this.cells]) q.dispose(); this.mask = null; }
  plain(m, own) {       // the flat paint for one piece; a piece cut open by See inside is cut here too
    const base = own ? this.own : this.other, planes = m.material.clippingPlanes; if (!planes?.length) return base; let q = this.cut.get(m); if (!q || q.planes !== planes || q.own !== own) { q?.paint.dispose(); const paint = base.clone(); paint.clippingPlanes = planes; q = { planes, own, paint }; this.cut.set(m, q); } return q.paint;
  }
  // list: [{ id, nodes, twice, dashed }], painted in that order over the finished picture
  show(list) {
    this.drawn = []; clearTimeout(this.idle); for (const [id, q] of this.hidden) if (!list.some(k => k.id === id)) { if (q.ask) this.stage.r.getContext().deleteQuery(q.ask); this.hidden.delete(id); } if (!list.length) { if (this.mask) this.idle = setTimeout(() => this.drop(), 20000); return; }
    const { r, scene, cam } = this.stage, gl = r.getContext(), [w, h] = this.stage.size(), px = r.getPixelRatio(), W = r.domElement.width, H = r.domElement.height, p = new THREE.Vector3(), was = [cam.layers.mask, r.autoClear, r.getClearAlpha(), r.getClearColor(new THREE.Color())], all = []; r.setClearColor(0, 0);
    const pass = (to, material, map, a, b, wipe = false) => { this.quad.material = material; material.uniforms.map.value = map; r.autoClear = wipe; if (to) to.scissor.set(0, 0, a, b); r.setRenderTarget(to); r.render(this.scene, this.cam); };
    scene.traverseVisible(m => { if (!m.isMesh || m.userData.ghost) return; m.geometry.boundingBox || m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox, q = { m, l: 1e9, t: 1e9, r: -1e9, d: -1e9 }; for (let i = 0; i < 8; i++) { p.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(m.matrixWorld); const [x, y] = this.stage.spot(p); q.l = Math.min(q.l, x); q.r = Math.max(q.r, x); q.t = Math.min(q.t, y); q.d = Math.max(q.d, y); } all.push(q); });
    for (const q of list) {
      const mine = new Set(); for (const o of q.nodes) o.traverse(m => mine.add(m)); let own = all.filter(k => mine.has(k.m)); if (!own.length) { for (const o of q.nodes) if (o.userData.ghost && o.parent) o.parent.traverse(m => mine.add(m)); own = all.filter(k => mine.has(k.m)); } if (!own.length) continue;       // an unseen stand-in, there to say how large a part is: the line goes round what it is fixed to
      const l = Math.max(0, Math.min(...own.map(k => k.l)) - REACH), t = Math.max(0, Math.min(...own.map(k => k.t)) - REACH), right = Math.min(w, Math.max(...own.map(k => k.r)) + REACH), d = Math.min(h, Math.max(...own.map(k => k.d)) + REACH); if (right <= l || d <= t) continue;
      const x = Math.floor(l * px), y = Math.max(0, H - Math.ceil(d * px)), a = Math.min(W, Math.ceil(right * px)) - x, b = Math.min(H, H - Math.floor(t * px)) - y, ca = Math.ceil(a / CELL), cb = Math.ceil(b / CELL); this.size(a, b); this.area.set(a, b);
      // Is more than a sliver of it to be seen? The graphics chip answers a frame or two later.
      const know = this.hidden.get(q.id) || { all: false, ask: null }; this.hidden.set(q.id, know); if (know.ask && gl.getQueryParameter(know.ask, gl.QUERY_RESULT_AVAILABLE)) { know.all = !gl.getQueryParameter(know.ask, gl.QUERY_RESULT); gl.deleteQuery(know.ask); know.ask = null; know.since = performance.now(); }
      const mask = whole => {       // the part in white and, unless it is drawn whole, whatever may lie before it in black
        const others = whole ? [] : all.filter(k => !mine.has(k.m) && !(k.m.material.transparent || k.m.material.transmission > 0) && k.l < right && k.r > l && k.t < d && k.d > t), kept = [...own, ...others].map(k => [k.m, k.m.material]); for (const [m] of kept) { m.layers.enable(LAYER); m.material = this.plain(m, mine.has(m)); }
        cam.layers.set(LAYER); r.autoClear = true; this.mask.scissor.set(0, 0, a, b); this.mask.viewport.set(-x, -y, W, H); r.setRenderTarget(this.mask); r.render(scene, cam); for (const [m, paint] of kept) { m.layers.disable(LAYER); m.material = paint; }
      }, ask = () => { if (know.ask) return; know.ask = gl.createQuery(); this.bulk.uniforms.least.value = -.45 * 9 * CELL * CELL; gl.beginQuery(gl.ANY_SAMPLES_PASSED, know.ask); pass(this.cells[0], this.bulk, this.mask.texture, ca, cb); gl.endQuery(gl.ANY_SAMPLES_PASSED); };
      if (!know.all || performance.now() - know.since > 300) { mask(false); ask(); } if (know.all) mask(true);
      const bulk = this.cells[2]; this.bulk.uniforms.least.value = 5 * px * Math.min(px, 1.5); pass(bulk, this.bulk, this.mask.texture, ca, cb); this.rows.uniforms.bulk.value = this.first.uniforms.bulk.value = bulk.texture; this.rows.uniforms.reach.value = Math.ceil((REACH - .5) * px); pass(this.near, this.rows, this.mask.texture, a, b, true);
      let [now, next] = this.cells; pass(now, this.first, this.mask.texture, ca, cb); this.grow.uniforms.size.value.set(ca, cb); for (let by = 1; by < Math.min(255, Math.max(ca, cb)); by *= 2) { this.grow.uniforms.by.value = by; pass(next, this.grow, now.texture, ca, cb); [now, next] = [next, now]; }
      const u = this.paint.uniforms; u.corner.value.set(x, y); for (const [k, v] of Object.entries({ holes: now.texture, reach: Math.ceil((REACH - .5) * px), px, twice: +!!q.twice, dashed: +!!q.dashed, small: .6 * Math.min(ca, cb) })) u[k].value = v;
      r.setRenderTarget(null); r.setScissor(x / px, y / px, a / px, b / px); r.setScissorTest(true); pass(null, this.paint, this.near.texture); r.setScissorTest(false); this.drawn.push({ id: q.id, l, t, r: right, d });
    }
    r.setRenderTarget(null); cam.layers.mask = was[0]; r.autoClear = was[1]; r.setClearColor(was[3], was[2]); if ([...this.hidden.values()].some(q => q.ask) && !this.poll) this.poll = setTimeout(() => { this.poll = 0; this.look(); }, 60);
  }
  look() {       // the picture is still, but an answer is due: draw once more only if a part has gone out of sight, or come back
    const gl = this.stage.r.getContext(); for (const q of this.hidden.values()) if (q.ask) { if (!gl.getQueryParameter(q.ask, gl.QUERY_RESULT_AVAILABLE)) { this.poll ||= setTimeout(() => { this.poll = 0; this.look(); }, 60); continue; } const was = q.all; q.all = !gl.getQueryParameter(q.ask, gl.QUERY_RESULT); gl.deleteQuery(q.ask); q.ask = null; q.since = performance.now(); if (q.all !== was) this.stage.draw(); }
  }
}

// See inside: the parts a device names are cut open through their middle, and stay so while the student goes on playing. The cut takes away what lies above the part's own middle; colours are the part's own.
class Cut {
  constructor(stage) { stage.r.localClippingEnabled = true; this.open = new Map(); }
  show(list) {
    const now = new Set(list); for (const [m, was] of this.open) if (!now.has(m)) { m.material.dispose(); m.material = was; m.onBeforeRender = () => {}; this.open.delete(m); }
    for (const m of now) { if (!this.open.has(m)) { this.open.set(m, m.material); const plane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0), c = m.material = m.material.clone(); c.clippingPlanes = [plane]; c.clipShadows = true; c.side = THREE.DoubleSide; m.onBeforeRender = () => { plane.constant = m.matrixWorld.elements[14]; }; } const was = this.open.get(m); m.material.color?.copy(was.color); m.material.opacity = was.opacity; }
  }
}

// "Try it without help", and the choice between it and the tour. Made only in the app. spec: the device's alone block, if it has one; a Run (alone.js) keeps the record. at: what it needs of openBench().
class Alone {
  constructor(B, spec, at) {
    Object.assign(this, { B, spec, at, on: false, run: null, part: null, list: [], given: false, toured: /\btoured\b/.test(window.name) }); const { ui, strip, tour } = at, W = ALONE, button = (text, onclick) => el('button', text, { type: 'button', onclick });       // part: the one "Stuck? Show me" has shown
    this.ways = ['ways', 'pair ways'].map(className => { const d = el('div', null, { className }); d.append(button(W.tour, () => this.guide()), ...spec ? [button(W.alone, () => this.begin())] : []); return d; }); ui.over.append(this.ways[0]); this.bold();       // over the bench until the device is touched, and in the strip
    this.task = el('p', spec?.task, { className: 'say', tabIndex: -1 }); this.hint = el('p', null, { className: 'why', hidden: true }); const live = el('div'), row = el('div', null, { className: 'pair' }); live.setAttribute('aria-live', 'polite'); live.append(this.hint); this.done = button(W.done, () => this.finish()); row.append(button(W.stuck, () => this.stuck()), this.done);
    this.box = el('div', null, { className: 'run', hidden: true }); this.box.append(this.task, live, row); strip.body.append(this.ways[1], this.box); if (spec) ui.start.hidden = true;       // the opening line names the first step
    const away = () => this.ways[0].remove(); B.stage.canvas.addEventListener('pointerdown', away); ui.over.addEventListener('click', e => { if (e.target.closest('.reach,#apart,#inside,.ways')) away(); }); strip.button.addEventListener('click', away); tour.ended = () => { this.toured = true; this.bold(); this.tell('tour'); };
  }
  tell(what) { parent.postMessage({ handsOn: what }, '*'); }       // to the app: 'tour' and 'alone' when one is finished, 'next' for the next device
  bold() { for (const d of this.ways) [...d.children].forEach((b, k) => b.classList.toggle('next', k === (this.toured && this.spec ? 1 : 0))); }       // the tour, until it has been finished once
  guide() { const { strip, tour } = this.at; this.turn = null; tour.q = undefined; strip.set(true); strip.button.focus({ preventScroll: true }); }
  set(on) { const { ui, strip } = this.at; this.on = ui.alone = on; for (const e of strip.body.children) e.hidden = (e === this.box) !== on; strip.host.classList.toggle('alone', on); strip.name.textContent = on ? ALONE.alone : strip.words.title; ui.dress(); }       // in a run the strip holds the task and its two buttons, and nothing else
  async begin() {
    const { ui, strip, tour, idle, still, fresh, changed } = this.at, me = this.turn = {}; if (!this.spec || !idle() && !await still(() => this.turn === me)) return;
    this.shut(); ui.callOff(); if (this.B.apart) ui.takeApart(false); if (this.B.inside) ui.lookInside(false); tour.leave(); tour.q = undefined; fresh(() => { this.set(true); this.again(); }); strip.set(true); this.task.focus({ preventScroll: true }); changed();
  }
  again() { if (this.on) { this.run = new Run(this.spec); this.hush(); } }       // Tidy up starts the run again
  // What the bench would say in a run. A refusal that is on the device's list goes on the record; what the device says of itself shows as it is; every other refusal shows without its reason; the rest is coaching.
  heard(text, refused) { return this.run.tried(text) ? ALONE.notYet : this.spec.shows(text) ? text : refused ? ALONE.notYet : ''; }
  // "Stuck? Show me": the next step's words and a line round its part, until that step is no longer the next one. What the student is still doing comes first, or a step that is all but done would be shown, and count as help.
  async stuck() {
    const { run, at, B: { bench, stage } } = this; if (!await at.settled(() => this.on && this.run === run, true)) return; const q = at.tour.find(); if (q) run.helped(q);
    this.asked = wordsOf(q); this.part = q?.part; this.hint.textContent = q ? q.do : ALONE.nothing; this.hint.hidden = false; if (q && bench.picked && bench.picked !== q.part) bench.pick(null); stage.draw();
  }
  hush() { this.asked = this.part = null; this.hint.textContent = ''; this.hint.hidden = true; }
  changed() { if (this.on && this.asked != null && wordsOf(this.at.tour.find()) !== this.asked) this.hush(); }
  // "I've finished": the record is closed once everything under way has ended, and before anything is put away, so that nothing the page does by itself is taken for the student's doing. Tidy up calls it off.
  finish() { return this.ending ||= this.close().finally(() => { this.ending = null; this.waits(false); }); }
  waits(on) { this.done.classList.toggle('waits', on); this.done.setAttribute('aria-busy', on); this.done.textContent = on ? ALONE.wait : ALONE.done; }
  async close() {
    const { run, at } = this; if (!this.on) return; this.waits(true); if (!await at.settled(() => this.on && this.run === run) || this.run !== run) return;       // asked once more: Tidy up can come between the answer and here
    Object.assign(this, run.end()); this.leave(); at.strip.set(false); if (this.given) this.tell('alone'); this.show();
  }
  leave() { if (!this.on) return; const { bench } = this.B; this.set(false); this.run = null; this.hush(); bench.pick(null); bench.calmDown(); }
  shut() { this.sheet?.remove(); this.sheet = null; }
  // The end list. Every line says in words what it is; a mistake, and a step done wrongly, say it themselves.
  show() {
    const W = ALONE, { list, given, spec } = this, d = this.sheet = el('dialog', null, { className: 'sheet' }), clean = list.every(q => q.kind === 'advice'), h = el('h2', !clean ? W.look : given ? W.none : W.early, { id: 'sheet-name', tabIndex: -1 }), x = el('button', '\u00D7', { type: 'button', className: 'x', onclick: () => d.close() }), lines = el('ul'), row = el('div', null, { className: 'row' });
    const line = (to, what, why, flag) => { const li = el('li'); li.append(el('b', what), ...flag ? [el('p', flag, { className: 'flag' })] : [], el('p', why)); to.append(li); return li; }; x.setAttribute('aria-label', WORDS.close); d.setAttribute('aria-labelledby', h.id);
    for (const [k, q] of list.entries()) {
      const li = line(lines, q.what, q.why, q.kind === 'help' ? W.helped : q.kind === 'advice' ? W.advice : q.kind === 'missed' && spec.steps.find(s => s.id === q.step).do === q.what ? W.missed : ''); if (q.step === null) continue;
      const b = el('button', W.show, { type: 'button', onclick: () => this.showMe(q.step) }); li.firstChild.id = `line-${k}`; b.setAttribute('aria-describedby', `line-${k}`); li.append(b);
    }
    d.append(h, x, ...!clean && !given ? [el('p', W.early)] : [], ...list.length ? [lines] : []); if (spec.after?.length) { const more = el('div', null, { className: 'after' }), all = el('ul'); for (const q of spec.after) line(all, q.do, q.why); more.append(...spec.afterHeading ? [el('h3', spec.afterHeading)] : [], all); d.append(more); }
    row.append(el('button', W.again, { type: 'button', onclick: () => this.begin() }), el('button', W.next, { type: 'button', onclick: () => this.tell('next') })); d.append(row, ...FORM ? [el('a', W.form, { href: FORM, target: '_blank', rel: 'noopener' })] : []);
    d.onkeydown = e => e.stopPropagation(); d.onclose = () => { if (this.sheet !== d) return; this.turn = null; this.shut(); this.at.strip.button.focus({ preventScroll: true }); }; document.body.append(d); d.showModal(); h.focus();       // its arrow keys move the list, not the table
  }
  // "Show me this step": the bench just before that step, and the tour on it.
  showMe(id) {
    const { strip, tour, fresh, changed } = this.at, q = this.spec.steps.find(s => s.id === id); this.turn = null; this.shut(); this.leave(); fresh(null, () => { tour.start(); q.before(); }); this.B.bench.used();
    Object.assign(tour, { past: [], behind: 0, q: tour.find() }); strip.set(true); strip.button.focus({ preventScroll: true }); changed();
  }
}

// The words that are the same on every device.
const WORDS = { start: 'Touch or drag anything on the table.', apart: 'Take apart', together: 'Put together', inside: 'See inside', tidy: 'Tidy up', zoomIn: 'Zoom in', zoomOut: 'Zoom out', whole: 'Whole table', zoom: 'Zoom', aboutLabel: 'About this page', links: 'For patients', close: 'Close', caution: 'Caution' };
const STRIP = { title: 'Tour and hints', step: 'Step {n} of {all}: {name}', back: 'Back', next: 'Next', hints: 'Hints', nextHelp: 'Do the step on the table, or press Next to see it done.', finished: 'That was the last step. Now try any part yourself.', again: 'Start the tour again' };
const HINTS = [['Touch a part to see its name and its job.'], ['Pinch or use the mouse wheel to zoom. Two fingers move the table.', 'Double tap to see the whole table.', 'On a keyboard, press Tab to reach a part and Enter to open it.']];
const ALONE = { tour: 'Guided tour', alone: 'Try it without help', done: "I've finished", wait: 'One moment', stuck: 'Stuck? Show me', notYet: "That can't be done yet.", helped: 'You asked for help with this.', missed: 'You missed this.', advice: 'Recommended', show: 'Show me this step', again: 'Try again', next: 'Next device',
  look: 'Look at these again', none: 'Nothing was missed.', early: 'You stopped before the end.', nothing: "Press I've finished when you think you are done.", form: 'Tell us what you think', kept: 'Your progress is kept only in this browser. Nothing is sent.' };
const ABOUT = [['This page teaches how the device works. It does not give advice for a patient.'], ['Nothing you do here is saved or sent.']];

export function openBench({ heading, alt, least, turns = true, comfort = 1, floor = -9, hints = [], about = [], links = [], start: opening = WORDS.start, phases, finished = STRIP.finished }) {
  const canvas = el('canvas', null, { id: 'c' }), frame = el('div', null, { className: 'bench' }), host = el('aside', null, { className: 'strip', id: 'strip' }); canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', alt); document.title = heading;
  document.head.append(el('style', LOOK, { id: 'bench-look' })); frame.append(canvas); document.body.append(el('h1', heading), frame, host);
  const stage = new Stage(canvas), table = new Table(stage, least, turns, comfort), rig = new THREE.Group(), cloth = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), new THREE.ShadowMaterial({ opacity: .2 })); cloth.position.z = floor; cloth.receiveShadow = true; cloth.userData.ghost = true; stage.scene.add(rig, cloth);
  let stood = '', dev = null, marks = null, cut = null, dragging = null, touched = false, turnNow = null, late = false, grip = null, breath = null; const goal = new Map(), gone = new Set();
  // Every part glides to where the state says it is; whatever is under the finger is there at once.
  const put = (o, u, v, z = 0, rx = 0, more = {}) => goal.set(o, { u, v, z, rx, ry: 0, s: 1, sx: 1, ...more });
  stage.before.push((dt, step) => {
    if (dev && laid !== `${stage.size()}`) sized();       // the strip can shut and open again between two pictures: the table was laid out while it was shut, and nobody is told of a size that came back
    let moving = false; const turn = table.turned ? Math.PI / 2 : 0; if (turnNow == null || calm) turnNow = turn; const dr = turn - turnNow; if (Math.abs(dr) > .001) { turnNow += dr * step; moving = true; } else turnNow = turn; rig.rotation.z = turnNow;
    goal.clear(); for (const o of gone) o.visible = true; gone.clear(); if ((B.apart && dev.pieces || dev.lay)(calm || dragging ? 1 : step) === true) moving = true; if (dev.inside) (cut ||= new Cut(stage)).show(B.inside ? dev.inside.cut() : []);       // hidden for one frame at a time, so a part comes back by itself
    for (const [o, g] of goal) {
      if (g.on) { const p = g.on.position, n = o.userData.now = { ...g, u: g.u + p.x, v: g.v + p.y, z: g.z + p.z }; o.position.set(n.u, n.v, n.z); o.rotation.set(n.rx, 0, 0); o.scale.setScalar(1); continue; }       // carried by another part, exactly
      let n = o.userData.now; const snap = !n || calm || dragging?.has(o); if (snap) n = o.userData.now = { ...g }; else for (const k of ['u', 'v', 'z', 'rx', 'ry', 's', 'sx']) { const d = g[k] - n[k]; if (Math.abs(d) < .003) n[k] = g[k]; else { n[k] += d * (k === 'rx' || k === 'sx' ? Math.min(1, step * 2.2) : step); moving = true; } }
      const far = Math.hypot(g.u - n.u, g.v - n.v), lift = snap ? (dragging?.has(o) && dragging.lift ? 6 : 0) : Math.min(24, Math.max(0, Math.abs(g.v - n.v) - 1) * .8 + (far > 30 && Math.abs(g.v - n.v) > 1 ? 6 : 0)); o.scale.set(n.sx * n.s, n.s, n.s); o.rotation.set(n.rx, n.ry, 0, 'YXZ');
      const h = n.ry > .01 && g.hinge || 0; o.position.set(n.u + h * (1 - Math.cos(n.ry)), n.v, n.z + lift + h * Math.sin(n.ry)); if (g.hide || n.s < .02) { o.visible = false; gone.add(o); }       // hinge: where along the part it folds flat
    } return moving;
  });
  const world = (u, v, z = 0) => rig.localToWorld(new THREE.Vector3(u, v, z)), across = (x, y) => { const c = Math.cos(turnNow), k = Math.sin(turnNow); return [x * c + y * k, -x * k + y * c]; };       // a movement on the screen, along and across the device
  // A loose thing is at home, or where the student put it (share), or in a free place near the one it would like.
  const home = (o, to) => { o.share = null; [o.u, o.v] = to; };
  const settle = (o, near, waiting = new Set()) => { const all = dev.loose(), me = all.find(q => q.it === o), taken = dev.ground?.() || []; if (late) return home(o, near || me.near); for (const q of all) if (q !== me && !waiting.has(q.it)) for (const f of [q.foot, q.words]) if (f) taken.push(lies([q.it.u, q.it.v], f)); home(o, table.free(near || me.near, me.foot, taken, me.words)); };
  // What stands on the table can still reach up under the row of buttons on a very small screen. Then the table starts that much lower. In the same way it ends a little higher when a part would be cut off by the foot of the screen; one that runs far off the screen is meant to. Looked at once for each size, and again after Tidy up, at rest and with the whole table in view.
  const lower = new Map(); let laid = '';       // laid: the size that the table was last laid out for; a picture can be drawn at a new size just before that
  const headroom = () => {
    const key = `${stage.size()}`, v = stage.now; if (laid !== key || lower.has(key) || lower.size > 60 || stage.moving || B.apart || bench.busy || dragging || v.zoom > 1.001 || Math.abs(v.spin) + Math.abs(v.tilt) > .01) return; const o = ui.over.getBoundingClientRect(), row = [...ui.over.querySelectorAll('.bar button:not([hidden])')].map(e => e.getBoundingClientRect()), foot = Math.max(...row.map(q => q.bottom)) - o.top; let deep = 0;
    for (const q of row) while (deep < 24 && stage.over([q.left - o.left, foot - deep - 1, q.right - o.left, foot - deep], 1)) deep++; const h = stage.size()[1], long = Math.max(0, ...dev.parts().map(([id]) => bench.screen(id)).filter(s => s && s.d > h - 3 && s.d < h + 24).map(s => Math.ceil(s.d - h + 6))); lower.set(key, [deep && deep + 4, long]); if (deep || long) { sized(); return true; }       // true: the table is to be drawn anew
  };
  function sized() {       // a part on its way finishes first
    ui.dress(); laid = `${stage.size()}`; stood = ''; marks?.sides.clear();
    // row: the ways to start have the foot of the bench to themselves while they show, so that they cover no part and no name. Once they have gone the table takes that ground at its next laying out, such as when the strip opens, and not under the student's finger
    const [down, up] = lower.get(laid) || [0, 0], ways = B.alone.ways?.[0]; stage.row = ways?.isConnected ? Math.max(0, ui.over.getBoundingClientRect().bottom - ways.getBoundingClientRect().top + 8 - ui.foot) : 0; stage.inset.top = ui.head + down; stage.inset.bottom = ui.foot + up + stage.row; const whole = stage.want.zoom === 1; table.fit(); bench.many = table.upright && table.more.wide < 40 ? 1 : 2; dev.spots();
    late = bench.busy || !!dragging; if (!late) { dev.moved?.(); const all = dev.loose?.() || [], waiting = new Set(); for (const q of all) if (q.it.share) [q.it.u, q.it.v] = table.back(q.it.share, q.foot); else if (q.home) home(q.it, q.home); else waiting.add(q.it); for (const o of [...waiting]) { settle(o, null, waiting); waiting.delete(o); } }
    whole ? stage.all() : stage.look({});
  }
  // The opening line lies where it covers no part, name, button or touch mark: at the foot, or on a phone where hint() says; else in the clear place nearest to that, on one line or on two. Found once, when the table is at rest.
  const invite = () => {
    const e = ui.start; if (e.hidden || !e.textContent || stage.moving || stage.held || laid !== `${stage.size()}`) return; const o = ui.over.getBoundingClientRect(), rect = n => { const q = n.getBoundingClientRect(); return [q.left - o.left, q.top - o.top, q.right - o.left, q.bottom - o.top]; }, [w, h] = stage.size(), full = [...ui.over.querySelectorAll('.bar button:not([hidden]),.ways button,.lab,.mark:not(.gone) g:not(.halo),.mark:not(.gone) .word')].map(rect), key = `${w} ${h} ${full.map(q => q.map(Math.round))}`; if (key === stood) return; stood = key;
    const hint = small.matches && dev.hint?.(), wish = hint ? h / 2 + stage.shift() - ((table.turned ? hint[0] : hint[1]) - stage.whole.y) * table.k : h - 16, set = (wide, x, y) => Object.assign(e.style, { maxWidth: wide, padding: wide && '0 8px', left: `${x}px`, top: `${y}px` }); let best = null;
    set('', w / 2, 0); const long = e.offsetWidth, two = []; if (e.offsetHeight < 30 && innerWidth < 1180) { let n = Math.ceil(long / 2); do set(`${n += 4}px`, w / 2, 0); while (e.offsetHeight > 50 && n < long); two.push(`${n}px`); }       // two lines, as narrow as they go
    for (const wide of ['', ...two]) {
      set(wide, w / 2, 0); const W = e.offsetWidth, H = e.offsetHeight, last = h - H - 5, all = []; for (const x of new Set([w / 2, ...Array.from({ length: Math.max(0, Math.floor((w - W - 12) / 12)) + 1 }, (_, i) => 6 + W / 2 + i * 12)])) for (let y = 4; y <= last; y += 4) all.push([Math.abs(y + H / 2 - wish) + Math.abs(x - w / 2) * .7, x, y]); all.push([-1, w / 2, clamp(wish - H / 2, 4, last)]); all.sort((p, q) => p[0] - q[0]);
      for (const [far, x, y] of all) { const q = [x - W / 2 - 1, y - 1, x + W / 2 + 1, y + H + 1]; if (full.some(z => q[0] < z[2] + 2 && q[2] > z[0] - 2 && q[1] < z[3] + 2 && q[3] > z[1] - 2)) continue; const c = stage.over(q, best ? best[0] : Infinity); if (!best || c < best[0]) best = [c, wide, x, y]; if (!c) break; } if (best && !best[0]) break;
    }
    const room = lower.get(laid), v = stage.now; if (room && !room[2] && !B.apart && !bench.busy && v.zoom < 1.001 && Math.abs(v.spin) + Math.abs(v.tilt) < .01 && (!best || best[0])) { lower.set(laid, [room[0] + 28, room[1], true]); return sized(); }       // no clear place at all: the table leaves a strip for it under the buttons
    best ? set(...best.slice(1)) : set('', w / 2, h - 27);
  };
  stage.sized = () => { if (dev) sized(); };
  const box = id => { const b = new THREE.Box3(), one = new THREE.Box3(); for (const o of dev.nodes(id)) o.traverseVisible(m => { if (m.isMesh) { m.geometry.boundingBox || m.geometry.computeBoundingBox(); b.union(one.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld)); } }); return b; };
  const quiet = () => { dev.stop?.(); bench.pick(null); bench.calmDown(); }, own = el('div');
  // Take apart waits for what is still moving, or a movement would go on behind the parts that lie there: until the finger is off, the step is over and everything the device plays has ended.
  const still = async sure => { const free = () => !bench.busy && !dragging && !grip?.held; for (let n = 0; ; ) { if (!sure()) return false; if (!free()) n = 0; else { if (!n++) quiet(); if (!going || n > 300) return true; } await new Promise(requestAnimationFrame); } };
  const idle = () => !bench.busy && !dragging && !grip?.held && !going;
  // The end of a run waits until all that the student began is over: the finger is off, the step is done, a button that was left on has stopped (or is let go after 15 s), and no picture has been drawn for a moment, because a device may move
  // something by itself. A pump that never stops drawing is not waited for beyond 4 s. A swipe that the bench is still finishing (marks.pending) is not over either. soon: for "Stuck? Show me", which must answer at once: a button left on, and that moment without a picture, are not waited for.
  let drew = 0; const settled = async (sure, soon) => { const began = performance.now(); for (let from = 0; ; ) { const t = performance.now(), free = !bench.busy && !dragging && !grip?.held && !marks?.pending, on = !soon && bench.pressed; if (!sure()) return false; if (free && on && t - began > 15000) bench.end(); if (!free || on) from = 0; else { from ||= t; if (!going && (soon || t - drew > 250) || t - from > 4000) return true; } await new Promise(requestAnimationFrame); } };
  // Everything back in its place. first: once all is let go, before the device is as at the start; then: just after, before the table is laid.
  let tidying = 0; const tidyWaits = n => { ui.tidy.classList.toggle('waits', !!n); ui.tidy.setAttribute('aria-busy', !!n); return tidying = n; };
  const fresh = (first, then) => { tidyWaits(0); quiet(); first?.(); dev.reset(); tour.fresh(); then?.(); marks?.reset(); touched = false; lower.clear(); sized(); stage.all(); stage.stir(); };
  const ui = furnish(stage, { ...WORDS, start: opening }, { still: idle, wait: still, about: [...[...ABOUT[0], ...about, ...APP ? [ALONE.kept] : ABOUT[1]].map(t => el('p', t)), own, ...links.length ? [el('h3', WORDS.links), el('ul', null, { className: 'links' })] : []],
    apart: on => { grip = null; tidyWaits(0); quiet(); if (on && B.inside) ui.lookInside(false); B.apart = on; if (on) strip.set(false); stage.stir(); changed(); },
    inside: on => { if (on && B.apart) ui.takeApart(false); B.inside = on; bench.refresh(); bench.clear(); stage.stir(); },
    tidy: async () => {       // pressed in the middle of a step, such as a breath, it waits for the end of it and shows that it does; pressed again, or once something else has put all back, it is called off
      if (tidying) return tidyWaits(0); if (bench.busy) { const me = tidyWaits(performance.now()); while (bench.busy && tidying === me) await new Promise(requestAnimationFrame); if (tidying !== me) return; } fresh(() => B.alone.again?.()); if (tour.on) tour.begin(); else tour.q = undefined; changed(); } });
  // For the tests of a page: one finger that comes down on a part, goes from place to place and lets go, by the events a real one sends, so that touch() and the marks have their say as well. The one copy of it: every page's alone.act uses this.
  //   id     the part it must come down on. If something else lies there, it says so and does nothing
  //   at()   where, in px on the canvas, asked for once the table is at rest: () => B.px([u, v]) for a place on the table
  //   way    the places it goes to, in px from there: [x, y], or [x, y, ms] to take that long over it; or what gives one, told where the finger came down. That may wait for something with the finger still down, and give nothing. way may also be a function that gives them all
  //   rest   how many ms it lies still first.   steps: in how many moves it goes to each place.   soon: do not wait for the picture to be still, for a page that draws all the time
  const px = ([u, v, z = 0]) => stage.spot(world(u, v, z)), picture = () => new Promise(requestAnimationFrame), finger = async (id, at, way = [], { rest = 0, steps = 8, soon = false } = {}) => {
    await settled(() => true, soon); redraw(); for (let n = 0; n < 3; n = stage.moving || laid !== `${stage.size()}` || !soon && stage.queued ? 0 : n + 1) await picture();       // the marks are worked out for what lies there now
    const r = canvas.getBoundingClientRect(), from = at(), hit = stage.hit(from[0] + r.left, from[1] + r.top)?.id, send = (type, [x, y]) => canvas.dispatchEvent(new PointerEvent(type, { pointerId: 1, pointerType: 'mouse', clientX: from[0] + r.left + x, clientY: from[1] + r.top + y })); if (hit !== id) throw new Error(`the finger would come down on ${hit}, not on ${id}`);
    let was = [0, 0]; const all = way.call ? way() : way; send('pointerdown', was); if (rest) await new Promise(q => setTimeout(q, rest));
    for (const go of all) {
      const to = go.call ? await go(from) : go; if (!to) continue; const part = k => send('pointermove', was.map((p, i) => p + (to[i] - p) * k));
      if (to[2]) for (let t0 = performance.now(), k = 0; k < 1;) { await new Promise(q => setTimeout(q, 16)); part(k = Math.min(1, (performance.now() - t0) / to[2])); } else for (let k = 1; k <= steps; k++) part(k / steps); was = to.slice(0, 2);
    } send('pointerup', was);
  };
  const bench = new Bench(stage, ui.over, { describe: id => dev.describe(id), box, parts: () => dev.parts(), words: WORDS }); bench.keep = id => B.apart ? [] : [...(dev.keep?.(id) || []), bench.guide?.part].filter(k => k && k !== id);
  const strip = new Strip(host, { words: { ...STRIP, finished }, hints: [...HINTS[0], ...hints, ...HINTS[1]], toggled: on => { if (on && B.apart) ui.takeApart(false); ui.start.hidden = true; on && !B.alone.on ? tour.open() : tour.leave(); } });
  const tour = new Tour(bench, strip, { phases, words: { ...STRIP, finished }, start: () => dev.begin?.(), next: () => dev.next() });
  const redraw = () => stage.stir(), changed = () => { if (late && !bench.busy && !dragging) sized(); ui.tidy.disabled = B.apart || !touched; if (touched) ui.start.hidden = true; tour.step(); B.alone.changed?.(); redraw(); }; bench.changed = changed; bench.used = () => { touched = true; }; for (const n of ['click', 'input', 'pointerdown']) bench.bubble.addEventListener(n, e => { if (e.target.closest('button:not(.x),input')) touched = true; }, true);
  const hold = (list, lift = false) => { dragging = new Set(list); dragging.lift = lift; bench.dragging = touched = true; ui.over.classList.add('busy'); }, letGo = () => { dragging = null; bench.dragging = false; bench.moved = true; ui.over.classList.remove('busy'); };
  // Move a loose thing: at is its { u, v }, foot the ground it covers, list the objects under the finger.
  const carry = (at, foot, list, drop) => { const { u, v } = at; hold(list, true); return { move: (x, y) => { const [du, dv] = across(x, y); [at.u, at.v] = table.clear([u + du, v + dv], foot); redraw(); }, drop: () => { letGo(); at.share = table.share([at.u, at.v]); drop?.(); redraw(); } }; };
  const attempt = async (why, run, aside) => { if (why) { bench.runs++; bench.note(why, null, true); aside?.(); bench.refresh(); changed(); } else await bench.run({ run }); };       // what will not go on is laid aside, not left on top
  // The outlines: on the part that is picked or under the finger, until it has come to rest; on the part the tour asks for; and on the parts a dragged one can go to.
  let line = null;       // grip: { id, nodes, held }, the part a finger has moved. held: the finger is still on it
  const outline = () => {
    if (grip && !grip.held && (bench.picked || !bench.busy && !going && !stage.moving)) grip = null; const list = [], g = tour.on && !B.apart && !tour.behind ? bench.guide?.part : B.alone.part, own = grip?.id || bench.picked; if (grip && dragging) grip.nodes = [...dragging];       // what moves with the finger can be more than the part it took hold of
    const add = (id, more) => { const nodes = id && !list.some(q => q.id === id) && (id === grip?.id && grip.nodes || dev.nodes(id))?.filter(Boolean); if (nodes?.length) list.push({ id, nodes, ...more }); };
    if (marks?.drag && !B.alone.on) for (const t of dev.takes?.(marks.drag) || []) if (!Array.isArray(t) && t !== g) add(t, { dashed: true }); if (own !== g) add(own); add(g, { twice: true }); if (list.length || line) (line ||= new Outline(stage)).show(list); B.outlined = line?.drawn || [];
  };
  touch(stage, { grab: hit => B.apart ? { look: true } : bench.busy ? {} : dev.grab?.(hit), turnable: () => B.apart, shakes: () => B.alone.on, begin: (as, id) => { grip = id ? { id, held: true } : null; if (marks) { marks.begun(); marks.drag = as === 'free' ? id : null; marks.held = as === 'hold' ? id : null; } bench.clear(); ui.start.hidden = touched = true; if (!B.apart && as !== 'dial' && as !== 'hold') bench.pick(null); }, finish: (as, id, enough, path) => { if (grip) grip.held = false; stage.draw(); if (marks) { marks.drag = marks.held = null; marks.ended(id, as, enough, path); } }, tap: hit => { if (hit) marks?.made(hit.id, 'tap'); bench.clear(); ui.start.hidden = ui.about.hidden = true; bench.pick(hit && (dev.tapped ? dev.tapped(hit) : hit.id) || null); } });
  stage.after.push(() => {
    drew = performance.now(); bench.label(dev.labels().map(q => ({ ...q, at: world(...q.at) }))); if (dev.breath) (breath ||= new Breath(bench, B, dev)).draw(); outline();       // before the touch marks, which lie over it
    marks?.draw(); headroom() || invite();
  });
  for (const { name, url } of links) { const li = el('li'); li.append(el('a', name, { href: url, target: '_blank', rel: 'noopener' })); ui.about.querySelector('.links').append(li); }
  if (location.hash === '#test') window.__bench = bench;       // for device-tools/bench_test.cjs
  const start = d => {
    dev = bench.dev = d; for (const { name, value, paint } of d.colours.slice(0, 2)) { const row = el('label', name + ' '), i = el('input', null, { type: 'color', value }), set = () => { for (const m of paint) m.color.set(i.value); redraw(); }; i.oninput = set; set(); row.append(i); colourSlider(i); own.append(row); }
    if (d.marks) { marks = bench.marks = new Marks(bench, B, d); strip.add(SIGN_HINTS); } ui.opens = !!d.inside; ui.dress();
    if (APP) { B.alone = new Alone(B, d.alone, { ui, strip, tour, idle, still, settled, fresh, changed }); if (location.hash === '#test') window.__alone = Object.assign(B.alone, { act: d.alone?.act }); }       // __alone: for device-tools/alone_test.cjs
    table.fit(); d.spots(); d.reset(); tour.fresh(); sized(); stage.all(); changed(); stage.ready();
  };
  const B = { app: APP, sound, quiet: muted, stage, table, rig, bench, tour, goal, apart: false, inside: false, alone: { on: false }, put, where: (x, y) => { const p = rig.worldToLocal(stage.on(x + canvas.getBoundingClientRect().left, y + canvas.getBoundingClientRect().top)); return [p.x, p.y]; }, world, across, px, finger, axis: k => [k * Math.cos(turnNow), k * Math.sin(turnNow), 0], redraw, changed, home, settle, hold, letGo, carry, attempt, start };
  bench.B = B; return B;
}

const LOOK = `
  :root{ --bg:#e9e5de; --ink:#2f2d2a; --line:#8d867b; --surface:#f6f3ee; --mark:#1d5c63; --caution:#ffd84a; --radius:999px }
  *{ box-sizing:border-box; min-width:0 } [hidden]{ display:none !important } html,body{ margin:0; height:100%; overflow:hidden; overscroll-behavior:none; background:var(--bg); color:var(--ink); font:16px/1.35 system-ui,sans-serif; -webkit-text-size-adjust:100% }
  h1{ position:absolute; width:1px; height:1px; margin:0; overflow:hidden; clip-path:inset(50%) } canvas#c{ position:absolute; inset:0; width:100%; height:100%; display:block } :root:not(.live) :is(canvas,.over,.strip), .live .poster{ visibility:hidden }
  body{ display:flex; flex-direction:column } .bench{ position:relative; flex:1; min-height:0; order:2; container-type:size } .over{ position:absolute; inset:0; overflow:hidden; pointer-events:none } .over :is(button,input,summary,.bubble,.about){ pointer-events:auto; touch-action:manipulation }
  body,canvas,.over{ user-select:none; -webkit-user-select:none; -webkit-touch-callout:none; -webkit-tap-highlight-color:transparent } canvas#c{ touch-action:none; cursor:grab }
  h2{ font-size:17px; line-height:1.2; margin:0 } p{ margin:0 } button{ font:inherit; min-height:44px; padding:0 14px; border:1px solid var(--line); border-radius:var(--radius); background:var(--surface); color:inherit; cursor:pointer }
  button[aria-pressed=true],button.next{ background:var(--ink); color:#fff; border-color:var(--ink) } button:disabled{ opacity:.45; cursor:default } button.waits{ background:var(--line); color:#fff } :is(button,input,summary,a):focus-visible{ outline:3px solid var(--ink); outline-offset:2px }
  .bar{ position:absolute; display:flex; gap:8px } .bar.top{ left:30px; right:30px; top:8px; justify-content:center } .bar.top button{ white-space:nowrap } .bar.top :is(#info,#zoom,#zin,#zout,#zall){ width:44px; flex:0 0 44px; padding:0; display:grid; place-items:center; font-size:20px }
  .slim .bar.top{ top:8px; flex-wrap:nowrap } .slim .bar.top button{ padding:0 12px } .slim .bar.top :is(#tidy,#info,#zoom,#zin,#zout,#zall){ width:44px; flex:0 0 44px; padding:0; display:grid; place-items:center; font-size:20px } .bar.bar button[hidden]{ display:none } #zoom[aria-expanded=true]{ background:var(--ink); color:#fff } .slim .about{ max-height:calc(100% - 96px) } .slim.opens .bar.top{ left:8px; right:8px; gap:5px } .slim.opens .bar.top button{ padding:0 9px; font-size:15px } @media (max-width:350px){ .slim .bar.top{ left:16px; right:16px; gap:5px } .slim .bar.top button{ padding:0 8px } .slim.opens .bar.top{ left:6px; right:6px; gap:4px } .slim.opens .bar.top button{ padding:0 3px; font-size:13px } }
  .bubble,.about,.sheet{ position:absolute; z-index:2; background:var(--surface); border:1px solid var(--line); border-radius:14px; box-shadow:0 6px 24px #0003; padding:12px 14px; display:grid; gap:8px; font-size:15px } .about{ z-index:5; inset:auto 30px 30px; max-width:430px; max-height:calc(100% - 114px); overflow:auto; margin:auto } .about label{ display:flex; gap:12px; align-items:center } :is(.about,.sheet) h3{ font-size:15px; font-weight:600; margin:4px 0 0 } .links{ list-style:none; margin:0; padding:0 } .links a,.sheet a{ display:flex; align-items:center; min-height:44px; color:var(--mark); text-underline-offset:3px }
  .bubble{ left:0; top:0; width:min(290px,calc(100cqw - 60px)); max-height:calc(100% - 80px); overflow:auto; transition:opacity .15s } :is(.bubble,.about,.sheet) h2{ padding-right:40px } .busy .bubble{ opacity:0; transition:none } .x{ position:absolute; right:4px; top:4px; width:44px; padding:0; border:0; background:none; font-size:24px } .row{ display:flex; flex-wrap:wrap; gap:8px; align-items:center } .bubble .row button{ padding:0 8px }
  .over .ways{ position:absolute; z-index:3; left:30px; right:30px; bottom:30px; display:flex; flex-wrap:wrap; justify-content:center; gap:8px } .over.slim .ways{ bottom:14px } .ways .next{ font-weight:700 } :is(.run .say,.sheet h2):focus{ outline:0 }
  .sheet{ position:fixed; inset:56px 30px 30px; margin:auto; width:auto; height:fit-content; max-width:430px; max-height:calc(100% - 86px); overflow:auto; overscroll-behavior:contain; color:inherit; align-content:start } .sheet::backdrop{ background:#22282c66 } .sheet ul{ list-style:none; margin:0; padding:0 } .sheet li + li{ border-top:1px solid var(--line) } .sheet li{ padding:10px 0; display:grid; gap:4px; justify-items:start } .sheet .flag{ font-weight:600; color:var(--mark) }
  .info{ font-weight:600 } .info:empty{ display:none } .lens{ width:100%; height:clamp(64px,13cqh,110px); border:1px solid var(--line); border-radius:8px; background:var(--bg) } input[type=range]{ flex:1; height:44px; margin:0; accent-color:var(--mark) } input[type=range]:focus-visible{ outline-offset:-4px }
  .hold{ border:2px solid var(--mark); font-weight:600; user-select:none; -webkit-user-select:none; touch-action:none !important } .hold.on{ background:#b9d6d8; color:var(--ink) }
  .notes{ position:absolute; z-index:4; display:grid; gap:8px; justify-items:center; align-content:start } .notes.many{ overflow:auto; overscroll-behavior:contain; pointer-events:auto; touch-action:pan-y } .note{ max-width:430px; border-radius:12px; padding:10px 14px; box-shadow:0 4px 16px #0003; font-size:15px } .plain{ background:var(--ink); color:#fff }
  .notes.more{ -webkit-mask-image:linear-gradient(#000 calc(100% - min(40px,30%)),#0003); mask-image:linear-gradient(#000 calc(100% - min(40px,30%)),#0003) } .cue{ position:absolute; z-index:4; translate:-50% 0; width:26px; height:26px; border-radius:50%; background:var(--ink); color:#fff; font-size:18px; line-height:26px; text-align:center }
  .unplaced{ visibility:hidden }
  .caution{ position:relative; background:var(--caution); color:#241f00; border:2px solid #241f00; display:flex; gap:10px; padding-right:46px } .sign{ font-size:24px; line-height:1; flex:0 0 auto }
  .breath svg{ fill:none; stroke:var(--mark); stroke-width:2.6; stroke-linecap:round; stroke-linejoin:round } .breath[hidden]{ display:none !important }
  .lab{ position:absolute; left:0; top:0; font-size:13px; font-weight:600; line-height:1.1; white-space:nowrap; padding:2px 6px; border-radius:6px; background:#f6f3eed9; display:flex; gap:5px; align-items:center } @container (max-width:500px){ .lab{ font-size:12px; padding:2px 4px } } .lab i{ width:11px; height:11px; border-radius:50%; border:1px solid var(--ink) }
  .over .reach button{ position:absolute; opacity:0; pointer-events:none; min-height:0; padding:0; font-size:0; border-radius:10px } .over .reach button:focus-visible{ opacity:1; background:none; border:0 }
  .start{ position:absolute; left:50%; top:calc(100% - 27px); translate:-50% 0; font-size:14px; font-weight:600; line-height:22px; color:#fff; background:var(--ink); padding:0 12px; border-radius:11px; width:max-content; max-width:calc(100% - 60px); text-align:center; text-wrap:balance }
  .marks{ position:absolute; inset:0; pointer-events:none } .mark{ position:absolute; left:0; top:0; transition:opacity .4s } .mark.gone{ opacity:0 } .mark svg{ position:absolute; width:1px; height:1px; overflow:visible; fill:none; stroke:var(--mark); stroke-width:3; stroke-linecap:round; stroke-linejoin:round } .mark .dot{ fill:var(--mark); stroke:none } .mark .halo{ stroke:#fffd; stroke-width:8 } .mark .halo .dot{ stroke:#fffd; stroke-width:6; fill:#fff }
  .mark .track{ stroke-width:6 } .mark g:not(.halo) .track{ stroke:#c9d9da } .mark .fill{ stroke-width:6; stroke-dasharray:100; stroke-dashoffset:75 } .mark .halo :is(.fill,.track){ stroke-width:10 } .mark.on .fill{ stroke-dashoffset:0 }
  .word{ position:absolute; font-size:13px; font-weight:600; line-height:18px; padding:0 6px; border-radius:9px; background:var(--mark); color:#fff; white-space:nowrap } .take{ position:absolute; box-sizing:border-box; width:68px; height:68px; border:3px dashed var(--mark); border-radius:50%; box-shadow:0 0 0 3px #fffb, inset 0 0 0 3px #fffb }
  @media (prefers-reduced-motion:no-preference){ .mark .ring1{ animation:spread 1.6s ease-out infinite } @keyframes spread{ from{ transform:scale(.4); opacity:1 } to{ transform:scale(1.2); opacity:0 } } .mark.swipe .dot{ animation:slip 1.6s ease-in-out infinite } @keyframes slip{ 60%,100%{ transform:translate(var(--x),var(--y)) } } .mark.on .fill{ transition:stroke-dashoffset 2s linear } }
  .strip{ order:1; background:#22282c; color:#f4f3f1; font:400 17px/1.35 'Barlow Semi Condensed',system-ui,sans-serif; display:flex; flex-direction:column; max-height:55% } .strip .edge{ min-height:48px; border:0; border-radius:0; background:none; color:inherit; font-weight:600; font-size:18px; display:flex; justify-content:space-between; align-items:center; padding:0 20px; text-align:left } .arrow::before{ content:'\\25BE' } .open .arrow::before{ content:'\\25B4' }
  .strip :is(button,summary):focus-visible{ outline:3px solid #f4f3f1; outline-offset:-5px } .inside{ overflow:auto; overscroll-behavior:contain; padding:0 20px 10px; display:grid; gap:8px; align-content:start } .at,.why{ color:#c3c8cb; font-size:16px } .say{ font-size:20px; line-height:1.2; font-weight:600; margin:2px 0 } .pair{ display:flex; gap:10px } .pair button{ flex:1; background:none; color:inherit; border-color:#c3c8cb; font-weight:600; border-radius:22px } .pair .waits{ background:#5f5a52 } .strip :is(.ways,.run .pair){ flex-wrap:wrap } .strip :is(.ways,.run .pair) button{ flex:1 1 auto } .strip .ways button{ font-weight:400 } .strip .ways .next{ font-weight:700; border-width:2px } .run{ display:grid; gap:8px } .pair .go{ background:#ffd84a; color:#22282c; border-color:#ffd84a } .help{ display:none } .foot{ display:grid; grid-template-columns:1fr auto; gap:0 14px; align-items:start } .foot details[open]{ grid-column:1/-1 }
  .strip summary{ cursor:pointer; min-width:44px; min-height:44px; display:flex; align-items:center; font-weight:600; text-decoration:underline; text-underline-offset:4px } .strip ul{ margin:0; padding:0 0 4px 18px; color:#c3c8cb } .strip li{ margin:0 0 6px }
  @media (max-width:767px) and (orientation:portrait), (max-width:767px) and (min-height:481px){       /* a phone: the panel is as low as it can be. The step stands in the title's own row, and the two ways to start are under Hints while the tour is on its way */
    .strip{ position:relative } @media (min-height:600px){ .strip.open:not(.going,.alone){ max-height:62% } } .strip.open:not(.alone) .edge span:first-child{ color:transparent } .strip.open:not(.alone) .at{ position:absolute; left:20px; right:52px; top:0; line-height:48px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; pointer-events:none } .strip.going:not(:has(details[open])) .ways{ display:none } }
  @media (min-width:768px), (orientation:landscape) and (max-height:480px){ body{ flex-direction:row } .bench{ order:1 } .strip{ order:2; width:46px; max-height:none } .strip.open{ width:268px } .strip:not(.open) .edge{ flex:1; writing-mode:vertical-rl; justify-content:flex-start; gap:14px; padding:24px 0; width:46px } .strip.open .edge{ min-height:56px } .strip:not(.open) .arrow::before{ content:'\\25C2'; writing-mode:horizontal-tb } .open .arrow::before{ content:'\\25B8' } .inside{ gap:12px } .help{ display:block; order:2 } .foot{ display:contents } .pair{ order:1 } .strip details{ order:3 } .bar.top{ top:30px } }
`;
