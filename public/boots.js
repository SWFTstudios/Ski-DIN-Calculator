/* Boots and bindings, built from curves in code. Every piece that moves on the real thing moves here: buckles and power strap, dials, toe wings and heel, ski brake,
   straps and highback. A boot or a binding is still one mesh. Its moving parts are runs of points in that mesh which are turned about their hinge when they
   open or close, so a detailed boot costs no more to draw than a plain one. What each kind is and how it rides: fitted.js. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import { V, clamp, mix, ease, put, sheet, join, lump } from './kit.js';
import { of } from './stuff.js';
const DARK = '#14171a', METAL = '#aeb4b8', STEEL = '#8f969b', RIM = '#1b1e21', PI = Math.PI;

/* ---------- parts that move ----------
   `parts` as for join(), with a hinge as third thing: { at, axis, open, from, to } turns by `open` radians when the piece is all the way open.
   from and to say which part of the opening it moves in, so buckles go one after the other. `also` is a hinge that carries this one. */
function assemble(parts, q = 1, base) {
  const runs = []; let n = 0; for (const [g, , hinge] of parts) { const c = g.attributes.position.count; if (hinge) runs.push({ from: n, n: c, hinge }); n += c; }
  const g = join(parts, base), P = g.attributes.position, N = g.attributes.normal;
  if (q < 0) { for (let i = 0; i < P.count; i++) { P.setX(i, -P.getX(i)); N.setX(i, -N.getX(i)); } const x = g.index.array; for (let i = 0; i < x.length; i += 3) { const a = x[i]; x[i] = x[i + 1]; x[i + 1] = a; } } // the other foot
  if (!runs.length) return g;
  const p0 = P.array.slice(), n0 = N.array.slice(), v = V(), m = V(), at = V(), axis = V(), turn = new THREE.Quaternion(); let now = 0;
  const swing = (h, k) => { at.copy(h.at); axis.copy(h.axis); if (q < 0) { at.x *= -1; axis.y *= -1; axis.z *= -1; } const a = h.open * ease((k - (h.from || 0)) / ((h.to ?? 1) - (h.from || 0))); turn.setFromAxisAngle(axis.normalize(), a); v.sub(at).applyQuaternion(turn).add(at); m.applyQuaternion(turn); };
  // `k` from 0, shut, to 1, open.
  g.userData.open = k => { k = clamp(k); if (Math.abs(k - now) < 1e-3 && k !== 0 && k !== 1 || k === now) return; now = k;
    for (const r of runs) for (let i = r.from; i < r.from + r.n; i++) { v.fromArray(p0, i * 3); m.fromArray(n0, i * 3); swing(r.hinge, k); if (r.hinge.also) swing(r.hinge.also, k); v.toArray(P.array, i * 3); m.toArray(N.array, i * 3); }
    P.needsUpdate = N.needsUpdate = true; };
  Object.defineProperty(g.userData, 'opened', { get: () => now }); return g;
}
const X = V(1, 0, 0), Z = V(0, 0, 1), rod = (a, b, r, n = 6) => { const d = V().subVectors(b, a), g = new THREE.CylinderGeometry(r, r, d.length(), n); return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); };
const tube = (pts, r, n = 10, seg = 5) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, r, seg);

/* ---------- the shape of a boot ----------
   The foot of the boot, cut across at s (0 is the heel, 1 the toe). a goes over the top from the rider's left, 0, to the right, pi. Straps use the same shape. */
