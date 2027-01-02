/* What stands on the made-up mountains: painted giant kickers, glowing rings, the bones of the Leviathan, ice crystals, arches and the stadium.
   Everything is made here in code and handed to roamview.js as props, which come and go as you ride. Where they stand is in peaks.js. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import { roll } from './roam.js';
import { TOYS, floor } from './toyview.js';
import { mallKinds, floor as tiles } from './mallview.js';
import { ODD, drawPad, drawPane, skin } from './worldsview.js';
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const mats = new Map(); export const paint = (color, o = {}) => { const k = color + JSON.stringify(o); if (!mats.has(k)) mats.set(k, new THREE.MeshPhongMaterial({ color, shininess: 24, specular: '#333a48', ...o })); return mats.get(k); };
export const glow = (color, k = .9) => paint(color, { emissive: color, emissiveIntensity: k }); const BONE = () => paint('#e6dbc3', { shininess: 14 });
export const mesh = (g, m, parent, shade = true) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = shade; parent.add(o); return o; };

/* Bare rock where the ground is too steep for snow: its colour, and in `k` how much of it shows. Null on ordinary snow. */
export function rocky(course, s, x) {
  if (course.decor.look === 'toys') return floor(course, s, x); if (course.decor.look === 'mall') return tiles(course, s, x);
  if (course.decor.look) return skin(course, s, x);
  const a = course.ground(s + 5, x) - course.ground(s - 5, x), b = course.ground(s, x + 5) - course.ground(s, x - 5), steep = Math.hypot(a, b) / 10; if (steep < .74) return null;
  const n = course.near(s, x); if (n && n.edge < 3) return null;
  const band = .5 + .5 * Math.sin(course.ground(s, x) * .42 + 3 * roll(Math.round(s / 9), Math.round(x / 9), 11)), out = course.decor.wild ? [mix(.17, .34, band), mix(.17, .33, band), mix(.20, .36, band)] : [mix(.25, .43, band), mix(.24, .39, band), mix(.36, .5, band)];
  out.k = ease((steep - .74) / .3) * .92; return out;
}

// A bent tube that gets thinner towards its tip. `r(u)` is how thick it is part of the way along.
export function horn(points, r, sides = 8, steps = 14) {
  const c = new THREE.CatmullRomCurve3(points), g = new THREE.TubeGeometry(c, steps, 1, sides, false), p = g.attributes.position, at = V();
  for (let i = 0; i <= steps; i++) { c.getPointAt(i / steps, at); for (let j = 0; j <= sides; j++) { const k = i * (sides + 1) + j, m = r(i / steps); p.setXYZ(k, at.x + (p.getX(k) - at.x) * m, at.y + (p.getY(k) - at.y) * m, at.z + (p.getZ(k) - at.z) * m); } }
  g.computeVertexNormals(); return g;
}
// Many shapes made into one, so they cost one draw.
export function merge(list) {
  const flat = list.map(g => g.index ? g.toNonIndexed() : g), n = flat.reduce((a, g) => a + g.attributes.position.count, 0), out = new THREE.BufferGeometry();
  for (const [name, w] of [['position', 3], ['normal', 3], ...flat[0].attributes.color ? [['color', 3]] : []]) { const a = new Float32Array(n * w); let at = 0; for (const g of flat) { a.set(g.attributes[name].array, at); at += g.attributes[name].array.length; } out.setAttribute(name, new THREE.BufferAttribute(a, w)); }
  return out;
}
export const tint = (g, c, top = c) => { g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); g.computeBoundingBox(); const p = g.attributes.position, { min, max } = g.boundingBox, a = new Float32Array(p.count * 3), k = new THREE.Color(), lo = new THREE.Color(c), hi = new THREE.Color(top); for (let i = 0; i < p.count; i++) { k.lerpColors(lo, hi, (p.getY(i) - min.y) / (max.y - min.y || 1)).toArray(a, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
export const words = (text, back, w, h) => {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = Math.round(1024 * h / w); const x = cv.getContext('2d'), H = cv.height; x.fillStyle = '#11131c'; x.fillRect(0, 0, 1024, H); x.fillStyle = back; x.fillRect(0, 0, 1024, H * .08); x.fillRect(0, H * .92, 1024, H * .08);
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; let z = H * .66; do x.font = `800 ${z}px Saira, system-ui, sans-serif`; while (x.measureText(text).width > 940 && (z -= 6)); x.fillText(text, 512, H * .53);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const b = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide })); b.rotation.y = Math.PI; b.sign = t; return b;
};

