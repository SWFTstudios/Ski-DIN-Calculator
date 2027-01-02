/* Haircuts. A cut has two parts, and either can be missing:
     fur    short hair, grown out of the scalp in layers by face.js: how thick, how long and which way at every spot. Blends and fades live here.
     locks  everything longer: braids, locs, spikes, tails, loose hair. Each is a tapered tube laid over the skull, and what hangs is tied to dangle.js.
   Sizes are in body heights, in the head's own space, as in kit.js: a is 0 at the front and + toward the rider's left, y is up. More in docs/hair.md. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import { put, sheet, ease, mix, clamp, V, join } from './kit.js';
import { of } from './stuff.js';
import { skullOf } from './face.js';
import { along } from './dangle.js';

const TAU = Math.PI * 2, MID = [0, .012, -.008], roll = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const far = a => Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); // how far round from the front: 0 to pi
const turned = a => Math.atan2(Math.sin(a), Math.cos(a)); // the same direction, between -pi and pi
const up = (y, lo, hi) => ease((y - lo) / (hi - lo));
const bump = (a, y, n, m) => .5 + .5 * Math.sin(a * n + Math.sin(y * m * .7) * 1.3) * Math.sin(y * m + Math.sin(a * n * .5) * 1.1);
/* Clipped hair that gets shorter toward the neck: nothing at `lo`, all of it at `hi`. It dips behind the ear, as a barber cuts it. */
const blend = (lo, hi) => (a, y) => up(y + .008 * Math.exp(-(((far(a) - 1.9) / .35) ** 2)), lo, hi);
const LOW = blend(-.06, .02), MIDDLE = blend(-.045, .042), HIGH = blend(-.03, .06);
const crown = (a, y, lo = .03, hi = .062) => up(y - .012 * Math.max(0, Math.cos(a)) * 0, lo, hi); // 1 on top of the head, 0 down the sides

/* fur: { layers, curl, at(a, y, x, z) => [how thick 0..1, how long in body heights, push up, push back] } */
const S = .0075, plain = () => [1, S];
export const FUR = {
  crop: { at: plain },
  bald: { at: () => [0, 0] },
  buzz: { at: () => [.82, .0028], layers: 3 },
  fade: { at: (a, y) => { const k = LOW(a, y); return [k * k, .0012 + .0085 * k ** 3 + .003 * crown(a, y)]; } },
  skinfade: { at: (a, y) => { const k = HIGH(a, y); return [k ** 2.4, .001 + .015 * k ** 3]; }, layers: 9, curl: .4 },
  waves: { at: (a, y, x, z) => { const k = LOW(a, y), r = Math.hypot(x, z + .035); return [k * (.8 + .2 * Math.sin(r * 640 + Math.sin(a * 6) * .8)), k * (.0022 + .0019 * (.5 + .5 * Math.sin(r * 640 + Math.sin(a * 6) * .8)))]; }, layers: 5 },
  curls: { at: (a, y) => { const k = MIDDLE(a, y); return [k * k, .0014 + (.014 + .014 * bump(a, y, 17, 330)) * k ** 3 * crown(a, y, .012, .05)]; }, layers: 11, curl: 1 },
  flattop: { at: (a, y) => { const k = MIDDLE(a, y); return [k * k, .002 + .005 * k]; }, top: .128, square: true, layers: 14, curl: .7 },
  afro: { at: (a, y) => [1, .034 + .008 * crown(a, y) + .003 * bump(a, y, 9, 150)], layers: 15, curl: 1, round: true },
  bigfro: { at: (a, y) => [1, .064 + .01 * crown(a, y) + .004 * bump(a, y, 8, 120)], layers: 20, curl: 1, round: true },
  puffs: { at: () => [1, .003], layers: 4 },
sides: { at: (a, y) => { const k = LOW(a, y); return [k * k * .9, .0035 * k]; }, layers: 4 },
  shaved: { at: (a, y) => [.55 * LOW(a, y), .0014], layers: 2 },
  under: { at: () => [1, .003], layers: 3 }, // the close layer under longer hair, so no scalp shows between the locks
  bolt: { at: (a, y, x) => { const k = MIDDLE(a, y), t = (y - .012) / .03, zig = 1.75 + .32 * (t < .45 ? t / .45 - .5 : t < .55 ? .5 - (t - .45) / .1 : (t - .55) / .45 - .5), cut = t > 0 && t < 1 && Math.abs(far(a) - zig) < .08 ? 0 : 1; return [Math.max(k, .75 * LOW(a, y)) * cut, (.002 + .008 * k * crown(a, y)) * cut]; } }
};

