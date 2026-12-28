/* What the rider wears and rides besides clothes: helmet, goggles, face cover, boots, bindings, skis and board.
   Built from curves and shapes in code. Head sizes are in body heights before the head is scaled by .88 in rider.js. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import { print } from './scanned.js';
import { of, guess, stuffId, LAY, patches, shine } from './stuff.js';
import { faceReady, makeFace, makeEyes } from './face.js';
import { patch, inked } from './decals.js';
import { furOfCut } from './hair.js';
import { PAINTED, deckArt, deckShader } from './artwork.js';
import { specs, covers, glasses } from './headgear.js';
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };

// The starting outfit, for anything a rider doesn't choose.
export const LOOK = { jacket: '#3a463f', pants: '#8b8673', helmet: '#2a2e2c', skin: '#c98d62', cut: 'hoodie', legs: 'camo', print: 'none', hat: 'helmet', eyes: 'goggles', face: 'tube', art: 'brush', hands: 'mitts', extras: [], lens: '#ff7a1f', frame: '#f2f1ec', mask: '#1b1e1d', mitts: '#17191a', boots: '#d9d6cc', deck: '#c8432b', ink: '#f2f1ec' };

// Joins shapes into one mesh, so a detailed boot costs no more to draw than a plain one. Each part is [shape, colour].
// What a part is made of comes from of() in stuff.js, or its colour, or else `base`.
export function join(parts, base = 'plastic') {
  const pos = [], nor = [], col = [], idx = [], made = [], c = new THREE.Color();
  for (const [g, tone] of parts) { const n = pos.length / 3, p = g.attributes.position, m = g.attributes.normal, own = guess(tone), k = stuffId(g.userData.stuff || (own === 'plastic' ? base : own)); c.set(tone);
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(m.getX(i), m.getY(i), m.getZ(i)); col.push(c.r, c.g, c.b); made.push(k); }
    if (g.index) for (const i of g.index.array) idx.push(n + i); else for (let i = 0; i < p.count; i++) idx.push(n + i); g.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('stuff', new THREE.Float32BufferAttribute(made, 1)); g.setIndex(idx); return g;
}
// What each top is cut from.
export const fabricOf = look => ({ hoodie: 'jersey', knit: 'knit', flannel: 'wool', sherpa: 'sherpa', shell: 'ripstop' })[look.cut] || 'nylon';
export const put = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz)));
// A sheet of points from f(u, v), both 0 to 1.
export function sheet(nu, nv, f, flip) {
  const pos = [], idx = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pos.push(...f(i / nu, j / nv));
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; flip ? idx.push(a, b, a + 1, a + 1, b, b + 1) : idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// A box with soft corners. The bigger n is, the squarer it gets.
export const lump = (w, h, d, n = 4, seg = 20) => { const g = new THREE.SphereGeometry(1, seg, Math.round(seg * .7)), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = (Math.abs(x) ** n + Math.abs(y) ** n + Math.abs(z) ** n) ** (-1 / n); p.setXYZ(i, x * r * w / 2, y * r * h / 2, z * r * d / 2); } g.computeVertexNormals(); return g; };

/* ---------- head ---------- */
const HX = .085, HY = .087, HZ = .096; // half the helmet's width, height and length
export const shell = (a, y, k = 1) => { const r = Math.sqrt(Math.max(0, 1 - (y / HY) ** 2)) * k; return [Math.sin(a) * HX * r, y, Math.cos(a) * HZ * r - .004]; }; // a is 0 at the front, + toward the rider's left
export const brim = a => { const f = Math.abs(((a + Math.PI * 3) % (Math.PI * 2)) - Math.PI) / Math.PI; return mix(mix(.0315, -.052, ease((f - .33) / .2)), -.04, ease((f - .72) / .2)); }; // the helmet's lower edge: high over the goggles, low over the ears
// The helmet itself: flatter at the sides than a ball, a little fuller at the corners, with a lip over the goggles. Never bigger than the shell a raised hood is sewn round.
const full = (a, n = 2.3) => (Math.abs(Math.sin(a)) ** n + Math.abs(Math.cos(a)) ** n) ** (-1 / n);
export const bowl = (a, y, k = 1) => { const f = Math.abs(((a + Math.PI * 3) % (Math.PI * 2)) - Math.PI) / Math.PI, r = Math.max(0, 1 - Math.abs(y / HY) ** 2.2) ** (1 / 2.2) * k * .985 * mix(1, full(a), .75), lip = .0035 * ease((.3 - f) / .12) * ease((.041 - y) / .011); return [Math.sin(a) * (HX * r + lip), y, Math.cos(a) * (HZ * r + lip) - .004]; };
const bowlOut = (a, y) => { const d = .004, p = bowl(a, y), q = bowl(a + d / HX, y), t = bowl(a, y + d), n = V(q[0] - p[0], q[1] - p[1], q[2] - p[2]).cross(V(t[0] - p[0], t[1] - p[1], t[2] - p[2])).normalize(); return [V(...p), n]; };
const WRAP = 1.12; // how far round the face the lens goes
const lensEdge = t => { // the outline of the goggles, t going once round: [angle, height]
  const c = Math.cos(t), s = Math.sin(t), pw = (v, n) => Math.sign(v) * Math.abs(v) ** n, a = WRAP * pw(c, .62), nose = Math.exp(-((a / .2) ** 2));
  return [a, s > 0 ? .0035 + .0295 * pw(s, .42) : .0035 - .0385 * Math.abs(s) ** .46 + .017 * nose * Math.abs(s)];
};
const visor = (a, y, out = 0) => { const r = 1 - .55 * ((y - .002) / .1) ** 2; return [Math.sin(a) * (.0755 + out) * r, y, Math.cos(a) * (.0865 + out) * r - .002]; };

/* Goggles worn up: pushed off the eyes and round to one side, so they hang there askew. Every point keeps its height off the face and gets it off the
   helmet or hat instead, so they lie on its curve. Behind the ears the strap stays low round the back of the head, as it does when you push them up. */
const TIPPED = new THREE.Quaternion().setFromEuler(new THREE.Euler(-.76, .74, -.26, 'YXZ')), STILL = new THREE.Quaternion().setFromEuler(new THREE.Euler(-.1, .2, 0, 'YXZ'));
function perch(g, H, { bowl: hard, wx, wz }, lift) {
  const p = g.attributes.position, v = V(), q = new THREE.Quaternion(), n = 2.2;
  const over = d => { const a = Math.atan2(d.x, d.z), side = Math.hypot(d.x, d.z), [rx, rz] = hard ? [HX, HZ].map(r => r * .985 * mix(1, full(a), .75)) : [wx, wz], e = hard ? n : 2, k = Math.hypot(side * Math.sin(a) / rx, side * Math.cos(a) / rz); return (k ** e + (Math.abs(d.y) / HY) ** e) ** (-1 / e); };
  for (let i = 0; i < p.count; i++) { v.set(p.getX(i), p.getY(i), p.getZ(i)).divideScalar(H); const a = Math.atan2(v.x, v.z + .002), back = ease((Math.abs(a) - WRAP + .06) / 1.5), far = v.length();
    const own = back > 0 ? mix(V(...visor(a, v.y)).length(), over(v.clone().normalize()), ease((Math.abs(a) - WRAP + .1) / .35)) : V(...visor(a, v.y)).length(), d = v.normalize().applyQuaternion(q.slerpQuaternions(TIPPED, STILL, back));
    v.copy(d).multiplyScalar(over(d) + mix(lift, .0012, ease((Math.abs(a) - WRAP + .1) / .42)) + clamp(far - own, -.024, .01)); v.z -= .004 * back; p.setXYZ(i, v.x * H, v.y * H, v.z * H); }
  g.computeVertexNormals();
}