/* ---------- kickers and rings ---------- */
// Dye along both sides of the ramp and arrows up the middle, the way crews mark a big jump, and a lit pole at each end of the lip.
function drawKicker(course, h) {
  const g = new THREE.Group(), p = [], q = [], at = (d, x) => { const s = h.s + d * h.c - x * h.n, l = h.x + d * h.n + x * h.c; return [l, course.height(s, l) + .06, s]; };
  const strip = (from, to, n) => { for (let i = 0; i <= n; i++) { const b = p.length / 3; p.push(...at(...from(i / n)), ...at(...to(i / n))); if (i) q.push(b - 2, b, b - 1, b - 1, b, b + 1); } };
  const w = h.width / 2, a = -14, lip = h.lip - .08;
  for (const k of [-1, 1]) strip(u => [mix(a, lip, u), k * w - .28], u => [mix(a, lip, u), k * w + .28], 40);
  strip(u => [lip - .7, mix(-w, w, u)], u => [lip, mix(-w, w, u)], 16);
  for (const d of [.25, .45, .65, .85]) for (const k of [-1, 1]) { const m = a + (lip - a) * d; strip(u => [m - 2.4 * u, k * w * .5 * u], u => [m - 2.4 * u + 1.1, k * w * .5 * u], 5); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setIndex(q); geo.computeVertexNormals();
  mesh(geo, paint(h.colour, { emissive: h.colour, emissiveIntensity: .35, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }), g, false).renderOrder = 3;
  const tall = { S: 3.5, M: 5, L: 7, XL: 10 }[h.size] || 5, pole = new THREE.CylinderGeometry(.16, .22, tall, 10).translate(0, tall / 2, 0), ball = new THREE.OctahedronGeometry(.5).translate(0, tall + .5, 0);
  for (const k of [-1, 1]) { const [x, , z] = at(h.lip - .5, k * (w + 1.6)), y = course.height(z, x) - .4; for (const [geo, m] of [[pole, paint('#1a1d29')], [ball, glow(h.colour)]]) mesh(geo, m, g).position.set(x, y, z); }
  return g;
}
function drawRing(o, look) {
  const g = new THREE.Group(); g.position.set(o.x, o.y, o.s); g.rotation.y = o.way;
  // Segmented ceramic collar and dark joints outside the scoring aperture.
  if (look === 'dust') {
    const parts = [];
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      parts.push(tint(new THREE.TorusGeometry(o.r + 1.18, .34, 6, 8, .445).rotateZ(a),
        i % 3 ? '#697588' : '#d1dae3'));
      parts.push(tint(new THREE.BoxGeometry(.54, .17, .92).translate(o.r + 1.18, 0, 0).rotateZ(a), '#202938'));
    }
    mesh(merge(parts), paint('#ffffff', { vertexColors: true, shininess: 64 }), g, false);
  }
  if (look === 'icing') { mesh(new THREE.TorusGeometry(o.r + .7, 1.05, 12, 40), paint('#d99a55'), g, false); mesh(new THREE.TorusGeometry(o.r + .7, 1.12, 12, 40).scale(1, 1, .8).translate(0, 0, -.3), glow(o.colour, .45), g, false); return g; }
  mesh(new THREE.TorusGeometry(o.r, .24, 10, 44), glow(o.colour, 1), g, false); mesh(new THREE.TorusGeometry(o.r + .75, .07, 6, 44), glow('#ffffff', .8), g, false); return g;
}

