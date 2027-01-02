/* Hands, gloves and mittens. A hand hangs from the wrist with its fingers down, its thumb forward and its palm turned in to the body.
   tools/hands/build.py makes the four shapes (bare, glove, mitt, trigger) from MakeHuman's free (CC0) hand, with real finger bones.
   Each is drawn hanging loose and can melt into two more poses: hooked round the edge of a ski or board, and closed on a pole.
   Everything here is the left hand, in body heights, with the back of the hand at +x. The right one is its picture in a mirror. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import { of, stuffId, guess } from './stuff.js';
import { V, clamp, mix, ease, put, sheet, join, lump } from './kit.js';
const TAU = Math.PI * 2, shade = (c, k) => new THREE.Color(c).multiplyScalar(k), pale = c => { const o = new THREE.Color(c); return o.r + o.g + o.b > .9; };

// Panels are cut apart so their colours meet in a clean line. Points in the same place still share one normal, so the cut doesn't show.
function weld(g) {
  g.computeVertexNormals(); const p = g.attributes.position.array, n = g.attributes.normal.array, sum = new Map(), key = i => p[i] + ',' + p[i + 1] + ',' + p[i + 2];
  for (let i = 0; i < p.length; i += 3) { const k = key(i), s = sum.get(k); if (s) { s[0] += n[i]; s[1] += n[i + 1]; s[2] += n[i + 2]; } else sum.set(k, [n[i], n[i + 1], n[i + 2]]); }
  for (let i = 0; i < p.length; i += 3) { const s = sum.get(key(i)), l = Math.hypot(...s) || 1; n[i] = s[0] / l; n[i + 1] = s[1] / l; n[i + 2] = s[2] / l; }
}
let file = null; const shapes = new Map();
export function unpackHands(buffer) {
  const n = new DataView(buffer).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, n))), T = { int16: Int16Array, uint16: Uint16Array, uint8: Uint8Array }, get = k => { const [at, size, type] = h.parts[k]; return new T[type](buffer, 4 + n + at, size); };
  shapes.clear(); for (const [k, o] of Object.entries(h.hands)) { const at = Float32Array.from(get(k + '.at'), v => v * h.scale), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setIndex(new THREE.BufferAttribute(get(k + '.faces'), 1)); weld(g);
    shapes.set(k, { ...o, at, out: g.attributes.normal.array, bone: get(k + '.bone'), pull: get(k + '.pull'), mask: get(k + '.mask'), faces: get(k + '.faces') }); }
  return file = h;
}
export async function fetchHands(base = '/cloth/') { if (file) return; const r = await fetch(base + 'hands.cloth'); if (!r.ok) throw Error('No hands.cloth'); unpackHands(await r.arrayBuffer()); }
export const handsReady = () => !!file;

/* Puts a hand together. `paint(m, p, n)` gives a point its colour and what it is made of, `swell` pushes it out along n, and `extras` are
   stiff parts, each [shape, colour, the bone it rides on]. m is [how open to the sky, palm, nail or panel on the back, seams, fingertips or thumb, how raised that panel is]. */