// `soft` hats are smaller than the helmet, so the goggle strap sits closer. The hat itself comes from wear.js.
export function makeHead(H, look, soft, lite) {
  const up = look.eyes === 'up' && look.hat !== 'hood'; if (look.eyes === 'up') look = { ...look, eyes: up ? 'none' : 'goggles' }; // goggles pushed up on the helmet: the face is as bare as with none. A raised hood leaves no room for them there, so then they stay down
  const hidden = covers(look); if (hidden) look = { ...look, eyes: 'none' }; // a mask over the whole head: no goggles under it
  const nude = look.hat === 'none', open = look.face === 'bare' || look.face === 'beard', covered = look.face === 'tube' || look.face === 'skull', worn = glasses(look), shades = look.eyes === 'shades' || worn, off = look.eyes === true || look.eyes === 'none';
  const at = g => g.scale(H, H, H);
  /* The shell: an upper half that sits proud of the lower one, a raised band over the crown, and vents sunk into it. Behind the edge is a dark liner. */
  const dark = '#0c0e10', fine = !soft && !lite, HOLES = [[.36, .064, .021, 1.3], [.95, .058, .024, 1.05], [1.55, .061, .025, .95], [2.2, .055, .024, 1.2], [2.78, .05, .02, 1.5], [2.62, -.026, .012, .1]].flatMap(([a, y, l, turn]) => [1, -1].map(q => { const [c, n] = bowlOut(q * a, y), e = V().crossVectors(V(0, 1, 0), n).normalize(), up = V().crossVectors(n, e), t = e.clone().multiplyScalar(Math.cos(turn * q)).addScaledVector(up, Math.sin(turn * q)); return { c, n, t, b: V().crossVectors(n, t), l }; }));
  const seamAt = a => brim(a) + mix(.014, .068, ease((Math.abs(((a + Math.PI * 3) % (Math.PI * 2)) - Math.PI) / Math.PI - .2) / .3)), d_ = V();
  const dent = (a, y) => { const [c, n] = [bowl(a, y), V()]; let deep = 0; if (!fine) return c; n.set(c[0] / HX ** 2, y / HY ** 2, (c[2] + .004) / HZ ** 2).normalize();
    for (const h of HOLES) { d_.set(...c).sub(h.c); if (d_.lengthSq() < .0009) { const r = Math.hypot(Math.max(0, Math.abs(d_.dot(h.t)) - h.l / 2), d_.dot(h.b)); deep = Math.max(deep, .0052 * (1 - ease((r - .0022) / .0046))); } }
    deep += .0025 * ease((seamAt(a) - y) / .003) + .0019 * ease((Math.abs(c[0]) - .021) / .004) * ease((y - .03) / .02); return [c[0] - n.x * deep, c[1] - n.y * deep, c[2] - n.z * deep]; };
  const [round_, rows_] = fine ? [116, 40] : [40, 14], part = (from, to, n) => sheet(round_, n, (u, v) => { const a = u * Math.PI * 2; return dent(a, HY * Math.cos(mix(from(a), to(a), v))); }, true), low = a => Math.acos(brim(a) / HY), seam_ = a => Math.min(Math.acos(Math.min(.98, seamAt(a) / HY)), low(a) - .01), top = part(() => 0, seam_, Math.round(rows_ * .7)), under = part(seam_, low, Math.round(rows_ * .4)); // two shells, the lower one a deeper tone
  const liner = sheet(fine ? 60 : 40, 2, (u, v) => { const a = u * Math.PI * 2; return bowl(a, brim(a) + v * .012, 1 - v * .13 - .004); }, true), edge_ = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 72 }, (_, i) => { const a = i / 72 * Math.PI * 2; return V(...bowl(a, brim(a), .994)); }), true), lite ? 40 : 80, .0019, 5, true);
  const parts = [[of('matte', at(top)), look.helmet], [of('matte', at(under)), new THREE.Color(look.helmet).multiplyScalar(.58)], [of('fleece', at(liner)), dark], [of('rubber', at(edge_)), '#17191b']], onto = (g, { c, n, t, b }, out) => g.applyMatrix4(new THREE.Matrix4().makeBasis(t, b, n).setPosition(c.x + n.x * out, c.y + n.y * out, c.z + n.z * out));
  for (const h of HOLES) { const g = new THREE.CapsuleGeometry(fine ? .0046 : .0036, h.l, 3, 10); g.rotateZ(Math.PI / 2); g.scale(1, 1, .3); parts.push([of('rubber', at(onto(g, h, fine ? -.0046 : 0))), dark]); }
  if (look.hat === 'brim') { const peak = (lay, from = 0, to = 1) => sheet(36, 6, (u, w) => { const v = mix(from, to, w), x_ = (u - .5) * 2, a = x_ * .95, [x, y, z] = shell(a, .041 - lay, 1.02), out = v * .042 * Math.sqrt(Math.max(0, 1 - x_ ** 2 * .9)); return [x + Math.sin(a) * out, y + .001 - v * .009 - x_ ** 2 * v * .011, z + Math.cos(a) * out]; }, !lay), deep = new THREE.Color(look.helmet).multiplyScalar(.58); parts.push([of('canvas', at(peak(0))), deep], [at(peak(-.0006, .86, 1)), dark], [at(peak(.0035)), dark]); } // a cloth peak, curved, with a taped edge
  const lid = join(parts);
  const [wx, wz] = { beanie: [.0845, .0905], pom: [.0845, .0905], prop: [.0845, .0905], cap: [.0795, .087], bucket: [.079, .0865], cone: [.079, .0865], trapper: [.0805, .088], ears: [.0935, .1045], none: [.0815, .0935] }[look.hat] || [0, 0], around = (a, y, out) => { if (!wx) return bowl(a, y, 1.008 + out * 11); const k = Math.sqrt(1 - (y / HY) ** 2); return [Math.sin(a) * (wx + out) * k, y, Math.cos(a) * (wz + out) * k - .004]; };
  // strap over the shell, from one end of the goggles round to the other
  const lay_ = (u, v, w, out) => { const a = mix(WRAP - .12, Math.PI * 2 - WRAP + .12, u), side = Math.min(u, 1 - u), y = .004 * (1 - Math.sin((u - .5) * Math.PI) ** 2) - .001 + (v - .5) * w * mix(1.12, 1, ease(side / .1)), p = around(a, y, out), q = visor(a, y, .0015 + out), k = ease(side / .075); return p.map((n, i) => mix(i === 1 ? y : q[i], n, k)); };
  const band = [of('webbing', at(sheet(lite ? 40 : 72, 5, (u, v) => { const t = Math.abs(v - .5) * 2; return lay_(u, v, .029, .0014 * Math.sqrt(1 - t ** 4) - .0006); }, false))), look.strap || look.frame]; // thicker in the middle than at its edges
  const wing = [1, -1].map(q => { const a = q * (WRAP - .02), p = visor(a, -.002, -.001); return [at(put(lump(.0075, .034, .021, 3.4, 14), p[0], p[1], p[2], 0, a - Math.PI / 2 * q * .12)), look.frame]; }); // where the strap is hung on the frame
  const stitch = [of('webbing', at(sheet(44, 1, (u, v) => lay_(mix(.09, .91, u), .5 + (v - .5) * .1, .029, .0012), false))), look.lens];
  // frame: a rounded rim along the outline, with a dark foam skirt back to the face
  const loop = Array.from({ length: 56 }, (_, i) => { const [a, y] = lensEdge(i / 56 * Math.PI * 2); return V(...visor(a, y, .0005)); }), rim = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(loop, true), lite ? 48 : 84, .0029, lite ? 5 : 8, true);
  const foam = sheet(56, 1, (u, v) => { const [a, y] = lensEdge(u * Math.PI * 2); return visor(a, y, -.024 * v); }, false);
  // speed shades: one wide shield, a thin top bar and two arms back to the ears
  const shield = (u, v, out = 0) => { const x = (u - .5) * 2, a = x * 1.18, nose = Math.exp(-((a / .16) ** 2)), up = .021 - .006 * x * x, low = -.021 + .013 * nose + .016 * Math.abs(x) ** 3; return visor(a, mix(up, low, v), (covered ? .001 : -.008) + out); };
  const arm = s => put(new THREE.BoxGeometry(.0028, .007, .062), s * .0655, .013, -.004, 0, s * -.06);
  const own = worn && specs(look, covered, lite), frame = hidden ? new THREE.BufferGeometry() : own ? join(own.frame.map(([g, c]) => [at(g), c])) : shades ? join([[at(sheet(30, 4, (u, v) => { const b = v * Math.PI * 2, p = shield(u, 0, .0012 + Math.cos(b) * .0018); p[1] += Math.sin(b) * .0034; return p; }, true)), look.frame], [at(arm(1)), look.frame], [at(arm(-1)), look.frame]]) : join([[at(rim), look.frame], [of('fleece', at(foam)), dark], band, ...wing, ...(lite ? [stitch] : [])]);
  // lens: curved both ways and swelling a little in the middle
  const lens = hidden || own && !own.lens.length ? new THREE.BufferGeometry() : own ? at(join(own.lens.map(g => [g, '#ffffff']))) : shades ? at(sheet(64, 8, (u, v) => shield(u, v), true)) : at(sheet(36, 14, (u, v) => { const t = u * Math.PI * 2, [a, y] = lensEdge(t), k = 1 - v; return visor(a * k, mix(.002, y, k), .0035 * (1 - k * k) + .001); }, false));
  if (up) { const worn = { bowl: !wx, wx, wz }; for (const g of [frame, lens]) perch(g, H, worn, .0205); }
  // the face: a covered jaw and nose, or skin with the tube pulled down
  const skull = new THREE.SphereGeometry(1, 28, 22), p = skull.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), jaw = clamp(-y), n = Math.exp(-((x / .2) ** 2) - (((y + .34) / .2) ** 2)) * (z > 0 ? 1 : 0), lip = open ? Math.exp(-((x / .3) ** 2) - (((y + .66) / .07) ** 2)) * (z > 0 ? .05 : 0) : 0; p.setXYZ(i, x * (.066 - .02 * jaw * jaw), y * .087 - .006, z * (.073 - .004 * jaw) + n * (open ? .016 : .011) + lip * .1 + jaw * jaw * .012 + .002); } skull.computeVertexNormals();
  const real = faceReady(), cover = real ? [] : [[of('skin', at(skull)), open ? look.skin : look.mask]], onFace = (x, y, out = 0) => { const q = (y + .006) / .087, j = clamp(-q), k = Math.sqrt(Math.max(.02, 1 - q * q - (x / (.066 - .02 * j * j)) ** 2)); return V(x, y, k * (.073 - .004 * j) + j * j * .012 + .002 + out); };
  // A neck tube pulled up over the nose: it tucks in under the goggles, tents over the nose, and drops in loose folds into the collar.
  // Its top edge follows the underside of the goggles and is held just inside the frame, so the frame always sits on top of the cloth.
  const under_ = a => { if (shades) return -.026 + .012 * Math.min(1, Math.abs(a) / 2.1); const c = Math.min(1, Math.abs(a) / WRAP) ** (1 / .62), s = Math.sqrt(1 - c * c); return mix(lensEdge(Math.atan2(-s, Math.sign(a) * c))[1], -.012, ease((Math.abs(a) - .85) / .3)); };
  const wrap = (a, y, out = 0) => { const low = ease((-y - .072) / .045), nose = Math.exp(-((a / .21) ** 2)) * ease((-.008 - y) / .02) * (1 - ease((-y - .04) / .032)), f = out + (Math.sin(y * 390 + Math.sin(a * 2.3) * 1.5) * .0021 * ease((-y - .05) / .03) + Math.sin(a * 5 + y * 60) * .0012 * low) * (1 - ease((-y - .14) / .02)) - (look.draped ? .019 * ease((-y - .096) / .04) : 0); // the hem is gathered, to go inside a collar
    const rx = mix(mix(.0695, .064, ease(-y / .08)), .061, low) + f, rz = mix(mix(.0785, .083, ease((-y - .03) / .04)), .06, low) - .02 * ease((-y - .135) / .03) + f, p = [Math.sin(a) * rx, y, Math.cos(a) * rz + nose * (shades ? .008 : .0135) + .001];
    if (!shades && look.eyes !== 'none' && Math.abs(a) < WRAP + .1) { const q = visor(a, y), far = Math.hypot(p[0], p[2]), most = Math.hypot(q[0], q[2]) - .0055 + out, k = 1 - ease((under_(a) - .0035 - y) / .0115); if (far > most) { const t = mix(1, most / far, k); p[0] *= t; p[2] *= t; } }
    return p; };
  if (covered) cover.push([at(sheet(lite ? 44 : 84, lite ? 18 : 34, (u, v) => { const a = (u - .5) * 4.2; return wrap(a, mix(under_(a) + (shades ? 0 : .003), -.148, v ** 1.15)); }, true)), look.mask]);
  if (covered && (!lite || off || shades)) cover.push([at(sheet(44, 3, (u, v) => { const a = (u - .5) * 4.2; return wrap(a, under_(a) + (shades ? 0 : .003) - v * .03, -.0007); }, false)), new THREE.Color(look.mask).multiplyScalar(.6)]); // its inside, seen from above without goggles
  if (look.face === 'skull' && (lite || !inked)) { const bone = '#eceae2'; for (let i = -4; i <= 4; i++) for (const [y, h] of [[-.052, .0115], [-.066, .0095]]) { const p = V(...wrap(i * .095, y, .0012)); cover.push([at(put(new THREE.CapsuleGeometry(.0031, h - .006, 3, 8), p.x, p.y, p.z, 0, i * .095, 0, 1, 1, .5)), bone]); }
    for (const s of [1, -1]) { const p = V(...wrap(s * .062, -.037, .0002)); cover.push([at(put(new THREE.SphereGeometry(.0042, 8, 8), p.x, p.y, p.z, 0, 0, s * .3, .7, 1.4, .5)), bone]); const c = V(...wrap(s * .66, -.05, .0008)); cover.push([at(put(new THREE.CapsuleGeometry(.0034, .02, 3, 8), c.x, c.y, c.z, 0, s * .7, s * .75, 1, 1, .5)), bone]); } }
  if (look.face === 'beard' && !real) { const hair = look.hair || '#4a2f1f'; cover.push([at(sheet(40, 14, (u, v) => { const x = (u - .5) * 2, a = x * 1.5, y = mix(-.046 + .03 * x * x + (Math.abs(x) < .16 ? -.004 : 0), -.094 + .022 * x * x, v), p = onFace(0, y), rr = Math.max(.02, p.z), n = Math.sin(a * 21 + v * 5) * Math.sin(v * 17 + a * 6) * .0022, out = .004 + .013 * Math.sin(v * Math.PI) + n; return [Math.sin(a) * (.054 - .016 * v + out), y, Math.cos(a) * (Math.max(rr, .052) + out)]; }, true)), hair]);
    for (const s of [1, -1]) { const p = onFace(s * .0125, -.0455, .0065); cover.push([at(put(new THREE.CapsuleGeometry(.0058, .019, 4, 10), p.x, p.y, p.z, 0, s * .25, s * 1.3)), hair]); } }
  if (open && soft && !real) { const hair = look.hair || '#33231a'; cover.push([at(sheet(60, 10, (u, v) => { const a = 1.42 + u * (Math.PI * 2 - 2.84), side = Math.min(u, 1 - u) < .12 ? 1 - Math.min(u, 1 - u) / .12 : 0, y = mix(.05, mix(-.062, -.03, side), v), k = Math.sqrt(1 - (y / .092) ** 2), n = .0012 * Math.sin(a * 46) * v; return [Math.sin(a) * (.0705 * k + n), y, Math.cos(a) * (.078 * k + n)]; }, true)), hair]); }
  // A bandana: tight over the nose and cheeks, tied behind the head, its point hanging loose from the chin.
  const TIE = 2.05, at2 = (u, v, out = 0) => { const x = (u - .5) * 2, a = x * TIE, X = Math.abs(x), y0 = under_(a) + (shades ? 0 : .003), y1 = mix(-.139, -.05, ease(X / .62)), y = mix(y0, y1, v), hang = ease((-.078 - y) / .05), pull = Math.sin(X * 26 - v * 9) * .0011 * ease(X / .3) * Math.sin(v * Math.PI) + Math.sin(x * 15) * .0026 * hang;
    const p = wrap(a, Math.max(y, -.078), .0022 + out + pull); p[1] = y; p[0] *= 1 - .16 * hang; p[2] = p[2] * (1 - .05 * hang) + .003 * hang; return p; };
  if (look.face === 'bandana') { for (const out of [true, false]) cover.push([of('canvas', at(sheet(lite ? 50 : 84, lite ? 16 : 28, (u, v) => at2(u, v, out ? 0 : -.0008), out))), out ? look.mask : new THREE.Color(look.mask).multiplyScalar(.6)]);
    if (lite || !inked) for (const v of [.2, .45, .7]) for (let i = -4; i <= 4; i++) { const u = .5 + (i + (v === .45 ? .5 : 0)) * .055, p = at2(u, v); cover.push([at(put(new THREE.SphereGeometry(.0026, 7, 6), p[0], p[1], p[2], 0, (u - .5) * 4, 0, 1, 1, .25)), '#f2f1ec']); } }
  /* The real face sits in under everything worn over it: hat, goggles, and whatever covers the mouth. */
  const rimOf = { beanie: [.034, -.03, .22, .3], pom: [.034, -.03, .22, .3], prop: [.034, -.03, .22, .3], cap: [.03, .008, .2, .4], bucket: [.034, .034, 0, 1], cone: [.034, .034, 0, 1], trapper: [.03, .012, .25, .3] }[look.hat], tame = rimOf && ((x, y, z) => { const f = Math.abs(Math.atan2(x, z)) / Math.PI; return 1 - .97 * ease((y - mix(rimOf[0], rimOf[1], ease((f - rimOf[2]) / rimOf[3])) + .004) / .009); }); // hair lies flat where the hat sits on it
  let who = {}; if (real) {
    const [sx, sy, sz] = soft ? [.0702, .0892, .0778] : [.079, .082, .0895], under = (p, x, z, room) => { const far = Math.hypot(p[0], p[2]), most = Math.hypot(x, z) - room; if (far > most) { p[0] *= most / far; p[2] *= most / far; } };
    const rim_ = look.eyes === true ? .002 : .008; // how far skin goes on under the edge of a mask: less where goggles held it tight
    const inside = p => { const y = p[1];
      if (y > .004 && !nude) { const k = Math.hypot(p[0] / sx, y / sy, (p[2] + .002) / sz), t = ease((y - .004) / .02); if (k > 1) { const q = mix(1, 1 / k, t); p[0] *= q; p[1] *= q; p[2] *= q; } }
      const a = Math.atan2(p[0], p[2] + .002);
      if (!off && Math.abs(a) < 1.3 && p[1] < .045 && p[2] > 0) { // `off`: the goggles came off, so the face is its own shape there
        const [x, , z] = visor(a, y), k = shades ? ease((y + .022) / .014) : ease((y + .034) / .014), far = Math.hypot(p[0], p[2] + .002), most = Math.hypot(x, z) - (shades ? .0125 : .005); if (far > most) { const q = mix(1, most / far, k * (1 - ease((Math.abs(a) - 1.1) / .2))); p[0] *= q; p[2] = (p[2] + .002) * q - .002; } }
      if (covered && y < -.012 && Math.abs(a) < 2.1) { const w = wrap(a, y); under(p, w[0], w[2], look.eyes === true ? .005 : .0025); }
      if (look.face === 'bandana' && y < -.012 && Math.abs(a) < TIE && y > mix(-.139, -.05, ease(Math.abs(a) / TIE / .62)) - .012) { const w = wrap(a, Math.max(y, -.078)); under(p, w[0], w[2], look.eyes === true ? .005 : .0025); }
      if (y < -.088) { const t = ease((-.088 - y) / .02), far = Math.hypot(p[0], p[2]); if (far > .047) { const q = mix(1, .047 / far, t); p[0] *= q; p[2] *= q; } } };
    who = makeFace(H, look, inside, { hair: soft, cut: furOfCut(look), whole: nude, tame, beard: look.face === 'beard', lite, hidden: p => p[1] > .052 && !nude || covered && p[1] < (off || shades ? under_(Math.atan2(p[0], p[2])) - rim_ : -.013) || look.face === 'bandana' && p[1] < (off || shades ? under_(Math.atan2(p[0], p[2])) - rim_ : -.013) && p[1] > -.076 && Math.abs(Math.atan2(p[0], p[2])) < .75 || !shades && !off && p[2] > .03 && Math.abs(p[0]) < .05 && p[1] > -.012 && p[1] < .036 });
    if (who.move) { if (open || shades || look.eyes === 'none' || look.eyes === true) who.eyes = makeEyes(H, who.seam, open); }
    else { if (open) cover.push([of('rubber', at(put(new THREE.SphereGeometry(1, 12, 8), 0, -.0525, .056, 0, 0, 0, .022, .007, .0145))), '#1c0c0a']); // the dark between the lips
    for (const s of [1, -1]) cover.push([of('shell', at(put(new THREE.SphereGeometry(.0098, 12, 9), s * .0243, .004, .0502))), '#e9e4dd'], [of('shell', at(put(new THREE.SphereGeometry(.0048, 10, 7), s * .0243, .004, .0563, 0, 0, 0, 1, 1, .8))), '#2b1a10']); }
  }
  const neck = at(sheet(28, 8, (u, v) => { const a = u * Math.PI * 2, fold = Math.sin(v * 19 + Math.sin(a * 2)) * .0016, r = mix(mix(open ? .056 : .054, .05, v), .041, ease((v - .45) / .55) * (look.draped ? 1 : 0)) + fold; return [Math.sin(a) * r, mix(open && real ? -.085 : open || look.face === 'bandana' ? -.066 : -.05, -.148, v) + .004 * Math.sin(a * 3), Math.cos(a) * r * 1.05 + .002 - (look.draped ? .008 * ease((v - .45) / .55) : 0)]; }, true));
  /* Ear pads that carry on from the shell, a chin strap with a buckle, and the dial at the back. The strap lies on whatever is under it: skin, neck tube or bandana. */
  let pads = new THREE.BufferGeometry(); if (!soft) {
    const skin_ = [neck, ...cover.map(([g]) => g), who.skin].filter(Boolean).flatMap(g => { const p = g.attributes.position, l = []; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / H, z = p.getZ(i) / H; if (y < -.03 && y > -.104 && z > -.03) l.push([p.getX(i) / H, y, z]); } return l; }), mid = V(0, -.045, .012);
    const lie = (t, w) => { // t: 0 at the rider's right ear, 1 at the left. How far out the strap lies is measured, not guessed.
      const b = mix(-1, 1, t), s = Math.sign(b), k = 1 - Math.abs(b), to = V(s * mix(.074, 0, k ** 1.7), mix(-.062, -.108, Math.sin(k * Math.PI / 2)), mix(-.002, .04, k) + w).sub(mid), far = to.length(); to.divideScalar(far); let most = 0;
      for (const [x, y, z] of skin_) { const dx = x, dy = y - mid.y, dz = z - mid.z, on = dx * to.x + dy * to.y + dz * to.z; if (on > most && dx * dx + dy * dy + dz * dz - on * on < .00009) most = on; }
      return [to, most, far]; };
    const N = 28, dir = Array.from({ length: N + 1 }, (_, i) => lie(i / N, 0)), out = dir.map(([, m, f], i) => i < 2 || i > N - 2 ? f : clamp(m, .02, .082)), even = out.map((_, i) => { let m = 0; for (let k = -3; k <= 3; k++) m = Math.max(m, (out[clamp(i + k, 0, N)] || 0) - Math.abs(k) * .0016); return m; });
    const at3 = (u, v) => { const i = Math.round(u * N), [to] = dir[i], q = V().copy(mid).addScaledVector(to, even[i] + .0022); return [q.x, q.y, q.z + (v - .5) * .0105]; }, clip = at3(.82, .5), pad = q => { const g = lump(.017, .074, .05, 2.7, lite ? 14 : 24), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / .037, z = p.getZ(i); p.setZ(i, z * (1 - .32 * Math.max(0, -y)) - .006 * Math.max(0, -y)); p.setX(i, p.getX(i) - .006 * Math.max(0, -y) ** 2 - .0016 * Math.exp(-(((Math.hypot(y * .8, z / .025) - .68) / .1) ** 2))); } g.computeVertexNormals(); return at(put(g.scale(q, 1, 1).applyMatrix4(new THREE.Matrix4()), q * .0705, -.052, -.008, 0, 0, q * .13)); };
    const mirrorOf = g => { const i = g.index.array; for (let k = 0; k < i.length; k += 3) [i[k], i[k + 1]] = [i[k + 1], i[k]]; g.computeVertexNormals(); return g; };
    pads = join([[of('fleece', pad(1)), '#1b1d20'], [of('fleece', mirrorOf(pad(-1))), '#1b1d20'], [of('webbing', at(sheet(N, 2, at3, false))), '#202327'], [of('webbing', at(sheet(N, 2, (u, v) => { const p = at3(u, 1 - v); return [p[0] * .985, p[1] + .0008, p[2]]; }, false))), '#202327'],
      [at(put(lump(.0065, .02, .0155, 4, 12), clip[0], clip[1], clip[2], 0, 0, -.75)), '#101214'], [at(put(lump(.016, .016, .007, 4, 12), 0, .0005, bowl(Math.PI, .0005, 1.02)[2] - .0015)), '#101214'],
      [of('rubber', at(put(new THREE.CylinderGeometry(.0095, .0105, .007, 14), 0, -.047, bowl(Math.PI, -.034)[2] + .003, Math.PI / 2 + .25))), '#1b1d20']]);
  }
  /* Printing: a name on the shell and goggle strap, a few stickers, and the pattern on a bandana. All of it is one thin mesh over the rest. */
  let ink = null; if (!lite && inked) {
    const l = [], count = () => l.reduce((n, [g]) => n + g.index.count, 0), on = (f, name, tone) => l.push([at(patch(f, name)), tone]), light = new THREE.Color(look.helmet).getHSL({}).l > .45, mark = light ? '#1a1c1e' : look.ink === look.helmet ? '#f2f1ec' : look.ink;
    if (!soft && (look.hat === 'helmet' || look.hat === 'brim')) { const flat = (a, y, w, h, turn = 0) => (u, v) => { const x = (u - .5) * w, z = (v - .5) * h, [c, n] = bowlOut(a + (x * Math.cos(turn) - z * Math.sin(turn)) / HX, y + x * Math.sin(turn) + z * Math.cos(turn)); return [c.x + n.x * .0007, c.y + n.y * .0007, c.z + n.z * .0007]; };
      on(flat(0, .047, .03, .0085), 'name', mark); if (!look.scan?.hat) { on(flat(-1.95, .032, .025, .0125, .12), 'send', '#ffffff'); on(flat(2.02, .032, .017, .017, -.2), 'peak', '#ffffff'); on(flat(2.5, .028, .013, .013, .3), 'bolt', '#ffffff'); } }
    const lidEnd = count(); if (look.face === 'skull') on((u, v) => wrap((u - .5) * 1.7, mix(-.098, -.021, v), .0006), 'jaw', '#eceae2'); if (look.face === 'bandana') on((u, v) => at2(u, v, .0005), 'paisley', new THREE.Color(look.mask).getHSL({}).l > .6 ? '#1d2a3a' : '#f2f1ec');
    const eyesFrom = count(); if (!shades && !up && !hidden) { const cloth = look.strap || look.frame, tone = new THREE.Color(cloth).getHSL({}).l > .45 && new THREE.Color(look.lens).getHSL({}).l > .7 ? '#1a1c1e' : look.lens; on((u, v) => lay_(mix(.07, .47, u), mix(.12, .88, v), .029, .0021), 'strap', tone); on((u, v) => lay_(mix(.53, .93, u), mix(.12, .88, v), .029, .0021), 'strap', tone); }
    const all = count(); if (l.length) { ink = inked(l); ink.userData.show = (lid, eyes) => { const from = lid ? 0 : lidEnd; ink.setDrawRange(from, (eyes ? all : eyesFrom) - from); }; } // the lid's print goes with the lid, the strap's with the goggles
  }
  const face = join(cover, look.face === 'bandana' ? 'canvas' : 'knit');
  return { lid, pads, frame, lens, face, who, ink, tube: join([[neck, look.mask]], 'knit') };
}