/* ---------- one lock ---------- */
let coarse = false; // for the other people on the hill: the same cut with fewer corners
/* A tapered tube along `pts`. r: half its width at the root; `flat` how thin it lies on the head; tip: what is left of the width at the end; `lump(t)` swells it. */
function lock(pts, r, { flat = .55, tip = .12, lump = null, n = 6, seg = 0, root = .75 } = {}) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), N = Math.ceil((seg || Math.max(6, pts.length * 2)) * (coarse ? .55 : 1)), rows = []; if (coarse) n = Math.min(n, 4);
  for (let i = 0; i <= N; i++) { const t = i / N, p = c.getPoint(t), T = c.getTangent(t), O = V(p.x - MID[0], Math.max(0, p.y - MID[1]), p.z - MID[2]); O.addScaledVector(T, -O.dot(T)); if (O.lengthSq() < 1e-8) O.set(0, 0, 1); O.normalize(); const B = V().crossVectors(T, O), w = r * mix(root, 1, ease(t * 5)) * mix(1, tip, ease((t - .35) / .65)) * (lump ? lump(t) : 1) * (i === N ? .15 : 1); rows.push([p, O, B, w]); }
  const about = new Float32Array((n + 1) * (N + 1)); for (let i = 0; i < about.length; i++) about[i] = .01 + .44 * (1 - Math.abs(2 * (i % (n + 1)) / n - 1)); // how far about the lock: the strands in stuff.js run along it
  const made = sheet(n, N, (u, v) => { const [p, O, B, w] = rows[Math.round(v * N)], q = u * TAU, s = Math.cos(q) * w, o = Math.sin(q) * w * flat; return [p.x + B.x * s + O.x * o, p.y + B.y * s + O.y * o, p.z + B.z * s + O.z * o]; }, true); made.userData.grain = about; return of('hair', made);
}
// Three strands over and under each other.
function braid(pts, r, { turns = 9, tip = .5 } = {}) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), l = [], N = Math.round(turns * 5);
  for (let k = 0; k < 3; k++) l.push(lock(Array.from({ length: N + 1 }, (_, i) => { const t = i / N, p = c.getPoint(t), T = c.getTangent(t), O = V(p.x, 0, p.z - MID[2]); O.addScaledVector(T, -O.dot(T)).normalize(); const B = V().crossVectors(T, O), q = t * turns * Math.PI * 2 / 1.5 + k * TAU / 3, w = r * mix(1, tip, t); return p.addScaledVector(B, Math.sin(q) * w * .75).addScaledVector(O, Math.sin(q * 2) * w * .38).toArray(); }), r * .68, { flat: .8, tip, n: 6, seg: N, root: 1 }));
  return l;
}
const tint = (c, k) => new THREE.Color(c).multiplyScalar(k), ball = (r, x, y, z, sx = 1, sy = 1, sz = 1) => of('hair', put(new THREE.SphereGeometry(r, ...(r < .015 ? coarse ? [6, 4] : [9, 7] : [16, 12])), x, y, z, 0, 0, 0, sx, sy, sz));
const band = (x, y, z, r, rx = 0, rz = 0) => of('rubber', put(new THREE.TorusGeometry(r, r * .28, 6, 16), x, y, z, rx, 0, rz));

// Tops without a hood on the back. Over these long hair falls down the back; with a hood it lies in the hood, and the front comes over the shoulders.
const FLAT = ['puffer', 'flannel', 'tee', 'vest', 'workvest'], hoodOf = look => look.hood ?? !(FLAT.includes(look.cut) && !(/vest/.test(look.cut) && look.beneath === 'hoodie'));
const SIDE = 1.85, back_ = (d, hood) => hood ? .014 * ease(d / .04) : .045 * ease(d / .05) + .3 * d; // how far hair stands off the head going down the back
/* What a cut is given: `skin(a, e, out)` a point on the skull in direction a, e above the ears' level; `hatted` 0 bare, 1 soft hat, 2 helmet; and where a hat ends at the back. */
function tools(look, skull, hatted, tame) {
  const hood = hoodOf(look), on = (a, e, out = 0) => { const d = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)], r = skull(d) + out; return [MID[0] + d[0] * r, MID[1] + d[1] * r, MID[2] + d[2] * r]; };
  /* Hair combed from (a, e) down to the level `rel` and then hanging `len` further. `over`: how far the ends stand off, to clear a collar or hood. */
  const fall = (a, e, len, { to = a, rel = -.05, out = .006, wave = 0, over = .03, inward = 0, k = 0, n = 5 } = {}) => { const p = []; if (Math.abs(to) > Math.PI) { a -= Math.sign(to) * TAU; to -= Math.sign(to) * TAU; } for (let i = 0; i <= n; i++) { const t = i / n; p.push(on(mix(a, to, ease(t * 1.5)), mix(e, rel, t ** 1.45), out * mix(.4, 1, Math.min(1, t * 3)))); }
    // below the ears it goes to the front of the shoulder or down the back, not into it
    const [x, y, z] = p.at(-1), R = Math.hypot(x, z - MID[2]), f = far(to), rear = f >= SIDE, L = rear && hood ? Math.min(len, .06) : len, m = Math.max(2, Math.round(L / .022)), side = Math.sign(turned(to)) || 1, aim = side * (rear ? Math.max(f, 2.3) : Math.min(f, .92));
    for (let i = 1; i <= m; i++) { const t = i / m, d = t * L, b = mix(to, f > 3 ? to : aim, ease(d / .11)), X = Math.sin(b), Z = Math.cos(b), o = R + (rear && over > .01 ? back_(d, hood) : over * ease((d - .012) / .07)) - inward * ease(t) + wave * Math.sin(d * 105 + k * 5) * Math.min(1, t * 2), s = wave * .7 * Math.cos(d * 105 + k * 5); p.push([X * o + Z * s, y - d, MID[2] + Z * o - X * s]); } return p; };
  // Over the head from one spot to another by the shortest way, never through it.
  const sweep = (p, q, n = 5, out = .005) => { const A = V(...p).sub(V(...MID)).normalize(), B = V(...q).sub(V(...MID)).normalize(), w = Math.acos(clamp(A.dot(B), -1, 1)) || 1e-3; return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, d = A.clone().multiplyScalar(Math.sin((1 - t) * w) / Math.sin(w)).addScaledVector(B, Math.sin(t * w) / Math.sin(w)).normalize(), k = skull([d.x, d.y, d.z]) + out * mix(.3, 1, Math.sin(Math.min(1, t * 1.6) * Math.PI / 2)); return [MID[0] + d.x * k, MID[1] + d.y * k, MID[2] + d.z * k]; }); };
  return { on, fall, sweep, hood, tone: look.hair || '#2a1d16', trim: look.trim || '#c8432b', hatted };
}
// A row of `n` locks round the head from angle a0 to a1 (through the back), each made by f(a, k, i).
const round = (n, a0, a1, f) => Array.from({ length: n }, (_, i) => f(mix(a0, a1, n > 1 ? i / (n - 1) : .5) + (roll(i * 3.3 + n) - .5) * .5 * (a1 - a0) / n, i, roll(i * 7.9 + n)));
const shade = i => .78 + .4 * roll(i * 5.1 + 2);

