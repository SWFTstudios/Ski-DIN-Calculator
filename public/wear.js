/* Hats and extras: everything from the wardrobe that sits on top of the helmet, goggles and clothes in kit.js and body.js.
   Head sizes are in body heights before rider.js scales the head by .88. Extras are placed on the real surface of the jacket, so they fit any build. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import { V, clamp, mix, ease, put, sheet, join, shell, brim, lump, yoke } from './kit.js';
const TAU = Math.PI * 2, dark = '#111315', shade = (c, k) => new THREE.Color(c).multiplyScalar(k);
// A ball of fleece or fur
const fluff = (r, amp = .12, seg = 18) => { const g = new THREE.SphereGeometry(r, seg, seg - 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r, k = 1 + amp * Math.sin(x * 9 + y * 5) * Math.sin(y * 11 + z * 4) * Math.sin(z * 9 + x * 3); p.setXYZ(i, x * r * k, y * r * k, z * r * k); } g.computeVertexNormals(); return g; };
const round = a => Math.abs(((a + Math.PI * 3) % TAU) - Math.PI) / Math.PI; // 0 at the front, 1 at the back
const SX = .0735, SY = .092, SZ = .0815; // a soft hat follows the head closely
const skull = (a, y, k = 1) => { const r = Math.sqrt(Math.max(0, 1 - (y / SY) ** 2)) * k; return [Math.sin(a) * SX * r, y, Math.cos(a) * SZ * r - .002]; };

/* ---------- hats ---------- each returns the parts of one mesh, or nothing for the plain helmet from kit.js */
const HATS = {
  beanie(c) {
    const edge = a => mix(.034, -.024, ease((round(a) - .22) / .3)), rib = a => Math.sin(a * 34) * .0011;
    const crown = sheet(136, 14, (u, v) => { const a = u * TAU, e = edge(a) + .012, y = mix(SY * 1.05, e, 1 - Math.cos(v * Math.PI / 2)), r = Math.sin(Math.min(1, v * 1.08) * Math.PI / 2) ** .8; return [Math.sin(a) * (SX * 1.035 * r + rib(a) * v), y + (1 - v) * .004, Math.cos(a) * (SZ * 1.03 * r + rib(a) * v) - .003 - (1 - v) * .012]; }, true);
    const cuff = sheet(136, 10, (u, v) => { const a = u * TAU, b = v * TAU, e = edge(a), t = .0052, r = 1.045 + rib(a) * 6; return [Math.sin(a) * (SX * r + Math.cos(b) * t), e + .013 + Math.sin(b) * .0155, Math.cos(a) * (SZ * r + Math.cos(b) * t) - .003]; }, false);
    const tag = put(new THREE.BoxGeometry(.017, .011, .0016), .034, .046, .0825, -.05, .42);
    return [[crown, c], [cuff, shade(c, .84)], [tag, '#e9e6dc']];
  },
  pom(c, look) { const l = HATS.beanie(c); l[1][1] = look.second || look.deck; l.push([put(fluff(.026, .2, 22), 0, SY + .022, -.016), look.ink]); return l; },
  cap(c, look) {
    const low = a => mix(.034, .012, ease((round(a) - .2) / .4));
    const crown = sheet(60, 14, (u, v) => { const a = u * TAU, e = low(a), y = mix(SY * 1.02, e, 1 - Math.cos(v * Math.PI / 2)), r = Math.sin(v * Math.PI / 2) ** .72, seam = Math.abs(Math.sin(a * 3)) < .06 ? -.0008 : 0; return [Math.sin(a) * (SX * 1.06 * r + seam), y, Math.cos(a) * (SZ * 1.05 * r + seam) - .003]; }, true);
    const peak = lay => sheet(22, 8, (u, v) => { const x = (u - .5) * 2, a = Math.PI + x * .88, [px, , pz] = skull(a, .012, 1.05), out = v * .058 * Math.sqrt(Math.max(0, 1 - x * x * .92)); return [px * (1 + v * .04), .016 - out * .3 - x * x * .012 * v - lay * .0022, pz - out]; }, !!lay);
    const strap = sheet(16, 1, (u, v) => skull((u - .5) * 1.1, .036 + (v - .5) * .009, 1.075), false);
    return [[crown, c], [peak(0), look.jacket], [peak(1), shade(look.jacket, .6)], [strap, shade(c, .6)], [put(new THREE.SphereGeometry(.0055, 10, 8), 0, SY * 1.02, -.003, 0, 0, 0, 1, .6, 1), look.jacket]];
  },
  bucket(c) {
    const e = .044, crown = sheet(52, 10, (u, v) => { const a = u * TAU, t = clamp(v * 1.6), s = clamp((v - .42) / .58), r = mix(0, .92, Math.sqrt(t)) + s * .17; return [Math.sin(a) * SX * r, SY * 1.03 - .006 * t * t - s * (SY * 1.03 - .006 - e), Math.cos(a) * SZ * r - .003]; }, true);
    const rim = (lay, flip) => sheet(64, 6, (u, v) => { const a = u * TAU, r = 1.09 + v * .36, wave = Math.sin(a * 2 + .6) * .004 * v + Math.sin(a * 5) * .0016 * v; return [Math.sin(a) * SX * r, e - v * .024 + wave - lay, Math.cos(a) * SZ * r - .003]; }, flip);
    const band = sheet(52, 1, (u, v) => { const a = u * TAU, r = 1.1 - v * .012; return [Math.sin(a) * SX * r, e + v * .012, Math.cos(a) * SZ * r - .003]; }, false);
    const rows = [.3, .55, .8].map(v => [put(new THREE.TorusGeometry(1, .012, 4, 60), 0, e - v * .024 + .001, -.003, Math.PI / 2, 0, 0, SX * (1.09 + v * .36), SZ * (1.09 + v * .36), .06), shade(c, .72)]);
    return [[crown, c], [rim(0, true), c], [rim(.0016, false), shade(c, .62)], [band, shade(c, .8)], ...rows];
  },
  trapper(c) {
    const fur = '#e6dcc8', crown = sheet(48, 12, (u, v) => { const a = u * TAU, y = mix(SY * 1.08, .028, 1 - Math.cos(v * Math.PI / 2)), r = Math.sin(v * Math.PI / 2) ** .75 * 1.1; return [Math.sin(a) * SX * r, y, Math.cos(a) * SZ * r - .003]; }, true);
    const roll = sheet(72, 10, (u, v) => { const a = u * TAU, b = v * TAU, back = ease((round(a) - .25) / .3), t = .0095 + .0022 * Math.sin(a * 19 + b * 2) * Math.sin(b * 3 + a * 7), h = mix(.017, .013, back); return [Math.sin(a) * (SX * 1.12 + Math.cos(b) * t), mix(.05, .022, back) + Math.sin(b) * h, Math.cos(a) * (SZ * 1.1 + Math.cos(b) * t) - .003]; }, false);
    const l = [[crown, c], [roll, fur]];
    for (const s of [1, -1]) l.push([put(fluff(1, .09, 20), s * .079, -.032, -.006, 0, 0, s * .1, .0135, .05, .036), fur], [put(lump(.008, .088, .056, 3), s * .0925, -.03, -.006, 0, 0, s * .1), c], [put(new THREE.CylinderGeometry(.0016, .0016, .04, 5), s * .088, -.095, 0), dark]);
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
  }
};
export const soft = look => ['beanie', 'pom', 'cap', 'bucket', 'trapper'].includes(look.hat);
export function hat(H, look) { const f = HATS[look.hat], l = f && f(look.helmet, look); return l ? join(l).scale(H, H, H) : null; }