// Tops with a second colour wear it on the shoulders and hood.
export const yoke = look => look.under || ['puffer', 'anorak'].includes(look.cut) && look.second || look.jacket;
/* The hood, down: a thick collar that crosses at the throat and hangs in folds behind the neck. T is the height of the shoulders. */
export function hood(H, T, look) {
  const inner = new THREE.Color(look.jacket).multiplyScalar(.5), outer = new THREE.Color(yoke(look)).multiplyScalar(look.cut === 'flannel' ? .5 : 1), col = [], puff = look.cut === 'puffer';
  const g = sheet(48, 18, (u, v) => { const a = u * Math.PI * 2, b = v * Math.PI * 2, knit = look.cut === 'knit', back = ease((1 - Math.cos(a)) / 2 * 1.25 - .15) * (knit ? .25 : 1), front = Math.max(0, Math.cos(a)) ** 6;
    const crease = Math.sin(a * 7 + Math.sin(b) * 1.5) * .0022 * back + (puff ? Math.sin(b * 3) * .002 : Math.sin(b * 4 + a * 3) * .0016 * back), r = mix(knit ? .013 : .0175, .031, back) + crease, out = Math.cos(b), up = Math.sin(b), long = up < 0 ? 1 + 1.25 * back : 1;
    const R = mix(.0725, .078, back) + r * out + (up < 0 ? -.012 * back * up * up : 0), k = inner.clone().lerp(outer, clamp(out * 1.6 + .55 + up * .3)); col.push(k.r, k.g, k.b);
    return [Math.sin(a) * R * 1.08, T + .006 + .012 * back - .024 * front - .008 * (1 - back) + up * r * (up < 0 ? long + .5 * (1 - back) : 1.15), Math.cos(a) * R + .008 - .014 * back]; }, false);
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('stuff', new THREE.Float32BufferAttribute(new Float32Array(col.length / 3).fill(stuffId(fabricOf(look))), 1)); return g.scale(H, H, H);
}

