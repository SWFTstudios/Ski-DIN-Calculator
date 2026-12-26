/* Sculpts the rider's body: `node tools/body/sculpt.mjs` writes public/cloth/body.cloth. tools/body/export.mjs then writes it out for the tailor's tools.
   Everything is in body heights, on the same bones and in the same pose the clothes are cut in (tools/tailor/garment.py): legs out .2, arms out .85, hips at the
   origin, +x the rider's left, +z the way the chest faces. The body is a plain, neutral, sporty one. Muscles are rounded shapes laid on the bones where real ones
   run, melted together. shape.js then moves it onto the rider's own skeleton, exactly as it does the clothes. */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
const TOR = .3, limb = (x, y, a, l) => ({ x, y, dx: Math.sin(a), dy: -Math.cos(a), l }), end = b => [b.x + b.dx * b.l, b.y + b.dy * b.l];
const thigh = limb(.052, 0, .2, .235), shin = limb(...end(thigh), .2, .245), upper = limb(.112, TOR * .88, .85, .175), fore = limb(...end(upper), .85, .145);
const on = (b, x, y) => ((x - b.x) * b.dx + (y - b.y) * b.dy) / b.l, off = (b, x, y) => -(x - b.x) * b.dy + (y - b.y) * b.dx; // along a limb, and out to its outer side
const ball = (a, b, c, ra, rb, rc) => { const p = a / ra, q = b / rb, r = c / rc, k = Math.hypot(p, q, r), g = Math.hypot(p / ra, q / rb, r / rc); return g < 1e-9 ? -Math.min(ra, rb, rc) : k * (k - 1) / g; };
const cap = (x, y, z, a, b, ra, rb) => { const d = b.map((v, i) => v - a[i]), l = d.reduce((n, v) => n + v * v, 0), t = clamp(((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / l); return Math.hypot(x - a[0] - d[0] * t, y - a[1] - d[1] * t, z - a[2] - d[2] * t) - mix(ra, rb, t); };
// The bone and everything wrapped evenly round it: [how far along, half width across, half depth front to back]
const core = (b, t, o, z, r) => { const u = clamp(t, r[0][0], r.at(-1)[0]); let i = 1; while (i < r.length - 1 && u > r[i][0]) i++; const k = ease(r[i - 1][0], r[i][0], u), w = mix(r[i - 1][1], r[i][1], k), d = mix(r[i - 1][2], r[i][2], k), h = (t - u) * b.l, q = Math.hypot(o / w, z / d); return Math.hypot(Math.max(0, (q - 1) * Math.min(w, d)), h) + Math.min(0, (q - 1) * Math.min(w, d)); };
// Muscles: [where along the limb, out, forward, half length, half width, half depth], and what they are
const LEG = [
  [.40, .002, .015, .1, .030, .031], // rectus femoris
  [.50, .018, .008, .092, .023, .029], // vastus lateralis
  [.80, -.015, .014, .036, .0155, .018], // vastus medialis, the teardrop above the knee
  [.50, .006, -.017, .1, .026, .026], [.52, -.012, -.016, .095, .022, .024], // hamstrings
  [.16, -.020, -.002, .075, .026, .036] // adductors
], CALF = [
  [.27, -.0095, -.014, .058, .0175, .0195], [.24, .010, -.0125, .054, .0165, .018], // gastrocnemius, two heads
  [.50, 0, -.0075, .065, .0185, .0165], // soleus
  [.34, .007, .007, .078, .0125, .014], // tibialis anterior
  [.98, .0135, -.002, .012, .008, .009], [.965, -.013, .002, .012, .008, .009], [.86, 0, -.0125, .05, .0075, .0075] // ankle bones and Achilles tendon
], ARM = [
  [.16, .0035, .001, .062, .0235, .0285], // deltoid
  [.56, -.003, .0115, .056, .0175, .0155], // biceps
  [.50, .005, -.0115, .062, .0185, .0165], [.62, -.007, -.0095, .05, .014, .014] // triceps
], FORE = [
  [.20, .0065, .0085, .052, .0125, .0135], // brachioradialis
  [.28, -.0065, .001, .052, .0135, .0175], // flexors
  [.30, .006, -.0065, .05, .0125, .0145] // extensors
];
function parts(x0, y, z) {
  const x = Math.abs(x0), t = on(thigh, x, y), o = off(thigh, x, y), u = on(shin, x, y), a = on(upper, x, y), p = off(upper, x, y), e = on(fore, x, y);
  let leg = core(thigh, t, o, z, [[0, .043, .046], [.3, .042, .043], [.7, .033, .034], [.92, .0295, .030], [1.08, .0275, .028]]); for (const [c, i, f, l, w, d] of LEG) leg = smin(leg, ball((t - c) * thigh.l, o - i, z - f, l, w, d), .012);
  leg = smin(leg, ball((t - 1.0) * thigh.l, o, z - .021, .019, .0155, .012), .012); // kneecap
  let calf = core(shin, u, o, z + .002, [[-.08, .0275, .029], [.12, .0265, .0265], [.35, .024, .024], [.7, .0175, .019], [.92, .0165, .019], [1.08, .017, .021]]); for (const [c, i, f, l, w, d] of CALF) calf = smin(calf, ball((u - c) * shin.l, o - i, z - f, l, w, d), .010);
  leg = smin(leg, calf, .022);
  let hips = ball(x, y - .012, z + .002, .079, .062, .056); hips = smin(hips, ball(x - .064, y + .006, z + .002, .03, .062, .043), .03); hips = smin(hips, ball(x - .041, y + .032, z + .030, .041, .043, .036), .022); // pelvis, outer hip, glutes
  hips = smin(hips, ball(x, y + .038, z + .002, .030, .026, .040), .03); let low = smin(hips, leg, .026);
  let top = ball(x, y - .19, z + .006, .081, .108, .057); top = smin(top, ball(x, y - .085, z + .001, .075, .09, .050), .045); top = smin(top, ball(x, y - .24, z + .006, .088, .04, .044), .03); // ribs, waist, top of the chest
  top = smin(top, ball(x - .040, y - .222, z - .033, .046, .034, .0165), .026); // pectorals
  top = smin(top, ball(x - .017, y - .105, z - .038, .019, .085, .012), .014); top = smin(top, ball(x - .057, y - .075, z - .002, .023, .06, .037), .03); // abdominals, obliques
  top = smin(top, ball(x - .060, y - .175, z + .020, .028, .085, .030), .03); top = smin(top, ball(x - .052, y - .225, z + .043, .036, .045, .0145), .018); // latissimus, shoulder blade
  top = smin(top, ball(x - .019, y - .11, z + .043, .015, .1, .012), .014); // erectors either side of the spine
  top = smin(top, cap(x, y, z, [.018, .312, -.014], [.100, .274, -.006], .017, .017), .035); top = smin(top, cap(x, y, z, [.012, .284, .032], [.1, .286, .010], .0065, .0075), .011); // trapezius, collarbone
  let neck = cap(x, y, z, [0, .27, -.012], [0, .375, .004], .0345, .0315); neck = smin(neck, cap(x, y, z, [.009, .291, .024], [.032, .362, -.008], .0065, .0095), .010); neck = smin(neck, ball(x, y - .336, z - .031, .008, .011, .006), .012); top = smin(top, neck, .024);
  let arm = core(upper, a, p, z, [[0, .024, .027], [.35, .0215, .0235], [.8, .0185, .0195], [1, .0195, .019]]); for (const [c, i, f, l, w, d] of ARM) arm = smin(arm, ball((a - c) * upper.l, p - i, z - f, l, w, d), .009);
  arm = smin(arm, ball((a - 1) * upper.l, p, z + .0145, .013, .0095, .009), .010); // point of the elbow
  let wrist = core(fore, e, p, z, [[0, .0195, .0185], [.25, .0185, .0195], [.6, .0145, .0175], [.86, .0108, .0148], [1, .0098, .0138], [1.03, .0096, .0136]]); for (const [c, i, f, l, w, d] of FORE) wrist = smin(wrist, ball((e - c) * fore.l, p - i, z - f, l, w, d), .009);
  arm = smin(arm, wrist, .012); top = smin(top, arm, .02);
  return smin(low, top, .035);
}
/* Surface nets: find the cells the surface passes through, put one point in each, join neighbours. x = 0 falls on a cell's middle, so both halves match. */
function net(s) {
  const lo = [-(Math.ceil(.4 / s) + .5) * s, -.535, -.125], N = [2 * Math.ceil(.4 / s) + 1, Math.ceil(.915 / s), Math.ceil(.25 / s)], id = (i, j, k) => i + (N[0] + 1) * (j + (N[1] + 1) * k), D = new Float32Array((N[0] + 1) * (N[1] + 1) * (N[2] + 1));
  for (let k = 0; k <= N[2]; k++) for (let j = 0; j <= N[1]; j++) for (let i = 0; i <= N[0]; i++) D[id(i, j, k)] = parts(lo[0] + i * s, lo[1] + j * s, lo[2] + k * s);
  const P = [], cell = new Int32Array(D.length).fill(-1), quads = [], corner = Array.from({ length: 8 }, (_, c) => [c & 1, c >> 1 & 1, c >> 2]);
  const grad = (x, y, z, e = 2e-4) => { const g = [parts(x + e, y, z) - parts(x - e, y, z), parts(x, y + e, z) - parts(x, y - e, z), parts(x, y, z + e) - parts(x, y, z - e)].map(v => v / (2 * e)), l = Math.hypot(...g) || 1; return [g.map(v => v / l), l]; };
  for (let k = 0; k < N[2]; k++) for (let j = 0; j < N[1]; j++) for (let i = 0; i < N[0]; i++) {
    const v = corner.map(([a, b, c]) => D[id(i + a, j + b, k + c)]); if (v.every(d => d < 0) || v.every(d => d >= 0)) continue; let n = 0; const m = [0, 0, 0];
    for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b) && v[a] < 0 !== v[a | b] < 0) { const t = v[a] / (v[a] - v[a | b]); corner[a].forEach((q, x) => m[x] += q + (corner[a | b][x] - q) * t); n++; }
    const q = m.map((w, x) => lo[x] + ([i, j, k][x] + w / n) * s); for (let r = 0; r < 3; r++) { const d = parts(...q), [g, l] = grad(...q); for (let x = 0; x < 3; x++) q[x] -= clamp(d / l, -s / 3, s / 3) * g[x]; }
    cell[id(i, j, k)] = P.length; P.push({ q, n: grad(...q, 6e-4)[0] });
  }
  for (let k = 1; k < N[2]; k++) for (let j = 1; j < N[1]; j++) for (let i = 1; i < N[0]; i++) { const d = D[id(i, j, k)] < 0;
    for (const [e, a, b] of [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]]]) { if (D[id(i + e[0], j + e[1], k + e[2])] < 0 === d) continue;
      const q = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([m, n]) => cell[id(i - a[0] * m - b[0] * n, j - a[1] * m - b[1] * n, k - a[2] * m - b[2] * n)]); quads.push(d ? q : q.reverse()); } }
  const tri = quads.flatMap(([a, b, c, d]) => { const l = (m, n) => Math.hypot(...P[m].q.map((v, x) => v - P[n].q[x])); return l(a, c) < l(b, d) ? [a, b, c, a, c, d] : [a, b, d, b, c, d]; });
  return { P, tri };
}
/* Which bones a point follows, in the clothes' own order: pelvis chest thighL thighR shinL shinR upperL upperR foreL foreR belly ribs head.
   wear: how far down the limb it is (arms 0 to 2, legs 3 to 5, neck and trunk below 0), and how far it is from the edge of the base layer (above 0 is bare skin). */
