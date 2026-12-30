/* Hats and extras: everything from the wardrobe that sits on top of the helmet, goggles and clothes in kit.js and body.js.
   Head sizes are in body heights before rider.js scales the head by .88. Extras are placed on the real surface of the jacket, so they fit any build. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import { of } from './stuff.js';
import { along, across, all } from './dangle.js';
import { LIDS, MADE_OF, COVERS, ownTone } from './headgear.js';
export { COVERS };
import { V, clamp, mix, ease, put, sheet, join, shell, brim, lump, yoke, fabricOf } from './kit.js';
const TAU = Math.PI * 2, dark = '#111315', shade = (c, k) => new THREE.Color(c).multiplyScalar(k);
// A ball of fleece or fur
const fluff = (r, amp = .12, seg = 18) => { const g = new THREE.SphereGeometry(r, seg, seg - 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r, k = 1 + amp * Math.sin(x * 9 + y * 5) * Math.sin(y * 11 + z * 4) * Math.sin(z * 9 + x * 3); p.setXYZ(i, x * r * k, y * r * k, z * r * k); } g.computeVertexNormals(); return of('fleece', g); };
/* Fur: hundreds of thin hairs, each a three-sided spike, so the outline is ragged like the real thing. `at(i)` gives [root, direction, length, width]. */
const fur = (n, at) => { const pos = [], nor = [], idx = []; for (let i = 0; i < n; i++) { const [p, d, len, w] = at(i), k = pos.length / 3; d.normalize(); const a = V(d.z, .3, -d.x).cross(d).normalize(), b = V().crossVectors(d, a);
    for (let j = 0; j < 3; j++) { const t = j / 3 * TAU + i, q = V().addScaledVector(a, Math.cos(t)).addScaledVector(b, Math.sin(t)), m = q.clone().multiplyScalar(.45).add(d).normalize(); pos.push(p.x + q.x * w, p.y + q.y * w, p.z + q.z * w); nor.push(m.x, m.y, m.z); }
    pos.push(p.x + d.x * len, p.y + d.y * len, p.z + d.z * len); nor.push(d.x, d.y, d.z); idx.push(k, k + 1, k + 3, k + 1, k + 2, k + 3, k + 2, k, k + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return of('hair', g); };
const luck = i => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); }, sphereAt = (i, n) => { const y = 1 - (i + .5) / n * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996; return V(Math.cos(a) * r, y, Math.sin(a) * r); }; // the same every time
const round = a => Math.abs(((a + Math.PI * 3) % TAU) - Math.PI) / Math.PI; // 0 at the front, 1 at the back
const SX = .0735, SY = .092, SZ = .0815; // a soft hat follows the head closely
const skull = (a, y, k = 1) => { const r = Math.sqrt(Math.max(0, 1 - (y / SY) ** 2)) * k; return [Math.sin(a) * SX * r, y, Math.cos(a) * SZ * r - .002]; };

/* KIOSK lettering for hats, in strokes from [x, y] to [x, y] on a letter one high. The first K faces backwards, as on the shop's mark. */
const K = [[0, 0, 0, 1], [0, .45, .55, 1], [.14, .56, .58, 0]], LETTERS = [[K.map(([a, b, d, e]) => [.55 - a, b, .55 - d, e]), .55], [[[.05, 0, .05, 1]], .1], [[[0, .1, 0, .9], [.6, .1, .6, .9], [.1, 0, .5, 0], [.1, 1, .5, 1]], .6], [[[0, .55, 0, .92], [.05, 1, .5, 1], [.05, .52, .47, .48], [.52, .08, .52, .45], [0, 0, .47, 0]], .52], [K, .55]];
const stroke = ([a, b, d, e], size, thick, deep) => put(new THREE.BoxGeometry(Math.hypot(d - a, e - b) * size + thick * .8, thick, deep), (a + d) / 2 * size, (b + e) / 2 * size, 0, 0, 0, Math.atan2(e - b, d - a));
const word = ink => { const size = .0135, wide = LETTERS.reduce((n, [, w]) => n + w + .26, -.26), l = []; let x = -wide / 2; // across the front of a beanie's cuff, following its curve
  for (const [strokes, w] of LETTERS) { const a = (x + w / 2) * size / .0895; for (const s of strokes) { const g = stroke(s, size, .0024, .0016); g.translate(-w / 2 * size, -size / 2, 0); l.push([put(g, Math.sin(a) * (SX * 1.045 + .0062), .0475, Math.cos(a) * (SZ * 1.045 + .0062) - .003, 0, a), ink]); } x += w + .26; }
  return l; };
const badge = (c, ink) => { // the round K on a cap, which sits at the back here because the cap is worn backwards
  const disc = put(new THREE.CylinderGeometry(.0165, .0165, .0025, 32), 0, 0, 0, Math.PI / 2), l = [[disc, ink]]; for (const s of K) { const g = stroke(s, .0175, .0034, .0012); g.translate(-.0052, -.0087, .0016); l.push([g, c]); }
  return l.map(([g, tone]) => { g.rotateX(-.42); g.rotateY(Math.PI); g.translate(0, .064, -.0815); return [g, tone]; }); };