function build(H, side, name, base, paint, swell, extras = []) {
  const S = shapes.get(name), N = S.count, M = S.masks, pos = [[], [], []], nor = [[], [], []], col = [], made = [], idx = [], c = new THREE.Color(), dark = new THREE.Color(), m = Array(M).fill(0), W = new Float32Array(12);
  const drop = (T, p, n) => { for (let k = 0; k < 3; k++) { const w = T[k]; pos[k].push((w[0] * p.x + w[1] * p.y + w[2] * p.z + w[3]) * H * side, (w[4] * p.x + w[5] * p.y + w[6] * p.z + w[7]) * H, (w[8] * p.x + w[9] * p.y + w[10] * p.z + w[11]) * H); const x = w[0] * n.x + w[1] * n.y + w[2] * n.z, y = w[4] * n.x + w[5] * n.y + w[6] * n.z, z = w[8] * n.x + w[9] * n.y + w[10] * n.z, l = Math.hypot(x, y, z) || 1; nor[k].push(x / l * side, y / l, z / l); } };
  const p = V(), n = V(), T = [0, 1, 2].map(() => new Float32Array(12));
  for (let i = 0; i < N; i++) {
    p.fromArray(S.at, i * 3); n.fromArray(S.out, i * 3); for (let k = 0; k < M; k++) m[k] = S.mask[i * M + k] / 255;
    const [tone, stuff] = paint(m, p, n); if (swell) p.addScaledVector(n, swell(m, p, n));
    for (let k = 0; k < 3; k++) { W.fill(0); for (let j = 0; j < 4; j++) { const w = S.pull[i * 4 + j] / 255, B = S.moves[k][S.bone[i * 4 + j]]; if (w) for (let e = 0; e < 12; e++) W[e] += w * B[e]; } T[k].set(W); }
    drop(T, p, n); c.set(tone).multiplyScalar(mix(.42, 1, ease(m[0] * 1.25))); col.push(c.r, c.g, c.b); made.push(stuffId(stuff || base));
  }
  const F = S.faces; for (let i = 0; i < F.length; i += 3) side > 0 ? idx.push(F[i], F[i + 1], F[i + 2]) : idx.push(F[i], F[i + 2], F[i + 1]);
  for (const [g, tone, bone = 0] of extras) { const at = pos[0].length / 3, P = g.attributes.position, Q = g.attributes.normal, own = guess(tone), k = stuffId(g.userData.stuff || (own === 'plastic' ? base : own)); dark.set(tone);
    for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i); n.fromBufferAttribute(Q, i); drop(S.moves.map(x => x[bone]), p, n); col.push(dark.r, dark.g, dark.b); made.push(k); }
    const I = g.index ? g.index.array : Array.from({ length: P.count }, (_, i) => i); for (let i = 0; i < I.length; i += 3) side > 0 ? idx.push(at + I[i], at + I[i + 1], at + I[i + 2]) : idx.push(at + I[i], at + I[i + 2], at + I[i + 1]); g.dispose(); }
  const g = new THREE.BufferGeometry(), A = (a, s = 3) => new THREE.Float32BufferAttribute(a, s), off = (a, b) => A(a.map((v, i) => v - b[i])); g.setAttribute('position', A(pos[0])); g.setAttribute('normal', A(nor[0])); g.setAttribute('color', A(col)); g.setAttribute('stuff', A(made, 1)); g.setIndex(idx);
  g.morphTargetsRelative = true; g.morphAttributes.position = [off(pos[1], pos[0]), off(pos[2], pos[0])]; g.morphAttributes.normal = [off(nor[1], nor[0]), off(nor[2], nor[0])]; return g;
}

/* ---------- parts sewn on ---------- */
// The outline of the hand at height y, as a function of the angle round it.
function ring(name, y) {
  const { at } = shapes.get(name), n = 24, far = Array(n).fill(0), all = []; for (let i = 0; i < at.length; i += 3) if (Math.abs(at[i + 1] - y) < .005) all.push([at[i], at[i + 2]]);
  const x = all.reduce((v, p) => v + p[0], 0) / all.length, z = all.reduce((v, p) => v + p[1], 0) / all.length; for (const [a, b] of all) { const k = Math.floor((Math.atan2(b - z, a - x) / TAU + 1) * n) % n; far[k] = Math.max(far[k], Math.hypot(a - x, b - z)); }
  const mean = far.reduce((a, b) => a + b) / n, r = far.map((v, i) => v || (far[(i + 1) % n] + far[(i + n - 1) % n]) / 2 || mean), even = r.map((v, i) => Math.max(v, (r[(i + 1) % n] + r[(i + n - 1) % n] + 2 * v) / 4));
  return { x, z, back: even[0], at: (t, out) => { const f = ((t / TAU + 1) % 1) * n - .5, i = Math.floor(f), R = mix(even[(i + n) % n], even[(i + 1 + n) % n], ease(f - i)) + out; return [x + Math.cos(t) * R, z + Math.sin(t) * R]; } };
}
// A flat strap round the wrist with its pull tab on the back.
function strap(name, tone, { y = .006, wide = .0052, out = .0014, tab = true } = {}) {
  const o = ring(name, y), x = o.x + o.back, z = o.z, band = sheet(36, 8, (u, v) => { const r = v * TAU, [a, b] = o.at(u * TAU, out + .0011 * Math.cos(r)); return [a, y + Math.sin(r) * wide, b]; }, false);
  return [[of('webbing', band), tone], ...(tab ? [[of('webbing', put(lump(.0028, wide * 1.7, .019, 5, 12), x + out + .0016, y, z - .004)), tone], [put(lump(.0022, wide * .9, .0045, 5, 8), x + out + .0032, y, z + .004), shade(tone, .55)]] : [])];
}
// The open end of a glove: a rolled hem.
const hem = (name, tone, y = .034, r = .0017) => { const o = ring(name, y - .002); return [of('webbing', sheet(32, 6, (u, v) => { const q = v * TAU, [a, b] = o.at(u * TAU, .0012 + r * Math.cos(q)); return [a, y + Math.sin(q) * r * 1.4, b]; }, false)), tone]; };
// A wide cuff that goes over the sleeve, with a rolled edge.
const flare = (tone, edge, low, high, r0, r1, rough = () => 0) => [[sheet(26, 10, (u, v) => { const a = u * TAU, r = mix(r0, r1, ease(v)) + rough(a, v), inn = v > .92 ? .93 : 1; return [Math.sin(a) * r * .97 * inn, mix(low, high, Math.min(1, v * 1.04)), Math.cos(a) * r * 1.05 * inn]; }, false), tone], [put(new THREE.TorusGeometry(r1, .0032, 6, 26), 0, high, 0, Math.PI / 2, 0, 0, .97, 1.05, 1.3), edge]];
const tween = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), clamp(t)), edge = (v, at = .5, w = .12) => ease((v - at + w) / (2 * w));