/* ---------- the Leviathan ---------- */
function drawRibs(course, o) {
  const list = [];
  // Over a way that bends, each pair stands square to it: [s, x, way, how far out, how tall].
  if (o.frames) { for (const [i, [s, x, way, w, t]] of o.frames.entries()) { const c = Math.cos(way), e = Math.sin(way), y = course.ground(s, x); for (const k of [-1, 1]) { const foot = course.ground(s - k * w * e, x + k * w * c) - 3 - y; if (i % 9 === 4 && k > 0) { list.push(horn([V(k * w, foot, 0), V(k * w * 1.04, t * .3, 0), V(k * w, t * .5, -1)], v => 1.15 - .7 * v, 7, 6).rotateY(way).translate(x - o.x, y, s)); continue; }
    list.push(horn([V(k * w, foot, 0), V(k * w * 1.1, t * .42, -1), V(k * w * .82, t * .84, -3), V(k * w * .4, t * 1.02, -5), V(k * w * .07, t * .98, -6)], v => 1.25 - .85 * v).rotateY(way).translate(x - o.x, y, s)); } } const g = new THREE.Group(); mesh(merge(list), BONE(), g); g.position.x = o.x; return g; }
  for (let i = 0; i <= o.n; i++) { const u = i / o.n, big = .55 + .45 * Math.sin(Math.PI * u) ** .7, s = o.s0 + o.long * u, w = o.wide * big, t = o.tall * big, mid = course.ground(s, o.x);
    for (const k of [-1, 1]) { if (i === 3 && k > 0 && o.n > 11 || i === o.n - 2 && k < 0) { list.push(horn([V(k * w, course.ground(s, o.x + k * w) - 3, s), V(k * w * 1.04, mid + t * .3, s), V(k * w, mid + t * .5, s - 1)], v => 1.15 - .7 * v, 7, 6).translate(o.x, 0, 0)); continue; } // two of them broke off long ago
      list.push(horn([V(k * w, course.ground(s, o.x + k * w) - 3, s), V(k * w * 1.1, mid + t * .42, s - 1), V(k * w * .82, mid + t * .84, s - 3), V(k * w * .4, mid + t * 1.02, s - 5), V(k * w * .07, mid + t * .98, s - 6)], v => 1.2 - .85 * v).translate(o.x, 0, 0)); } }
  const g = new THREE.Group(); mesh(merge(list), BONE(), g); return g;
}
// Its skull lies across the Backbone with its jaws open up the hill. You ride in between the teeth and out at the neck.
function drawSkull(course, o) {
  const all = new THREE.Group(), g = new THREE.Group(), y = course.ground(o.s, o.x), list = [], low = [], down = (z, x) => course.ground(o.s + z, o.x + x) - y; all.position.set(o.x, y, o.s); all.add(g);
  g.rotation.x = Math.atan((down(-30, 0) - down(12, 0)) / 42); // it lies along the hill
  // The shell: a brow that hangs over the eyes, a pinched bridge and a long snout, open at the back and underneath.
  const shell = new THREE.SphereGeometry(1, 44, 22, 0, Math.PI * 2, 0, Math.PI * .5), p = shell.attributes.position;
  for (let i = 0; i < p.count; i++) { let [x, h, z] = [p.getX(i), p.getY(i), p.getZ(i)]; const snout = clamp(-z), side = Math.abs(x), eye = Math.exp(-(((z + .42) / .15) ** 2) - ((side - .62) / .2) ** 2), brow = Math.exp(-(((z + .2) / .13) ** 2)) * Math.min(1, side * 1.7), cheek = Math.exp(-(((z + .28) / .2) ** 2)) * (1 - h);
    h = h * (1 - .5 * ease(snout * 1.35)) + .17 * brow - .13 * eye; x *= (1 - .36 * ease(snout * 1.2)) * (1 + .1 * cheek) * (1 - .2 * eye); h -= .06 * Math.exp(-((x / .1) ** 2)) * snout; p.setXYZ(i, x * 21, 9 + h * 16, z * (z < 0 ? 31 : 22) - 2); }
  shell.computeVertexNormals(); const bone = paint('#e6dbc3', { shininess: 14, side: THREE.DoubleSide }), dark = paint('#120d14', { shininess: 2 }); mesh(shell, bone, g);
  for (const k of [-1, 1]) {
    list.push(horn([V(k * 17, down(0, k * 17) - 4, 0), V(k * 18.6, 5, 0), V(k * 19.6, 11, -2), V(k * 17, 16, -4)], v => 2.7 - .8 * v, 9, 8)); // cheek bones hold it up
    list.push(horn([V(k * 13, 20, 4), V(k * 24, 27, 9), V(k * 32, 38, 8), V(k * 31, 52, -2), V(k * 25, 60, -10)], v => 3.3 * (1 - v) ** .8 + .1, 10, 22)); // horns
    list.push(horn([V(k * 6, 23, 8), V(k * 10, 32, 16), V(k * 10, 39, 26)], v => 1.7 * (1 - v) + .08, 8, 10));
    list.push(horn([V(k * 17, 10, -1), V(k * 20.5, 12, 8), V(k * 26, 14, 18)], v => 1.8 * (1 - v) + .08, 8, 10));
    const jaw = [V(k * 18.6, 5, 1), ...[[-6, 17.6], [-12, 17.4], [-18, 16.6], [-24, 14.8]].map(([z, x]) => V(k * x, down(z, k * x) + .3, z)), V(k * 13, down(-29, k * 13) - 1.4, -29)]; low.push(horn(jaw, v => 1.6 - .5 * v, 8, 18)); // the lower jaw, on the snow
    for (let i = 0; i < 5; i++) { const z = -7 - i * 4.4, x = mix(17.5, 14.6, (i / 4) ** 2) * k, l = i === 4 ? 6.5 : 3.4; low.push(new THREE.ConeGeometry(.85, l, 7).rotateZ(k * .12).translate(x, down(z, x) + 1.2 + l / 2, z)); }
    for (let i = 0; i < 8; i++) { const u = .12 + i * .2, x = Math.sin(u) * 20.4 * (1 - .36 * ease(Math.cos(u) * 1.2)) * k, z = -2 - Math.cos(u) * 30.4, l = i === 1 ? 5.4 : i ? 3.8 - i * .25 : 2.6; list.push(new THREE.ConeGeometry(1.05, l, 7).rotateX(Math.PI).translate(x, 9.8 - l / 2, z)); }
    const socket = mesh(new THREE.SphereGeometry(1, 18, 14), dark, g); socket.scale.set(3.6, 3.1, 4.4); socket.position.set(k * 10.4, 17.2, -15.6); socket.rotation.set(0, k * -.35, k * -.3);
    const nose = mesh(new THREE.SphereGeometry(1, 12, 10), dark, g); nose.scale.set(1, .9, 2); nose.position.set(k * 2.9, 14.6, -29.6); nose.rotation.x = .5;
    const eye = mesh(new THREE.SphereGeometry(.62, 12, 10), glow('#ff6a1e', 1.6), g, false); eye.position.set(k * 11.6, 17.4, -19.4);
  }
  mesh(merge(list), bone, g); mesh(merge(low), bone, all); return all;
}
// A tower of rock with smaller ones leaning on it. Snow lies wherever a face looks up.
function drawSpire(course, o) {
  const list = [];
  for (let i = 0; i < 4; i++) { const a = i * 2.2 + o.seed, big = i ? .34 + .3 * roll(o.seed, i, 61) : 1, r = o.r * (i ? .55 : 1), tall = o.tall * big, n = 9, m = 8, g = new THREE.CylinderGeometry(1, 1, 1, n, m), p = g.attributes.position, lean = [(roll(o.seed, i, 62) - .5) * .3, (roll(o.seed, i, 63) - .5) * .3];
    for (let q = 0; q < p.count; q++) { const x = p.getX(q), u = p.getY(q) + .5, z = p.getZ(q), row = Math.round(u * m), at = Math.round((Math.atan2(z, x) / Math.PI / 2 + 1) * n) % n, w = x || z ? r * (1.15 - u) ** .75 * (.72 + .5 * roll(o.seed * 9 + i, row * n + at, 64)) * (row === m ? .35 : 1) : 0, l = Math.hypot(x, z) || 1; p.setXYZ(q, x / l * w + lean[0] * u * tall, u * tall - 6, z / l * w + lean[1] * u * tall); }
    g.translate(i ? Math.cos(a) * o.r * .62 : 0, 0, i ? Math.sin(a) * o.r * .62 : 0); const flat = g.toNonIndexed(); flat.computeVertexNormals(); const N = flat.attributes.normal, P = flat.attributes.position, c = new Float32Array(N.count * 3);
    for (let q = 0; q < N.count; q++) { const f = Math.floor(q / 3), s = ease((N.getY(q) - .16) / .2), band = .75 + .35 * roll(o.seed + i, f, 65), low = clamp(P.getY(q) / tall); c.set([mix((.115 + .05 * low) * band, .9, s), mix((.105 + .03 * low) * band, .93, s), mix((.16 + .05 * low) * band, .99, s)], q * 3); }
    flat.setAttribute('color', new THREE.BufferAttribute(c, 3)); list.push(flat); }
  const g = new THREE.Group(); g.position.set(o.x, course.ground(o.s, o.x), o.s); mesh(merge(list), rock(), g); return g;
}
let stone = null; const rock = () => stone ||= new THREE.MeshPhongMaterial({ vertexColors: true, flatShading: true, shininess: 8, specular: '#2a2a35' });