/* ---------- hats ---------- each returns the parts of one mesh, or nothing for the plain helmet from kit.js */
const HATS = {
  beanie(c, look) {
    const edge = a => mix(.034, -.024, ease((round(a) - .22) / .3)), rib = a => (Math.abs(Math.sin(a * 21)) - .55) * .0026, slack = (a, v) => (.0022 * Math.sin(a * 2 + v * 7 + .6) + .0012 * Math.sin(a * 5 - v * 11)) * Math.sin(clamp(v * 1.05) * Math.PI); // knitted ribs, and the folds of a hat that isn't pulled tight
    const crown = sheet(210, 18, (u, v) => { const a = u * TAU, e = edge(a) + .012, y = mix(SY * 1.05, e, 1 - Math.cos(v * Math.PI / 2)), r = Math.sin(Math.min(1, v * 1.08) * Math.PI / 2) ** .8, k = rib(a) * Math.min(1, v * 2.2) + slack(a, v); return [Math.sin(a) * (SX * 1.035 * r + k), y + (1 - v) * .004 - .003 * Math.exp(-((v / .09) ** 2)), Math.cos(a) * (SZ * 1.03 * r + k) - .003 - (1 - v) * .012]; }, true);
    const cuff = sheet(210, 10, (u, v) => { const a = u * TAU, b = v * TAU, e = edge(a) + .0012 * Math.sin(a * 3 + 1), t = .0052, r = 1.045 + rib(a) * 7; return [Math.sin(a) * (SX * r + Math.cos(b) * t), e + .013 + Math.sin(b) * .0155, Math.cos(a) * (SZ * r + Math.cos(b) * t) - .003]; }, false);
    const tag = put(new THREE.BoxGeometry(.017, .011, .0016), .034, .046, .0825, -.05, .42);
    return [[crown, c], [cuff, shade(c, .84)], ...(look?.hatInk ? word(look.hatInk) : [[tag, '#e9e6dc']])];
  },
  pom(c, look) { const l = HATS.beanie(c); l[1][1] = look.second || look.deck; const at = V(0, SY + .022, -.016), n = 1000; l.push([flick(put(new THREE.SphereGeometry(.018, 14, 10), at.x, at.y, at.z), 'pom'), shade(look.ink, .7)]); for (const half of [0, 1]) l.push([flick(fur(n / 2, j => { const i = j * 2 + half, d = sphereAt(i, n), o = V(luck(i) - .5, luck(i + 7) - .5, luck(i + 19) - .5).multiplyScalar(.5); return [at.clone().addScaledVector(d, .0165), d.add(o), .0085 + .0035 * luck(i + 3), .0027]; }), 'pom'), half ? look.ink : shade(look.ink, .82)]); return l; },
  cap(c, look) {
    const low = a => mix(.034, .012, ease((round(a) - .2) / .4)) + .0165 * Math.exp(-((round(a) / .115) ** 4)); // worn backwards, so the gap over the strap is at the front
    const at = (a, v, out = 0) => { const e = low(a), y = mix(SY * 1.0, e, 1 - Math.cos(v * Math.PI / 2)), r = Math.sin(v * Math.PI / 2) ** .8, pinch = .0016 * Math.exp(-((Math.sin(a * 3) / .16) ** 2)) * r, slack = .0011 * Math.sin(a * 5 + v * 9) * Math.sin(v * Math.PI); return [Math.sin(a) * (SX * 1.045 * r - pinch + slack + out), y + out * .5, Math.cos(a) * (SZ * 1.04 * r - pinch + slack + out) - .003]; };
    const crown = sheet(108, 18, (u, v) => at(u * TAU, v), true), sewn = Array.from({ length: 6 }, (_, i) => [of('webbing', sheet(3, 14, (u, v) => at(i * TAU / 6 + (u - .5) * .05 / Math.max(.25, v), .06 + v * .94, .0004), true)), shade(c, .8)]), hem = [of('webbing', sheet(108, 1, (u, v) => at(u * TAU, .955 + v * .045, .0008), true)), shade(c, .86)];
    const peak = lay => sheet(22, 8, (u, v) => { const x = (u - .5) * 2, a = Math.PI + x * .88, [px, , pz] = skull(a, .012, 1.05), out = v * .058 * Math.sqrt(Math.max(0, 1 - x * x * .92)); return [px * (1 + v * .04), .016 - out * .3 - x * x * .012 * v - lay * .0022, pz - out]; }, !!lay);
    const strap = sheet(16, 1, (u, v) => skull((u - .5) * 1.1, .036 + (v - .5) * .009, 1.075), false);
    return [[crown, c], ...sewn, hem, ...(look.hatInk ? badge(c, look.hatInk) : []), [peak(0), look.hatInk ? c : look.jacket], [peak(1), shade(look.hatInk ? c : look.jacket, .6)], [strap, shade(c, .6)], [put(new THREE.SphereGeometry(.0055, 10, 8), 0, SY * 1.02, -.003, 0, 0, 0, 1, .6, 1), look.hatInk ? c : look.jacket]];
  },
  bucket(c) {
    const e = .044, crown = sheet(52, 10, (u, v) => { const a = u * TAU, t = clamp(v * 1.6), s = clamp((v - .42) / .58), r = mix(0, .92, Math.sqrt(t)) + s * .17; return [Math.sin(a) * SX * r, SY * 1.03 - .006 * t * t - s * (SY * 1.03 - .006 - e), Math.cos(a) * SZ * r - .003]; }, true);
    const edge = (a, v) => { const r = 1.09 + v * .36, wave = Math.sin(a * 2 + .6) * .004 * v + Math.sin(a * 5) * .0016 * v; return [Math.sin(a) * SX * r, e - v * .024 + wave, Math.cos(a) * SZ * r - .003]; }, rim = (lay, flip) => sheet(96, 6, (u, v) => { const p = edge(u * TAU, v); p[1] -= lay; return p; }, flip);
    const band = sheet(52, 1, (u, v) => { const a = u * TAU, r = 1.1 - v * .012; return [Math.sin(a) * SX * r, e + v * .012, Math.cos(a) * SZ * r - .003]; }, false);
    const rows = [.22, .42, .62, .82, .97].map(s => [of('webbing', sheet(96, 1, (u, v) => { const [x, y, z] = edge(u * TAU, s + v * .035); return [x, y + .0007, z]; }, true)), shade(c, .72)]); // stitched rows
    return [[crown, c], [rim(0, true), c], [rim(.0016, false), shade(c, .62)], [band, shade(c, .8)], ...rows];
  },
  trapper(c) {
    const hair = '#e6dcc8', under = shade(hair, .72), crown = sheet(48, 12, (u, v) => { const a = u * TAU, y = mix(SY * 1.08, .028, 1 - Math.cos(v * Math.PI / 2)), r = Math.sin(v * Math.PI / 2) ** .75 * 1.1; return [Math.sin(a) * SX * r, y, Math.cos(a) * SZ * r - .003]; }, true);
    const roll = sheet(72, 10, (u, v) => { const a = u * TAU, b = v * TAU, back = ease((round(a) - .25) / .3), t = .0095 + .0022 * Math.sin(a * 19 + b * 2) * Math.sin(b * 3 + a * 7), h = mix(.017, .013, back); return [Math.sin(a) * (SX * 1.12 + Math.cos(b) * t), mix(.05, .022, back) + Math.sin(b) * h, Math.cos(a) * (SZ * 1.1 + Math.cos(b) * t) - .003]; }, false);
    const l = [[crown, c], [of('fleece', roll), under]], tuft = i => V(luck(i) - .5, luck(i + 7) - .5, luck(i + 19) - .5).multiplyScalar(.8);
    for (const half of [0, 1]) l.push([fur(900, j => { const i = j * 2 + half, a = i * 2.39996, b = luck(i + 3) * 4.6 - 1.5, back = ease((round(a) - .25) / .3), d = V(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)); return [V(Math.sin(a) * (SX * 1.12 + Math.cos(b) * .009), mix(.05, .022, back) + Math.sin(b) * mix(.0165, .0125, back), Math.cos(a) * (SZ * 1.1 + Math.cos(b) * .009) - .003), d.add(tuft(i)), .0075 + .0045 * luck(i + 5), .0026]; }), half ? hair : shade(hair, .86)]); // fur all along the front and round the back
    for (const s of [1, -1]) l.push(...[[put(fluff(1, .09, 20), s * .079, -.032, -.006, 0, 0, s * .1, .0135, .05, .036), under], [fur(520, i => { const d = sphereAt(i, 520); if (d.x * s > .2) d.x *= -1; const n = V(d.x * .8, d.y * .6, d.z).add(tuft(i)); return [V(s * .079 + d.x * .0125, -.032 + d.y * .048, -.006 + d.z * .035), n, .0075 + .004 * luck(i + 5), .0026]; }), hair], [put(lump(.008, .088, .056, 3), s * .0925, -.03, -.006, 0, 0, s * .1), c], [put(new THREE.CylinderGeometry(.0016, .0016, .04, 5), s * .088, -.095, 0), dark]].map(([g, k]) => [flick(g, s > 0 ? 'flapR' : 'flapL'), k]));
    return l;
  },
  hood(c, look) { // the jacket's own hood, up over the helmet
    const cloth = yoke(look), edge = a => mix(.052, -.14, ease((round(a) - .345) / .13));
    const skin = (a, y, k = 1) => { const back = ease((round(a) - .45) / .4), r = y > 0 ? Math.sqrt(Math.max(0, 1 - (y / .103) ** 2)) : 1 - .1 * ease(-y / .14), f = Math.sin(a * 6 + y * 45 + Math.sin(y * 70)) * .0024 * ease((.06 - y) / .06) + Math.sin(y * 130 + a * 3) * .002 * back * ease(-y / .05); return [Math.sin(a) * (.0985 * r * k + f), y + .003, Math.cos(a) * (.109 * r * k + f) - .007 - back * .01 * (1 - ease(-y / .1))]; };
    const cover = sheet(120, 30, (u, v) => { const a = u * TAU, e = edge(a), y = v < .5 ? .103 * Math.cos(Math.acos(clamp(Math.max(e, 0) / .103, -1, 1)) * v * 2) : mix(Math.max(e, 0), e, (v - .5) * 2); return skin(a, y); }, true);
    const lining = sheet(120, 8, (u, v) => { const a = u * TAU; return skin(a, edge(a) + v * .03, .985 - v * .03); }, false);
    const rim = Array.from({ length: 90 }, (_, i) => { const a = i / 90 * TAU; return V(...skin(a, edge(a), 1.01)); });
    return [[cover, cloth], [lining, shade(cloth, .4)], [new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim, true), 200, .0058, 7, true), shade(cloth, .86)]];
  },
  ears(c, look) { // a fleece cover stretched over the helmet
    const cover = sheet(56, 16, (u, v) => { const a = u * TAU, e = brim(a) - .002, y = v < .9 ? .088 * Math.cos(Math.acos(clamp(e / .088, -1, 1)) * v / .9) : e, n = 1 + .012 * Math.sin(a * 23 + y * 300) * Math.sin(y * 420 + a * 9), p = shell(a, y, v < .9 ? 1.05 * n : 1.05 - (v - .9) * .9); p[1] += .004 * (1 - v); return p; }, true), l = [[cover, c]];
    for (const s of [1, -1]) l.push([put(fluff(1, .06, 18), s * .052, .088, -.008, -.12, 0, -s * .5, .023, .036, .0125), c], [put(new THREE.SphereGeometry(1, 14, 10), s * .053, .087, .0005, -.12, 0, -s * .5, .0135, .0245, .007), look.mask]);
    return l;
  },
  mohawk(c, look) { // stiff bristles over the crown, front to back
    const tone = look.trim || look.deck, l = [HATS.ears(c, look)[0]];
    for (let i = 0; i < 30; i++) { const t = i / 29, f = mix(-.75, 1.95, t), tall = .03 + .032 * Math.sin(Math.min(1, t * 1.15 + .12) * Math.PI), x = (i % 3 - 1) * .0065, k = .088 + tall * .42; l.push([put(new THREE.ConeGeometry(.0105, tall + .012, 6), x, Math.cos(f) * k, -Math.sin(f) * k * 1.08 - .004, -f, 0, x * -9, .8, 1, 1), i % 3 === 1 ? tone : shade(tone, .82)]); }
    return l;
  },
  dino(c, look) { // plates down the back and two big eyes on top
    const tone = look.trim || look.ink, l = [HATS.ears(c, look)[0]];
    for (let i = 0; i < 7; i++) { const f = mix(-.35, 2.05, i / 6), tall = [.026, .036, .043, .043, .036, .029, .021][i], k = .086 + tall * .4; l.push([put(new THREE.ConeGeometry(tall * .52, tall, 4), 0, Math.cos(f) * k, -Math.sin(f) * k * 1.08 - .004, -f, 0, 0, .34, 1, 1), tone]); }
    for (const s of [1, -1]) l.push([put(new THREE.SphereGeometry(.0165, 16, 12), s * .034, .079, .04), shade(c, .85)], [put(new THREE.SphereGeometry(.0128, 14, 10), s * .036, .0815, .0475), '#f7f6f1'], [put(new THREE.SphereGeometry(.0062, 10, 8), s * .0365, .083, .0565), dark]);
    return l;
  },
  bunny(c, look) { // two long ears, one of them flopped over
    const l = [HATS.ears(c, look)[0]], ear = (s, flop) => { const p = bunnyEar(s, flop), k = s > 0 ? 'earR' : 'earL', w = t => .0205 * Math.sin(Math.min(1, t * .9 + .13) * Math.PI) ** .6;
      const half = (d, thin) => sheet(8, 16, (u, v) => { const q = p(v), e = p(Math.max(0, v - .03)), f = p(Math.min(1, v + .03)), L = Math.hypot(f[0] - e[0], f[1] - e[1]), a = (u - .5) * Math.PI, side = Math.sin(a) * w(v) * thin; return [q[0] + side * (f[1] - e[1]) / L, q[1] - side * (f[0] - e[0]) / L, q[2] + Math.cos(a) * d * w(v) / .02]; }, d < 0);
      l.push([flick(half(.006, 1), k), c], [flick(half(-.007, 1), k), c], [flick(half(.0072, .62), k), look.trim || '#f0a6b8']); };
    ear(1, 0); ear(-1, 1); return l;
  },
  prop(c, look) { // a beanie in two colours with a propeller on top
    const tone = look.trim || look.deck, l = HATS.beanie(c); l.pop(); l[1][1] = tone;
    for (let i = 0; i < 4; i++) l.push([sheet(12, 12, (u, v) => { const a = (i + u * .5) * TAU / 4, y = mix(SY * 1.055, .05, 1 - Math.cos(v * Math.PI / 2)), r = Math.sin(Math.min(1, v * 1.08) * Math.PI / 2) ** .8 * 1.06; return [Math.sin(a) * SX * r, y + (1 - v) * .004, Math.cos(a) * SZ * r - .003 - (1 - v) * .012]; }, true), tone]);
    l.push([put(new THREE.CylinderGeometry(.0022, .0022, .03, 6), 0, SY + .018, -.015), dark], [put(new THREE.SphereGeometry(.0052, 10, 8), 0, SY + .034, -.015), '#f3c62f']);
    for (const s of [1, -1]) l.push([flick(put(lump(.05, .0035, .02, 2.6, 14), s * .028, SY + .032, -.015, s * .4, .5), 'blades'), s > 0 ? '#c8432b' : '#35a7c9']);
    return l;
  }
};
export const soft = look => ['none', 'prop', 'beanie', 'pom', 'cap', 'bucket', 'trapper', 'cone', ...COVERS].includes(look.hat);
const MADE = { beanie: 'knit', pom: 'knit', prop: 'knit', cap: 'canvas', bucket: 'denim', trapper: 'leather', ears: 'fleece', mohawk: 'fleece', dino: 'fleece', bunny: 'fleece' };
// The parts of a hat that move by themselves are kept in `userData.loose`, for dangle.js.
export function hat(H, look) {
  const f = HATS[look.hat] || LIDS[look.hat], l = f && f(ownTone(look) || look.helmet, look); if (!l) return null; const made = MADE[look.hat] || MADE_OF[look.hat] || fabricOf(look), free = new Map();
  for (const [g, c] of l) { const k = g.userData.loose; if (k) { if (!free.has(k)) free.set(k, []); free.get(k).push([g.scale(H, H, H), c]); } }
  const geo = join(l.filter(([g]) => !g.userData.loose), made).scale(H, H, H); geo.userData.loose = [...free].map(([k, parts]) => { const { nodes, feel, rigid } = LOOSE[k], n = nodes.map(({ at, most, ...m }) => ({ ...m, at: at.map(v => v * H), on: 'head', most: (most || 0) * H })); return { parts, nodes: n, bind: rigid ? all(0) : along(n), feel: { ghost: true, ...feel }, base: made }; });
  return geo;
}
const flick = (g, k) => { g.userData.loose = k; return g; };
const bunnyEar = (s, flop) => t => { const b = flop * ease((t - .45) / .4); return [s * (.034 + t * .016 + b * .045), .078 + t * .125 - b * .075 * t, -.012 - t * .012 + b * .012]; };
const LOOSE = {
  earR: { nodes: [0, .2, .4, .6, .8, 1].map((t, i) => ({ at: bunnyEar(1, 0)(t), ...(i ? { spring: 40 - i * 5, float: .3 } : { hold: 1 }) })), feel: { air: .11, calm: 2.2, flap: .5 } },
  earL: { nodes: [0, .2, .4, .6, .8, 1].map((t, i) => ({ at: bunnyEar(-1, 1)(t), ...(i ? { spring: 36 - i * 5.4, float: .3 } : { hold: 1 }) })), feel: { air: .13, calm: 1.8, flap: .6 } },
  flapR: { nodes: [{ at: [.086, .012, -.006], hold: 1 }, { at: [.0925, -.07, -.006], spring: 12, most: .06, float: .3 }], feel: { air: .16, calm: 1.6, flap: .5 }, rigid: true },
  flapL: { nodes: [{ at: [-.086, .012, -.006], hold: 1 }, { at: [-.0925, -.07, -.006], spring: 12, most: .06, float: .3 }], feel: { air: .16, calm: 1.6, flap: .5 }, rigid: true },
  pom: { nodes: [{ at: [0, SY, -.016], hold: 1 }, { at: [0, SY + .03, -.016], spring: 30, most: .012, float: 0 }], feel: { air: .05, calm: 5, flap: .3 }, rigid: true },
  blades: { nodes: [{ at: [0, SY + .032, -.015], hold: 1, turns: true }], rigid: true }
};

