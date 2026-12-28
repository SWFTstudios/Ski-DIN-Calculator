/* Things to pick up. No graphics and no sound in here, so tests can use it.
   Pom-poms hang in strings along the made-up worlds: along the runs, through the air behind the big jumps and over the long rails. They pay points.
   Hidden things are on every map: lost mittens stuck on a twig beside the trail, and one trunk with a piece of gear you can't buy.
   What you find is kept in wallet.js, next to what you buy: `gear:<id>` for a piece in lodge.js, `found:<where>` for a mitten already picked up. */
import { roll, touching } from './roam.js';
import { own, owns, mine, earn } from './wallet.js';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), hash = t => { let h = 7; for (const c of String(t)) h = Math.imul(h, 31) + c.charCodeAt(0) | 0; return h; };

/* The trunk on each map, and what is in it. A mountain with free roam has its trunk there. Ids are pieces in lodge.js. */
export const TRUNKS = { mallroam: 'lostprop', toyroam: 'teddybear', levroam: 'marrow', cinroam: 'magma', tiltroam: 'multiball', moonroam: 'moonsuit', sugroam: 'floss',
  copproam: 'patina', mammroam: 'woolly', brecroam: 'bluebird', keysroam: 'lamplight', pctyroam: 'silver', bigbroam: 'bearpaw', bttrroam: 'butter', tremroam: 'flannel', rukaroam: 'northern',
  laps: 'firstlap', foundry: 'ironworks', needle: 'needle', knuckle: 'afterglow' };
/* And one golden trunk on every mountain with free roam, further from the trails. What is in it is rarer still: `rare` in lodge.js. */
export const RARE = { levroam: 'goldglove', moonroam: 'spaceman', mallroam: 'mirrorball', toyroam: 'robot', tiltroam: 'eightbit', cinroam: 'molten', sugroam: 'sugarglass',
  copproam: 'pennies', mammroam: 'horns', brecroam: 'snowman', keysroam: 'jack', pctyroam: 'miner', bigbroam: 'conehead', bttrroam: 'goldwings', tremroam: 'maple', rukaroam: 'northlight' };
/* The mono board: a second golden trunk on one mountain. It isn't something you wear, so it isn't one of the pieces in lodge.js. */
export const LONE = { root: 'brecroam', id: 'gear:mono', name: 'Mono board' };
// On these two mountains the same piece also hides on one of their trails, where it was before they had free roam.
const FIRST = { trem: 'flannel', ruka: 'northern' };
/* Two lost mittens make a pair, and this is the order the pairs come in. After the last one the lodge says thanks with a few dollars. */
export const PAIRS = ['oddpair', 'grandma', 'traffic', 'mint', 'cosmic', 'goldmitt'], THANKS = 5;
/* Anything else hidden on a map, such as something a side mission sends you to look for:
   {id, run, kind: 'mitten' or 'gear', name, s, x, when: () => boolean}. `when` keeps it off the hill until it is wanted. */
export const EXTRA = [];
const ears = new Set(); export const onFind = f => { ears.add(f); return () => ears.delete(f); }; // called with {id, kind, name, item} each time something is found