const line = (t, s) => { let i = 1; while (i < t.length - 1 && t[i][0] < s) i++; const [a, x] = t[i - 1], [b, y] = t[i]; return mix(x, y, ease((s - a) / (b - a))); };
const WIDE = { true: [[0, .043], [.35, .043], [.72, .052], [1, .047]], false: [[0, .038], [.35, .04], [.72, .0495], [1, .042]] }, TALL = { true: [[0, .084], [.2, .112], [.32, .12], [.62, .086], [.82, .066], [1, .052]], false: [[0, .07], [.2, .1], [.34, .108], [.6, .08], [.8, .057], [1, .044]] };
export function last(board, foot, base) {
  const z = foot * .08, W = WIDE[!!board], T = TALL[!!board];
  return (s, a, out = 0) => { const end = s > .86 ? (s - .86) / .14 : s < .12 ? (.12 - s) / .12 : 0, e = Math.sqrt(Math.max(0, 1 - end ** 2.4)), w = line(W, s) * e + out, h = line(T, s) * mix(.5, 1, e) + out, C = Math.cos(a), S = Math.sin(a);
    return [w * Math.sign(C) * Math.abs(C) ** .62, base - .03 + h * Math.abs(S) ** .72, z + foot * (s - .5) + (s > .86 ? out : 0)]; };
}
/* A dial with a knurled edge, facing `way`, and its cap in the accent color. */
function dial(at, way, tone, r = .0115) {
  const turn = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(...way).normalize()), set = g => g.applyQuaternion(turn).translate(...at), l = [];
  l.push([of('rubber', set(new THREE.CylinderGeometry(r * 1.12, r * 1.22, .004, 16))), DARK], [of('rubber', set(new THREE.CylinderGeometry(r * .9, r, .008, 12, 1).translate(0, .005, 0))), RIM], [set(new THREE.CylinderGeometry(r * .62, r * .62, .002, 14).translate(0, .0098, 0)), tone]);
  return l;
}