function dress([x, y, z]) {
  const ax = Math.abs(x), r = x < 0 ? 1 : 0, t = on(thigh, ax, y), u = on(shin, ax, y), a = on(upper, ax, y), q = on(fore, ax, y), away = Math.abs(off(upper, ax, y)), W = new Array(13).fill(0);
  const arm = ease(-.10, .30, a) * ease(.1, .07, away) * ease(.056, .105, ax), elbow = ease(-.15, .15, q), leg = mix(ease(.03, .34, t) * ease(.012, -.05, y), ease(.1, .48, t) * ease(-.045, -.115, y), ease(.01, -.05, z)), knee = ease(-.13, .13, u);
  const up = y / TOR, b1 = ease(-.02, .26, up), b2 = ease(.24, .52, up), b3 = ease(.48, .76, up), head = ease(TOR - .005, TOR + .07, y) * (ax < .06 ? 1 : 0);
  W[6 + r] = arm * (1 - elbow); W[8 + r] = arm * elbow; const rest = 1 - arm; W[2 + r] = rest * leg * (1 - knee); W[4 + r] = rest * leg * knee; const back = rest * (1 - leg); W[0] = back * (1 - b1); W[10] = back * b1 * (1 - b2); W[11] = back * b1 * b2 * (1 - b3); W[1] = back * b1 * b2 * b3 * (1 - head); W[12] = back * b1 * b2 * b3 * head;
  if (ax < .022) { const m = W[2 + r] * .5 * (1 - ease(0, .022, ax)); W[2 + r] -= m; W[3 - r] += m; }
  const best = [...W.keys()].sort((m, n) => W[n] - W[m]).slice(0, 4), sum = best.reduce((n, i) => n + W[i], 0), far = arm > .3 ? clamp(a) + clamp(q, 0, 1) : leg > .3 ? 3 + clamp(t) + clamp(u, 0, 1) : -1;
  const bare = Math.max((a - .52) * upper.l - 1.2 * (1 - ease(0, .5, arm)), y + .34 * z - (.306 + 1.2 * ax * ax * (z > 0 ? 1 : .3)) - .3 * arm);
  return { bones: best, share: best.map(i => W[i] / sum), wear: [far, clamp(bare, -.5, .5)] };
}
const SC = 32767 / .72;
function level(s) { const { P, tri } = net(s), d = P.map(p => dress(p.q)); return { P, tri, d }; }
function pack(levels) {
  const parts = {}, bufs = []; let at = 0; const add = (k, arr, width) => { const b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength), type = { Int16Array: 'int16', Uint16Array: 'uint16', Int8Array: 'int8', Uint8Array: 'uint8' }[arr.constructor.name]; parts[k] = [at, arr.length, type, width]; const pad = (4 - b.length % 4) % 4; bufs.push(b, Buffer.alloc(pad)); at += b.length + pad; };
  levels.forEach(({ P, tri, d }, n) => { const s = n ? 'lite_' : ''; add(s + 'position', Int16Array.from(P.flatMap(p => p.q.map(v => Math.round(v * SC)))), 3); add(s + 'normal', Int8Array.from(P.flatMap(p => [...p.n.map(v => Math.round(v * 127)), 0])), 4);
    add(s + 'bone', Uint8Array.from(d.flatMap(v => v.bones)), 4); add(s + 'share', Uint8Array.from(d.flatMap(v => { const w = v.share.map(x => Math.round(x * 255)); w[0] += 255 - w.reduce((a, b) => a + b); return w; })), 4); add(s + 'wear', Int16Array.from(d.flatMap(v => [Math.round(v.wear[0] * 6000), Math.round(v.wear[1] * 60000)])), 2); add(s + 'index', Uint16Array.from(tri), 1); });
  let head = Buffer.from(JSON.stringify({ kind: 'body', scale: 1 / SC, parts })); head = Buffer.concat([head, Buffer.alloc((4 - (head.length + 4) % 4) % 4, 32)]); const size = Buffer.alloc(4); size.writeUInt32LE(head.length); return Buffer.concat([size, head, ...bufs]);
}
const full = level(.0088), lite = level(.0165), file = pack([full, lite]); fs.writeFileSync(path.join(here, '../../public/cloth/body.cloth'), file);
console.log(`body.cloth ${(file.length / 1024).toFixed(0)} KB, ${full.P.length} points, ${full.tri.length / 3} triangles; lite ${lite.P.length} points`);