/* ---------- pom-poms ---------- */
export const EACH = 25, STRING = 150, GROW = 45; // points for one, more for a whole string, and seconds until it is back
const HUES = ['#ff4f8b', '#ffc21a', '#35d0ff', '#7de04a', '#b06bff', '#ff8a2b'];
const strung = new WeakMap();
export function pomsOf(course) {
  if (!course.made || !course.trails || course.decor.wild) return null; if (strung.has(course)) return strung.get(course);
  const list = [], strings = [], giants = course.hits.filter(h => h.giant), rails = course.rails.filter(f => f.giant);
  const hang = pts => { if (pts.length < 4) return; const g = strings.length, hue = HUES[g % HUES.length]; strings.push(pts.length); for (const [s, x, y] of pts) list.push({ s, x, y, g, hue, i: list.length }); };
  const past = (f, s, x) => [(s - f.s) * f.c + (x - f.x) * f.n, (x - f.x) * f.c - (s - f.s) * f.n];
  const open = (s, x) => !course.block(s, x) && course.lump(s, x) < .05 && !course.pads.some(o => touching(o, s, x, 7)) && !rails.some(f => { const [u, v] = past(f, s, x); return u > -30 && u < f.end + 25 && Math.abs(v - (f.side?.(clamp(u, 0, f.end)) || 0)) < 4; }) && !giants.some(h => { const [u, v] = past(h, s, x); return u > -20 && u < h.end + 70 && Math.abs(v) < h.width / 2 + 4; });
  // Along the runs: a string of nine in a lazy S, every hundred metres or so.
  for (const t of course.trails) {
    if (t.kind === 'pipe') continue; const long = [0]; for (let i = 1; i < t.p.length; i++) long.push(long[i - 1] + Math.hypot(t.p[i][0] - t.p[i - 1][0], t.p[i][1] - t.p[i - 1][1]));
    const at = (d, off) => { let i = 1; while (i < long.length - 1 && long[i] < d) i++; const k = clamp((d - long[i - 1]) / (long[i] - long[i - 1] || 1), 0, 1), a = t.p[i - 1], b = t.p[i], w = t.dir[i - 1]; return [a[0] + (b[0] - a[0]) * k - Math.sin(w) * off, a[1] + (b[1] - a[1]) * k + Math.cos(w) * off]; };
    for (let d = t.title ? 70 : 24, n = 0; d < long.at(-1) - 45; d += 95 + 45 * roll(t.n, n, 902), n++) { const i = Math.min(t.p.length - 1, Math.round(d / 14)), room = Math.min(t.l[i], t.r[i]) * .5, mid = (roll(t.n, n, 903) - .5) * room, sway = Math.min(3.2, room * .5) * (roll(t.n, n, 904) < .5 ? -1 : 1);
      const pts = Array.from({ length: 9 }, (_, j) => at(d + j * 3.4, mid + sway * Math.sin(j * .8))); if (pts.every(p => open(...p))) hang(pts.map(([s, x]) => [s, x, course.height(s, x) + 1])); }
  }
  // Behind the big jumps, on the way somebody doing about 80 km/h flies (the same sum that hangs the rings in roam.js).
  const G = 9.81 * course.float, v = 22.5;
  for (const h of giants) { const s = h.s + h.lip * h.c, x = h.x + h.lip * h.n, y = course.ground(s, x) + h.h, up = Math.tan(h.angle * Math.PI / 180) - (course.ground(s - 3 * h.c, x - 3 * h.n) - course.ground(s, x)) / 3, k = 1 / Math.hypot(1, up), pts = [];
    for (let i = 0; i < 9; i++) { const t = .3 + i * .19, a = v * k * t, S = s + a * h.c, X = x + a * h.n, Y = y + v * k * up * t - G * t * t / 2 + .9; if (Y > course.height(S, X) + 1.2) pts.push([S, X, Y]); } hang(pts); }
  // Over the long rails, where your chest passes.
  for (const f of rails) { const pts = []; for (let u = f.on + 6; u < f.off - 5 && pts.length < 14; u += 4.5) { const b = f.side?.(u) || 0; pts.push([f.s + f.c * u - f.n * b, f.x + f.n * u + f.c * b, course.railY(f, f.s + u) + 1]); } hang(pts); }
  const bins = new Map(); for (const o of list) { const k = Math.floor(o.s / 40); if (!bins.has(k)) bins.set(k, []); bins.get(k).push(o); }
  const all = { list, strings, near: (s, x, far) => { const out = []; for (let k = Math.floor((s - far) / 40); k <= (s + far) / 40; k++) for (const o of bins.get(k) || []) if (Math.hypot(o.s - s, o.x - x) < far) out.push(o); return out; } };
  strung.set(course, all); return all;
}