/* ---------- extras ---------- */
// The front (or back) of the jacket at x, y, worked out from the sculpted body itself.
export function surface(geo, h) {
  const p = geo.attributes.position, c = geo.attributes.cloth, w = geo.attributes.wear, front = [], back = [];
  for (let i = 0; i < p.count; i++) if ((!c || c.getX(i) > 0) && w.getZ(i) < .3) (p.getZ(i) > 0 ? front : back).push(p.getX(i), p.getY(i), p.getZ(i));
  if (!c) for (const l of [front, back]) { // draped cloth has a lining and folds: keep only what shows on the outside
    const far = new Map(), cell = .022 * h, at = (x, y) => Math.round(x / cell) * 4096 + Math.round(y / cell), out = []; for (let i = 0; i < l.length; i += 3) { const k = at(l[i], l[i + 1]); far.set(k, Math.max(far.get(k) || 0, Math.abs(l[i + 2]))); }
    for (let i = 0; i < l.length; i += 3) if (Math.abs(l[i + 2]) > far.get(at(l[i], l[i + 1])) - .008 * h) out.push(l[i], l[i + 1], l[i + 2]); l.length = 0; for (const v of out) l.push(v); }
  return (x, y, s = 1) => { const l = s > 0 ? front : back; let sum = 0, n = 1e-9; for (let i = 0; i < l.length; i += 3) { const d = (l[i] - x) ** 2 + (l[i + 1] - y) ** 2, k = 1 / (d * d + 1e-10); sum += l[i + 2] * k; n += k; } return sum / n; };
}
// How far the jacket reaches round the waist at height y, for each direction (0 is the front).
function girth(geo, y, h) {
  const p = geo.attributes.position, w = geo.attributes.wear, N = 40, R = new Float32Array(N); for (let i = 0; i < p.count; i++) if (w.getZ(i) < .3 && Math.abs(p.getY(i) - y) < .022 * h) { const k = Math.round(Math.atan2(p.getX(i), p.getZ(i)) / TAU * N + N) % N; R[k] = Math.max(R[k], Math.hypot(p.getX(i), p.getZ(i))); }
  const fill = k => R[(k + N) % N] || Math.max(R[(k + 1) % N], R[(k + N - 1) % N]) || .12 * h, soft = k => (fill(k - 1) + fill(k) * 2 + fill(k + 1)) / 4; return a => { const x = ((a / TAU) % 1 + 1) % 1 * N, i = Math.floor(x); return mix(soft(i), soft(i + 1), x - i); };
}
// A flat strap through points given as [x, y, z], w wide
const strap = (pts, w, lift = 0) => { const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), n = 40, P = c.getSpacedPoints(n); const at = i => P[clamp(i, 0, n)];
  const rows = P.map((p, i) => { const t = at(i + 1).clone().sub(at(i - 1)).normalize(), out = V(p.x * .55, 0, p.z).normalize(), side = V().crossVectors(t, out).normalize(); return { p, side, out: V().crossVectors(side, t).normalize() }; });
  return of('webbing', sheet(n, 6, (u, v) => { const { p, side, out } = rows[Math.round(u * n)], a = v * TAU; const q = p.clone().addScaledVector(side, Math.cos(a) * w / 2).addScaledVector(out, lift + Math.sin(a) * w * .14); return [q.x, q.y, q.z]; }, false)); };