/* A mirrored lens. It reflects a simple mountain: bright sky, a broken line of peaks, pale snow and one hard glint of sun. */
export function mirror(tint) {
  const m = new THREE.MeshPhongMaterial({ color: tint, specular: '#ffffff', shininess: 160 }); m.side = THREE.DoubleSide;
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
vec3 eye=normalize(vViewPosition),r=inverseTransformDirection(reflect(-eye,normal),viewMatrix);float turn=atan(r.x,r.z),rim=pow(1.-abs(dot(eye,normal)),2.);
float ridge=.1+.05*sin(turn*5.)+.035*sin(turn*11.+1.)+.02*sin(turn*23.);float up=smoothstep(ridge-.015,ridge+.015,r.y);
vec3 hue=mix(diffuse,diffuse.brg*.55+diffuse*.6,clamp(rim*1.3+normal.y*.25,0.,.85));
vec3 snowy=mix(vec3(.16),vec3(.62),smoothstep(-.9,.05,r.y)),sky=mix(vec3(1.25),vec3(.62),smoothstep(ridge,.95,r.y));
outgoingLight=hue*mix(snowy,sky,up)+vec3(1.,.95,.85)*(smoothstep(.985,.998,dot(r,normalize(vec3(-.72,.52,.3))))+rim*.18)+totalEmissiveRadiance;
#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'mirror'; return m;
}