/* ---------- ice ---------- */
const ICE = [['#1d5fd0', '#a7f3ff'], ['#5b2bd1', '#e2c4ff'], ['#0b8fb5', '#d5fff6']];
// A clump of six-sided crystals, the biggest nearly upright and the rest leaning out from it.
function drawCrystal(course, o) {
  const list = [], [lo, hi] = ICE[o.hue * 3 | 0];
  for (let i = 0; i < 5; i++) { const r = roll(o.seed, i, 21), a = i * 2.4 + 5 * r, h = o.tall * (i ? .3 + .35 * r : 1), w = h * .1 + .55, g = new THREE.CylinderGeometry(w * .82, w, h * .8, 6).translate(0, h * .4, 0), tip = new THREE.ConeGeometry(w * .82, h * .22, 6).translate(0, h * .91, 0), lean = i ? .35 + .3 * r : .1 * r;
    for (const q of [g, tip]) list.push(tint(q.rotateZ(lean).rotateY(a).translate(Math.cos(a) * (i ? -w * 1.3 : 0), -1.2, Math.sin(a) * (i ? w * 1.3 : 0)), lo, hi)); }
  const g = new THREE.Group(); g.position.set(o.x, course.ground(o.s, o.x), o.s); mesh(merge(list), frost(), g); return g;
}
let ice = null; const frost = () => ice ||= new THREE.MeshPhongMaterial({ vertexColors: true, flatShading: true, shininess: 110, specular: '#ffffff', emissive: '#16456e', emissiveIntensity: .55 });
function drawArch(course, o) {
  const c = Math.cos(o.way), e = Math.sin(o.way), foot = k => course.ground(o.s - k * o.wide * e, o.x + k * o.wide * c), y = course.ground(o.s, o.x), g = new THREE.Group(); g.position.set(o.x, 0, o.s); g.rotation.y = o.way;
  const geo = horn(Array.from({ length: 9 }, (_, i) => { const a = Math.PI * i / 8, k = -Math.cos(a); return V(k * o.wide, i % 8 ? y + Math.sin(a) ** .8 * o.tall : foot(k) - 4, 3 * (roll(o.seed, i, 31) - .5)); }), u => 3.1 + 2.4 * Math.abs(u - .5) + .5 * Math.sin(u * 21 + o.seed), 9, 30);
  const list = [tint(geo, '#3b8fd6', '#d9f7ff')]; for (let i = 2; i < 15; i++) { const u = i / 16, a = Math.PI * u, l = 2.5 + 6 * roll(o.seed, i, 32); list.push(tint(new THREE.ConeGeometry(.6, l, 6).rotateX(Math.PI), '#d9f7ff', '#5fb4ea').translate(-Math.cos(a) * o.wide, y + Math.sin(a) ** .8 * o.tall - 3 - l / 2, 0)); }
  mesh(merge(list), frost(), g); return g;
}