/* Gives carried things the same bend as the jacket under them, so a strap follows a curled back. A part with a third entry is stiff and moves as one, with the cloth at that height. */
const SPINE = [0, 1, 10, 11];
export function riding(geo, h) {
  const p = geo.attributes.position, w = geo.attributes.wear, I = geo.attributes.skinIndex, W = geo.attributes.skinWeight, N = 48, lo = -.12 * h, hi = .3 * h, rows = Array.from({ length: N }, () => [0, 0, 0, 0]), bin = y => Math.round(clamp((y - lo) / (hi - lo)) * (N - 1));
  for (let i = 0; i < p.count; i++) if (w.getZ(i) < .3 && Math.abs(p.getX(i)) < .08 * h && p.getY(i) < hi) { const row = rows[bin(p.getY(i))]; for (let k = 0; k < 4; k++) { const s = SPINE.indexOf(I.getComponent(i, k)); if (s >= 0) row[s] += W.getComponent(i, k); } }
  // draped cloth also crumples when the rider bends: find how far it moves, in a grid over the front and back
  const D = geo.attributes.dpos, C = 14, grid = D && Array.from({ length: C * C * 2 }, () => [0, 0, 0, 0]), slot = (x, y, z) => { const a = Math.round(clamp((x / h + .13) / .26) * (C - 1)), b = Math.round(clamp((y - lo) / (hi - lo)) * (C - 1)); return [a, b, z > 0 ? 0 : 1]; };
  if (D) { for (let i = 0; i < p.count; i++) if (w.getZ(i) < .3 && p.getY(i) < hi) { const [a, b, f] = slot(p.getX(i), p.getY(i), p.getZ(i)), c = grid[(f * C + b) * C + a]; c[0] += D.getX(i); c[1] += D.getY(i); c[2] += D.getZ(i); c[3]++; } }
  const shift = (x, y, z) => { const [a, b, f] = slot(x, y, z), o = [0, 0, 0, 0]; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const c = a + i >= 0 && a + i < C && b + j >= 0 && b + j < C && grid[(f * C + b + j) * C + a + i], k = i || j ? 1 : 3; if (c) for (let n = 0; n < 4; n++) o[n] += c[n] * k; } return o[3] ? [o[0] / o[3], o[1] / o[3], o[2] / o[3]] : [0, 0, 0]; };
  let last = [1, 0, 0, 0]; const share = rows.map(r => { const t = r[0] + r[1] + r[2] + r[3]; return last = t ? r.map(v => v / t) : last; });
  return { share: y => share[bin(y)], shift: (x, y, z) => D ? shift(x, y, z) : [0, 0, 0], D };
}
function follow(parts, ride) {
  const { share, shift, D } = ride, ids = [], shares = [], moves = [];
  for (const [g, , y] of parts) { const q = g.attributes.position; let one; if (D && y !== undefined) { g.computeBoundingSphere(); const c = g.boundingSphere.center; one = shift(c.x, y, c.z); } for (let i = 0; i < q.count; i++) { ids.push(...SPINE); shares.push(...share(y ?? q.getY(i))); moves.push(...(D ? one || shift(q.getX(i), q.getY(i), q.getZ(i)) : [0, 0, 0])); } }
  const out = join(parts, 'canvas'); out.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(ids, 4)); out.setAttribute('skinWeight', new THREE.Float32BufferAttribute(shares, 4)); out.setAttribute('dpos', new THREE.Float32BufferAttribute(moves, 3)); return out;
}