/* ---------- feet ---------- */ // hands are in gloves.js
// A ski boot: hard shell, two buckles over the foot, lugs at toe and heel. A snowboard boot: soft, laced, thick sole.
export function boot(board, foot, base, look, lite) {
  const few = lite ? .45 : .75, sheet_ = (nu, nv, f, flip) => sheet(Math.max(3, Math.round(nu * few)), Math.max(2, Math.round(nv * few)), f, flip), lump_ = (w, h, d, n, seg = 20) => lump(w, h, d, n, Math.max(8, Math.round(seg * few))); // fewer points for the riders around you
  const c = look.boots, dark = '#14171a', metal = '#aeb4b8', z = foot * .08, l = [], deep = new THREE.Color(c).multiplyScalar(.72);
  // The foot of the boot, cut across at s (0 is the heel, 1 the toe). a goes over the top from the rider's left, 0, to the right, pi.
  const line = (t, s) => { let i = 1; while (i < t.length - 1 && t[i][0] < s) i++; const [a, x] = t[i - 1], [b, y] = t[i]; return mix(x, y, ease((s - a) / (b - a))); };
  const WIDE = board ? [[0, .043], [.35, .043], [.72, .052], [1, .047]] : [[0, .038], [.35, .04], [.72, .0495], [1, .042]], TALL = board ? [[0, .115], [.32, .12], [.62, .086], [.82, .066], [1, .052]] : [[0, .1], [.34, .108], [.6, .08], [.8, .057], [1, .044]];
  const skin = (s, a, out = 0) => { const end = s > .86 ? (s - .86) / .14 : s < .12 ? (.12 - s) / .12 : 0, e = Math.sqrt(Math.max(0, 1 - end ** 2.4)), w = line(WIDE, s) * e + out, h = line(TALL, s) * mix(.5, 1, e) + out, C = Math.cos(a), S = Math.sin(a); return [w * Math.sign(C) * Math.abs(C) ** .62, base - .03 + h * Math.abs(S) ** .72, z + foot * (s - .5) + (s > .86 ? out : 0)]; };
  const arc = (s, a0, a1, wide, out, lean = 0) => sheet_(16, 4, (u, v) => { const a = mix(a0, a1, u), t = Math.abs(v - .5) * 2, k = Math.min(1, Math.min(u, 1 - u) * 9); return skin(s + (v - .5) * wide / foot + lean * (a - Math.PI / 2), a, out * Math.sqrt(1 - t ** 6) * Math.sqrt(k)); }, false);
  const wrap = (y0, y1, rx, rz, lean, a0 = 0, a1 = Math.PI * 2, n = 26) => sheet_(n, 5, (u, v) => { const a = mix(a0, a1, u), y = mix(y0, y1, v); return [Math.sin(a) * rx, base + y, Math.cos(a) * rz - .014 + (y - .05) * lean]; }, false);
  l.push([of(board ? 'leather' : 'matte', sheet_(26, 34, (u, v) => skin(v, u * Math.PI), false)), c]);
  if (board) {
    l.push([of('rubber', put(lump_(.106, .032, foot * 1.05, 5, 24), 0, base - .027, z)), '#e8e4d8'], [of('rubber', put(lump_(.1, .012, foot * 1.0, 5, 20), 0, base - .041, z)), dark], [of('leather', arc(.86, .12, Math.PI - .12, .05, .0022)), deep], [of('leather', wrap(.03, .122, .054, .071, .12)), c], [of('fleece', wrap(.116, .128, .047, .062, .12)), dark]);
    l.push([of('webbing', sheet_(8, 14, (u, v) => skin(mix(.76, .42, v), Math.PI / 2 + (u - .5) * .75, .0032), false)), dark]); // the tongue
    for (let i = 0; i < 6; i++) { const s = mix(.73, .45, i / 5); for (const q of [1, -1]) { l.push([of('webbing', new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, .25, .5, .75, 1].map(t => V(...skin(s - t * .052, Math.PI / 2 + q * mix(-.42, .42, t), .0062 + (q > 0 ? .002 : 0) * Math.sin(t * Math.PI))))), 8, .0021, 5)), '#f2f1ec'], [of('metal', put(new THREE.SphereGeometry(.0036, 8, 6), ...skin(s, Math.PI / 2 + q * .46, .003))), metal]); } }
  } else {
    const rim = '#1b1e21'; l.push([put(lump_(.072, .026, foot * .33, 5, 18), 0, base - .03, z + foot * .35), rim], [put(lump_(.07, .026, foot * .3, 5, 18), 0, base - .03, z - foot * .365), rim], [put(lump_(.066, .016, foot * .6, 5, 14), 0, base - .025, z), rim]);
    for (const q of [1, -1]) l.push([of('matte', sheet_(6, 26, (u, v) => skin(mix(.03, .97, v), q > 0 ? mix(0, .3, u) : Math.PI - mix(.3, 0, u), .0022 * Math.sqrt(1 - u ** 6 * (q > 0 ? 1 : 0) - (q < 0 ? (1 - u) ** 6 : 0))), false)), deep]); // a stiffer band low down, all the way round
    l.push([sheet_(18, 14, (u, v) => skin(mix(.36, .7, v), mix(.62, 2.0, u), .0036 * Math.sqrt(1 - (Math.abs(u - .5) * 2) ** 8)), false), deep]); // the flap that folds over the instep
    l.push([wrap(.028, .116, .0545, .071, .22), c], [wrap(.028, .034, .0562, .0728, .22), deep], [of('fleece', wrap(.11, .124, .048, .063, .22)), dark], [of('webbing', wrap(.094, .113, .0562, .073, .22)), rim]);
    for (const q of [1, -1]) l.push([put(new THREE.CylinderGeometry(.0085, .0085, .004, 14), q * .0555, base + .042, -.016, 0, 0, Math.PI / 2), metal]);
    for (const s of [.71, .55]) l.push([arc(s, .42, 2.45, .012, .0052, .012), metal], [arc(s, .5, 1.25, .018, .0088, .012), '#8f969b'], [arc(s, 2.2, 2.62, .021, .006, .012), rim]); // ladder, lever, and the plate it hooks on
    l.push([wrap(.066, .078, .0572, .0742, .22, -.9, 1.35, 18), metal], [wrap(.063, .081, .0602, .0772, .22, .45, 1.3, 12), '#8f969b']);
  }
  return join(l);
}
/* A ski pole, grip up: +Y runs down to the tip. */
export function pole(l, look) {
  const h = l / 2, dark = '#15181b';
  return join([[put(new THREE.CylinderGeometry(.0062, .0085, l * .92, 8), 0, l * .04, 0), look.deck], [put(new THREE.CylinderGeometry(.0088, .0088, l * .1, 8), 0, -l * .2, 0), look.ink], [put(new THREE.CapsuleGeometry(.0135, .1, 4, 10), 0, -h + .03, 0), dark], [put(new THREE.SphereGeometry(.019, 10, 8), 0, -h - .035, 0, 0, 0, 0, 1, .7, 1), dark],
    [put(new THREE.TorusGeometry(.03, .0035, 5, 14), 0, -h + .045, -.03, 0, Math.PI / 2, 0, 1, 1.5, 1), dark], [put(new THREE.CylinderGeometry(.032, .02, .008, 14), 0, h - .06, 0), dark], [put(new THREE.ConeGeometry(.006, .06, 8), 0, h - .03, 0, Math.PI), '#b9bec2']]);
}
// `under`: long loose pants fall over the highback, so it is cut low and close enough to stay inside them.
export function binding(board, foot, look, under, lite) {
  const lump_ = (w, h, d, n, seg = 16) => lump(w, h, d, n, lite ? 8 : Math.min(seg, 14));
  const dark = '#15181b', l = [], tall = under ? .07 : .15, wide = under ? .82 : 1;
  if (board) { l.push([put(new THREE.BoxGeometry(.13, .018, .25), 0, .036, 0), dark], [put(new THREE.CylinderGeometry(.05, .05, .012, 20), 0, .047, .01), '#8f969b'],
      [put(new THREE.CylinderGeometry(.09 * wide, .07 * wide, tall, 18, 1, true, Math.PI * .68, Math.PI * .64), 0, .05 + tall / 2, under ? -.045 : -.07, -.16), dark], [put(new THREE.TorusGeometry(.09 * wide, .006, 5, 16, Math.PI * .64), 0, .049 + tall, under ? -.051 : -.082, Math.PI / 2 - .16, 0, Math.PI * 1.18), look.ink], [put(new THREE.TorusGeometry(.068, .008, 6, 16, Math.PI), 0, .075, -.045, -Math.PI / 2), dark]);
    for (const [y, z, r] of [[.104, .1, .066], [.15, .02, .076]]) l.push([put(new THREE.TorusGeometry(r, .009, 6, 18, Math.PI), 0, y - .05, z, .35, 0, 0, .92 * (under ? .8 : 1), 1, under ? 1.3 : 2.1), under ? dark : look.ink]); }
  else { const f = foot, steel = '#aeb4b8', grey = '#2a2e32';
    l.push([put(lump_(.072, .014, .15, 5), 0, .035, f * .64), dark], [put(lump_(.05, .004, .05, 5, 12), 0, .0435, f * .5), steel], [put(lump_(.05, .034, .085, 3, 18), 0, .055, f * .72, -.12), look.ink], [put(lump_(.034, .006, .04, 4, 12), 0, .073, f * .73, -.12), dark], [put(new THREE.CylinderGeometry(.0085, .0085, .012, 12), 0, .054, f * .72 + .042, Math.PI / 2), steel]);
    for (const q of [1, -1]) l.push([put(lump_(.018, .026, .046, 3.2, 14), q * .03, .062, f * .6, 0, q * -.42), dark], [put(new THREE.CylinderGeometry(.006, .006, .024, 10), q * .024, .064, f * .655), steel], // the wings that hold the toe
      [put(lump_(.0095, .017, f * .2 + .02, 3.4, 14), q * .037, .06, -f * .41, .28), dark], [put(new THREE.CylinderGeometry(.0085, .0085, .012, 12), q * .038, .05, -f * .33, 0, 0, Math.PI / 2), steel], // the two arms of the heel
      [put(new THREE.CylinderGeometry(.0028, .0028, .085, 6), q * .0535, .046, -f * .3 - .035, Math.PI / 2 - .1), steel], [put(lump_(.009, .014, .04, 3, 10), q * .0545, .041, -f * .3 - .085, -.1), grey]); // and the ski brake
    l.push([put(new THREE.CylinderGeometry(.036, .04, .012, 26), 0, .036, -f * .36), dark], [put(new THREE.CylinderGeometry(.0375, .0375, .003, 26), 0, .0435, -f * .36), steel], [put(lump_(.105, .007, .014, 5, 12), 0, .043, -f * .3), steel],
      [put(lump_(.074, .03, .03, 3, 16), 0, .079, -f * .5 - .006, .2), look.ink], [put(lump_(.03, .011, .06, 3.4, 14), 0, .097, -f * .5 - .032, .55), dark], [put(lump_(.05, .022, .03, 3, 14), 0, .058, -f * .5 - .012, .1), dark]); }
  return join(l);
}