/* ---------- boots ---------- `q` is 1 for the left foot and -1 for the right, so buckles and dials sit on the outside of both. */
export function boot(board, foot, base, look, lite, kind, q = 1) {
  const few = lite ? .45 : .75, sheet_ = (nu, nv, f, flip) => sheet(Math.max(3, Math.round(nu * few)), Math.max(2, Math.round(nv * few)), f, flip), lump_ = (w, h, d, n, seg = 20) => lump(w, h, d, n, Math.max(8, Math.round(seg * few))); // fewer points for the riders around you
  const c = look.boots, z = foot * .08, l = [], deep = new THREE.Color(c).multiplyScalar(.72), hot = look.binds || look.ink, skin = last(board, foot, base);
  const arc = (s, a0, a1, wide, out, lean = 0) => sheet_(16, 4, (u, v) => { const a = mix(a0, a1, u), t = Math.abs(v - .5) * 2, k = Math.min(1, Math.min(u, 1 - u) * 9); return skin(s + (v - .5) * wide / foot + lean * (a - PI / 2), a, out * Math.sqrt(1 - t ** 6) * Math.sqrt(k)); }, false);
  const wrap = (y0, y1, rx, rz, lean, a0 = 0, a1 = PI * 2, n = 26) => sheet_(n, 5, (u, v) => { const a = mix(a0, a1, u), y = mix(y0, y1, v); const b = Math.cos(a); return [Math.sin(a) * rx, base + y, b * rz * (b < 0 ? board ? 1.26 : mix(1.42, 1.16, clamp((y - .03) / .09)) : 1) - .014 + (y - .05) * lean]; /* over the heel it reaches further back */ }, false);
  const thread = (list, r, tone, stuff = 'webbing') => l.push([of(stuff, tube(list.map(([s, a, out]) => V(...skin(s, a, out))), r, list.length * (lite ? 2 : 4), lite ? 3 : 5)), tone]);
  l.push([of(board ? 'leather' : 'matte', sheet_(26, 34, (u, v) => skin(v, u * PI), false)), c]);
  if (board) {
    l.push([of('rubber', put(lump_(.106, .032, foot * 1.05, 5, 24), 0, base - .027, z)), '#e8e4d8'], [of('rubber', put(lump_(.1, .012, foot, 5, 20), 0, base - .041, z)), DARK], [of('leather', arc(.86, .12, PI - .12, .05, .0022)), deep], [of('leather', wrap(.03, .122, .054, .071, .12)), c], [of('fleece', wrap(.116, .128, .047, .062, .12)), DARK]);
    if (!lite) for (const s of [.2, .5, .8]) l.push([of('rubber', put(lump_(.107, .004, .012, 4, 10), 0, base - .047, z + foot * (s - .5))), DARK]); // lugs
    l.push([of('webbing', sheet_(8, 14, (u, v) => skin(mix(.76, .42, v), PI / 2 + (u - .5) * .75, .0032), false)), DARK]); // the tongue
    if (kind === 'lace') for (let i = 0; i < 6; i++) { const s = mix(.73, .45, i / 5); for (const k of [1, -1]) { thread([0, .25, .5, .75, 1].map(t => [s - t * .052, PI / 2 + k * mix(-.42, .42, t), .0062 + (k > 0 ? .002 : 0) * Math.sin(t * PI)]), .0021, '#f2f1ec'); l.push([of('metal', put(new THREE.SphereGeometry(.0036, 8, 6), ...skin(s, PI / 2 + k * .46, .003))), METAL]); } }
    else { // steel cable run through soft guides, up to the dials
      const row = []; for (let i = 0; i < 7; i++) row.push([mix(.74, .46, i / 6), PI / 2 + (i % 2 ? .44 : -.44), .0055]); thread(row, .0014, METAL, 'metal'); thread(row.map(([s, a, o]) => [s, PI - a, o + .0012]), .0014, METAL, 'metal');
      for (const [s, a] of row) for (const b of [a, PI - a]) l.push([of('webbing', put(lump_(.008, .006, .017, 3, 8), ...skin(s, b, .0035))), RIM]);
      l.push(...dial(skin(.45, PI / 2, .006), [0, .82, .57], hot), ...dial([.0535, base + .088, -.002], [1, .1, .15], hot));
    }
    if (kind === 'cleat') { for (const k of [1, -1]) l.push([of('metal', put(lump_(.012, .012, .03, 4, 10), k * .053, base - .031, z + foot * .24)), METAL]); l.push([of('metal', put(lump_(.03, .02, .012, 4, 12), 0, base - .002, z - foot * .515)), METAL], [of('rubber', put(lump_(.046, .034, .008, 4, 12), 0, base + .002, z - foot * .505)), DARK]); }
    return assemble(l, q);
  }
  l.push([put(lump_(.072, .026, foot * .33, 5, 18), 0, base - .03, z + foot * .35), RIM], [put(lump_(.07, .026, foot * .3, 5, 18), 0, base - .03, z - foot * .365), RIM], [put(lump_(.066, .016, foot * .6, 5, 14), 0, base - .025, z), RIM]);
  for (const k of [1, -1]) l.push([of('matte', sheet_(6, 26, (u, v) => skin(mix(.03, .97, v), k > 0 ? mix(0, .3, u) : PI - mix(.3, 0, u), .0022 * Math.sqrt(1 - u ** 6 * (k > 0 ? 1 : 0) - (k < 0 ? (1 - u) ** 6 : 0))), false)), deep]); // a stiffer band low down, all the way round
  l.push([wrap(.028, .116, .0545, .071, .22), c], [wrap(.028, .034, .0562, .0728, .22), deep], [of('fleece', wrap(.11, .124, .048, .063, .22)), DARK]);
  for (const k of [1, -1]) l.push([put(new THREE.CylinderGeometry(.0085, .0085, .004, 14), k * .0555, base + .042, -.016, 0, 0, PI / 2), METAL]);
  /* A buckle: a ladder on one side, a wire and a lever on the other. Undone, the lever folds out and takes its wire along. */
  const buckle = (s, n, lean = .012) => { const low = skin(s, .5, .004), hinge = { at: V(...low), axis: Z, open: -1.9, from: n * .22, to: n * .22 + .4 };
    l.push([arc(s, 1.95, 2.45, .016, .0052, lean), METAL], [arc(s, 2.2, 2.62, .021, .006, lean), RIM], [arc(s, .3, .62, .02, .006, lean), RIM], [arc(s, .5, 1.25, .018, .0088, lean), STEEL, hinge], [arc(s, 1.2, 1.98, .004, .0072, lean), METAL, hinge]); };
  if (kind === 'three') { // the tongue runs from the toes to the shin, with ribs that let it bend
    l.push([sheet_(14, 30, (u, v) => { const r = .5 + .5 * Math.cos(v * PI * 2 * 7); return skin(mix(.78, .4, v), PI / 2 + (u - .5) * 1.05, (.0048 + .0022 * r) * Math.sqrt(1 - (Math.abs(u - .5) * 2) ** 8)); }, false), hot], [wrap(.05, .13, .058, .0755, .24, -.62, .62, 12), hot]);
    buckle(.68, 0); buckle(.47, 1, .03);
  } else {
    l.push([sheet_(18, 14, (u, v) => skin(mix(.36, .7, v), mix(.62, 2.0, u), .0036 * Math.sqrt(1 - (Math.abs(u - .5) * 2) ** 8)), false), deep]); // the flap that folds over the instep
    if (kind === 'dial') { const at = i => [mix(.76, .5, i / 5), i % 2 ? 2.15 : .85, .0075]; thread([0, 1, 2, 3, 4, 5].map(at), .0015, METAL, 'metal'); thread([0, 1, 2, 3, 4, 5].map(i => { const [s, a, o] = at(i); return [s, PI - a, o]; }), .0015, METAL, 'metal');
      for (let i = 0; i < 6; i++) for (const a of [.85, 2.15]) l.push([put(lump_(.009, .008, .015, 3, 8), ...skin(mix(.76, .5, i / 5), a, .004)), RIM]); l.push(...dial(skin(.63, PI / 2, .006), [0, .85, .5], hot, .014));
    } else { buckle(.71, 0); buckle(.55, 1); }
  }
  // the lowest strap of the cuff, over the ankle
  const hinge = { at: V(.052, base + .072, .036), axis: V(0, 1, 0), open: 1.7, from: .45, to: .9 };
  l.push([wrap(.066, .078, .0585, .0765, .22, -.95, .1, 12), METAL], [wrap(.063, .081, .0602, .0782, .22, .1, .75, 10), STEEL, hinge], [wrap(.062, .082, .0592, .0772, .22, .72, 1.05, 6), RIM]);
  return assemble(l, q);
}
/* The upper of a boot, which goes with the shin: y runs up from the ankle to .165. Most of it is under the pants. */
export function shaft(board, look, lite, kind, q = 1) {
  const n = lite ? 12 : 22, c = look.boots, deep = new THREE.Color(c).multiplyScalar(.72), hot = look.binds || look.ink, l = [];
  const ring = (y0, y1, out, a0 = 0, a1 = PI * 2, m = n) => sheet(m, 3, (u, v) => { const a = mix(a0, a1, u), y = mix(y0, y1, v), r = mix(.058, .062, y / .165) + out; const b = Math.cos(a); return [Math.sin(a) * r, y, b * r * (b < 0 ? mix(board ? 1.18 : 1.3, 1.1, y / .165) : 1.1) - .004]; }, false);
  const soft = board ? 'leather' : 'matte'; l.push([of(soft, ring(.005, .158, 0)), c], [of('fleece', ring(.156, .168, -.006)), DARK], [of(soft, ring(.012, .15, .0022, PI - .5, PI + .5, 8)), deep]); // the shell, its liner and the spine at the back
  if (board) { l.push([of('webbing', ring(.01, .16, .002, -.4, .4, 8)), DARK]); if (kind === 'lace') for (let i = 1; i < 5; i++) for (const k of [1, -1]) { const y = .02 + i * .027; l.push([of('webbing', tube([-.42, 0, .42].map((a, j) => V(Math.sin(a * k) * .0635, y + j * .012, Math.cos(a) * .0715 - .003)), .002, 5, 4)), '#f2f1ec']); } l.push([of('webbing', ring(.142, .156, .003)), hot]); }
  else {
    l.push([ring(.012, .15, .0024, .05, 1.0, 8), deep]); if (kind === 'three') l.push([ring(.0, .168, .0036, -.55, .55, 8), hot]);
    for (const [i, y] of [.05, .096].entries()) { const h = { at: V(.05, y, .046), axis: V(0, 1, 0), open: 1.8, from: i * .3, to: i * .3 + .5 }; l.push([ring(y - .007, y + .007, .005, -.95, .1, 8), METAL], [ring(y - .009, y + .009, .0072, .1, .75, 7), STEEL, h], [ring(y - .01, y + .01, .0062, .72, 1.02, 4), RIM]); }
    l.push([of('webbing', ring(.126, .15, .0046)), RIM], [of('webbing', ring(.13, .146, .0066, .15, 1.0, 7)), hot, { at: V(.052, .138, .042), axis: V(0, 1, 0), open: 1.5, from: .5, to: 1 }]); // the power strap
  }
  return assemble(l, q);
}

