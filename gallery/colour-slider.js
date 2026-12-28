// One slider to recolour a part. Its left end is the part's own colour, then it runs once
// through the colours inhalers come in. A page keeps its <input type="color"> and what that does; this puts the slider in its place:
//   i.value = '#8d897b'; i.oninput = () => paint(i.value); colourSlider(i);
const RUN = [['maroon', 0x7c1f35], ['red', 0xd0342c], ['orange', 0xee8130], ['yellow', 0xf2cf3b], ['green', 0x4fa64f], ['teal', 0x2f9e9b], ['blue', 0x3f7fc4], ['purple', 0x7b51a8], ['pink', 0xdc7fae]];
const OWN = 10, hex = n => '#' + n.toString(16).padStart(6, '0'), place = v => (v - OWN) / (100 - OWN) * (RUN.length - 1);       // the first tenth is the part's own colour
export const colourAt = (v, own) => {
  if (v < OWN) return own;
  const at = Math.min(place(v), RUN.length - 1.001), k = Math.floor(at), t = at - k, a = RUN[k][1], b = RUN[k + 1][1];
  return hex([16, 8, 0].reduce((n, s) => n | Math.round((a >> s & 255) * (1 - t) + (b >> s & 255) * t) << s, 0));
};
const THUMB = 26, STYLE = `input.recolour[type=range]{ -webkit-appearance:none; appearance:none; flex:1 1 130px; width:130px; min-width:0; height:44px; margin:0; padding:0; background:none; cursor:pointer }
  .recolour::-webkit-slider-runnable-track{ height:16px; border-radius:8px; background:var(--run) } .recolour::-moz-range-track{ height:16px; border-radius:8px; background:var(--run) }
  .recolour::-webkit-slider-thumb{ -webkit-appearance:none; width:${THUMB}px; height:${THUMB}px; margin-top:-5px; border:3px solid #fff; border-radius:50%; background:var(--now); box-shadow:0 0 0 1.5px #2f2d2a }
  .recolour::-moz-range-thumb{ box-sizing:border-box; width:${THUMB}px; height:${THUMB}px; border:3px solid #fff; border-radius:50%; background:var(--now); box-shadow:0 0 0 1.5px #2f2d2a }`;
export function colourSlider(input) {
  if (!document.getElementById('recolour')) document.head.append(Object.assign(document.createElement('style'), { id: 'recolour', textContent: STYLE }));
  const own = input.value, s = Object.assign(document.createElement('input'), { type: 'range', min: 0, max: 100, step: 1, className: 'recolour' });
  const x = v => `calc(${THUMB / 2}px + (100% - ${THUMB}px) * ${v / 100})`, say = () => { s.style.setProperty('--now', input.value); s.setAttribute('aria-valuetext', s.value < OWN ? 'its own colour' : RUN[Math.round(place(+s.value))][0]); };
  s.style.setProperty('--run', `linear-gradient(90deg, ${own} ${x(OWN)}, ${RUN.map(([, c], k) => `${hex(c)} ${x(OWN + k * (100 - OWN) / (RUN.length - 1))}`).join(', ')})`);       // under the thumb's middle is the colour it gives
  s.value = 0; s.oninput = () => { input.value = colourAt(+s.value, own); say(); input.dispatchEvent(new Event('input')); }; say(); input.replaceWith(s); return s;
}