/* Loose hair: locks from a parting in the middle or side down over the skull, in two layers, and hanging. Under a hat only what comes out below it is made. */
function mane(T, { len, front = .8, part = 0, wave = 0, r = .0125, rows = 34, inward = 0, over = .034, fringe = false, choppy = .2 }) {
  const l = [], hat = T.hatted; if (coarse) { rows = Math.round(rows * .6); r *= 1.5; } if (hat) front = Math.max(front, 1.15);
  for (const lay of (hat ? [0, 1] : [0, 1, 2]).slice(0, coarse ? 1 : 3)) round(rows - lay * 4, front + lay * .03, TAU - front - lay * .03, (b, i, d) => { const a = turned(b), f = far(a), side = a > 0 ? 1 : -1, back = ease((f - 1.7) / .8), L = len * (1 - choppy * d) * (1 - .06 * lay), rel = mix(-.1, -.28, back), s = (f - front) / (Math.PI - front);
    // the root lies along the parting, which runs from the forehead back over the crown
    const e0 = hat ? -.3 : mix(.86, 1.42, ease(s * 2.4)) - .05 * lay, from = hat ? a : f > 2.3 ? a : part * (1 - s) + side * mix(.05, 1.2, ease((s - .3) / .4));
    l.push([lock(T.fall(from, e0, L, { to: a, rel: hat ? Math.min(rel, e0 - .05) : rel, out: hat ? .002 + .002 * lay : .008 + .0035 * lay + .002 * d, wave, over, inward, k: d * 6, n: 7 }), r * (.85 + .4 * d), { flat: .42, seg: 20, tip: .42, root: 1, lump: t => 1 + .35 * ease((t - .4) / .4) }), tint(T.tone, shade(i + lay * 40))]); });
  if (fringe && !hat) round(13, -.72, .72, (a, i, d) => l.push([lock([T.on(a * .4, 1.3, .008), T.on(a * .8, .98, .014), T.on(a, .7, .015), T.on(a, .33 - .05 * d, .012)], .0115, { flat: .4, tip: .5, root: 1 }), tint(T.tone, shade(i + 90))]));
  return l;
}
/* What hangs moves: the hair below the ears is tied to a net of weights round the back of the head. */
const NET = 6, ROWS = 4;
function hang(T, parts, { top = -.045, len, a0 = .85, r = .1, stiff = 9, over = .03 }) {
  const nodes = []; for (let j = 0; j < ROWS; j++) for (let i = 0; i < NET; i++) { const a = mix(a0, TAU - a0, i / (NET - 1)), v = j / (ROWS - 1), o = r + (far(a) > SIDE && over ? back_(v * len, T.hood) : over * ease((v * len - .012) / .07)); nodes.push({ at: [Math.sin(a) * o * .9, top - v * len, Math.cos(a) * o + MID[2]], ...(j ? { spring: stiff * (1.25 - v * .6), most: .03 + .12 * v, float: .75, up: (j - 1) * NET + i } : { hold: 1, up: -1 }) }); }
  nodes.push({ at: [0, .02, 0], hold: 1, up: -1 }); // the head itself: what lies on it stays put
  const links = []; for (let j = 1; j < ROWS; j++) for (let i = 0; i < NET; i++) { links.push([(j - 1) * NET + i, j * NET + i]); if (i) links.push([j * NET + i - 1, j * NET + i]); }
  const bind = ([x, y, z]) => { let a = Math.atan2(x, z - MID[2]); if (a < 0) a += TAU; const u = clamp((a - a0) / (TAU - 2 * a0)) * (NET - 1), v = clamp((top - y) / len) * (ROWS - 1), i = Math.min(NET - 2, Math.floor(u)), j = Math.min(ROWS - 2, Math.floor(v)), p = u - i, q = v - j, h = 1 - ease((top - y) / (len * .35)); if (h > .98) return [[NET * ROWS, 1]]; const l = [[j * NET + i, (1 - p) * (1 - q)], [j * NET + i + 1, p * (1 - q)], [(j + 1) * NET + i, (1 - p) * q], [(j + 1) * NET + i + 1, p * q]]; return h > .02 ? [[NET * ROWS, h], ...l.map(([n, w]) => [n, w * (1 - h)]).sort((m, n) => n[1] - m[1]).slice(0, 3)] : l; };
  return { parts, nodes, links, bind, feel: { air: .16, calm: 2.4, flap: .32, lee: .6, off: .02 } };
}
// One tail or braid along a line of points. `hold`: how many of the first stay on the head.
const tail = (parts, pts, { hold = 1, stiff = 11, air = .1 } = {}) => { const nodes = pts.map((at, i) => i < hold ? { at, hold: 1 } : { at, spring: stiff * (1.1 - .6 * i / pts.length), most: .035 + .13 * i / pts.length, float: .8 }); const on = along(nodes); nodes.push({ at: [0, .02, 0], hold: 1, up: -1 }); const links = pts.slice(1).map((_, i) => [i, i + 1]), first = pts[hold - 1][1]; return { parts, nodes, links, bind: q => { const h = 1 - ease((first - q[1]) / .012); return h > .98 ? [[pts.length, 1]] : h > .02 ? [[pts.length, h], ...on(q).map(([n, w]) => [n, w * (1 - h)])] : on(q); }, feel: { air, calm: 2.2, flap: .35, lee: .6, off: .02 } }; };