/* ---------- skis and board ----------
   A flat strip bent to the real length and widths. Twin tips turn up at both ends. */
// `b` is what build() in shapes.js made of the real one: its outline, how its ends turn up and a swallowtail.
export function plank(b, goofy) {
  const across = b.notch(-1, 0) ? 10 : 6, along = 64, { half, L: len } = b, T = b.board ? .012 : .014, toe = goofy ? 1 : -1;
  const g = new THREE.BoxGeometry(1, T, len, across, 1, along), p = g.attributes.position, uv = [];
  for (let i = 0; i < p.count; i++) { const z = p.getZ(i), t = z / half, x = p.getX(i), on = z + b.notch(t, x * 2); uv.push(x * 2, on / half); p.setX(i, x * (b.wide(t) - (b.heel && x * toe < 0 ? 2 * b.heel * Math.max(0, 1 - (t / .7) ** 2) : 0))); p.setY(i, p.getY(i) + b.lift(t)); if (on !== z) p.setZ(i, on); }
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
}
/* The graphic. On top: colour blocks, a brush stroke and a name bar. Underneath: big blocks, which is what you see in a spin. */
const ARTS = { brush: 0, flame: 1, check: 2, topo: 3, split: 4, daisy: 5, peaks: 6, wave: 7, tiger: 8 };
export function graphic(look, len, flip, board) {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, metalness: 0 }); m.defines = { ...m.defines, USE_UV: '', WIDE: board ? '1.3' : '.55' };
  const u = { deckA: { value: new THREE.Color(look.deck) }, deckB: { value: new THREE.Color(look.ink) }, art: { value: ARTS[look.art] || 0 }, span: { value: len }, flipped: { value: flip ? -1 : 1 } };
  const shot = print(look.scan?.[board ? 'board' : 'ski']); if (shot) { m.defines.SHOT = 1; u.shotA = { value: shot }; } // a photo of the real one
  const art = Object.hasOwn(PAINTED, look.art); if (art) { m.defines.PAINTED = 1; Object.assign(u, deckArt(look, flip, board)); } // a painted picture: artwork.js
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.uniforms.patches = { value: patches() }; shine(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vFace;varying vec3 vAt,vOut;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFace=normal.y;vAt=position;vOut=normal;');
    // A clear top sheet with fine scratches along the ski, a waxed base with its ground-in structure, and steel edges.
    s.fragmentShader = s.fragmentShader.replace('#include <normal_pars_fragment>', '#include <normal_pars_fragment>\n' + LAY).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vFace>.35?.42+.4*smoothstep(.62,.9,laid.a):vFace<-.35?.5:.34;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=abs(vFace)>.35?0.:.8;').replace('#include <normal_fragment_maps>', 'normal=press(normal,(laid.rg*255.-128.)/127.*.12,ux_,uy_);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec3 deckA,deckB;uniform float span,flipped,art;varying float vFace;varying vec3 vAt,vOut;
#define ART(n) (abs(art-n)<.5)
#ifdef SHOT
uniform sampler2D shotA;
#endif
#ifdef PAINTED
${deckShader}
#endif
float hump(vec2 p){return sin(p.x*3.1+sin(p.y*2.3)*1.4)+sin(p.y*3.7+sin(p.x*1.9)*1.7)+sin((p.x+p.y)*2.1);}
vec3 picture(vec2 q,float x,float t,vec3 a,vec3 b,vec3 ink){ // q is centimetres/10 along the ski, so shapes keep their size
  float w=fwidth(q.x)+fwidth(q.y)+.004;vec3 c=a;
  if(ART(1.)){ float l=abs(t),f=.32+.2*sin(x*9.)*(.5+.5*sin(x*4.+1.))+.16*sin(x*17.+t*2.),k=l-(.98-f*1.05);c=mix(a,b,smoothstep(-w,w,k));c=mix(c,vec3(1.,.55,.12),smoothstep(-w,w,k-.1));c=mix(c,vec3(.85,.16,.08),smoothstep(-w,w,k-.22)); }
  else if(ART(2.)){ vec2 g=floor(vec2(x*2.+8.,q.y*2.6));float m=mod(g.x+g.y,2.);c=mix(a,ink,m*step(abs(t),.86));c=mix(c,b,step(abs(t-.05),.09)); }
  else if(ART(3.)){ float h=hump(q*vec2(1.6,.9))*1.7,l=abs(fract(h)-.5);c=mix(a,b,smoothstep(.5-w*3.-.09,.5-.05,l));c=mix(c,mix(a,ink,.55),smoothstep(2.4,2.6,h)*.5); }
  else if(ART(4.)){ c=mix(a,b,smoothstep(-.02,.02,x+sin(t*3.)*.12));c=mix(c,ink,step(abs(x+sin(t*3.)*.12),.07)); }
  else if(ART(6.)){ c=mix(a,a*vec3(1.05,.72,.62),smoothstep(-.2,.9,t));for(int k=0;k<4;k++){ float n=float(k),e=abs(fract(x*(.8+n*.17)+n*.37)-.5)*.34+abs(fract(x*(2.1+n*.3)+n*.6)-.5)*.1,h=t-(.55-n*.42+e*1.3);c=mix(c,mix(mix(a,b,.35+n*.22),b,step(2.5,n)),smoothstep(w*.4,-w*.4,h));if(k<2)c=mix(c,vec3(.96),smoothstep(w*.4,-w*.4,h)*smoothstep(-.075-w,-.07,h-.02*sin(x*26.))); } c=mix(c,vec3(1.,.93,.74),smoothstep(.02,-.02,length(vec2(q.x*.9-.05,(t-.83)*4.))-.2)); }
  else if(ART(7.)){ float y=t*4.+.35*sin(x*2.6),r=fract(y),s=r+.3*sin(x*5.+floor(y)*2.);c=mix(a,mix(a,b,.38),smoothstep(.3,.36,s));c=mix(c,mix(a,b,.7),smoothstep(.62,.68,s));c=mix(c,b,smoothstep(.9,.95,s+.06*sin(x*31.))); }
  else if(ART(8.)){ float y=t*9.+1.1*abs(x)+.35*sin(x*7.+t*13.),k=abs(fract(y)-.5)*2.,n=.42+.3*sin(floor(y)*4.7);c=mix(a,vec3(.98,.93,.82),smoothstep(.25,0.,abs(x))*.55);c=mix(c,b,smoothstep(w*4.,-w*4.,k-n*smoothstep(.08,.55,abs(x)))); }
  else { vec2 g=q*vec2(1.,1.)*.95,i=floor(g),f=fract(g)-.5;f+=(vec2(fract(sin(dot(i,vec2(12.9,78.2)))*437.),fract(sin(dot(i,vec2(39.3,11.1)))*437.))-.5)*.3;float r=length(f),p=atan(f.y,f.x);c=mix(a,vec3(.97),smoothstep(.02,-.02,r-.3*(.62+.38*abs(cos(p*3.)))));c=mix(c,b,smoothstep(.02,-.02,r-.1)); }
  return c; }`).replace('#include <color_fragment>', `
float x=vUv.x*flipped,t=vUv.y,w=fwidth(t)+.002,wx=fwidth(x)+.01;vec3 ink=vec3(.045,.05,.055),c=deckA;
if(vFace>.35&&art>.5){ float wide_=WIDE;c=picture(vec2(x*wide_,t*span*5.),x,t,deckA,deckB,ink);c=mix(c,ink,smoothstep(.93-wx,.93+wx,abs(x))*.75); }
else if(vFace>.35){
  float cut=t*3.2+x*.22;c=mix(c,deckB,smoothstep(-w*3.,w*3.,cut-1.75));c=mix(c,ink,smoothstep(-w*3.,w*3.,-cut-2.05));
  float wave=x-.55*sin(t*7.+.6)-.18*sin(t*19.);c=mix(c,deckB,(1.-smoothstep(.2-wx,.2+wx,abs(wave)))*step(-.62,t)*step(t,.5));
  float bar=step(abs(t+.42),.13)*step(abs(x),.42),cell=fract((t+.42)*span*13.);c=mix(c,ink,bar*step(.24,cell)*step(cell,.86)*(1.-step(.5,abs(fract((t+.42)*span*13./3.)-.5)*2.+.12)*step(abs(x),.14)));
  c=mix(c,ink,smoothstep(.93-wx,.93+wx,abs(x))*.75);
}else if(vFace<-.35){
  float cell=floor(t*5.+x*.35);c=mod(cell,3.)<.5?deckB:mod(cell,3.)<1.5?deckA:ink;c=mix(c,vec3(.55,.57,.6),smoothstep(.93-wx,.93+wx,abs(x)));
}else c=vec3(.5,.52,.54);
#ifdef PAINTED
if(abs(vFace)>.35)c=mix(painted(vec2(vUv.x,t),vFace>0.,deckA,c),vFace>0.?ink:vec3(.55,.57,.6),smoothstep(.95-wx,.95+wx,abs(x)));
#endif
#ifdef SHOT
if(vFace>.35)c=texture2D(shotA,vec2(.5-vUv.x*.5,.5+t*.5)).rgb; // tip at the top, never mirrored, so names stay readable
#endif
vec2 ux_,uy_;vec4 laid=lay(6.,.09,vAt.zxy,vOut.zxy,ux_,uy_);c*=.94+.08*laid.a;
diffuseColor.rgb*=c;`); };
  m.customProgramCacheKey = () => 'graphic' + !!board + !!shot + art; return m;
}