/* ---------- extras ---------- */
// The front (or back) of the jacket at x, y, worked out from the sculpted body itself.
export function surface(geo) {
  const p = geo.attributes.position, c = geo.attributes.cloth, w = geo.attributes.wear, front = [], back = [];
  for (let i = 0; i < p.count; i++) if (c.getX(i) > 0 && w.getZ(i) < .3) (p.getZ(i) > 0 ? front : back).push(p.getX(i), p.getY(i), p.getZ(i));
  return (x, y, s = 1) => { const l = s > 0 ? front : back; let sum = 0, n = 1e-9; for (let i = 0; i < l.length; i += 3) { const d = (l[i] - x) ** 2 + (l[i + 1] - y) ** 2, k = 1 / (d * d + 1e-10); sum += l[i + 2] * k; n += k; } return sum / n; };
}
// A flat strap through points given as [x, y, z], w wide
const strap = (pts, w, lift = 0) => { const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), n = 40, P = c.getSpacedPoints(n); const at = i => P[clamp(i, 0, n)];
  const rows = P.map((p, i) => { const t = at(i + 1).clone().sub(at(i - 1)).normalize(), out = V(p.x * .55, 0, p.z).normalize(), side = V().crossVectors(t, out).normalize(); return { p, side, out: V().crossVectors(side, t).normalize() }; });
  return sheet(n, 6, (u, v) => { const { p, side, out } = rows[Math.round(u * n)], a = v * TAU; const q = p.clone().addScaledVector(side, Math.cos(a) * w / 2).addScaledVector(out, lift + Math.sin(a) * w * .14); return [q.x, q.y, q.z]; }, false); };