/* The cuts with longer hair. Each gives [still pieces, loose pieces]. */
const tie = (T, x, y, z, r = .0125, turn = [Math.PI / 2, 0]) => [band(x, y, z, r, ...turn), T.trim];
const pony = (T, { y = .035, len = .2, r = .024, wave = .004 }) => { const at = T.hatted ? -.052 : y, z = T.hatted ? -.098 : T.on(Math.PI, Math.asin(clamp((at - MID[1]) / .09, -.9, .95)), 0)[2] - .008, line = T.hood && !T.hatted ? [[0, at, z], [0, at + .004, z - .034], [.002, at - .03, -.186], [.004, Math.min(at - .1, -.07), -.216], [.004, Math.min(at - .15, -.13), -.216], [.002, at - len - .02, -.2]] : [[0, at, z], [0, at - .012, z - .03], [.002, at - .06, z - .046], [.004, at - len * .62, z - .044], [.002, at - len, z - .034]], l = [];
  for (let i = 0; i < 11; i++) { const q = i / 11 * TAU, d = roll(i * 2.7), w = r * (.45 + .25 * d); l.push([lock(line.map(([a, b, c], k) => [a + Math.cos(q) * w * Math.sin(Math.min(1, k * .45 + .12) * Math.PI * .6) + wave * Math.sin(k * 2 + d * 6), b - (k > 3 ? .02 * d : 0), c + Math.sin(q) * w * .8 * Math.min(1, k * .5)]), r * .46, { flat: .7, tip: .2, seg: 14 }), tint(T.tone, shade(i + 7))]); }
  return [[tie(T, 0, at - .003, z - .008, .0125, [.5, 0])], [tail(l, line, { hold: 2 })]]; };
// Hair pulled back flat to one spot.
const pulled = (T, y, to = null) => { if (T.hatted) return []; const end = to || T.on(Math.PI, Math.asin(clamp((y - MID[1]) / .09, -.9, .96)), .006); return [0, 1].flatMap(k => Array.from({ length: 30 - k * 8 }, (_, i) => { const a = i / (30 - k * 8) * TAU + k * .1, f = far(a), e0 = (f < .9 ? .7 : mix(.2, -.42, ease((f - .9) / 1.2))) + k * .25; return [lock(T.sweep(T.on(a, e0), end, 6, .004 + k * .003), .0112, { flat: .3, tip: .7, seg: 12, root: .9 }), tint(T.tone, shade(i + k * 40))]; })); };
/* Braids and locs in three rows: the top one starts along a parting from the forehead back over the crown, the others lower down, so the whole scalp is covered and they lie on it. */
const ropes = (T, { n, len, r, make, out = .0035 }) => { const l = [], front = T.hatted ? 1.2 : .82;
  for (const ring of T.hatted ? [0] : [0, 1, 2]) round(Math.round(n / (1 + ring * .12)), front + ring * .05, TAU - front - ring * .05, (b, i, d) => { const a = turned(b), f = far(a), side = a > 0 ? 1 : -1, s = (f - front) / (Math.PI - front);
    const top = ring ? [.5, .98][ring - 1] : mix(.84, 1.45, ease(s * 2.2)), from = T.hatted ? a : ring ? mix(a, side * mix(.3, 2.2, s), ring * .32) : f > 2.5 ? a : side * mix(.06, 1.5, ease((s - .15) / .6));
    l.push(...make(T.fall(from, T.hatted ? -.3 : top, len * (1 - .22 * d) * (f < 1.2 ? .8 : 1), { to: a, rel: T.hatted ? -.4 : -.2, out: T.hatted ? .003 : out + .004 * (ring ? ring - 1 : 2), over: .03, n: 6 }), r * (.88 + .25 * d), i + ring * 30)); });
  return l; };