/* Builds what the rider carries. `body` parts bend with the jacket, `loose` pieces move by themselves (dangle.js), `head` parts sit on the hat. */
export function extras(H, T, look, geo) {
  const loose_ = look.draped ? .009 : 0, on = k => look.extras.includes(k), z = surface(geo, H), body = [], brush = [], head = [], cap = [], stiff = (from, y) => { for (let i = from; i < body.length; i++) body[i][2] = y * h; }, h = H, F = (x, y, out = .004) => [x * h, y * h, z(x * h, y * h) + (out + loose_) * h], B = (x, y, out = .004) => [x * h, y * h, z(x * h, y * h, -1) - (out + loose_) * h];
  const [rise, wider] = look.yoke || [0, 1], top = T + (look.draped ? .012 : .004) + rise, sx = (look.draped ? .092 : .062) * wider; // where a strap crosses the shoulder
  let n0 = 0;
  const ride = geo && riding(geo, H), loose = [], back = look.hang || [T + .02, -.118, -.055, -.115], N3 = (x, y, zz, more) => ({ at: [x, y, zz], on: ride.share(y), move: ride.shift(x, y, zz), ...more });
  // Takes the parts added since `from` off the jacket and lets them swing: from a pin, or bouncing on the spot like a loaded bag.
  const off = from => body.splice(from).map(([g, c]) => [g, c]), pinned = (parts, pin, tip, feel, more, base) => loose.push({ parts, nodes: [N3(...pin, { hold: 1 }), N3(...tip, more)], bind: all(0), feel, base }), bounce = (parts, at, spring, most, tilt, base) => loose.push({ parts, nodes: [N3(...at, { spring, most: most * h, tilt, float: 0 })], bind: all(0), feel: { air: .02, calm: spring * .55, flap: .2, ghost: true }, base }), line = (parts, nodes, feel, base) => loose.push({ parts, nodes, bind: along(nodes), feel, base });
  if (on('pack')) {
    const c = look.trim || look.pack || look.ink, d = z(0, .12 * h, -1) - (look.draped ? .026 : .034) * h, k = shade(c, .72);
    n0 = body.length; body.push([put(lump(.148 * h, .235 * h, .078 * h, 5, 26), 0, .108 * h, d), c], [put(lump(.118 * h, .09 * h, .034 * h, 5), 0, .056 * h, d - .042 * h), k], [put(lump(.15 * h, .05 * h, .084 * h, 4), 0, .212 * h, d), k],
      [put(new THREE.BoxGeometry(.09 * h, .0035 * h, .003 * h), 0, .083 * h, d - .0595 * h), dark], [put(new THREE.TorusGeometry(.014 * h, .003 * h, 5, 14, Math.PI), 0, .235 * h, d + .02 * h), dark]);
    // two straps with buckles over the front and a pull on the pocket zip
    for (const s of [1, -1]) body.push([of('webbing', put(new THREE.BoxGeometry(.011 * h, .118 * h, .003 * h), s * .043 * h, .15 * h, d - .0405 * h, .03)), dark], [put(lump(.017 * h, .013 * h, .007 * h, 4, 12), s * .043 * h, .165 * h, d - .043 * h), '#24282c'], [of('webbing', put(new THREE.BoxGeometry(.03 * h, .009 * h, .003 * h), s * .0745 * h, .07 * h, d, 0, Math.PI / 2)), dark]);
    body.push([put(new THREE.TorusGeometry(.0052 * h, .0011 * h, 5, 12), .043 * h, .076 * h, d - .061 * h), '#b9bec2']);
    { bounce(off(n0), [0, .12 * h, d], 17, .017, 1.6);
      // the spare ends of the straps, which hang from the bottom corners and whip about
      for (const s of [1, -1]) { const len = s > 0 ? .085 : .062, p = [s * .062 * h, .012 * h, d + .012 * h], nodes = Array.from({ length: 5 }, (_, i) => N3(p[0] + s * .002 * h * i, p[1] - len * h * i / 4, p[2], i ? {} : { hold: 1 })); line([[of('webbing', put(new THREE.BoxGeometry(.0085 * h, len * h, .0016 * h, 1, 8, 1), p[0] + s * .004 * h, p[1] - len * h / 2, p[2])), dark], [put(lump(.0105 * h, .009 * h, .004 * h, 4, 8), p[0] + s * .008 * h, p[1] - len * h, p[2]), '#24282c']], nodes, { air: .3, flap: .5, calm: .9 }); } }
    for (const s of [1, -1]) { body.push([strap([B(s * .05, .2, 0), [s * sx * h, (top + .012) * h, -.03 * h], [s * sx * h, (top + .01) * h, .02 * h], F(s * .058, .2), F(s * .066, .12), F(s * .078, .055, .001)], .021 * h), k], [strap([B(s * .06, .16, .05), B(s * .06, .05, .05)], .008 * h), dark]); }
    body.push([strap([F(-.062, .165, .006), F(0, .165, .006), F(.062, .165, .006)], .009 * h), dark], [put(lump(.02 * h, .014 * h, .007 * h, 4, 10), ...F(0, .165, .009)), '#d8d6cf']);
  }
  if (on('sling')) {
    const c = look.trim || look.sling || look.deck, a = [F(-.058, .215), F(-.03, .17), F(.01, .12), F(.05, .07), F(.082, .035, .001)], b = [[-sx * h, (top + .01) * h, -.01 * h], B(-.05, .2), B(0, .13), B(.05, .075), B(.085, .04, 0)];
    body.push([strap([b[0], ...a], .017 * h), dark], [strap(b, .017 * h), dark]);
    const p = F(.012, .115, .017); n0 = body.length; body.push([put(lump(.12 * h, .066 * h, .036 * h, 4, 24), ...p, 0, .06, -.72), c], [put(new THREE.BoxGeometry(.085 * h, .003 * h, .003 * h), p[0] + .006 * h, p[1] + .008 * h, p[2] + .0175 * h, 0, .06, -.72), '#d8d6cf']);bounce(off(n0), p, 15, .014, 1.8); 
  }
  if (on('chain')) { const c0 = body.length; const gold = look.curb || '#e2b23c', out = look.draped ? -.006 : .0035, half = Array.from({ length: 25 }, (_, i) => { const t = i / 24; return F(t * (look.draped ? .07 : .052), .14 + (look.draped ? .155 : .144) * t ** 1.8, out); });
    // Resting weight: it bridges the dips between folds instead of diving into them, then goes over the shoulder.
    const z0 = half.map(p => p[2]); half.forEach((p, i) => { let top = z0[i]; for (let a = Math.max(0, i - 6); a < i; a++) for (let b = i + 1; b < Math.min(25, i + 7); b++) top = Math.max(top, z0[a] + (z0[b] - z0[a]) * (i - a) / (b - a)); p[2] = top; });
    if (look.draped) half.push([.082 * h, (T + .012) * h, half[24][2] * .45], [.086 * h, (T + .018) * h, -.02 * h]);
    const line = new THREE.CatmullRomCurve3([...half.slice(1).reverse().map(([x, y, z]) => V(-x, y, z)), ...half.map(p => V(...p))]), n = Math.round(line.getLength() / (.0062 * h)), along = V(), turn = new THREE.Quaternion(), roll = new THREE.Quaternion(), X = V(1, 0, 0);
    for (let i = 0; i <= n; i++) { const p = line.getPointAt(i / n), g = new THREE.TorusGeometry(.0048 * h, .0019 * h, 7, 14); g.scale(1.22, .98, 1.15); g.applyQuaternion(roll.setFromAxisAngle(X, i % 2 ? .62 : -.62)); /* a curb chain: heavy links that lie nearly flat, each leaning on the next */ g.applyQuaternion(turn.setFromUnitVectors(X, line.getTangentAt(i / n, along))); g.translate(p.x, p.y, p.z); body.push([g, gold]); }
    if (!look.curb) { // the medal: a loop to hang from, a raised rim, a mountain cut into the face and a ring of small stones
    const m = F(0, .121, out + .0045), M = (g, x, y, z, ...r) => put(g, m[0] + x * h, m[1] + y * h, m[2] + z * h, ...r); n0 = body.length;
    body.push([M(new THREE.TorusGeometry(.0042 * h, .0014 * h, 7, 14), 0, .0185, 0, 0, Math.PI / 2), gold], [M(new THREE.CylinderGeometry(.0148 * h, .0148 * h, .003 * h, 32), 0, 0, 0, Math.PI / 2), '#a87a1e'], [M(new THREE.TorusGeometry(.0148 * h, .002 * h, 8, 36), 0, 0, .0006), gold], [M(new THREE.TorusGeometry(.0096 * h, .0008 * h, 6, 30), 0, 0, .0018), gold]);
    for (const [x, y, w, t] of [[-.0024, -.0012, .0052, .009], [.0034, -.0026, .0038, .0062]]) body.push([M(new THREE.ConeGeometry(w * h, t * h, 4), x, y, .0014, 0, Math.PI / 4, 0, 1, 1, .4), gold]);
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; body.push([M(new THREE.OctahedronGeometry(.00135 * h), Math.sin(a) * .0122, Math.cos(a) * .0122, .0018), '#d8d6cf']); } const at = body.length; loose.medal = [n0, at]; }
    const low = F(0, .121, out + .0045), medal = loose.medal ? body.splice(loose.medal[0]) : [], links = off(c0); delete loose.medal;
    loose.push({ parts: [...links, ...medal], nodes: [N3(0, .25 * h, .03 * h, { hold: 1, up: -1 }), N3(0, .285 * h, .01 * h, { hold: 1, up: -1 }), N3(...low, { spring: 5, most: .04 * h, hang: 1 })], links: [[1, 2]], bind: ([x, y, zz]) => { const t = medal.length && y < .142 * h && Math.abs(x) < .017 * h ? 1 : ease(clamp(1.12 - Math.abs(x) / (.066 * h))); return [[0, 1 - t], [1, t]]; }, feel: { air: .028, flap: .35, calm: .5 } }); }
  if (on('pass')) { const p = F(-.062, .062, .008); n0 = body.length; body.push([put(new THREE.TorusGeometry(.009 * h, .0012 * h, 5, 14), p[0], p[1] + .004 * h, p[2]), '#b9bec2'], [put(new THREE.BoxGeometry(.03 * h, .046 * h, .0016 * h), p[0], p[1] - .026 * h, p[2] + .002 * h, -.1, .1, .12), '#f7f6f1'], [put(new THREE.BoxGeometry(.031 * h, .013 * h, .002 * h), p[0] - .0015 * h, p[1] - .014 * h, p[2] + .0008 * h + .002 * h, -.1, .1, .12), '#e8447a'], ...[0, 1, 2].map(i => [put(new THREE.BoxGeometry(.021 * h, .0022 * h, .0021 * h), p[0] + .001 * h, p[1] - (.028 + i * .006) * h, p[2] + .0032 * h, -.1, .1, .12), dark]));pinned(off(n0), [p[0], p[1] + .006 * h, p[2]], [p[0], p[1] - .034 * h, p[2] + .002 * h], { air: .34, flap: .55, calm: .8 }); }
  if (on('radio')) { const p = F(.052, .165, .011); { const a = [p[0] + .009 * h, p[1] + .024 * h, p[2]], nodes = [0, 1, 2, 3].map(i => N3(a[0], a[1] + .0165 * h * i, a[2], i ? { spring: 46 - i * 8, float: 0 } : { hold: 1 })); line([[put(new THREE.CylinderGeometry(.0018 * h, .003 * h, .05 * h, 7, 6), a[0], a[1] + .025 * h, a[2]), dark], [put(new THREE.SphereGeometry(.0028 * h, 8, 6), a[0], a[1] + .05 * h, a[2]), dark]], nodes, { air: .06, calm: 1.6, flap: .3, ghost: true }); } n0 = body.length; body.push([put(lump(.028 * h, .052 * h, .02 * h, 5, 14), ...p), '#1a1d20'], [put(new THREE.CylinderGeometry(.004 * h, .004 * h, .01 * h, 8), p[0] - .006 * h, p[1] + .029 * h, p[2]), '#e8641b'], [put(new THREE.BoxGeometry(.017 * h, .011 * h, .002 * h), p[0], p[1] + .009 * h, p[2] + .01 * h), '#9fd6b0'], ...[0, 1, 2].map(i => [put(new THREE.BoxGeometry(.016 * h, .002 * h, .002 * h), p[0], p[1] - (.006 + i * .005) * h, p[2] + .0098 * h), '#5d6469']));stiff(n0, 0.165);  }
  if (on('scarf')) {
    const a = look.trim || look.scarf || look.deck, b = look.ink, y0 = T + .026;
    const wrap = sheet(64, 12, (u, v) => { const t = u * TAU, r = v * TAU, back = (1 - Math.cos(t)) / 2, w = .0165 + .0025 * Math.sin(t * 5 + r * 2); return [Math.sin(t) * (.074 + Math.cos(r) * w), y0 - .024 * (1 - back) + .012 * back + Math.sin(r) * w * 1.35, Math.cos(t) * (.078 + Math.cos(r) * w) + .004]; }, false).scale(h, h, h); body.push([of('knit', wrap), a]);
    // two striped ends with a fringe, one thrown over the shoulder and one down the front
    [[-.03, .34, 0, -1], [.042, .27, .6, 1]].forEach(([x, len, ph, side]) => { // thick knitted cloth, folded once along its length, with club stripes near the end only
      const y1 = side < 0 ? back[0] : T + .006, deep = Array.from({ length: 9 }, (_, i) => side < 0 ? back[1] : Math.max(z(x * h, Math.max(-.05, y1 - i / 8 * len) * h) / h + loose_ + .012, i ? 0 : .07)), Z = t => { const i = Math.min(7, Math.floor(t * 8)); return mix(deep[i], deep[i + 1], t * 8 - i); };
      const mid = t => [(x + Math.sin(t * 3 + ph) * .012) * h, (y1 - t * len) * h, (Z(t) + side * (.006 + Math.sin(t * 5 + ph) * .012 * t)) * h];
      const spot = (t, u) => { const c = Math.cos(u * TAU), s = Math.sin(u * TAU), m = mid(t); return [m[0] + c * .021 * (1 + .05 * Math.sin(t * 17)) * h, m[1], m[2] + (s * (.0042 + .0016 * c) + Math.sin(c * 3 + t * 4) * .0022) * h]; }, cuts = [0, .62, .68, .74, .8, .86, .92, 1], parts = [];
      for (let i = 0; i < 7; i++) parts.push([of('knit', sheet(18, i ? 3 : 20, (u, v) => spot(mix(cuts[i], cuts[i + 1], v), u), false)), i % 2 ? b : a]);
      for (let i = 0; i < 13; i++) { const e = spot(1, .5 - i / 24); parts.push([put(new THREE.CylinderGeometry(.0017 * h, .0011 * h, (.024 + .004 * luck(i)) * h, 5), e[0], e[1] - .011 * h, e[2], .1 * (luck(i + 4) - .5), 0, .16 * (luck(i + 8) - .5)), i % 2 ? b : a]); }
      line(parts, Array.from({ length: 9 }, (_, i) => N3(...mid(i / 8), i ? i === 1 ? { spring: 9 } : {} : { hold: 1 })), { air: .34, flap: .38, calm: .55, lee: side < 0 ? .8 : .7 }, 'knit'); });
  }
  if (on('tail')) { // a core with long hairs lying back along it, darker underneath and white at the tip
    const mid = t => V(Math.sin(t * 3) * .016, -t * .29, -.01 - Math.sin(t * 2.6) * .05), fat = t => .037 * Math.sin(Math.min(1, t * .98 + .1) * Math.PI) ** .7 + .003, N = 1500, tones = ['#c4682c', '#a9521f', '#d58446', '#f3efe6'], sets = [[], [], [], []];
    brush.push([sheet(14, 22, (u, v) => { const a = u * TAU, c = mid(v), r = fat(v) * .8; return [(c.x + Math.sin(a) * r) * h, c.y * h, (c.z + Math.cos(a) * r) * h]; }, false), '#8f4319']);
    for (let i = 0; i < N; i++) { const t = (i + .5) / N; sets[t > .72 + .07 * luck(i) ? 3 : luck(i + 5) * 3 | 0].push(i); }
    sets.forEach((s, k) => brush.push([fur(s.length, j => { const i = s[j], t = (i + .5) / N, a = i * 2.39996, out = V(Math.sin(a), 0, Math.cos(a)), down = mid(Math.min(1, t + .03)).sub(mid(t - .03)).normalize(), p = mid(t).addScaledVector(out, fat(t) * .74); return [p.multiplyScalar(h), down.multiplyScalar(1.5 + luck(i + 2) * .5).add(out.multiplyScalar(.55 + .3 * luck(i + 9))), (.026 + .016 * luck(i + 1)) * h, .0026 * h]; }), tones[k]]));
    const hip = [.012 * h, (back[2] - .02) * h, (back[3] + .062) * h]; /* rooted on the seat of the pants, well in under the hem */ brush.forEach(([g]) => g.translate(...hip)); const nodes = Array.from({ length: 8 }, (_, i) => { const m = mid(i / 7); return { at: [m.x * h + hip[0], m.y * h + hip[1], m.z * h + hip[2]], on: [1, 0, 0, 0], ...(i ? { spring: 17 - i * 1.5, float: .5 } : { hold: 1 }) }; });
    loose.push({ parts: brush, nodes, bind: along(nodes), feel: { air: .16, flap: .5, calm: 1.5 }, base: 'hair' }); }
  if (on('bumbag')) {
    const c = look.trim || look.deck, y = .03, reach = girth(geo, y * h, h), at = (a, out, dy = 0) => { const r = reach(a) + out * h; return [Math.sin(a) * r, (y + dy) * h, Math.cos(a) * r]; }, p = at(.3, .012);
    body.push([sheet(60, 4, (u, v) => { const a = u * TAU, b = v * TAU; return at(a, .003 + Math.cos(b) * .0025, Math.sin(b) * .0085); }, false), dark]); n0 = body.length; body.push([put(lump(.135 * h, .066 * h, .05 * h, 3.4, 24), ...p, 0, .3), c], [put(new THREE.BoxGeometry(.092 * h, .003 * h, .003 * h), p[0] + .0072 * h, p[1] + .014 * h, p[2] + .0236 * h, 0, .3), '#d8d6cf'], [put(lump(.09 * h, .034 * h, .012 * h, 4, 16), p[0] + .0068 * h, p[1] - .012 * h, p[2] + .022 * h, 0, .3), shade(c, .8)], [put(lump(.026 * h, .02 * h, .009 * h, 4, 10), ...at(-.62, .006), 0, -.62), '#24282c']); { const buckle = body.pop(); bounce(off(n0), p, 16, .011, 1.6); body.push(buckle); }
  }
  if (on('beads')) [[.052, .125, '#e8447a'], [.058, .1, '#35a7c9'], [.05, .148, '#f3c62f']].forEach(([wide, low, c], j) => { const n = 42 + j, parts = []; for (let i = 0; i <= n; i++) { const t = (i / n - .5) * 2, y = low + (.284 - low) * Math.abs(t) ** 1.9; parts.push([put(new THREE.SphereGeometry(.0046 * h, 7, 5), ...F(t * wide, y, .006)), i % 6 || !i || i === n ? c : '#f7f6f1']); }
    loose.push({ parts, nodes: [N3(0, .25 * h, .03 * h, { hold: 1, up: -1 }), N3((j - 1) * .006 * h, .285 * h, .01 * h, { hold: 1, up: -1 }), N3(...F(0, low, .006), { spring: 4, most: .045 * h, hang: 1 })], links: [[1, 2]], bind: ([x]) => { const t = ease(clamp(1.1 - Math.abs(x) / (wide * h))); return [[0, 1 - t], [1, t]]; }, feel: { air: .05 + .02 * j, flap: .5, calm: .4 + .25 * j } }); });
  if (on('bib')) { const b0 = body.length; // a racer's number, front and back
    const n = [[1, 1, 1, 0, 0, 0, 0], [1, 1, 1, 1, 1, 1, 0]], c = look.trim || '#c8432b'; for (const S of [1, -1]) { const put2 = (x, y, out) => S > 0 ? F(x, y, out) : B(x, y, out), w = .078, lo = .035, hi = .195, cloth = sheet(12, 10, (u, v) => put2((u - .5) * 2 * w * S, mix(hi, lo, v), .0065 + .0008 * Math.sin(u * 11 + v * 7)), true); body.push([of('nylon', cloth), '#f7f6f1']);
      const patch = (x0, x1, y0, y1, out) => sheet(6, 3, (u, v) => put2(mix(x0, x1, u) * S, mix(y1, y0, v), out), true); body.push([patch(-w, w, .172, hi, .012), c], [patch(-w, w, lo, .048, .012), c]);
      const seg = [[0, 2, 1, 2], [1, 1, 1, 2], [1, 0, 1, 1], [0, 0, 1, 0], [0, 0, 0, 1], [0, 1, 0, 2], [0, 1, 1, 1]];
      n.forEach((on7, d) => on7.forEach((lit, i) => { if (!lit) return; const [a, b, e, f] = seg[i], X = x => (d ? .008 : -.05) + x * .042, Y = y => .062 + y * .047, t = .0058; body.push([patch(X(a) - t, X(e) + t, Y(b) - t, Y(f) + t, .0125), dark]); })); }
    for (const s of [1, -1]) for (const y of [.055, .15]) { const f = F(s * .074, y, .006), b = B(s * .074, y, .006); body.push([strap([f, [s * (Math.abs(f[0]) + .035 * h), y * h, (f[2] + b[2]) / 2], b], .008 * h), c]); }
    const ys = [.035, .09, .145, .195], rows = [1, -1].flatMap(S => ys.map(y => N3(0, y * h, S * .09 * h, { hold: 1, up: -1 }))), puff = [F, B].map(f => N3(...f(0, .06, .0065), { up: -1, spring: 13, most: .034 * h, float: .2 }));
    loose.push({ parts: off(b0), nodes: [...rows, ...puff], links: [], bind: ([x, y, zz]) => { const S = zz > 0 ? 0 : 1, v = clamp((y / h - ys[0]) / (ys[3] - ys[0])) * 3, i = Math.min(2, Math.floor(v)), t = v - i, w = .92 * Math.max(0, 1 - (x / (.078 * h)) ** 2) * ease(clamp((.19 - y / h) / .13)); return [[S * 4 + i, (1 - t) * (1 - w)], [S * 4 + i + 1, t * (1 - w)], [8 + S, w]]; }, feel: { air: .5, flap: .9, calm: 1.2, lee: 1 }, base: 'nylon' });
  }
  if (on('cape')) capeOn();
  if (on('wings')) { // cut out of a box with a craft knife, held on with tape
    const card = '#c99b62', z0 = z(0, .16 * h, -1) / h - .018, shape = k => { const w = new THREE.Shape(); w.moveTo(0, .06); w.bezierCurveTo(.03, .17, .1, .2, .235, .215); [[.25, .15], [.225, .095], [.185, .05], [.135, .01], [.075, -.02], [0, -.045]].reduce(([x, y], [X, Y]) => { w.quadraticCurveTo(x + .012, (y + Y) / 2 - .02, X, Y); return [X, Y]; }, [.235, .215]); w.closePath(); const g = new THREE.ExtrudeGeometry(w, { depth: .006, bevelEnabled: false, curveSegments: 6 }); return g.scale(k, k, 1); };
    for (const s of [1, -1]) { n0 = body.length; const set = (g, out) => { g.translate(0, 0, -.003); if (s < 0) g.rotateY(Math.PI); return put(g, s * .012 * h, .13 * h, (z0 - out) * h, 0, s * .42, 0, h, h, h); }; body.push([set(shape(1), 0), card]); for (let i = 0; i < 4; i++) body.push([set(put(new THREE.BoxGeometry(.15 - i * .02, .004, .0095), .1 - i * .012, .125 - i * .038, .003, 0, 0, .5 - i * .16), 0), look.trim || look.deck]); pinned(off(n0), [0, .16 * h, z0 * h], [s * .17 * h, .25 * h, (z0 - .07) * h], { air: .22, flap: .7, calm: 2.2, lee: .8, ghost: true }, { spring: 21, most: .1 * h, float: 0 }); body.push([strap([B(s * .05, .19, 0), [s * sx * h, (top + .012) * h, -.02 * h], F(s * .07, .19), F(s * .085, .1), F(s * .1, .05, .001)], .016 * h), '#b9bec2']); }
    body.push([put(new THREE.BoxGeometry(.07, .05, .004), 0, .14 * h, (z0 - .006) * h, 0, 0, .1, h, h, h), '#b9bec2', .15 * h]);
  }
  if (on('teddy')) { // strapped to the back, watching where you came from
    const c = look.trim || '#b07a45', light = '#ead2a8', z0 = z(0, .15 * h, -1) / h - .045, O = (g, x, y, zz, rx = 0, ry = 0, rz = 0) => put(g, (.02 + x) * h, (.13 + y) * h, (z0 + zz) * h, rx, ry, rz, h, h, h), ball = (r, a = .07, s = 16) => fluff(r, a, s), oval = (r, x, y, zz) => ball(r).scale(x, y, zz);
    n0 = body.length; const nod = []; body.push([O(oval(.055, 1, 1.1, .85), 0, 0, 0), c], [O(oval(.036, 1, 1.1, .5), 0, -.004, -.034), light], [O(ball(.05), .02, .098, -.004), c], [O(oval(.021, 1.1, .8, .9), .024, .086, -.048), light], [O(new THREE.SphereGeometry(.0062, 8, 6), .025, .093, -.068), dark]);
    for (const s of [1, -1]) body.push([O(ball(.0185, .05, 12), .02 + s * .038, .137, 0), c], [O(new THREE.SphereGeometry(.0105, 10, 8), .02 + s * .038, .138, -.012), light], [O(new THREE.SphereGeometry(.0052, 8, 6), .021 + s * .018, .106, -.046), dark], [O(oval(.021, 1, 1.9, 1), s * .056, .035, .024, .9, 0, s * -.7), c], [O(oval(.025, 1, 1.6, 1), s * .042, -.055, .016, .9, 0, s * .5), c], [O(oval(.016, 1, 1, .5), s * .054, -.082, -.008), light]);
    body.push([O(new THREE.TorusGeometry(.034, .006, 6, 20), .012, .055, -.002, Math.PI / 2 + .1), look.deck]);
    for (let i = body.length - 1; i >= n0; i--) { const g = body[i][0]; g.computeBoundingSphere(); if (g.boundingSphere.center.y > .2 * h) nod.push(...body.splice(i, 1)); }
    const hug = [.02 * h, .13 * h, z0 * h], N2 = [N3(...hug, { spring: 15, most: .02 * h, tilt: 2.4, float: 0, up: -1 }), N3(.02 * h, .195 * h, z0 * h, { spring: 15, most: .02 * h, float: 0, up: -1 }), N3(.02 * h, .25 * h, z0 * h, { spring: 11, most: .035 * h, float: .4 })];
    loose.push({ parts: [...off(n0), ...nod], nodes: N2, links: [[1, 2]], bind: ([, y]) => y > .188 * h ? [[1, 1]] : [[0, 1]], feel: { air: .05, calm: 5, flap: .3, ghost: true } }); 
  }
  if (on('phones')) { const R = soft(look) ? 1 : 1.13, c = look.phones || look.ink; head.push([put(new THREE.TorusGeometry(.0905 * R, .0052, 8, 40, Math.PI), 0, .004, -.006, 0, 0, 0, 1, look.hat === 'ears' ? 1.08 : soft(look) ? 1.1 : .97, 1.6), c]); for (const s of [1, -1]) head.push([put(lump(.026, .058, .05, 3, 18), s * .09 * R, -.012, -.006), c], [put(lump(.014, .05, .043, 3, 16), s * (.09 * R - .014), -.012, -.006), dark], [put(new THREE.CylinderGeometry(.013, .013, .003, 18), s * (.09 * R + .0125), -.012, -.006, 0, 0, Math.PI / 2), look.lens]); }
  if (on('camera')) { const y = soft(look) ? .1 : .101; cap.push([put(lump(.03, .01, .034, 4, 12), 0, y - .008, .012), dark], [put(new THREE.BoxGeometry(.008, .012, .01), 0, y, .012), dark], [put(lump(.046, .034, .026, 7, 18), 0, y + .02, .014), '#24282c'], [put(new THREE.CylinderGeometry(.0105, .0115, .008, 18), .009, y + .022, .029, Math.PI / 2), '#0a0c0e'], [put(new THREE.CylinderGeometry(.0065, .0065, .009, 14), .009, y + .022, .0298, Math.PI / 2), '#5a87b8'], [put(new THREE.BoxGeometry(.012, .012, .002), -.013, y + .022, .0272), '#9aa3aa'], [put(new THREE.SphereGeometry(.0018, 6, 6), -.013, y + .033, .027), '#ff3a2f']); }
  if (look.draped && look.cut === 'hoodie' && !look.lite) { // the strings of the hood, knotted at the ends
    // Each point of a string rests on one point of the cloth and goes where that goes, so the string always leaves from its eyelet.
    const p = geo.attributes.position, D = geo.attributes.dpos, I = geo.attributes.skinIndex, W = geo.attributes.skinWeight, spot = (x, y, out) => { let at = 0, best = -1e9; for (let i = 0; i < p.count; i++) { if (p.getZ(i) < 0) continue; const d = Math.hypot(p.getX(i) / h - x, p.getY(i) / h - y), v = p.getZ(i) / h - 6 * d; if (v > best) { best = v; at = i; } }
      const on = [0, 0, 0, 0]; for (let k = 0; k < 4; k++) { const s = SPINE.indexOf(I.getComponent(at, k)); if (s >= 0) on[s] += W.getComponent(at, k); } const t = on.reduce((a, b) => a + b, 0) || 1; return { at: [x * h, y * h, p.getZ(at) + out * h], on: on.map(v => v / t), move: [D.getX(at), D.getY(at), D.getZ(at)] }; };
    const c = look.second && look.second !== look.jacket ? look.second : new THREE.Color(look.jacket).getHSL({}).l > .5 ? '#d9d5ca' : '#e9e6de';
    for (const s of [1, -1]) { const len = s > 0 ? .118 : .101, nodes = Array.from({ length: 8 }, (_, i) => ({ ...spot((.0206 + .0035 * Math.sin(i * .5)) * s, .272 - len * i / 7, i ? .0035 : 0), hold: i ? 0 : 1 })), path = new THREE.CatmullRomCurve3(nodes.map(n => V(...n.at))), e = nodes[7].at;
      line([[of('knit', new THREE.TubeGeometry(path, 36, .0021 * h, 6)), c], [of('knit', put(new THREE.SphereGeometry(.0036 * h, 8, 6), e[0], e[1] + .008 * h, e[2])), c], [put(new THREE.CylinderGeometry(.0019 * h, .0024 * h, .009 * h, 8), e[0], e[1] - .003 * h, e[2]), '#b9bec2']], nodes, { air: .2, flap: .45, calm: .8 }, 'knit'); }
  }
  /* A cape goes round the neck, lies over the shoulders and whatever is on the back (collar, hood, puffy cloth), and hangs straight down from there.
     Its shape is read off the top that is worn: in every direction from the neck it is the tightest sheet that clears the cloth. */
  function capeOn() {
    const c = look.trim || '#b2322a', WIDE = 1.12, M = 21, STEPS = 40, len = .47, z0 = -.012, puffy = look.cut === 'puffer' || look.cut === 'vest', free = puffy ? .036 : .026, paths = [], p = geo.attributes.position, w = geo.attributes.wear, cells = Array.from({ length: M }, () => []);
    for (let i = 0; i < p.count; i++) { if (w.getZ(i) > .6) continue; const x = p.getX(i) / h, y = p.getY(i) / h, zz = p.getZ(i) / h - z0; if (y < -.06) continue; const a = Math.atan2(x, -zz); if (Math.abs(a) > WIDE + .2) continue; const at = (a / WIDE + 1) / 2 * (M - 1); for (let k = Math.max(0, Math.ceil(at - 1.3)); k <= Math.min(M - 1, at + 1.3); k++) cells[k].push([Math.hypot(x, zz) + free, y + free * .8]); }
    for (const l of cells) { // up and over: the outline of the back seen from the side, with every dip bridged
      const r0 = .062, high = Math.max(...l.filter(q => q[0] < r0 + .03).map(q => q[1]), T - .02), pts = [[r0, high], ...l.filter(q => q[0] > r0)].sort((a, b) => a[0] - b[0] || b[1] - a[1]), hull = [];
      for (const q of pts) { while (hull.length > 1) { const [a, b] = hull.slice(-2); if ((b[1] - a[1]) * (q[0] - a[0]) <= (q[1] - a[1]) * (b[0] - a[0])) hull.pop(); else break; } hull.push(q); }
      const end = hull.at(-1), path = [...hull, [end[0] + .035, end[1] - .6]], out = []; let k = 0, gone = 0; const total = len + .13;
      for (let i = 0; i <= STEPS; i++) { const want = i / STEPS * total; for (;;) { const a = path[k], b = path[k + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (want <= gone + d || k + 2 >= path.length) { const t = (want - gone) / (d || 1); out.push([mix(a[0], b[0], t), mix(a[1], b[1], t)]); break; } gone += d; k++; } }
      paths.push(out); }
    for (let n = 0; n < 3; n++) { const was = paths.map(l => l.map(q => [...q])); for (let k = 0; k < M; k++) for (let i = 0; i <= STEPS; i++) for (const q of [0, 1]) paths[k][i][q] = Math.max(q ? -9 : was[k][i][0], (was[Math.max(0, k - 1)][i][q] + was[k][i][q] * 2 + was[Math.min(M - 1, k + 1)][i][q]) / 4); }
    const lie = (u, v) => { const a = clamp(u) * (M - 1), b = clamp(v) * STEPS, i = Math.min(M - 2, a | 0), j = Math.min(STEPS - 1, b | 0), s = a - i, t = b - j, get = q => mix(mix(paths[i][j][q], paths[i][j + 1][q], t), mix(paths[i + 1][j][q], paths[i + 1][j + 1][q], t), s), r = get(0), way = (u * 2 - 1) * WIDE; return [Math.sin(way) * r, get(1), z0 - Math.cos(way) * r, way]; };
    // Pleats start tight at the neck and open out towards the hem. They only ever stand outwards, so none of them dips into the jacket.
    const at = (u, v, out = 0) => { const [x, y, zz, way] = lie(u, v), q = u * 2 - 1, a = q * 15 + 1.2 * Math.sin(q * 5 + 1) + .5 * Math.sin(v * 3 + q * 2), deep = (.003 + .024 * ease(clamp((v - .12) / .8))) * (.78 + .22 * Math.sin(q * 4 + 2)), fold = (.5 + .5 * Math.sin(a)) ** 1.25 * deep + out, side = Math.cos(a) * deep * .45; return [(x + Math.sin(way) * fold + Math.cos(way) * side) * h, (y + .005 * v * Math.sin(a + .6)) * h, (zz - Math.cos(way) * fold + Math.sin(way) * side) * h]; };
    const cloth = [], uv = [], face = [], add = (stuff, g, tone, side, where) => { cloth.push([of(stuff, g), tone]); for (let i = 0; i < g.attributes.position.count; i++) { uv.push(where(i)); face.push(side); } }, NU = look.lite ? 70 : 110, NV = 28, grid = i => [i % (NU + 1) / NU, (i / (NU + 1) | 0) / NV];
    add('wool', sheet(NU, NV, (u, v) => at(u, v, .0022), false), c, 1, grid); add('nylon', sheet(NU, NV, (u, v) => at(u, v, -.0014), true), shade(c, .42), -1, grid);
    const tube = (f, n, r, tone, where) => add('wool', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: n + 1 }, (_, i) => V(...f(i / n)))), n, r * h, 7), tone, 1, i => where((i / 8 | 0) / n));
    tube(t => at(t, 1), 110, .003, shade(c, .8), t => [t, 1]); for (const e of [0, 1]) tube(t => at(e, t), 30, .003, shade(c, .8), t => [e, t]);
    tube(t => { const q = lie(t, .012); return [q[0] * h, q[1] * h, q[2] * h]; }, 30, .0085, shade(c, .9), t => [t, 0]); // the rolled neck
    const cols = 9, rows = 10, nodes = [], links = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const [x, y, zz] = lie(i / (cols - 1), j / (rows - 1)), me = j * cols + i;
      nodes.push(N3(x * h, y * h, zz * h, j ? { up: me - cols, ...(j < 3 ? { spring: j === 1 ? 26 : 9, most: (j === 1 ? .014 : .06) * h, hang: 1 } : {}) } : { hold: 1, up: -1 }));
      if (j) links.push([me - cols, me]); if (i) links.push([me - 1, me]); if (i && j) links.push([me - cols - 1, me, 1.02], [me - cols, me - 1, 1.02]); if (i > 1) links.push([me - 2, me, .72]); if (j > 1) links.push([me - 2 * cols, me, .5]); }
    // How far it stays off each limb: as thick as what is worn there.
    const thick = puffy ? .09 : .062;
    loose.push({ parts: cloth, face, nodes, links, bind: (_, i) => across(cols, rows, () => uv[i])(), feel: { air: .2, flap: .3, calm: 1, lee: .8, back: 1, meets: b => (b < 2 || b === 10 || b === 11 ? thick : b === 12 ? .012 : b < 6 ? .036 : .026) * h }, base: 'nylon' });
    for (const s of [1, -1]) { const e = lie(s > 0 ? 1 : 0, .012); body.push([strap([[e[0] * h, e[1] * h, e[2] * h], [s * .078 * h, (e[1] - .004) * h, .03 * h], F(s * .042, .238, .014), F(0, .215, .015)], .013 * h), shade(c, .9)]); }
    body.push([put(new THREE.SphereGeometry(.011 * h, 12, 10), ...F(0, .213, .019)), '#e2b23c']);
  }
  return { body: body.length && follow(body, ride), loose, head: head.length && join(head).scale(h, h, h), cap: cap.length && join(cap).scale(h, h, h) };
}