/* ---------- bindings ----------
   `under`: long loose pants fall over the highback, so it is cut low and close enough to stay inside them. `waist` is the ski under the boot, in metres: the
   brake has to be a little wider than that. `lean` is how far the highback is set forward, in radians. */
export function binding(board, foot, look, under, lite, kind, q = 1, { base = .075, waist = .088, lean = .16 } = {}) {
  const lump_ = (w, h, d, n, seg = 16) => lump(w, h, d, n, lite ? 8 : Math.min(seg, 14)), l = [], hot = look.binds || look.ink, few = n => lite ? Math.ceil(n / 2) : n;
  if (board) {
    const skin = last(true, foot, base), heel = foot * -.42, tall = under ? .095 : .15, wide = under ? .82 : 1, tilt = Math.min(lean, .42) + (under ? 0 : .02), foldAt = V(0, .058, under ? -.12 : -.128);
    l.push([put(lump_(.128, .02, foot * .86, 7, 18), 0, .037, .006), DARK], [put(new THREE.CylinderGeometry(.05, .05, .012, 20), 0, .043, .01), STEEL], [put(lump_(.104, .008, foot * .3, 5, 14), 0, .046, foot * .32), hot]); // baseplate, disc and toe ramp
    if (!lite) for (const a of [.8, 2.4, 3.9, 5.5]) l.push([put(new THREE.CylinderGeometry(.005, .005, .004, 8), Math.cos(a) * .028, .05, .01 + Math.sin(a) * .028), METAL]); // the four screws
    for (const k of [1, -1]) l.push([put(lump_(.011, .042, foot * .5, 5, 14), k * .0605, .058, -foot * .12), DARK]); // side rails, up from the plate
    l.push([put(new THREE.TorusGeometry(.0605, .0075, 6, few(18), PI), 0, .074, heel + .062, -PI / 2), kind === 'strap' ? DARK : hot]); // the heel hoop
    // The highback: a curved plate with a rolled rim, two windows' worth of ribs, and the block behind that sets its lean.
    const back = kind === 'rear' ? { at: foldAt, axis: X, open: -1.15 } : null, plate = (r, t0, t1, a0, a1, m = 14) => sheet(few(m), few(6), (u, v) => { const t = mix(t0, t1, v), a = PI + mix(a0, a1, u) * (1 - .22 * t * t); return [Math.sin(a) * r * wide, .056 + tall * t, Math.cos(a) * r * wide + (under ? -.058 : -.062) + tall * t * Math.sin(tilt)]; }, false);
    const both = (g, tone) => { l.push([g, tone, back]); }; both(plate(.0885, 0, 1, -1, 1), DARK); both(plate(.086, 1, 0, -1, 1), DARK); both(plate(.0905, .84, 1, -.98, .98), hot);
    for (const a of [-.55, 0, .55]) both(plate(.0915, .1, .86, a - .09, a + .09, 2), look.boots === DARK ? STEEL : '#2a2e32'); both(put(lump_(.026, .02, .012, 4, 10), 0, .078, under ? -.131 : -.151, tilt), hot);
    if (kind === 'cleat') { // hooks at the toes, a catch at the heel and the lever that lets it go
      for (const k of [1, -1]) l.push([of('metal', put(lump_(.012, .024, .03, 4, 12), k * .0605, .056, foot * .32)), METAL], [put(lump_(.018, .012, .04, 4, 12), k * .061, .069, foot * .32), hot]);
      l.push([of('metal', put(lump_(.034, .012, .018, 4, 12), 0, .07, under ? -.124 : -.144)), METAL, { at: V(0, .07, under ? -.13 : -.151), axis: X, open: -.5 }], [put(lump_(.014, .05, .016, 4, 12), .068, .078, -foot * .3, .2), hot, { at: V(.068, .056, -foot * .3), axis: X, open: -.8, from: 0, to: .5 }]);
      return assemble(l, q);
    }
    /* A strap lies on the boot, wherever that is, and swings out over the edge it is bolted to. Its ladder and ratchet stay with the outer side. */
    const band = (s, w, a0, a1, out, lean_ = 0, m = 14) => sheet(few(m), 4, (u, v) => { const a = mix(a0, a1, u), t = Math.abs(v - .5) * 2, k = Math.min(1, Math.min(u, 1 - u) * 7); return skin(s + (v - .5) * w / foot + lean_ * Math.sin(a), a, .002 + out * Math.sqrt(1 - t ** 5) * mix(.55, 1, Math.sqrt(k))); }, false);
    // The ankle strap goes round the front of the collar, low at the heel and high over the instep.
    const round = (w, a0, a1, out, m = 14) => sheet(few(m), 4, (u, v) => { const a = mix(a0, a1, u), t = Math.abs(v - .5) * 2, k = Math.min(1, Math.min(u, 1 - u) * 7), o = .003 + out * Math.sqrt(1 - t ** 5) * mix(.5, 1, Math.sqrt(k)), c_ = Math.max(0, Math.cos(a)), y = mix(-.012, .074, c_ ** .8) + (v - .5) * w; return [Math.sin(a) * (.0555 + o), base + y, Math.cos(a) * (.0725 + o) - .014 + (y - .05) * .12 - (v - .5) * w * .45 * c_]; }, false);
    const ankle = () => { const open = { at: V(-.06, .06, -.02), axis: Z, open: 1.75, from: 0, to: .6 }, clip = { at: V(.056, base + .02, .03), axis: V(0, 1, .4), open: 1.2, from: 0, to: .25, also: open };
      l.push([of('leather', round(.05, -1.5, .75, .009)), DARK, open], [of('rubber', round(.028, -1.3, .7, .0115)), hot, open], [of('rubber', round(.014, .6, 1.52, .005, 8)), RIM], [of('metal', round(.022, .55, 1.0, .0135, 5)), STEEL, clip]); };
    const strap = (s, w, out, a, lean_, n) => { const open = { at: V(-.06, .06, foot * .08 + foot * (s - .5)), axis: Z, open: 1.75, from: n * .3, to: n * .3 + .6 }, clip = { at: V(...skin(s, .5, out + .004)), axis: Z, open: -1.3, from: n * .3, to: n * .3 + .25, also: open };
      l.push([of('leather', band(s, w, a, PI - a * .6, out, lean_)), DARK, open], [of('rubber', band(s, w * .55, a + .25, PI - a - .1, out + .0022, lean_)), hot, open], [of('rubber', band(s, w * .3, .06, a + .3, out * .7, lean_, 8)), RIM], [of('metal', band(s, w * .5, a - .12, a + .22, out + .0045, lean_, 5)), STEEL, clip]); };
    if (kind === 'rear') strap(.72, .075, .0085, .5, 0, 0); else { ankle(); strap(.86, .038, .0065, .5, .02, 1); }
    if (kind === 'rear') for (const o of l) if (o[2] && o[2] !== back) o[2] = undefined; // that one stays as you set it: only the back opens
    return assemble(l, q);
  }
  const f = foot, grey = '#2a2e32', bk = Math.max(.0535, waist / 2 + .0075), pin = (x, y, z, r = .0085, w = .012) => put(new THREE.CylinderGeometry(r, r, w, 12), x, y, z, 0, 0, PI / 2);
  l.push([put(lump_(.072, .014, .15, 5), 0, .035, f * .64), DARK], [put(lump_(.05, .004, .05, 5, 12), 0, .0435, f * .5), METAL]); // the toe's plate, and the slide the boot stands on
  if (kind === 'tour') { l.push([put(lump_(.046, .03, .06, 3, 16), 0, .052, f * .7), hot], [put(lump_(.026, .008, .05, 4, 12), 0, .069, f * .74, -.3), DARK]); for (const k of [1, -1]) l.push([put(lump_(.014, .036, .022, 3.2, 12), k * .037, .06, f * .6, 0, k * -.3), DARK], [pin(k * .0335, .069, f * .598, .0035, .012), METAL]); }
  else { l.push([put(lump_(kind === 'step' ? .062 : .05, .034, kind === 'step' ? .07 : .085, 3, 18), 0, .055, f * .72, -.12), hot], [put(lump_(.034, .006, .04, 4, 12), 0, .073, f * .73, -.12), DARK], [put(new THREE.CylinderGeometry(.0085, .0085, .012, 12), 0, .054, f * .72 + (kind === 'step' ? .034 : .042), PI / 2), METAL]);
    for (const k of [1, -1]) l.push([put(lump_(.018, .026, .046, 3.2, 14), k * .03, .062, f * .6, 0, k * -.42), DARK], [put(new THREE.CylinderGeometry(.006, .006, .024, 10), k * .024, .064, f * .655), METAL]); } // the wings that hold the toe
  if (!lite) l.push([put(lump_(.016, .0012, .02, 4, 8), 0, .0745, f * .665, -.12), '#e8e4d8']); // the window with the DIN number
  // The brake: up beside the ski while you stand on its pedal, and down past the base the moment you don't.
  const stop = { at: V(0, .046, -f * .3), axis: X, open: -1.15 };
  for (const k of [1, -1]) l.push([rod(V(k * (bk - .006), .046, -f * .3 + .004), V(k * bk, .046 + .0085, -f * .3 - .078), .0028), METAL, stop], [put(lump_(.009, .014, .04, 3, 10), k * (bk + .001), .054, -f * .3 - .088, -.1), grey, stop]);
  l.push([put(lump_(bk * 2 - .002, .007, .014, 5, 12), 0, .043, -f * .3), METAL], [put(lump_(.046, .005, .05, 4, 12), 0, .0445, -f * .37), DARK, { at: V(0, .043, -f * .3), axis: X, open: .3 }]); // and the pedal
  if (kind === 'pivot') { // a turntable: two arms from the disc under the heel
    const up = { at: V(0, .05, -f * .33), axis: X, open: .62 }, over = { at: V(0, .09, -f * .5 - .016), axis: X, open: .5, also: up };
    l.push([put(new THREE.CylinderGeometry(.036, .04, .012, few(26)), 0, .036, -f * .36), DARK], [put(new THREE.CylinderGeometry(.0375, .0375, .003, few(26)), 0, .0435, -f * .36), METAL]);
    for (const k of [1, -1]) l.push([put(lump_(.0095, .017, f * .2 + .02, 3.4, 14), k * .037, .06, -f * .41, .28), DARK, up], [pin(k * .038, .05, -f * .33), METAL]);
    l.push([put(lump_(.074, .03, .03, 3, 16), 0, .079, -f * .5 - .006, .2), hot, up], [put(lump_(.03, .011, .06, 3.4, 14), 0, .097, -f * .5 - .032, .55), DARK, over], [put(lump_(.05, .022, .03, 3, 14), 0, .058, -f * .5 - .012, .1), DARK, up]);
  } else { // a heel on a track. The cup tips up and back about its foot and the lever goes down behind it.
    const zb = -f * .5 - .034, up = { at: V(0, .058, zb), axis: X, open: -.85 }, t = kind === 'tour';
    l.push([put(lump_(.05, .012, .15, 6, 14), 0, .035, zb + .02), DARK], [put(lump_(.032, .004, .13, 5, 10), 0, .042, zb + .015), METAL], [put(lump_(.056, .036, .05, 3.4, 16), 0, .058, zb), hot], [put(lump_(.07, .03, .024, 3, 16), 0, .08, zb + .028, .12), DARK, up], [put(lump_(.026, .01, .062, 3.4, 14), 0, .094, zb - .012, .62), t ? hot : grey, up], [put(new THREE.CylinderGeometry(.0075, .0075, .006, 12), 0, .058, zb - .026, PI / 2), METAL]);
    if (t) l.push([rod(V(-.02, .05, zb + .058), V(.02, .05, zb + .058), .0025), METAL], ...[1, -1].map(k => [rod(V(k * .02, .05, zb + .058), V(k * .02, .047, zb + .02), .0022), METAL])); // the bar you stand your heel on going uphill
  }
  return assemble(l, q);
}
