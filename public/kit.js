/* What the rider wears and rides besides clothes: helmet, goggles, face cover, boots, bindings, skis and board.
   Built from curves and shapes in code. Head sizes are in body heights before the head is scaled by .88 in rider.js. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import { print } from './scanned.js';
import { of, guess, stuffId, LAY, patches, shine } from './stuff.js';
import { faceReady, makeFace, makeEyes } from './face.js';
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
const WRAP = 1.12; // how far round the face the lens goes
const lensEdge = t => { // the outline of the goggles, t going once round: [angle, height]
  const c = Math.cos(t), s = Math.sin(t), pw = (v, n) => Math.sign(v) * Math.abs(v) ** n, a = WRAP * pw(c, .62), nose = Math.exp(-((a / .2) ** 2));
  return [a, s > 0 ? .0035 + .0295 * pw(s, .42) : .0035 - .0385 * Math.abs(s) ** .46 + .017 * nose * Math.abs(s)];
};
const visor = (a, y, out = 0) => { const r = 1 - .55 * ((y - .002) / .1) ** 2; return [Math.sin(a) * (.0755 + out) * r, y, Math.cos(a) * (.0865 + out) * r - .002]; };

// `soft` hats are smaller than the helmet, so the goggle strap sits closer. The hat itself comes from wear.js.
export function makeHead(H, look, soft, lite) {
  const open = look.face === 'bare' || look.face === 'beard', covered = look.face === 'tube' || look.face === 'skull', shades = look.eyes === 'shades';
  const at = g => g.scale(H, H, H);
  // shell, with the edge rolled in so it has thickness
  const top = sheet(40, 16, (u, v) => { const a = u * Math.PI * 2, e = brim(a), y = v < .82 ? HY * Math.cos(Math.acos(e / HY) * v / .82) : e, k = v < .82 ? 1 : 1 - (v - .82) * .75; return shell(a, y + (v > .9 ? .003 : 0), k); }, true);
  const parts = [[of('shell', at(top)), look.helmet]], dark = '#0c0e10', vent = (a, y, l, turn) => { const p = V(...shell(a, y, 1)), n = V(p.x / HX ** 2, y / HY ** 2, (p.z + .004) / HZ ** 2).normalize(), g = new THREE.CapsuleGeometry(.0042, l, 3, 8); const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(n, V(), V(0, 1, .001))); g.rotateZ(turn); g.scale(1, 1, .35); g.applyQuaternion(q); g.translate(p.x, p.y, p.z); return [at(g), dark]; };
  for (const s of [1, -1]) parts.push(vent(s * .42, .066, .016, 1.57), vent(s * 1.45, .066, .02, 1.57), vent(s * 2.5, .058, .018, 1.57));
  { const p = shell(.0, .0475, 1.012); parts.push([at(put(new THREE.BoxGeometry(.02, .0062, .0016), p[0], p[1], p[2], -.5)), look.ink]); } // a small badge, no real brand
  if (look.hat === 'brim') { const peak = lay => sheet(28, 5, (u, v) => { const a = (u - .5) * 1.9, [x, y, z] = shell(a, .041 - lay, 1.02), out = v * .044 * Math.sqrt(Math.max(0, 1 - ((u - .5) * 2) ** 2 * .9)); return [x + Math.sin(a) * out, y + .001 - v * .009, z + Math.cos(a) * out]; }, !lay); parts.push([at(peak(0)), look.helmet], [at(peak(.0035)), dark]); }
  const lid = join(parts);
  // ear pads and the clip at the back
  const pads = join([1, -1].flatMap(s => [[of('fleece', at(put(new THREE.SphereGeometry(.033, 16, 12), s * .0725, -.05, -.013, 0, 0, s * .16, .42, 1.12, .98))), dark],
    [of('webbing', at(sheet(18, 3, (u, v) => { const t = u, x = s * mix(.0755, .0, t ** 1.5), y = mix(-.07, -.106, Math.sin(t * Math.PI / 2)), z = mix(-.004, .05, t) + (v - .5) * .011; return [x, y - .0015 * Math.sin(v * Math.PI), z]; }, s > 0))), '#1c1f22']]).concat([[at(put(new THREE.BoxGeometry(.03, .022, .008), 0, -.004, -.098, .1)), dark]]));
  const [wx, wz] = { beanie: [.0845, .0905], pom: [.0845, .0905], prop: [.0845, .0905], cap: [.0795, .087], bucket: [.079, .0865], trapper: [.0805, .088], ears: [.0935, .1045] }[look.hat] || [HX * 1.022, HZ * 1.022], around = (a, y, out) => { const k = Math.sqrt(1 - (y / HY) ** 2); return [Math.sin(a) * (wx + out) * k, y, Math.cos(a) * (wz + out) * k - .004]; };
  // strap over the shell, from one end of the goggles round to the other
  const band = [sheet(44, 1, (u, v) => { const a = mix(WRAP - .1, Math.PI * 2 - WRAP + .1, u), sag = -.004 * Math.sin((u - .5) * Math.PI) ** 2 + .004; const y = sag + (v - .5) * .033, p = around(a, y, 0), q = visor(a, y, .002), k = ease(Math.min(u, 1 - u) / .035); return p.map((n, i) => mix(i === 1 ? y : q[i], n, k)); }, false), look.strap || look.frame];
  band[0] = of('webbing', at(band[0]));
  const stitch = [at(sheet(44, 1, (u, v) => { const a = mix(WRAP + .3, Math.PI * 2 - WRAP - .3, u); return around(a, (v - .5) * .006, .0007); }, false)), look.lens];
  // frame: a rounded rim along the outline, with a dark foam skirt back to the face
  const loop = Array.from({ length: 56 }, (_, i) => { const [a, y] = lensEdge(i / 56 * Math.PI * 2); return V(...visor(a, y, .0005)); }), rim = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(loop, true), 84, .0025, 7, true);
  const foam = sheet(56, 1, (u, v) => { const [a, y] = lensEdge(u * Math.PI * 2); return visor(a, y, -.024 * v); }, false);
  // speed shades: one wide shield, a thin top bar and two arms back to the ears
  const shield = (u, v, out = 0) => { const x = (u - .5) * 2, a = x * 1.18, nose = Math.exp(-((a / .16) ** 2)), up = .021 - .006 * x * x, low = -.021 + .013 * nose + .016 * Math.abs(x) ** 3; return visor(a, mix(up, low, v), (covered ? .001 : -.008) + out); };
  const arm = s => put(new THREE.BoxGeometry(.0028, .007, .062), s * .0655, .013, -.004, 0, s * -.06);
  const frame = shades ? join([[at(sheet(30, 4, (u, v) => { const b = v * Math.PI * 2, p = shield(u, 0, .0012 + Math.cos(b) * .0018); p[1] += Math.sin(b) * .0034; return p; }, true)), look.frame], [at(arm(1)), look.frame], [at(arm(-1)), look.frame]]) : join([[at(rim), look.frame], [of('fleece', at(foam)), dark], band, stitch]);
  // lens: curved both ways and swelling a little in the middle
  const lens = shades ? at(sheet(64, 8, (u, v) => shield(u, v), true)) : at(sheet(36, 14, (u, v) => { const t = u * Math.PI * 2, [a, y] = lensEdge(t), k = 1 - v; return visor(a * k, mix(.002, y, k), .0035 * (1 - k * k) + .001); }, false));
  // the face: a covered jaw and nose, or skin with the tube pulled down
  const skull = new THREE.SphereGeometry(1, 28, 22), p = skull.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), jaw = clamp(-y), n = Math.exp(-((x / .2) ** 2) - (((y + .34) / .2) ** 2)) * (z > 0 ? 1 : 0), lip = open ? Math.exp(-((x / .3) ** 2) - (((y + .66) / .07) ** 2)) * (z > 0 ? .05 : 0) : 0; p.setXYZ(i, x * (.066 - .02 * jaw * jaw), y * .087 - .006, z * (.073 - .004 * jaw) + n * (open ? .016 : .011) + lip * .1 + jaw * jaw * .012 + .002); } skull.computeVertexNormals();
  const real = faceReady(), cover = real ? [] : [[of('skin', at(skull)), open ? look.skin : look.mask]], onFace = (x, y, out = 0) => { const q = (y + .006) / .087, j = clamp(-q), k = Math.sqrt(Math.max(.02, 1 - q * q - (x / (.066 - .02 * j * j)) ** 2)); return V(x, y, k * (.073 - .004 * j) + j * j * .012 + .002 + out); };
  // A neck tube pulled up over the nose: it tucks in under the goggles, tents over the nose, and drops in loose folds into the collar.
  const wrap = (a, y, out = 0) => { const low = ease((-y - .072) / .045), nose = Math.exp(-((a / .2) ** 2)) * ease((-.012 - y) / .02) * (1 - ease((-y - .042) / .03)), f = out + (Math.sin(y * 390 + Math.sin(a * 2.3) * 1.5) * .0021 * ease((-y - .05) / .03) + Math.sin(a * 5 + y * 60) * .0012 * low) * (1 - ease((-y - .14) / .02)) - (look.draped ? .019 * ease((-y - .096) / .04) : 0); // the hem is gathered, to go inside a collar
    const rx = mix(mix(.0695, .064, ease(-y / .08)), .061, low) + f, rz = mix(mix(.0785, .083, ease((-y - .03) / .04)), .06, low) - .02 * ease((-y - .135) / .03) + f; return [Math.sin(a) * rx, y, Math.cos(a) * rz + nose * (shades ? .008 : .0135) + .001]; };
  if (covered) cover.push([at(sheet(72, 28, (u, v) => { const x = (u - .5) * 2; return wrap(x * 2.1, mix((shades ? -.026 : -.019) + .012 * Math.abs(x), -.148, v)); }, true)), look.mask]);
  if (look.face === 'skull') { const bone = '#eceae2'; for (let i = -4; i <= 4; i++) for (const [y, h] of [[-.052, .0115], [-.066, .0095]]) { const p = V(...wrap(i * .095, y, .0012)); cover.push([at(put(new THREE.CapsuleGeometry(.0031, h - .006, 3, 8), p.x, p.y, p.z, 0, i * .095, 0, 1, 1, .5)), bone]); }
    for (const s of [1, -1]) { const p = V(...wrap(s * .062, -.0315, .0006)); cover.push([at(put(new THREE.SphereGeometry(.0042, 8, 8), p.x, p.y, p.z, 0, 0, s * .3, .7, 1.4, .5)), bone]); const c = V(...wrap(s * .66, -.05, .0008)); cover.push([at(put(new THREE.CapsuleGeometry(.0034, .02, 3, 8), c.x, c.y, c.z, 0, s * .7, s * .75, 1, 1, .5)), bone]); } }
  if (look.face === 'beard' && !real) { const hair = look.hair || '#4a2f1f'; cover.push([at(sheet(40, 14, (u, v) => { const x = (u - .5) * 2, a = x * 1.5, y = mix(-.046 + .03 * x * x + (Math.abs(x) < .16 ? -.004 : 0), -.094 + .022 * x * x, v), p = onFace(0, y), rr = Math.max(.02, p.z), n = Math.sin(a * 21 + v * 5) * Math.sin(v * 17 + a * 6) * .0022, out = .004 + .013 * Math.sin(v * Math.PI) + n; return [Math.sin(a) * (.054 - .016 * v + out), y, Math.cos(a) * (Math.max(rr, .052) + out)]; }, true)), hair]);
    for (const s of [1, -1]) { const p = onFace(s * .0125, -.0455, .0065); cover.push([at(put(new THREE.CapsuleGeometry(.0058, .019, 4, 10), p.x, p.y, p.z, 0, s * .25, s * 1.3)), hair]); } }
  if (open && soft && !real) { const hair = look.hair || '#33231a'; cover.push([at(sheet(60, 10, (u, v) => { const a = 1.42 + u * (Math.PI * 2 - 2.84), side = Math.min(u, 1 - u) < .12 ? 1 - Math.min(u, 1 - u) / .12 : 0, y = mix(.05, mix(-.062, -.03, side), v), k = Math.sqrt(1 - (y / .092) ** 2), n = .0012 * Math.sin(a * 46) * v; return [Math.sin(a) * (.0705 * k + n), y, Math.cos(a) * (.078 * k + n)]; }, true)), hair]); }
  const at2 = (u, v) => { const x = (u - .5) * 2, a = x * 1.62, y = mix(-.016 - .004 * x * x, mix(-.142, -.05, Math.abs(x) ** .8), v), r = 1 + .1 * v; return [Math.sin(a) * (.0665 * r - .008 * v), y, Math.cos(a) * (.082 * r + .004 * Math.sin(a * 6) * v) + Math.exp(-((x / .16) ** 2)) * (real ? .0125 : .004) * (1 - ease(v * 1.5))]; };
  if (look.face === 'bandana') { const c = look.mask, dot = '#f2f1ec'; cover.push([at(sheet(44, 12, at2, true)), c]); for (const v of [.18, .42, .66]) for (let i = -4; i <= 4; i++) { const u = .5 + (i + (v === .42 ? .5 : 0)) * .062, p = at2(u, v); cover.push([at(put(new THREE.SphereGeometry(.0032, 7, 6), p[0], p[1], p[2], 0, (u - .5) * 3.2, 0, 1, 1, .45)), dot]); } }
  /* The real face sits in under everything worn over it: hat, goggles, and whatever covers the mouth. */
  let who = {}; if (real) {
    const [sx, sy, sz] = soft ? [.0702, .0892, .0778] : [.079, .082, .0895], under = (p, x, z, room) => { const far = Math.hypot(p[0], p[2]), most = Math.hypot(x, z) - room; if (far > most) { p[0] *= most / far; p[2] *= most / far; } };
    const inside = p => { const y = p[1];
      if (y > .004) { const k = Math.hypot(p[0] / sx, y / sy, (p[2] + .002) / sz), t = ease((y - .004) / .02); if (k > 1) { const q = mix(1, 1 / k, t); p[0] *= q; p[1] *= q; p[2] *= q; } }
      const a = Math.atan2(p[0], p[2] + .002);
      if (!look.eyes && Math.abs(a) < 1.3 && p[1] < .045 && p[2] > 0) { // `eyes`: the goggles came off, so the face is its own shape there
        const [x, , z] = visor(a, y), k = shades ? ease((y + .022) / .014) : ease((y + .034) / .014), far = Math.hypot(p[0], p[2] + .002), most = Math.hypot(x, z) - (shades ? .0125 : .005); if (far > most) { const q = mix(1, most / far, k * (1 - ease((Math.abs(a) - 1.1) / .2))); p[0] *= q; p[2] = (p[2] + .002) * q - .002; } }
      if (covered && y < -.012 && Math.abs(a) < 2.1) { const w = wrap(a, y); under(p, w[0], w[2], .0025); }
      if (look.face === 'bandana' && y < -.012 && Math.abs(a) < 1.6) { const w = at2(.5 + a / 3.24, clamp((-.016 - y) / .1)); under(p, w[0], w[2], .003); }
      if (y < -.088) { const t = ease((-.088 - y) / .02), far = Math.hypot(p[0], p[2]); if (far > .047) { const q = mix(1, .047 / far, t); p[0] *= q; p[2] *= q; } } };
    who = makeFace(H, look, inside, { hair: soft, beard: look.face === 'beard', lite, hidden: p => p[1] > .052 || covered && p[1] < -.032 || !shades && !look.eyes && p[2] > .03 && Math.abs(p[0]) < .05 && p[1] > -.012 && p[1] < .036 });
    if (who.move) { if (open || shades || look.eyes === 'none' || look.eyes === true) who.eyes = makeEyes(H, who.seam); }
    else { if (open) cover.push([of('rubber', at(put(new THREE.SphereGeometry(1, 12, 8), 0, -.0525, .056, 0, 0, 0, .022, .007, .0145))), '#1c0c0a']); // the dark between the lips
    for (const s of [1, -1]) cover.push([of('shell', at(put(new THREE.SphereGeometry(.0098, 12, 9), s * .0243, .004, .0502))), '#e9e4dd'], [of('shell', at(put(new THREE.SphereGeometry(.0048, 10, 7), s * .0243, .004, .0563, 0, 0, 0, 1, 1, .8))), '#2b1a10']); }
  }
  const face = join(cover, look.face === 'bandana' ? 'canvas' : 'knit');
  const neck = at(sheet(28, 8, (u, v) => { const a = u * Math.PI * 2, fold = Math.sin(v * 19 + Math.sin(a * 2)) * .0016, r = mix(mix(open ? .056 : .054, .05, v), .041, ease((v - .45) / .55) * (look.draped ? 1 : 0)) + fold; return [Math.sin(a) * r, mix(open && real ? -.085 : open || look.face === 'bandana' ? -.066 : -.05, -.148, v) + .004 * Math.sin(a * 3), Math.cos(a) * r * 1.05 + .002 - (look.draped ? .008 * ease((v - .45) / .55) : 0)]; }, true));
  return { lid, pads, frame, lens, face, who, tube: join([[neck, look.mask]], 'knit') };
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
export function boot(board, foot, base, look) {
  const c = look.boots, dark = '#14171a', metal = '#aeb4b8', z = foot * .08, l = [];
  l.push([put(lump(.1, .088, foot * 1.0, 3.4, 26), 0, base + .014, z), c], [put(new THREE.SphereGeometry(.062, 18, 14), 0, base + .052, -.012, 0, 0, 0, .9, 1, 1.4), c]);
  if (board) { l.push([put(new THREE.BoxGeometry(.094, .034, foot * 1.02), 0, base - .03, z), '#e8e4d8'], [put(new THREE.CapsuleGeometry(.03, .09, 5, 12), 0, base + .075, .058, .95), dark]);
    for (let i = 0; i < 5; i++) l.push([put(new THREE.CapsuleGeometry(.0042, .05, 3, 6), 0, base + .062 + i * .015, .094 - i * .013, 0, 0, Math.PI / 2 + (i % 2 ? .22 : -.22)), '#f2f1ec']); l.forEach(([g], i) => of(i === 2 ? 'rubber' : i > 3 ? 'webbing' : 'leather', g)); }
  else { l.push([put(new THREE.BoxGeometry(.074, .03, foot * 1.03), 0, base - .028, z), dark], [put(new THREE.BoxGeometry(.066, .02, foot * .5), 0, base + .062, foot * .2, .32), dark]);
    for (const [y, k] of [[.066, .062], [.049, .115]]) l.push([put(new THREE.BoxGeometry(.112, .011, .02), 0, base + y, k, .3), metal], [put(new THREE.BoxGeometry(.012, .026, .03), .054, base + y - .006, k, .3), metal]); }
  return join(l, 'shell');
}
/* A ski pole, grip up: +Y runs down to the tip. */
export function pole(l, look) {
  const h = l / 2, dark = '#15181b';
  return join([[put(new THREE.CylinderGeometry(.0062, .0085, l * .92, 8), 0, l * .04, 0), look.deck], [put(new THREE.CylinderGeometry(.0088, .0088, l * .1, 8), 0, -l * .2, 0), look.ink], [put(new THREE.CapsuleGeometry(.0135, .1, 4, 10), 0, -h + .03, 0), dark], [put(new THREE.SphereGeometry(.019, 10, 8), 0, -h - .035, 0, 0, 0, 0, 1, .7, 1), dark],
    [put(new THREE.TorusGeometry(.03, .0035, 5, 14), 0, -h + .045, -.03, 0, Math.PI / 2, 0, 1, 1.5, 1), dark], [put(new THREE.CylinderGeometry(.032, .02, .008, 14), 0, h - .06, 0), dark], [put(new THREE.ConeGeometry(.006, .06, 8), 0, h - .03, 0, Math.PI), '#b9bec2']]);
}
// `under`: long loose pants fall over the highback, so it is cut low and close enough to stay inside them.
export function binding(board, foot, look, under) {
  const dark = '#15181b', l = [], tall = under ? .07 : .15, wide = under ? .82 : 1;
  if (board) { l.push([put(new THREE.BoxGeometry(.13, .018, .25), 0, .036, 0), dark], [put(new THREE.CylinderGeometry(.05, .05, .012, 20), 0, .047, .01), '#8f969b'],
      [put(new THREE.CylinderGeometry(.09 * wide, .07 * wide, tall, 18, 1, true, Math.PI * .68, Math.PI * .64), 0, .05 + tall / 2, under ? -.045 : -.07, -.16), dark], [put(new THREE.TorusGeometry(.09 * wide, .006, 5, 16, Math.PI * .64), 0, .049 + tall, under ? -.051 : -.082, Math.PI / 2 - .16, 0, Math.PI * 1.18), look.ink], [put(new THREE.TorusGeometry(.068, .008, 6, 16, Math.PI), 0, .075, -.045, -Math.PI / 2), dark]);
    for (const [y, z, r] of [[.104, .1, .066], [.15, .02, .076]]) l.push([put(new THREE.TorusGeometry(r, .009, 6, 18, Math.PI), 0, y - .05, z, .35, 0, 0, .92 * (under ? .8 : 1), 1, under ? 1.3 : 2.1), under ? dark : look.ink]); }
  else l.push([put(new THREE.BoxGeometry(.07, .014, .11), 0, .035, foot * .58), dark], [put(new THREE.CapsuleGeometry(.02, .03, 5, 12), 0, .058, foot * .68, Math.PI / 2 - .25, 0, 0, 1.35, 1, .9), look.ink], [put(new THREE.BoxGeometry(.07, .02, .034), 0, .07, foot * .6), dark],
    [put(new THREE.BoxGeometry(.066, .014, .15), 0, .035, -foot * .46), dark], [put(new THREE.CapsuleGeometry(.019, .034, 5, 12), 0, .064, -foot * .5, .5, 0, 0, 1.3, 1, 1), dark], [put(new THREE.BoxGeometry(.04, .012, .075), 0, .094, -foot * .57, .4), look.ink], [put(new THREE.BoxGeometry(.105, .008, .012), 0, .043, -foot * .3), '#aeb4b8']);
  return join(l);
}