/* ---------- each pair ---------- */
// A five finger glove. `fat` is extra padding, `palm`, `guard` (knuckles) and `tips` are the colours of its panels.
const five = (H, s, c, base, { fat = 0, palm, guard, tips, seam = .62, knit, extras = [] }) => build(H, s, 'glove', base, ([, p, g, line, t]) => { let tone = c, stuff = base; if (palm && p > .5) { tone = palm; stuff = 'suede'; } if (tips && t > .5) { tone = tips; stuff = 'leather'; } if (guard && g > .5) { tone = guard; stuff = 'plastic'; } return [shade(tone, mix(1, seam, line)), stuff]; }, ([, , , , , g], p) => fat * (p.y < -.01 ? 1 : .5) + (guard ? 0 : -.0014 * g) + (knit ? knit(p) : 0), extras);
const mitten = (H, s, c, base, { shape = 'mitt', fat = 0, palm, cap, one, swell = () => 0, seam = .6, extras = [] }) => build(H, s, shape, base, ([, p, k, line, t]) => { let tone = c, stuff = base; if (one && t > .5) tone = one; if (palm && p > .5) { tone = palm; stuff = 'suede'; } if (cap && k > .5) { tone = cap; stuff = 'leather'; } return [shade(tone, mix(1, seam, line)), stuff]; }, (m, p, n) => fat + (cap ? 0 : -.0011 * m[5]) + swell(m, p, n), extras);
const HANDS = {
  mitts: (H, s, c, trim) => mitten(H, s, c, 'nylon', { palm: shade(c, .72), extras: [...strap('mitt', trim), hem('mitt', trim)] }),
  puffy(H, s, c, trim) { // fat with down, stitched across
    const roll = p => p.y > .004 ? 0 : -.0042 * Math.abs(Math.cos((p.y + .006) / .0235 * Math.PI)) ** 7;
    return mitten(H, s, c, 'nylon', { seam: .9, swell: (m, p) => .0068 * ease((.012 - p.y) / .02) * (1 - .35 * m[4]) + roll(p), extras: strap('mitt', trim, { out: .0044 }) });
  },
  trigger: (H, s, c, trim) => mitten(H, s, c, 'leather', { shape: 'trigger', palm: shade(c, .7), one: trim, cap: shade(trim, .85), extras: [...strap('trigger', trim), hem('trigger', trim)] }),
  gloves: (H, s, c, trim) => five(H, s, c, 'nylon', { fat: .0004, palm: shade(c, .7), guard: trim, extras: [...strap('glove', trim, { out: .0028 }), hem('glove', trim)] }),
  pipe: (H, s, c, trim) => five(H, s, c, 'knit', { fat: -.0012, palm: shade(c, .7), tips: trim, extras: [...strap('glove', trim, { out: .001, wide: .0036, tab: false }), hem('glove', trim, .034, .0012)] }),
  work(H, s, c, trim) { // leather with a knitted wrist
    return build(H, s, 'glove', 'leather', ([, p, , line], at) => at.y > .006 ? [trim, 'knit'] : [shade(c, mix(p > .5 ? .8 : 1, .5, line)), 'leather'], ([, , , , , g], p) => p.y > .006 ? -.0012 + .0009 * Math.sin(Math.atan2(p.z, p.x) * 22) : .0003 - .0012 * g,
      [-.013, 0, .013].map(z => [put(new THREE.CapsuleGeometry(.0008, .03, 2, 5), .0158, -.034, z + .003, 0, 0, .06), shade(c, .5)])); // three lines of stitching down the back
  },
  gauntlet: (H, s, c, trim) => five(H, s, c, 'nylon', { fat: .001, palm: shade(c, .7), guard: shade(c, .6), extras: strap('glove', trim, { out: .0044 }) }),
  bones(H, s, c, trim) { // a skeleton's hand printed on the back
    const S = shapes.get('glove'), bone = '#eceae2', parts = [], stick = (a, b, up, r, on) => { const d = b.clone().sub(a), l = d.length(), g = new THREE.CapsuleGeometry(r, l * .56, 3, 7); d.normalize(); g.applyMatrix4(new THREE.Matrix4().makeBasis(up.clone().cross(d).negate(), d, V().crossVectors(up.clone().cross(d).negate(), d))); const m = a.clone().lerp(b, .5); g.translate(m.x, m.y, m.z); for (const [k, e] of [[a, .16], [b, -.16]]) { const o = new THREE.SphereGeometry(r * 1.45, 8, 6), q = k.clone().addScaledVector(d, e * l); o.translate(q.x, q.y, q.z); parts.push([of('plastic', o), bone, on]); } parts.push([of('plastic', g), bone, on]); };
    for (let b = 2; b < 16; b++) { const up = V(...S.back[b]), out = [.0082, .0076, .0068][(b - 1) % 3]; stick(V(...S.head[b]).addScaledVector(up, out), V(...S.tail[b]).addScaledVector(up, out - .0008), up, .0017, b); }
    for (const [b, x] of [[4, .0128], [7, .0145], [10, .0142], [13, .011]]) { const k = V(...S.head[b]); stick(V(x + .0012, -.016, k.z * .62 + .001), V(x - .0018, k.y + .006, k.z), V(1, 0, 0), .0017, 0); }
    return five(H, s, c, 'knit', { fat: -.0008, extras: [...parts, ...strap('glove', trim, { out: .001, wide: .0036, tab: false }), hem('glove', trim, .034, .0012)] });
  },
  burst(H, s, c, trim) { // rays printed across the palm and out along the fingers, made to be seen with an open hand
    const S = shapes.get('glove'), mark = '#f2f1ec', parts = [], P = [], M = S.masks; for (let i = 0; i < S.count; i++) if (S.out[i * 3] < -.25) P.push([S.at[i * 3], S.at[i * 3 + 1], S.at[i * 3 + 2], S.bone[i * 4]]);
    // The palm side of the glove at (y, z): how far out it is, and the bone that carries it.
    const skin = (y, z) => { let sum = 0, all = 0, best = 9, bone = 0; for (const p of P) { const d = (p[1] - y) ** 2 + (p[2] - z) ** 2; if (d < best) { best = d; bone = p[3]; } const w = 1 / (d + 2e-6) ** 2; sum += w; all += w * p[0]; } return best > 3e-5 ? null : [all / sum, bone]; };
    const line = (y0, z0, y1, z1, wide) => { const n = Math.max(1, Math.round(Math.hypot(y1 - y0, z1 - z0) / .004)); for (let i = 0; i < n; i++) { const a = [mix(y0, y1, i / n), mix(z0, z1, i / n)], b = [mix(y0, y1, (i + 1) / n), mix(z0, z1, (i + 1) / n)], p = skin(...a), q = skin(...b); if (!p || !q) continue;
      const A = V(p[0] - .0011, ...a), B = V(q[0] - .0011, ...b), d = B.clone().sub(A), l = d.length(); if (l > .012) continue; d.normalize(); const up = V(-1, 0, 0).addScaledVector(d, d.x).normalize(), g = new THREE.BoxGeometry(wide, l * 1.12, .0008); g.applyMatrix4(new THREE.Matrix4().makeBasis(V().crossVectors(d, up), d, up)); const m = A.lerp(B, .5); g.translate(m.x, m.y, m.z); parts.push([of('suede', g), mark, p[1]]); } };
    const mid = [-.034, .001]; for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, c_ = Math.cos(a), n = Math.sin(a); line(mid[0] + c_ * .0095, mid[1] + n * .0095, mid[0] + c_ * (i % 2 ? .021 : .027), mid[1] + n * (i % 2 ? .021 : .027), .0017); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, b = (i + 1) / 12 * TAU; line(mid[0] + Math.cos(a) * .0068, mid[1] + Math.sin(a) * .0068, mid[0] + Math.cos(b) * .0068, mid[1] + Math.sin(b) * .0068, .0013); }
    for (let b = 1; b < 16; b++) { const h = S.head[b], t = S.tail[b], y = k => mix(h[1], t[1], k), z = k => mix(h[2], t[2], k), L_ = Math.hypot(t[1] - h[1], t[2] - h[2]) || 1, u = -(t[2] - h[2]) / L_ * .0052, v = (t[1] - h[1]) / L_ * .0052; for (const k of [.25, .75]) line(y(k) - u, z(k) - v, y(k) + u, z(k) + v, .0015); } // bands across each finger
    return five(H, s, c, 'nylon', { fat: .0004, palm: shade(c, .9), extras: [...parts, ...strap('glove', trim, { out: .0028 }), hem('glove', trim)] });
  },
  paws(H, s, c, trim) { // a big furry bear's paw
    const S = shapes.get('mitt'), parts = [], fur = p => .0016 * Math.sin(p.z * 620 + p.y * 300) * Math.sin(p.y * 520 + p.x * 410), claw = '#efe9da';
    for (const b of [6, 9, 12, 15]) { const h = V(...S.head[b]), t = V(...S.tail[b]), up = V(...S.back[b]), d = t.clone().sub(h).normalize(), k = V().crossVectors(up, d), at = t.clone().addScaledVector(d, .0125).addScaledVector(up, .003), g = new THREE.ConeGeometry(.0042, .019, 8); g.applyMatrix4(new THREE.Matrix4().makeBasis(k, d, V().crossVectors(k, d))); g.translate(at.x, at.y, at.z); parts.push([of('plastic', g), claw, b]);
      const q = h.clone().lerp(t, .75).addScaledVector(up, -.0165), o = new THREE.SphereGeometry(1, 10, 8); o.scale(.0045, .0068, .0056); o.translate(q.x, q.y, q.z); parts.push([of('leather', o), trim, b]); }
    parts.push([of('leather', put(lump(.009, .03, .036, 2.4, 14), -.0235, -.044, .001)), trim]);
    return mitten(H, s, c, 'fleece', { fat: .0058, seam: 1, swell: (m, p) => fur(p), extras: parts });
  },
  bare: (H, s, c, trim, look) => { const skin = new THREE.Color(look.skin), light = tween(shade(skin, 1.12), '#e8b295', skin.r + skin.g + skin.b < .75 ? .3 : .12), nail = tween(skin, '#f3cdbb', .42), deep = shade(skin, .6); deep.r *= 1.12;
    return build(H, s, 'bare', 'skin', ([, palm, n, line]) => [tween(tween(tween(skin, light, palm), deep, line * .75), nail, n), n > .6 ? 'plastic' : 'skin'], null); }
};
// Wide cuffs that swallow the end of the sleeve. They ride on the forearm, so they stay straight when the wrist bends.
const CUFFS = {
  puffy: (c, trim) => flare(c, trim, -.012, .05, .031, .0555, (a, v) => .005 * Math.abs(Math.sin(v * Math.PI * 2))),
  gauntlet: (c, trim) => flare(c, trim, -.012, .066, .035, .06, (a, v) => .0014 * Math.sin(a * 6) * v),
  paws: c => flare(c, c, -.014, .04, .031, .052, (a, v) => .0022 * Math.sin(a * 11 + v * 30) * Math.sin(a * 5 - v * 20))
};
const tones = look => { const c = look.mitts; return [c, look.cuffs || (pale(c) ? shade(c, .45) : look.hands === 'mitts' || !look.hands ? '#0f1112' : pale(look.ink || '#ffffff') ? look.ink : '#d8d6cf')]; };
const MADE = { puffy: 'nylon', gauntlet: 'nylon', paws: 'fleece' };
export const cuff = (H, look) => CUFFS[look.hands] ? join(CUFFS[look.hands](...tones(look)), MADE[look.hands]).scale(H, H, H) : null;
export const PAIRS = Object.keys(HANDS);
// A plain stand-in, for when hands.cloth couldn't be loaded.
const plain = (H, side, tone) => join([[put(new THREE.SphereGeometry(1, 14, 12), 0, -.034, .002, 0, 0, 0, .019, .046, .027), tone], [put(new THREE.SphereGeometry(1, 12, 10), side * -.006, -.03, .028, -.5, 0, 0, .0105, .024, .0115), tone]], 'nylon').scale(H, H, H);
// One hand. side is 1 for the rider's left, -1 for the right.
export function mitt(H, side, look) {
  const [c, trim] = tones(look); return file ? (HANDS[look.hands] || HANDS.mitts)(H, side, c, trim, look) : plain(H, side, look.hands === 'bare' ? look.skin : c);
}
// Points on the closed and the hooked hand, from the wrist: the middle of a held pole, and the edge the fingers are hooked round.
export const HOLD = [-.0198, -.0575, .004], EDGE = [-.0125, -.0700, .002];