/* ---------- hidden things ---------- */
const prefix = run => /^(trem|ruka)/.exec(run)?.[1];
const steep = (c, s, x) => Math.hypot(c.height(s + 1.5, x) - c.height(s - 1.5, x), c.height(s, x + 1.5) - c.height(s, x - 1.5)) / 3;
export function hiddenOf(course, run) {
  const root = String(run).split('~')[0], out = []; if (root.startsWith('own') || root === 'academy' || root === 'jumprun' || root === 'jibrun') return out;
  const add = (id, kind, item, at) => { if (at) out.push({ id, kind, item, s: at[0], x: at[1], y: course.height(...at) }); };
  if (course.open) {
    // Back in the trees beside a trail. In a made-up world the ground falls away beside the runs, so there it is on the edge of one, or down a shortcut.
    const at = (n, deep, far) => { const seed = hash(root) % 9973 + n * 37, ways = course.made && deep && course.trails.some(t => !t.title) ? course.trails.filter(t => !t.title) : course.trails.filter(t => t.title && t.kind !== 'pipe');
      for (let j = 0; j < (far ? 900 : 160); j++) { const t = ways[Math.floor(roll(seed, j, 910) * ways.length)], i = 2 + Math.floor(roll(seed, j, 911) * Math.max(1, t.p.length - 5)); if (!t.p[i + 1]) continue;
        const k = roll(seed, j, 912) < .5 ? 1 : -1, half = k > 0 ? t.l[i] : t.r[i], off = k * (half + (course.made ? -1.2 : (far ? 24 : deep ? 11 : 4.5) + (far ? 14 : 7) * roll(seed, j, 913))), s = t.p[i][0] - Math.sin(t.dir[i]) * off, x = t.p[i][1] + Math.cos(t.dir[i]) * off, e = course.near(s, x)?.edge ?? 99;
        if (s < course.span[0] + 20 || s > course.span[1] - 20 || course.room(s, x) !== x || (course.made ? e > 0 : e < (far ? 18 : deep ? 8 : 3)) || course.block(s, x) || course.lump(s, x) > .05 || steep(course, s, x) > .7 || out.some(o => Math.hypot(o.s - s, o.x - x) < 150) || course.pads.some(o => touching(o, s, x, 5)) || course.rails.some(f => Math.hypot(f.s - s, f.x - x) < 14)) continue;
        return [s, x]; } return null; };
    if (TRUNKS[root]) add('gear:' + TRUNKS[root], 'gear', TRUNKS[root], at(0, true)); for (let n = 1; n < 7; n++) add('found:' + root + n, 'mitten', '', at(n, false));
    if (RARE[root]) { add('gear:' + RARE[root], 'gear', RARE[root], at(7, true, true)); if (out.at(-1).item === RARE[root]) out.at(-1).rare = true; }
    if (LONE.root === root) { const n = out.length; add(LONE.id, 'gear', '', at(8, true, true)); if (out.length > n) Object.assign(out.at(-1), { rare: true, name: LONE.name }); }
  } else {
    // One for each trail you ride down, just past the edge of the piste. It belongs to the trail, so you find it once whichever way you came.
    const legs = course.legs?.length ? course.legs : [{ id: root, at: 0, s: 0 }], finish = course.finish;
    const at = (id, n, from, to, by) => { const seed = hash(id) % 9973 + n * 51; for (let j = 0; j < 140; j++) { const s = by + 60 + 1000 * roll(seed, j, 920); if (s < from || s > to) continue; const k = roll(seed, j, 921) < .5 ? 1 : -1, hall = course.decor.indoor;
      const x = k * (course.half(s) + (hall ? -1.4 : course.city || course.street ? -2 : 1 + .8 * roll(seed, j, 922))); // the trees begin about four metres out
      if (Math.abs(course.room(s, x) - x) > .01 || course.decor.nets?.some(([a, b, side]) => side === k && s > a - 5 && s < b + 5) || course.trees?.some(t => Math.hypot(t.s - s, t.x - x) < 3) || course.block?.(s, x) || course.features.some(f => s > f.s - 6 && s < f.s + (f.end || 0) + 4 && Math.abs(x - f.x) < (f.width || f.w || 2) / 2 + (f.sweep || 0) + 1.5) || steep(course, s, x) > .8 || out.some(o => Math.abs(o.s - s) < 40)) continue; return [s, x]; } return null; };
    legs.forEach((l, i) => { const by = l.s - l.at, from = i ? l.s + 25 : 50, to = (legs[i + 1]?.s ?? finish) - 25; add('found:' + l.id, 'mitten', '', at(l.id, 1, from, to, by));
      const g = TRUNKS[l.id] || (i === legs.length - 1 && FIRST[prefix(l.id)]); if (g && (l.id !== 'laps' || !i)) add('gear:' + g, 'gear', g, at(l.id, 2, from, to, by)); });
  }
  for (const o of EXTRA) if (o.run === root) out.push({ item: '', ...o, y: course.height(o.s, o.x) });
  return out;
}
export const mittens = () => mine().filter(id => id.startsWith('found:')).length, pairs = () => PAIRS.filter(id => owns('gear:' + id)).length;
// Keep what was found. Returns what to say about it: {title, note, item}, where `item` is the piece in lodge.js that is now yours.
export function take(o) {
  if (owns(o.id)) return null; own(o.id); let out = { title: o.name || '', note: '', item: o.item || '', kind: o.kind, id: o.id };
  if (o.kind === 'mitten' && !o.name) { const n = mittens(), pair = n % 2 === 0 && PAIRS[n / 2 - 1];
    if (pair) { own('gear:' + pair); out = { ...out, item: pair, note: 'You found both. They are yours' }; }
    else if (n > PAIRS.length * 2) { earn(THANKS, 'Lost and found'); out = { ...out, title: 'Lost mitten', note: `Back to its owner. $${THANKS} thanks` }; }
    else out = { ...out, title: 'Lost mitten', note: 'Find one more for a pair' }; }
  else if (o.id === LONE.id) out.note = 'Very rare, and yours. It’s under Gear, My skis';
  else if (o.item) out.note = o.rare ? 'A golden trunk. Very rare, and yours' : 'Hidden gear. It is yours';
  ears.forEach(f => f({ id: o.id, kind: o.kind, name: out.title, item: out.item })); return out;
}

/* ---------- picking things up ----------
   One for the rider on the screen. `step` says what happened since the last picture. In a replay (`live` false) poms still pop, and nothing is paid or kept. */
