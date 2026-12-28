/* Boots and bindings as gear: which kinds there are, the numbers someone sets on them, and what that does to the ride. No drawing in here (boots.js draws them).
   Nothing chosen means the ride from before, number for number. How it works and what is a source and what a choice: docs/boots-and-bindings.md. */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), num = v => typeof v === 'number' && isFinite(v);
// `ride` is what the kind itself changes, `give` how far it lets the boot move before it lets go of it, `damp` how much chatter it swallows (1 is the standard).
export const BOOTS = {
  ski: { four: { name: 'Four buckles', note: 'Two shells that overlap. Holds the whole foot, so edges answer at once.' },
    three: { name: 'Three-piece', note: 'A ribbed tongue bends evenly. Easier on landings and presses.', ride: { landing: 1.02, butters: 1.03, hold: .98 }, damp: 1.05 },
    dial: { name: 'Dial and buckles', note: 'A cable and a dial close the foot evenly, buckles close the cuff.', ride: { hold: 1.01, quick: 1.01 } } },
  board: { lace: { name: 'Laces', note: 'Even all the way up, and soft at the ankle.' },
    dial: { name: 'Two dials', note: 'One dial for the foot, one for the ankle.', ride: { hold: 1.01, butters: .99 } },
    cleat: { name: 'Step-in boots', note: 'Metal cleats under the toes and at the heel. They need step-in bindings.', ride: { hold: 1.02, quick: 1.02, butters: .98 } } } };
export const BINDS = {
  ski: { pivot: { name: 'Turntable', note: 'The heel turns under your boot, so it takes a big knock before it lets go.' },
    step: { name: 'Classic step-in', note: 'A heel on a track. Simple, light to step into.', ride: { quick: 1.01, landing: .99 }, give: .95, damp: .97 },
    tour: { name: 'Hybrid touring', note: 'Skis down like the others and lets the heel up for the climb. Light, with less give.', ride: { spin: 1.02, pop: 1.01, hold: .985, landing: .98 }, give: .9, damp: .85 } },
  board: { strap: { name: 'Two straps', note: 'Ankle and toe straps with ratchets. You feel the board and can tweak it.' },
    rear: { name: 'Rear entry', note: 'The highback drops, your foot slides in, and it closes behind you.', ride: { butters: .985, hold: .99 }, damp: 1.04, quick: true },
    cleat: { name: 'Step-in', note: 'No straps. Heel down, toes down, and it clicks. It needs step-in boots.', ride: { hold: 1.02, quick: 1.02, butters: .98 }, damp: .93, quick: true } } };
export const KEYS = { ski: ['skiboot', 'skibind'], board: ['boardboot', 'boardbind'] }; // what they are called in an outfit
// What can be set: [least, most, standard]. Ski boots by the flex number on the cuff, snowboard gear from 1 to 10.
export const DIALS = { ski: { flex: [50, 140, 100], lean: [10, 18, 13] }, board: { flex: [1, 10, 5], bind: [1, 10, 5], lean: [0, 25, 10] } };
export function setOf(o, board) { const out = {}; for (const [k, [a, b, d]] of Object.entries(DIALS[board ? 'board' : 'ski'])) out[k] = num(o?.[k]) ? clamp(o[k], a, b) : d; return out; }

/* A step-in boot has no strap to hold it and a normal boot nothing to click with, so the two go together. `last` is the one just picked. */
export function pair(o, last) {
  const other = { boardboot: 'boardbind', boardbind: 'boardboot' }[last]; if (!other) return o; const std = { boardboot: 'lace', boardbind: 'strap' };
  if (o[last] === 'cleat') return { ...o, [other]: 'cleat' }; return (o[other] ?? std[other]) === 'cleat' ? { ...o, [other]: std[other] } : o;
}
export const kindsOf = (look, board) => { const k = board ? 'board' : 'ski', [a, b] = KEYS[k], boot = Object.hasOwn(BOOTS[k], look[a]) ? look[a] : board ? 'lace' : 'four', bind = Object.hasOwn(BINDS[k], look[b]) ? look[b] : board ? 'strap' : 'pivot';
  return bind === 'cleat' || boot === 'cleat' ? { boot: 'cleat', bind: 'cleat' } : { boot, bind }; };

/* What it does. `ride` has the same keys as feel() in shapes.js and multiplies with it. `mount` is what the ride hands to anything that sends a shock from the
   snow to the body: `stiff` the boot, `lean` its angle in radians, `hold` how firmly the binding ties the two together, `damp` how much it swallows. */