/* ---------- skis and board ----------
   A flat strip bent to the real length and widths. Twin tips turn up at both ends. */
// How wide it is, from the middle to the edge, and how far it curves up, at `t` from the tail (-1) to the tip (1).
export function outline(len, tip, waist, tail, twin, board) {
  const scale = Math.min(1, len / 1.5), from = board ? .74 : .86;
  return { wide: t => { const a = Math.abs(t); return mix(waist, t > 0 ? tip : tail, ease(a / (board ? .72 : .84))) * (a > from ? Math.sqrt(clamp(1 - ((a - from) / (1 - from)) ** 2, .004)) : 1); },
    lift: t => { const a = Math.abs(t), h = t > 0 ? (board ? .075 : .115) : twin ? (board ? .075 : .1) : .012, k = clamp((a - (board ? .76 : .8)) / (board ? .24 : .2)); return h * k * k * (1.6 - .6 * k) * scale; } };
}
export function plank(len, tip, waist, tail, twin, board) {
  const across = 6, along = 64, half = len / 2, T = board ? .012 : .014, { wide, lift } = outline(len, tip, waist, tail, twin, board);
  const g = new THREE.BoxGeometry(1, T, len, across, 1, along), p = g.attributes.position, uv = [];
  for (let i = 0; i < p.count; i++) { const z = p.getZ(i), t = z / half, x = p.getX(i); uv.push(x * 2, t); p.setX(i, x * wide(t)); p.setY(i, p.getY(i) + lift(t)); }
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
}
/* The graphic. On top: colour blocks, a brush stroke and a name bar. Underneath: big blocks, which is what you see in a spin. */
const ARTS = { brush: 0, flame: 1, check: 2, topo: 3, split: 4, daisy: 5, peaks: 6, wave: 7, tiger: 8 };
export function graphic(look, len, flip, board) {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, metalness: 0 }); m.defines = { ...m.defines, USE_UV: '', WIDE: board ? '1.3' : '.55' };
  const u = { deckA: { value: new THREE.Color(look.deck) }, deckB: { value: new THREE.Color(look.ink) }, art: { value: ARTS[look.art] || 0 }, span: { value: len }, flipped: { value: flip ? -1 : 1 } };
  const shot = print(look.scan?.[board ? 'board' : 'ski']); if (shot) { m.defines.SHOT = 1; u.shotA = { value: shot }; } // a photo of the real one
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.uniforms.patches = { value: patches() }; shine(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vFace;varying vec3 vAt,vOut;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFace=normal.y;vAt=position;vOut=normal;');
    // A clear top sheet with fine scratches along the ski, a waxed base with its ground-in structure, and steel edges.
    s.fragmentShader = s.fragmentShader.replace('#include <normal_pars_fragment>', '#include <normal_pars_fragment>\n' + LAY).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vFace>.35?.42+.4*smoothstep(.62,.9,laid.a):vFace<-.35?.5:.34;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=abs(vFace)>.35?0.:.8;').replace('#include <normal_fragment_maps>', 'normal=press(normal,(laid.rg*255.-128.)/127.*.12,ux_,uy_);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec3 deckA,deckB;uniform float span,flipped,art;varying float vFace;varying vec3 vAt,vOut;
#define ART(n) (abs(art-n)<.5)
#ifdef SHOT
uniform sampler2D shotA;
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
#ifdef SHOT
if(vFace>.35)c=texture2D(shotA,vec2(.5-vUv.x*.5,.5+t*.5)).rgb; // tip at the top, never mirrored, so names stay readable
#endif
vec2 ux_,uy_;vec4 laid=lay(6.,.09,vAt.zxy,vOut.zxy,ux_,uy_);c*=.94+.08*laid.a;
diffuseColor.rgb*=c;`); };
  m.customProgramCacheKey = () => 'graphic' + !!board + !!shot; return m;
}