const NEAR = 28, RIGHT = 9, AGAIN = 240; // metres, metres, seconds
export function makeHunt() {
  let told = new Map(), hush = 0, course = null, poms = null, hidden = [], gone = new Map(), clock = 0, got = null, row = 0, since = 9, due = 0, count = 0, was = null, stats = null;
  const fresh = () => { gone.clear(); got = new Map(); row = 0; since = 9; due = count = 0; was = null; };
  return {
    get poms() { return poms; }, get hidden() { return hidden; }, get course() { return course; }, gone: o => gone.has(o.i), total: 0,
    enter(c, run) { course = c; poms = pomsOf(c); hidden = hiddenOf(c, run); fresh(); told = new Map(); hush = 0; this.total = 0; },
    step(p, dt, { live = true, pay = true, hide = true } = {}) {
      const out = []; if (!course) return out; clock += dt; since += dt;
      if (was && (Math.hypot(p.s - was.s, p.x - was.x) > 40 || p.stats !== stats)) { fresh(); this.total = 0; } stats = p.stats; // put somewhere else, or a new run
      if (!was) { was = { s: p.s, x: p.x, points: p.points, rings: p.stats?.rings || 0, boost: p.boost }; }
      for (const [i, t] of gone) if (clock > t) gone.delete(i);
      if (poms && pay && !p.down && !(p.tumble > 0)) for (const o of poms.near(p.s, p.x, 1.9)) { if (gone.has(o.i) || o.y < p.y - .9 || o.y > p.y + 3) continue;
        gone.set(o.i, clock + GROW); row = since < 1.4 ? row + 1 : 0; since = 0; this.total++; due += EACH; count++; const n = (got.get(o.g) || 0) + 1; got.set(o.g, n); out.push({ kind: 'pom', o, row });
        if (n === poms.strings[o.g]) { got.delete(o.g); due += STRING; out.push({ kind: 'string', o, n }); } }
      if (since > 1.1) { row = 0; if (due && p.surface === 'snow' && !p.rail && !p.chain?.length && !(p.ttl > 0 && since < 4)) { if (live) { p.points += due; was.points = p.points; p.msg = count + (count === 1 ? ' pom-pom' : ' pom-poms') + '  +' + due; p.ttl = 1.65; } out.push({ kind: 'bank', pay: due, n: count }); due = count = 0; } }
      if (live) {
        if (course.made && pay) {
          const rings = p.stats?.rings || 0; if (rings > was.rings) out.push({ kind: 'ring', n: rings });
          if (p.boost && p.boost !== was.boost) out.push({ kind: 'boost' });
          const pane = course.panes?.find(o => o.by === p && o.until > p.time + 6.95 && o.until !== was.pane); if (pane) { out.push({ kind: 'smash', o: pane }); was.pane = pane.until; }
        }
        if (pay && p.points > was.points + 99) out.push({ kind: 'points', n: p.points - was.points }); // on every mountain: a trick that counted
        if (hide && !p.down && !(p.tumble > 0)) for (const o of hidden) if (Math.hypot(o.s - p.s, o.x - p.x) < 1.9 && Math.abs(p.y - o.y) < 2.2 && !owns(o.id) && !(o.when && !o.when())) { const f = take(o); if (f) { p.found = f; out.push({ kind: 'found', o, f }); } }
      }
      Object.assign(was, { s: p.s, x: p.x, points: p.points, rings: p.stats?.rings || 0, boost: p.boost }); return out;
    },
    // The nearest thing still hidden here, within `far` metres: it glints and tinkles, so you can find it with your eyes or your ears.
    closest(p, far = 34) { let best = null, least = far; for (const o of hidden) { const d = Math.hypot(o.s - p.s, o.x - p.x); if (d < least && !owns(o.id) && !(o.when && !o.when())) { least = d; best = o; } } return best && { o: best, d: least }; },
    /* What you hear of it: two notes when you come near, once more when it is right there, and then nothing. Never while you stand still, and never two things at once.
       It is said again only if you went away for a good while and came back. */
    whisper(p, dt) {
      hush -= dt; let say = null; for (const [o, t] of told) if ((t.t += dt) > AGAIN) told.delete(o);
      for (const o of hidden) { const d = Math.hypot(o.s - p.s, o.x - p.x); if (d > NEAR || owns(o.id) || o.when && !o.when()) continue; const t = told.get(o), n = d < RIGHT ? 2 : 1; if (t) t.t = 0; if ((t?.n || 0) < n && (!say || d < say.d)) say = { o, d, n }; }
      if (!say || hush > 0 || !(Math.abs(p.v) > .5)) return null; told.set(say.o, { n: say.n, t: 0 }); hush = 4; return say;
    }
  };
}