const spikes = (T, list) => list.map(([a, e, len, r, c, lean = 0], i) => { const b = T.on(a, e, -.004), d = V(...b).sub(V(...MID)).normalize(), t = d.clone().multiplyScalar(len).add(V(0, 0, lean)); return [of('hair', put(new THREE.ConeGeometry(r, len, 9, 4).translate(0, len / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), t.clone().normalize())), ...b)), c || tint(T.tone, shade(i) + .1)]; });
const RAINBOW = ['#e23b3b', '#f08a24', '#f3cf2f', '#4fb84a', '#2f8fd8', '#7b4fd0', '#e8559a'];
export const LOCKS = {
  curtains: T => [mane(T, { len: .032, front: .95, rows: 34, over: .004, choppy: .5, r: .0115 }), []],
  slick: T => [T.hatted ? [] : [0, 1].flatMap(k => Array.from({ length: 19 - k * 4 }, (_, i) => { const x = (i / (18 - k * 4) - .5) * 2, a = x * 1.02, d = roll(i * 2.3 + k); return [lock(T.sweep(T.on(a, .78 - .3 * x * x, 0), T.on(Math.PI - x * 1.05, .12 - .2 * d, 0), 8, .015 - .006 * Math.abs(x) + .003 * k), .0098, { flat: .42, tip: .35, seg: 16, root: .8 }), tint(T.tone, shade(i + k * 30))]; })), []],
  shag: T => { const l = mane(T, { len: .07, wave: .004, rows: 24, over: .012, fringe: true, choppy: .5 }); return [l, []]; },
  mullet: T => { const n = mane(T, { len: .1, front: 2.05, rows: 13, wave: .003, over: .03, choppy: .35 }); return [T.hatted ? [] : [...spikes(T, []), ...round(13, -.75, .75, (a, i, d) => [lock([T.on(a * .7, 1.2, .004), T.on(a, .95, .015), T.on(a, .72 - .06 * d, .013)], .012, { flat: .55, tip: .3 }), tint(T.tone, shade(i + 60))]), ...round(16, .8, TAU - .8, (a, i, d) => [lock([T.on(a * .9 + .3, 1.35, .005), T.on(a, 1, .012), T.on(a, .55, .009), T.on(a, .3, .003)], .0135, { flat: .5, tip: .4 }), tint(T.tone, shade(i + 80))])], [hang(T, n, { len: .11, a0: 1.9, r: .098 })]]; },
  rattail: T => { const p = T.hood && !T.hatted ? [[0, -.035, -.094], [0, -.002, -.135], [0, -.008, -.182], [0, -.06, -.217], [0, -.12, -.224], [0, -.17, -.218]] : [[0, -.036, -.096], [0, -.058, -.134], [0, -.1, -.165], [0, -.15, -.185], [0, -.2, -.196]]; return [[], [tail([...braid(p, .0078, { turns: 8 }).map((g, i) => [g, tint(T.tone, .85 + .15 * i)]), [band(0, p.at(-1)[1] + .009, p.at(-1)[2], .0045, Math.PI / 2), T.trim]], p)]]; },
  long: T => [[], [hang(T, mane(T, { len: .22, choppy: .1 }), { len: .23 })]],
  wavy: T => [[], [hang(T, mane(T, { len: .19, wave: .0065, rows: 26, part: .3, r: .014 }), { len: .2 })]],
  bob: T => [[], [hang(T, mane(T, { len: .055, rows: 28, inward: .012, over: 0, choppy: .08, r: .013 }), { len: .08, stiff: 16, over: 0 })]],
  fringe: T => [[], [hang(T, mane(T, { len: .05, rows: 28, inward: .01, over: 0, choppy: .05, r: .013, fringe: true }), { len: .075, stiff: 16, over: 0 })]],
  pony: T => { const [s, l] = pony(T, {}); return [[...pulled(T, .035), ...s], l]; },
  highpony: T => { const [s, l] = pony(T, { y: .078, len: .26, r: .026 }); return [[...pulled(T, .078), ...s], l]; },
  topknot: T => T.hatted ? [[], []] : [[...pulled(T, .092), ...Array.from({ length: 6 }, (_, i) => { const q = i / 6 * TAU, c = [0, .116, -.04]; return [lock(Array.from({ length: 6 }, (_, k) => { const w = q + k * .45, h = -.011 + k * .0045; return [c[0] + Math.cos(w) * (.017 - k * .0012), c[1] + h, c[2] + Math.sin(w) * (.017 - k * .0012)]; }), .0085, { flat: .8, tip: .6 }), tint(T.tone, shade(i))]; }), [ball(.0165, 0, .115, -.04), T.tone], tie(T, 0, .1, -.036, .0125, [Math.PI / 2, 0])], []],
  braids: T => { const l = [], hold = []; for (const s of [1, -1]) { const p = [[s * .06, -.045, -.03], [s * .076, -.072, -.012], [s * .09, -.105, .03], [s * .086, -.155, .066], [s * .078, -.205, .082], [s * .076, -.255, .084]]; l.push(tail([...braid(p, .0118, { turns: 9, tip: .72 }).map((g, i) => [g, tint(T.tone, .85 + .15 * i)]), [band(p[5][0], -.247, p[5][2], .0085, Math.PI / 2), T.trim], [lock([[p[5][0], -.25, p[5][2]], [p[5][0], -.268, p[5][2]], [p[5][0], -.285, p[5][2]]], .009, { flat: .8 }), T.tone]], p, { hold: 2 }));
      if (!T.hatted) for (let i = 0; i < 16; i++) { const root = i < 6 ? T.on(s * .04, .74 + i * .13) : T.on(Math.PI - s * .05, 1.4 - (i - 6) * .2), end = T.on(s * 1.85, -.4, .008); hold.push([lock(T.sweep(root, [end[0], end[1] + .012 * Math.cos(i), end[2]], 7, .006), .0122, { flat: .35, tip: .55, seg: 14, root: 1 }), tint(T.tone, shade(i + (s > 0 ? 0 : 20)))]); } } return [hold, l]; },
  boxbraids: T => [[], [hang(T, ropes(T, { n: 24, len: .19, r: .0052, make: (p, r, i) => [[lock(p, r * 1.15, { flat: .9, tip: .75, seg: 34, n: 5, lump: t => 1 + .28 * Math.sin(t * 120) }), tint(T.tone, .9 + .3 * roll(i))], ...(i % 5 === 0 ? [[of('metal', put(new THREE.CylinderGeometry(r * 1.32, r * 1.32, .0065, 10), ...p.at(-2))), '#e2b23c']] : [])] }), { len: .2 })]],
  locs: T => [[], [hang(T, ropes(T, { n: 21, len: .13, r: .0072, make: (p, r, i) => [[lock(p, r, { flat: .92, tip: .8, seg: 20, n: 6, lump: t => 1 + .1 * Math.sin(t * 47 + i) + .07 * Math.sin(t * 90 + i * 2) }), tint(T.tone, .8 + .35 * roll(i))]] }), { len: .15 })]],
  cornrows: T => { const l = []; if (!T.hatted) for (let i = -4; i <= 4; i++) { const x = i * .0155, p = Array.from({ length: 11 }, (_, k) => { const t = k / 10, f = mix(.78, Math.PI + .52, t), d = [x / .085 * (1 - .25 * t), Math.sin(f), Math.cos(f)], m = Math.hypot(...d); return T.on(Math.atan2(d[0], d[2]), Math.asin(d[1] / m), .002); }); l.push([lock(p, .0066, { flat: .75, tip: .8, seg: 62, n: 6, lump: t => 1 + .24 * Math.sin(t * 150) }), tint(T.tone, .95 + .15 * roll(i + 5))]); }
    return [l, [hang(T, Array.from({ length: 7 }, (_, i) => { const a = Math.PI + (i - 3) * .2; return [lock(T.fall(a, -.45, .075, { rel: -.62, out: .003, over: .034, n: 2 }), .0062, { flat: .9, tip: .7, seg: 24, lump: t => 1 + .25 * Math.sin(t * 75) }), tint(T.tone, .9 + .2 * roll(i))]; }), { top: -.055, len: .08, a0: 2.3, r: .085 })]]; },
  twists: T => [T.hatted ? [] : [[.42, 9, 0], [.66, 10, .5], [.86, 9, .4], [1.06, 7, 0], [1.28, 4, 0]].flatMap(([e, n, a0]) => round(n * 2 - 2, a0 ? -2.6 : -2.9, a0 ? 2.6 : 2.9, (a, i, d) => { const b = T.on(a, e, -.002), o = V(...b).sub(V(...MID)).normalize(), L = .026 + .01 * d, w = d * TAU, s = V(Math.cos(w), -.6, Math.sin(w)).multiplyScalar(.011); return [lock([b, V(...b).addScaledVector(o, L * .5).toArray(), V(...b).addScaledVector(o, L * .85).add(s).toArray(), V(...b).addScaledVector(o, L * .8).addScaledVector(s, 2).toArray()], .0066, { flat: .95, tip: .8, seg: 18, lump: t => 1 + .22 * Math.sin(t * 42) }), tint(T.tone, .85 + .35 * d)]; })), []],
  spacebuns: T => T.hatted ? [[], []] : [[1, -1].flatMap(s => { const c = [s * .052, .094, -.012]; return [[ball(.02, ...c), T.tone], ...Array.from({ length: 7 }, (_, i) => { const q = i / 7 * TAU; return [lock(Array.from({ length: 6 }, (_, k) => { const w = q + k * .42, y = -.012 + k * .005, r = .0225 * Math.sqrt(Math.max(.1, 1 - (y / .026) ** 2)); return [c[0] + Math.cos(w) * r + s * y * .5, c[1] + y, c[2] + Math.sin(w) * r]; }), .0085, { flat: .7, tip: .6 }), tint(T.tone, shade(i))]; }), [band(s * .045, .08, -.011, .016, Math.PI / 2, 0), T.trim]]; }).concat([1, -1].flatMap(s => { const end = T.on(s * 1.75, .92, .004); return Array.from({ length: 24 }, (_, i) => { const t = i / 23, st = i < 16 ? T.on(s * mix(.06, Math.PI - .03, i / 15), i < 3 ? .72 : mix(.3, -.42, ease((i - 3) / 6)), .001) : T.on(i < 20 ? s * .03 : Math.PI - s * .03, i < 20 ? .8 + (i - 16) * .18 : 1.4 - (i - 20) * .35, .001); return [lock(T.sweep(st, end, 6, .005), .0118, { flat: .3, tip: .7, seg: 11, root: 1 }), tint(T.tone, shade(i + 9))]; }); })), []],
  mohawk: T => [T.hatted ? [] : [0, 1, 2].flatMap(k => Array.from({ length: 13 }, (_, i) => { const t = i / 12, f = mix(.72, Math.PI + .35, t), x = (k - 1) * .007, d = V(x / .09, Math.sin(f), Math.cos(f)).normalize(), b = T.on(Math.atan2(d.x, d.z), Math.asin(d.y), -.002), L = (.05 + .03 * Math.sin(Math.min(1, t * 1.25 + .1) * Math.PI)) * (.9 + .2 * roll(i * 3 + k)); return [lock([b, V(...b).addScaledVector(d, L * .5).add(V(0, .003, -.004)).toArray(), V(...b).addScaledVector(d, L).add(V(x * .2, .004, -.014)).toArray()], .0105, { flat: .8, tip: .25, seg: 9 }), tint(T.tone, .85 + .4 * roll(i + k * 9))]; })), []],
  liberty: T => [T.hatted ? [] : spikes(T, [...Array.from({ length: 7 }, (_, i) => { const f = mix(.8, Math.PI + .3, i / 6); return f < Math.PI / 2 ? [0, f, .1, .0145] : [Math.PI, Math.PI - f, .1, .0145]; }), ...[1, -1].flatMap(s => [[s * .7, .75, .085, .0135], [s * 1.45, .62, .09, .014], [s * 2.2, .55, .085, .0135], [s * 2.6, .05, .07, .013]])]), []],
  shock: T => [T.hatted ? [] : spikes(T, [[.55, 9], [.85, 11], [1.15, 8], [.2, 8], [1.45, 3]].flatMap(([e, n], k) => Array.from({ length: n }, (_, i) => { const a = (e < .3 ? 1.25 + (TAU - 2.5) * i / (n - 1) : i / n * TAU + k), d = roll(i * 3.1 + k); return [a, e + .1 * d, .05 + .035 * d, .0085]; }))), []],
  palm: T => { if (T.hatted) return [[], []]; const l = [...pulled(T, .1), tie(T, 0, .112, -.012, .0095)]; for (let i = 0; i < 12; i++) { const q = i / 12 * TAU, d = roll(i * 4.1), R = .042 + .012 * d; l.push([lock([[0, .1, -.012], [Math.cos(q) * .004, .13, -.012 + Math.sin(q) * .004], [Math.cos(q) * R * .5, .155 + .008 * d, -.012 + Math.sin(q) * R * .5], [Math.cos(q) * R, .14, -.012 + Math.sin(q) * R], [Math.cos(q) * R * 1.2, .115, -.012 + Math.sin(q) * R * 1.2]], .0082, { flat: .5, tip: .2 }), tint(T.tone, shade(i) + .1)]); } return [l, []]; },
  bowl: T => [T.hatted ? [] : round(44, .02, TAU - .02, (a, i, d) => [lock([T.on(a + 1.2, 1.5, .004), T.on(a + .2, 1.15, .013), T.on(a, .75, .019), T.on(a, .42, .018), T.on(a, mix(.33, -.02, ease((far(a) - .5) / .8)), .013)], .0125, { flat: .5, tip: .85 }), tint(T.tone, .85 + .25 * d)]), []],
  rainbow: () => [[], []],
  puffs: T => T.hatted ? [[], []] : [[1, -1].flatMap(s => { const c = V(s * .062, .088, -.02), l = [[ball(.03, c.x, c.y, c.z), tint(T.tone, .8)], [band(s * .045, .068, -.018, .017, Math.PI / 2, s * -.7), T.trim]]; for (let i = 0; i < 70; i++) { const y = 1 - 2 * (i + .5) / 70, q = i * 2.39996, w = Math.sqrt(1 - y * y), d = V(Math.cos(q) * w, y, Math.sin(q) * w); l.push([ball(.0098 + .003 * roll(i), c.x + d.x * .03, c.y + d.y * .03, c.z + d.z * .03), tint(T.tone, .75 + .5 * roll(i * 3))]); } return l; }), []]
};
/* The name each cut has in the wardrobe is in wardrobe.js. Here is what it is made of: its fur, and its locks if it has any. */
export const CUTS = { bald: ['bald'], buzz: ['buzz'], crop: ['crop'], fade: ['fade'], skinfade: ['skinfade'], waves: ['waves'], curls: ['curls'], flattop: ['flattop'], afro: ['afro'], twists: ['sides', 'twists'], locs: ['under', 'locs'], cornrows: ['shaved', 'cornrows'], slick: ['fade', 'slick'], curtains: ['under', 'curtains'], shag: ['under', 'shag'], mullet: ['sides', 'mullet'], topknot: ['under', 'topknot'],
  long: ['under', 'long'], wavy: ['under', 'wavy'], bob: ['under', 'bob'], fringe: ['under', 'fringe'], pony: ['under', 'pony'], highpony: ['under', 'highpony'], braids: ['under', 'braids'], boxbraids: ['under', 'boxbraids'], spacebuns: ['under', 'spacebuns'], puffs: ['puffs', 'puffs'],
  mohawk: ['shaved', 'mohawk'], liberty: ['shaved', 'liberty'], shock: ['under', 'shock'], palm: ['under', 'palm'], bowl: ['shaved', 'bowl'], bolt: ['bolt'], rattail: ['sides', 'rattail'], clown: ['bigfro'] };