/* ---------- gates and the stadium ---------- */
function drawGate(course, o) {
  const g = new THREE.Group(), y = course.ground(o.s, o.x), c = Math.cos(o.way || 0), e = Math.sin(o.way || 0); g.position.set(o.x, y, o.s); g.rotation.y = o.way || 0;
  for (const k of [-1, 1]) { const f = course.ground(o.s - k * e * o.wide / 2, o.x + k * c * o.wide / 2) - y; mesh(new THREE.BoxGeometry(1.6, o.tall + 3, 1.6).translate(k * o.wide / 2, f + o.tall / 2 - 1.5, 0), paint('#1a1d29'), g); mesh(new THREE.BoxGeometry(.3, o.tall, .3).translate(k * (o.wide / 2 - 1), f + o.tall / 2, -.9), glow(o.colour), g, false); }
  const b = words(o.text, o.colour, o.wide, o.wide / 8.5); b.position.set(0, o.tall, -.95); g.add(b); mesh(new THREE.BoxGeometry(o.wide + 2, o.wide / 8, 1.4).translate(0, o.tall, 0), paint('#1a1d29'), g); return g;
}
function drawStadium(course, o) {
  const g = new THREE.Group(), y = course.ground(o.s, o.x), long = 150, rows = 9, people = [], d = new THREE.Object3D(), c = new THREE.Color(); g.position.set(o.x, y, o.s);
  const floor = (z, x) => course.ground(o.s + z, o.x + x) - y;
  for (const k of [-1, 1]) for (let part = 0; part < 5; part++) { const z = -long / 2 + 15 + part * 30, f = floor(z, k * 52);
    for (let r = 0; r < rows; r++) { const x = k * (46 + r * 1.9); mesh(new THREE.BoxGeometry(1.9, 1.1 * r + 6, 28.5).translate(x, f + (1.1 * r - 6) / 2 + .6, z), paint(r % 2 ? '#3a4258' : '#4a5470'), g); for (let i = 0; i < 22; i++) if (roll(part * 40 + i, r, 40 + k) < .8) people.push([x, f + 1.1 * r + 1.15, z - 13.4 + i * 1.27, roll(i, r + part * 9, 44 + k)]); }
    mesh(new THREE.BoxGeometry(.4, .5, 28.5).translate(k * 44.7, f + 1.4, z), glow(['#ff3d81', '#22d3ee', '#ffb000', '#3ddc84', '#a855f7'][part]), g, false); }
  const crowd = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.3, .62, 2, 6), new THREE.MeshLambertMaterial(), people.length); people.forEach(([x, h, z, r], i) => { d.position.set(x, h + .1 * r, z); d.updateMatrix(); crowd.setMatrixAt(i, d.matrix); crowd.setColorAt(i, c.setHSL(r * 7 % 1, .7, .5)); }); crowd.computeBoundingSphere(); g.add(crowd);
  for (const k of [-1, 1]) for (const z of [-long / 2 - 6, long / 2 + 6]) { const f = floor(z, k * 60); mesh(new THREE.CylinderGeometry(.5, .8, 34, 8).translate(k * 60, f + 14, z), paint('#39424f'), g); mesh(new THREE.BoxGeometry(9, 5, .8).rotateY(-k * .9).translate(k * 59, f + 32, z), glow('#fff6dc', 1), g, false); }
  const b = words('YOU RODE THE LEVIATHAN', '#a855f7', 60, 7); b.position.set(0, floor(long / 2 + 16, 0) + 17, long / 2 + 15); g.add(b); mesh(new THREE.BoxGeometry(62, 8, 1).translate(0, b.position.y, long / 2 + 16), paint('#1a1d29'), g); for (const k of [-1, 1]) mesh(new THREE.BoxGeometry(1.4, 24, 1.4).translate(k * 30, b.position.y - 8, long / 2 + 16), paint('#1a1d29'), g);
  return g;
}