/* Builds what the rider carries. `body` parts ride on the chest, `sway` parts hang from the shoulders and swing, `tail` hangs from the waist, `head` parts sit on the hat. */
export function extras(H, T, look, geo) {
  const on = k => look.extras.includes(k), z = surface(geo), body = [], sway = [], brush = [], head = [], h = H, F = (x, y, out = .004) => [x * h, y * h, z(x * h, y * h) + out * h], B = (x, y, out = .004) => [x * h, y * h, z(x * h, y * h, -1) - out * h];
  const loose = look.draped ? .03 : 0, top = T + .004, sx = .062; // where a strap crosses the shoulder
  if (on('pack')) {
    const c = look.pack || look.ink, d = z(0, .12 * h, -1) - .034 * h, k = shade(c, .72);
    body.push([put(lump(.148 * h, .235 * h, .078 * h, 5, 26), 0, .108 * h, d), c], [put(lump(.118 * h, .09 * h, .034 * h, 5), 0, .056 * h, d - .042 * h), k], [put(lump(.15 * h, .05 * h, .084 * h, 4), 0, .212 * h, d), k],
      [put(new THREE.BoxGeometry(.09 * h, .0035 * h, .003 * h), 0, .083 * h, d - .0595 * h), dark], [put(new THREE.TorusGeometry(.014 * h, .003 * h, 5, 14, Math.PI), 0, .235 * h, d + .02 * h), dark]);
    for (const s of [1, -1]) { body.push([strap([B(s * .05, .2, 0), [s * sx * h, (top + .012) * h, -.03 * h], [s * sx * h, (top + .01) * h, .02 * h], F(s * .058, .2), F(s * .066, .12), F(s * .078, .055, .001)], .021 * h), k], [strap([B(s * .06, .16, .05), B(s * .06, .05, .05)], .008 * h), dark]); }
    body.push([strap([F(-.062, .165, .006), F(0, .165, .006), F(.062, .165, .006)], .009 * h), dark], [put(lump(.02 * h, .014 * h, .007 * h, 4, 10), ...F(0, .165, .009)), '#d8d6cf']);
  }
  if (on('sling')) {
    const c = look.sling || look.deck, a = [F(-.058, .215), F(-.03, .17), F(.01, .12), F(.05, .07), F(.082, .035, .001)], b = [[-sx * h, (top + .01) * h, -.01 * h], B(-.05, .2), B(0, .13), B(.05, .075), B(.085, .04, 0)];
    body.push([strap([b[0], ...a], .017 * h), dark], [strap(b, .017 * h), dark]);
    const p = F(.012, .115, .017); body.push([put(lump(.12 * h, .066 * h, .036 * h, 4, 24), ...p, 0, .06, -.72), c], [put(new THREE.BoxGeometry(.085 * h, .003 * h, .003 * h), p[0] + .006 * h, p[1] + .008 * h, p[2] + .0175 * h, 0, .06, -.72), '#d8d6cf']);
  }
  if (on('chain')) { const n = 46, gold = '#e2b23c'; for (let i = 0; i <= n; i++) { const t = (i / n - .5) * 2, x = t * .052, y = .14 + .112 * Math.abs(t) ** 2.2; body.push([put(new THREE.TorusGeometry(.0043 * h, .0017 * h, 5, 8), ...F(x, y, .0045 + loose * (1.15 - Math.abs(t))), i % 2 ? .5 : -.4, i % 2 ? .9 : -.4, t * 1.1), gold]); }
    body.push([put(new THREE.CylinderGeometry(.0115 * h, .0115 * h, .004 * h, 18), ...F(0, .126, .007), Math.PI / 2), gold], [put(new THREE.TorusGeometry(.0078 * h, .0012 * h, 5, 16), ...F(0, .126, .0095)), '#a87a1e']); }
  if (on('pass')) { const p = F(-.062, .062, .008); body.push([put(new THREE.TorusGeometry(.009 * h, .0012 * h, 5, 14), p[0], p[1] + .004 * h, p[2]), '#b9bec2'], [put(new THREE.BoxGeometry(.03 * h, .046 * h, .0016 * h), p[0], p[1] - .026 * h, p[2] + .002 * h, -.1, .1, .12), '#f7f6f1'], [put(new THREE.BoxGeometry(.031 * h, .013 * h, .002 * h), p[0] - .0015 * h, p[1] - .014 * h, p[2] + .0008 * h + .002 * h, -.1, .1, .12), '#e8447a'], ...[0, 1, 2].map(i => [put(new THREE.BoxGeometry(.021 * h, .0022 * h, .0021 * h), p[0] + .001 * h, p[1] - (.028 + i * .006) * h, p[2] + .0032 * h, -.1, .1, .12), dark])); }
  if (on('radio')) { const p = F(.052, .165, .011); body.push([put(lump(.028 * h, .052 * h, .02 * h, 5, 14), ...p), '#1a1d20'], [put(new THREE.CylinderGeometry(.0022 * h, .003 * h, .05 * h, 7), p[0] + .009 * h, p[1] + .046 * h, p[2]), dark], [put(new THREE.CylinderGeometry(.004 * h, .004 * h, .01 * h, 8), p[0] - .006 * h, p[1] + .029 * h, p[2]), '#e8641b'], [put(new THREE.BoxGeometry(.017 * h, .011 * h, .002 * h), p[0], p[1] + .009 * h, p[2] + .01 * h), '#9fd6b0'], ...[0, 1, 2].map(i => [put(new THREE.BoxGeometry(.016 * h, .002 * h, .002 * h), p[0], p[1] - (.006 + i * .005) * h, p[2] + .0098 * h), '#5d6469'])); }
  if (on('scarf')) {
    const a = look.scarf || look.deck, b = look.ink, y0 = T + .026;
    const wrap = sheet(64, 12, (u, v) => { const t = u * TAU, r = v * TAU, back = (1 - Math.cos(t)) / 2, w = .0165 + .0025 * Math.sin(t * 5 + r * 2); return [Math.sin(t) * (.074 + Math.cos(r) * w), y0 - .024 * (1 - back) + .012 * back + Math.sin(r) * w * 1.35, Math.cos(t) * (.078 + Math.cos(r) * w) + .004]; }, false).scale(h, h, h); body.push([wrap, a]);
    // two ends that trail behind, striped, with a fringe
    [[-.02, .34, 0], [.026, .27, .6]].forEach(([x, len, ph]) => { const N = 9; for (let i = 0; i < N; i++) sway.push([sheet(6, 4, (u, v) => { const t = (i + v) / N; return [(x + (u - .5) * .04 + Math.sin(t * 3 + ph) * .012) * h, -t * len * h, (-.006 - Math.sin(t * 5 + ph) * .012 * t + Math.sin(u * 9) * .0015) * h]; }, false), i % 3 === 1 ? b : a]); for (let i = 0; i < 6; i++) sway.push([put(new THREE.CylinderGeometry(.0016 * h, .0012 * h, .022 * h, 4), (x - .017 + i * .007 + Math.sin(3 + ph) * .012) * h, -(len + .01) * h, (-.006 - Math.sin(5 + ph) * .012) * h), a]); });
  }
  if (on('tail')) for (let i = 0; i < 15; i++) { const t = i / 14, r = .037 * Math.sin(Math.min(1, t * 1.02 + .12) * Math.PI) ** .75 + .009; brush.push([put(fluff(1, .16, 14), Math.sin(t * 3) * .016 * h, -t * .27 * h, (-.01 - Math.sin(t * 2.6) * .05) * h, .2, i * .7, 0, r * h, .03 * h, r * h), t > .74 ? '#f3efe6' : i % 2 ? '#c4682c' : '#b85c24']); }
  if (on('phones')) { const R = soft(look) ? 1 : 1.13, c = look.phones || look.ink; head.push([put(new THREE.TorusGeometry(.0905 * R, .0052, 8, 40, Math.PI), 0, .004, -.006, 0, 0, 0, 1, look.hat === 'ears' ? 1.08 : soft(look) ? 1.1 : .97, 1.6), c]); for (const s of [1, -1]) head.push([put(lump(.026, .058, .05, 3, 18), s * .09 * R, -.012, -.006), c], [put(lump(.014, .05, .043, 3, 16), s * (.09 * R - .014), -.012, -.006), dark], [put(new THREE.CylinderGeometry(.013, .013, .003, 18), s * (.09 * R + .0125), -.012, -.006, 0, 0, Math.PI / 2), look.lens]); }
  if (on('camera')) { const y = soft(look) ? .1 : .101; head.push([put(lump(.03, .01, .034, 4, 12), 0, y - .008, .012), dark], [put(new THREE.BoxGeometry(.008, .012, .01), 0, y, .012), dark], [put(lump(.046, .034, .026, 7, 18), 0, y + .02, .014), '#24282c'], [put(new THREE.CylinderGeometry(.0105, .0115, .008, 18), .009, y + .022, .029, Math.PI / 2), '#0a0c0e'], [put(new THREE.CylinderGeometry(.0065, .0065, .009, 14), .009, y + .022, .0298, Math.PI / 2), '#5a87b8'], [put(new THREE.BoxGeometry(.012, .012, .002), -.013, y + .022, .0272), '#9aa3aa'], [put(new THREE.SphereGeometry(.0018, 6, 6), -.013, y + .033, .027), '#ff3a2f']); }
  return { body: body.length && join(body), sway: sway.length && join(sway), tail: brush.length && join(brush), head: head.length && join(head).scale(h, h, h), hang: T };
}