export const furOfCut = look => FUR[(CUTS[look.style] || CUTS.crop)[0]];

/* Two strands that come out at the temples, from under the helmet and past the goggles, and hang in front of the jacket. */
function strands(T, look) {
  if (look.style === 'bald') return [];
  return [1, -1].map(s => { const p = T.hatted ? [[s * .068, .006, .03], [s * .0835, -.026, .036], [s * .0855, -.058, .049], [s * .085, -.095, .068], [s * .0795, -.135, .09], [s * .075, -.172, .102], [s * .074, -.205, .104]] : [T.on(s * .2, .95, .006), T.on(s * .62, .62, .015), T.on(s * .95, .2, .014), [s * .079, -.045, .052], [s * .082, -.095, .07], [s * .077, -.145, .092], [s * .0745, -.19, .1]];
    const l = Array.from({ length: 9 }, (_, i) => { const d = roll(i * 3.9 + s), q = i * 2.4, n = 13, c = new THREE.CatmullRomCurve3(p.map(v => V(...v))), k = .55 + .45 * d; return [lock(Array.from({ length: n }, (_, j) => { const t = j / (n - 1), v = c.getPoint(t * mix(.8, 1, d)), w = mix(.0016, .0085, ease(t * 1.15)) * k; return [v.x + Math.cos(q + t * 5) * w, v.y, v.z + Math.sin(q + t * 5) * w]; }), .0031, { flat: .7, tip: .3, seg: 24, n: 5 }), tint(T.tone, .8 + .45 * d)]; });
    return tail(l, p, { hold: T.hatted ? 2 : 3, stiff: 8, air: .13 }); });
}