// A board beside a way: where a fork goes, or which peak this is.
function drawBoard(course, o) {
  const g = new THREE.Group(), w = 9; g.position.set(o.x, course.ground(o.s, o.x), o.s); g.rotation.y = o.way;
  for (const k of [-1, 1]) mesh(new THREE.CylinderGeometry(.14, .17, 5.6, 8).translate(k * 3.4, 2.2, .2), paint('#1a1d29'), g);
  const b = words(o.text, o.colour, w, 1.9); b.position.set(0, 4.3, -.06); g.add(b); if (o.sub) { const q = words(o.sub, '#11131c', w, 1.1); q.position.set(0, 2.7, -.06); g.add(q); } mesh(new THREE.BoxGeometry(w + .3, o.sub ? 3.3 : 2.2, .16).translate(0, o.sub ? 3.75 : 4.3, .1), paint('#1a1d29'), g); return g;
}

/* The props of a made-up mountain: where each stands, from how far it shows, and how to build it. */
export function peakProps(course) {
  const draw = { ...ODD, ribs: [drawRibs, 1500], skull: [drawSkull, 1500], spire: [drawSpire, 1900], crystal: [drawCrystal, 620], arch: [drawArch, 1300], gate: [drawGate, 900], board: [drawBoard, 420], stadium: [drawStadium, 1500], ...course.decor.look === 'toys' ? TOYS : course.decor.look === 'mall' ? mallKinds() : {} };
  return [...course.sights.map(o => ({ s: o.s, x: o.x, far: draw[o.kind][1], make: () => draw[o.kind][0](course, o), tick(clock, here) { this.g.tick?.(clock, here); if (o.kind === 'planet') { const y = course.ground(here.s, here.x); this.y = this.y === undefined || Math.abs(y - this.y) > 90 ? y : this.y + (y - this.y) * .02; this.g.position.set(here.x, this.y, here.s); this.g.ball.rotation.y = 1 + clock * .01; } } })), ...course.hits.filter(h => h.giant).map(h => ({ s: h.s, x: h.x, far: 600, make: () => drawKicker(course, h) })),
    ...course.rings.map(o => ({ s: o.s, x: o.x, far: 650, make: () => drawRing(o, course.decor.look), tick(clock) { this.g.scale.setScalar(1 + .025 * Math.sin(clock * 3 + o.s)); } })),
    ...(course.pads || []).flatMap(o => drawPad(course, o)), ...(course.panes || []).map(o => drawPane(course, o))];
}