export function fitted(look, set, board) {
  const s = setOf(set, board), { boot, bind } = kindsOf(look, board), k = board ? 'board' : 'ski', B = BOOTS[k][boot], C = BINDS[k][bind], d = DIALS[k];
  const by = (v, [a, b, m]) => v < m ? (v - m) / (m - a) : (v - m) / (b - m), foot = by(s.flex, d.flex), base = board ? by(s.bind, d.bind) : foot, stiff = (foot + base) / 2, lean = by(s.lean, d.lean), odd = Math.abs(foot - base) / 2; // soft boots in stiff bindings work against each other
  const out = { hold: 1 + .07 * stiff + (board ? .02 * lean : 0) - .03 * odd, quick: 1 + .045 * stiff + .025 * lean, pop: 1 + .025 * stiff, landing: 1 - .045 * stiff - .02 * Math.abs(lean), butters: 1 - .08 * stiff - .025 * lean, rails: 1 - .035 * stiff, spin: 1 };
  for (const p of [B, C]) for (const [n, v] of Object.entries(p.ride || {})) out[n] *= v;
  const plain = Object.values(out).every(v => Math.abs(v - 1) < 1e-9) && !C.give && !C.damp && !B.damp, both = (B.damp || 1) * (C.damp || 1);
  return { boot, bind, set: s, plain, ride: plain ? null : Object.fromEntries(Object.entries(out).map(([n, v]) => [n, +v.toFixed(4)])), give: C.give || 1, quick: !!C.quick, soft: 1 - .16 * foot,
    mount: plain ? null : { stiff: +(1 + (foot < 0 ? .3 : .35) * foot).toFixed(3), lean: s.lean * Math.PI / 180, hold: +clamp(out.hold / (1 - .03 * odd), .85, 1.2).toFixed(3), damp: +clamp(both * (1 - .12 * stiff), .8, 1.25).toFixed(3) } };
}
export const both = (a, b) => !a ? b : !b ? a : Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map(k => [k, (a[k] ?? 1) * (b[k] ?? 1)]));

const part = (u, a, b) => clamp((u - a) / (b - a));
/* How far each boot has come from the snow into its binding while you step in, 0 to 1, always there before that binding shuts. */
export function stepping(p, quick = false) {
  const f = p.fix; if (!p.foot || f?.what !== 'bindings') return [0, 0]; const u = clamp(f.t / f.time), first = p.board && p.goofy ? 1 : 0, ease = k => k * k * (3 - 2 * k);
  return [0, 1].map(i => { const n = i === first ? 0 : 1; return ease(!p.board || quick ? part(u, .12 + n * .4, .36 + n * .4) : part(u, .06 + n * .38, .2 + n * .38)); });
}

/* ---------- open and shut ----------
   How far each binding is shut on its boot and how far each boot is done up, 0 to 1, for the rider's left and right. It all follows from where the ride is, so
   replays and friends' screens show the same thing without being told. */
export function closed(p, quick = false) {
  const bind = [1, 1], boot = p.loose ? [0, 0] : [1, 1], f = p.fix, u = f ? clamp(f.t / f.time) : 0;
  if (f?.what === 'boots') for (const i of [0, 1]) { const k = part(u, .12 + .38 * i, .5 + .38 * i); boot[i] = p.loose ? k : 1 - k; } // one boot, then the other
  if (p.foot && f?.what !== 'bindings') bind[0] = bind[1] = 0;
  else if (f?.what === 'bindings') {
    const first = p.board ? p.goofy ? 1 : 0 : 0; // the front foot goes in first and comes out last
    for (const i of [0, 1]) { const n = i === first ? 0 : 1; let k;
      if (!p.board || quick) k = p.foot ? part(u, .36 + n * .4, .44 + n * .4) : 1 - part(u, .2 + n * .35, .34 + n * .35); // the heel stamped home, or the lever pressed down
      else k = p.foot ? n ? part(u, .56, .8) : part(u, .2, .44) : 1 - (n ? part(u, .2, .44) : part(u, .56, .8));
      bind[i] = k; }
  }
  if (p.free?.w > .02 && p.board) bind[p.goofy ? 0 : 1] = 1 - clamp(p.free.w * 3); // skating along with the back foot out
  if (!p.board) for (const i of [0, 1]) if (p.lost >> i & 1) bind[i] = 0;
  return { bind, boot };
}
