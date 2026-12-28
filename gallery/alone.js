// "Try it without help": what a student did in one run, and the list they see at the end. Nothing here draws or touches the page, so node can test it: device-tools/alone_test.cjs --logic.
// learning.js draws the run and tells a Run what happens. spec is the device's own alone block:
//   task       'Give 14 units with the insulin pen.'
//   steps      [{ id, tour, do, why, missed(), before(), advice }], only those that count. tour: the tour step's id, without the running count it may end in, or a list of them, such as ['dial2', 'press2'], for a step the tour takes in several.
//              before() puts the bench just before the step, or before the first of them
//              missed(): true when it was left out, or { what, why } when it was done wrongly: 'You gave 28 units.', 'The task was 14 units.' The list then says that in place of do and why
//              advice: true for something that is recommended, and no mistake when it is left out. Its line is of the kind 'advice' in place of 'missed', and comes after all the others
//   slips      { [a caution's key]: the id of its step }
//   tries      { [the words of a refusal]: { step, what } }. what: 'You tried to press it before shaking it.'
//   shows      text => is this plain note the device's own reading, such as "Count slowly: 4"?
//   given      () => has the dose been given, or the reading taken?
//   after      [{ do, why }], optional: always shown at the end. Without slips, tries or shows, or with the id of a step that is not there, a run does not begin, and the error says why
//   act        { [key]: () => Promise }, what a finger does, refusals included; for the tests
export const FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSfwTTnlY-QcCysyOe1boxtzYTvvdWKZICApZsBJjem9L5b7Dw/viewform';       // the address of the feedback form: put your own here if you run a copy. While it is empty, "Tell us what you think" is left out

export class Run {
  constructor(spec) {
    this.spec = spec; this.log = new Map(); for (const part of ['slips', 'tries', 'shows']) if (!spec[part]) throw new Error(`alone.${part} is missing. alone.js says what goes in it`);
    for (const part of ['slips', 'tries']) for (const [name, q] of Object.entries(spec[part])) { const step = part === 'slips' ? q : q.step; if (!spec.steps.some(k => k.id === step)) throw new Error(`alone.${part}, "${name}": there is no step "${step}"`); }
  }
  add(kind, about, line) { const key = `${kind} ${about}`; if (!this.log.has(key)) this.log.set(key, { kind, ...line }); }       // one line of each kind about one thing: the first
  // A caution, one line for each key and its words, so that every different mistake is told. true: it counts, so the bench keeps it for the end. false: it is about the device itself, and shows as usual
  slip(key, what, why) { const step = this.spec.slips[key]; if (step) this.add('slip', `${key} ${what}`, { step, what, why }); return !!step; }
  // A refusal, one line for each what. true: it is about a step that counts
  tried(text) {
    const { steps, tries } = this.spec, q = Object.entries(tries).find(([words]) => words.trim() === text.trim())?.[1];
    if (q) this.add('tried', q.what, { step: q.step, what: q.what, why: steps.find(k => k.id === q.step).why }); return !!q;
  }
  // id is the tour step's own: takeOut1190 belongs to the step whose tour is takeOut, and takeOutShake1190 does not. step is null when it is about none of the steps that count
  helped({ id, do: what, why }) {
    const step = this.spec.steps.find(q => [q.tour].flat().some(k => id.startsWith(k) && !/[a-z]/i.test(id.charAt(k.length))))?.id ?? null; this.add('help', step ?? what, { step, what, why });
  }
  // The device is asked how it stands only here, once the student has finished. A mistake stays on the list whether or not it was fixed, and reads the same.
  // One mistake, one line: a step that is missed takes the place of its refusals, and is itself left off when a slip of the same step is on the list.
  end() {
    const missed = this.spec.steps.map(q => [q, q.missed()]).filter(q => q[1]), left = new Set(missed.map(([q]) => q.id));
    const did = [...this.log.values()].filter(q => q.kind !== 'tried' || !left.has(q.step)), told = new Set(did.filter(q => q.kind === 'slip').map(q => q.step));
    const rest = missed.filter(([q]) => !told.has(q.id)).map(([q, { what = q.do, why = q.why }]) => ({ kind: q.advice ? 'advice' : 'missed', step: q.id, what, why }));
    return { given: this.spec.given(), list: [...did, ...rest.filter(q => q.kind === 'missed'), ...rest.filter(q => q.kind === 'advice')] };
  }
}