/* Everything longer than fur for this rider: { still, loose }. `hatted`: 0 nothing on the head, 1 a soft hat, 2 a helmet. */
export function hairdo(H, look, { hatted, covered, lite, only }) {
  const T = tools(look, skullOf(look.head), hatted), make = LOCKS[(CUTS[look.style] || [])[1]], tucked = hatted && look.tuck; let still = [], loose = [];
  if (covered) return { still: null, loose }; coarse = !!lite;
  if (look.hat === 'hood' && look.style !== 'braids') { if (look.wisps) loose = strands(T, look); } // the hood is up: only the strands in front show
  else { if (make && !tucked) [still, loose] = make(T, look);
  if (look.wisps) loose = [...loose, ...strands(T, look)]; }
  if (lite) { still = [...still, ...loose.flatMap(p => p.parts)]; loose = []; }
  const size = (g) => g.scale(H, H, H);
  return { still: still.length && only !== 'loose' ? size(join(still, 'hair')) : null, loose: loose.map(p => ({ ...p, parts: p.parts.map(([g, c]) => [size(g), c]), nodes: p.nodes.map(({ at, most, ...n }) => ({ ...n, at: at.map(v => v * H), on: 'head', most: (most || 0) * H })), bind: (f => q => f(q.map(v => v / H)))(p.bind), base: 'hair' })) };
}
export { RAINBOW };
