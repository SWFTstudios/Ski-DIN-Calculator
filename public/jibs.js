/* What rails, boxes, ledges, logs and stumps look like, and the flags that mark them. mountain.js draws a whole run's worth at once, roamview.js one
   at a time as you come near. `at(d,x,y)` turns metres along a feature, metres to its left and a height into a place in the scene. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import { postsOf } from './course.js';
import { dress } from './worldsview.js';
import { wrapOf, strip } from './artwork.js';
import { drawLook } from './urbanview.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), mix = (a, b, t) => a + (b - a) * t;
const mats = new Map(), paint = (color, o = {}) => { const k = color + JSON.stringify(o); if (!mats.has(k)) mats.set(k, new THREE.MeshPhongMaterial({ color, shininess: 12, specular: '#222831', ...o })); return mats.get(k); };
const TAPE = '#ff6a13';
let brushed;
function steel() {
  if (brushed) return brushed;
  brushed = paint('#9aa4b2', { shininess: 80, specular: '#99a6b8' });
  if (typeof document !== 'undefined') {
    // A small monochrome highlight map keeps the rail colour and existing lighting.
    new THREE.TextureLoader().load('/art/brushed.webp', t => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      brushed.specularMap = t;
      brushed.needsUpdate = true;
    });
  }
  return brushed;
}
const rand = k => { const n = Math.sin(k * 127.1 + 11.7) * 43758.5453; return n - Math.floor(n); };
const picture = (w, h, draw, wrap) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d')); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
let woods = null;
function wood() { // bark runs along the trunk: v is along it, u is round it. The strip skis have rubbed bare is at u = .25, the top.
  if (woods) return woods;
  const bark = picture(256, 256, g => {
    g.fillStyle = '#57402f'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 620; i++) { const x = rand(i) * 256, y = rand(i + 900) * 256, l = 14 + 46 * rand(i + 1800), t = rand(i + 2700); g.fillStyle = t < .45 ? 'rgba(30,20,14,.55)' : t < .8 ? 'rgba(134,106,82,.45)' : 'rgba(170,150,128,.3)'; g.fillRect(x, y, 1.5 + 3 * rand(i + 3600), l); if (y + l > 256) g.fillRect(x, y - 256, 1.5 + 3 * rand(i + 3600), l); }
    const worn = g.createLinearGradient(34, 0, 94, 0); worn.addColorStop(0, 'rgba(214,176,128,0)'); worn.addColorStop(.25, 'rgba(218,181,134,.95)'); worn.addColorStop(.75, 'rgba(218,181,134,.95)'); worn.addColorStop(1, 'rgba(214,176,128,0)'); g.fillStyle = worn; g.fillRect(34, 0, 60, 256);
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(150,108,66,.35)'; g.fillRect(46 + 36 * rand(i + 5000), 0, 1, 256); }
  }, true);
  const rings = picture(128, 128, g => { g.fillStyle = '#d9b483'; g.fillRect(0, 0, 128, 128); for (let r = 4; r < 62; r += 5) { g.strokeStyle = `rgba(122,82,46,${.25 + .4 * rand(r)})`; g.lineWidth = 1 + rand(r + 3) * 1.6; g.beginPath(); g.ellipse(64 + rand(r) * 2, 64, r, r * .96, 0, 0, 7); g.stroke(); } g.strokeStyle = '#4b3627'; g.lineWidth = 9; g.beginPath(); g.arc(64, 64, 61, 0, 7); g.stroke(); });
  return woods = { bark: new THREE.MeshPhongMaterial({ map: bark, shininess: 5, specular: '#181410' }), rings: new THREE.MeshPhongMaterial({ map: rings, shininess: 5, specular: '#181410', side: THREE.DoubleSide }) };
}
const shape = (p, q, u) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); if (u) g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(q); return g; };
const solid = (g, m, parent) => { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; parent.add(x); return x; };
// Carry a cross-section along a path.
function sweep(pts, prof, m, parent) {
  const p = [], q = [], n = prof.length; pts.forEach(o => prof.forEach(([x, y]) => p.push(o.x + x, o.y + y, o.z)));
  for (let i = 1; i < pts.length; i++) for (let j = 0; j < n; j++) { const a = (i - 1) * n + j, b = (i - 1) * n + (j + 1) % n; q.push(a, a + n, b, b, a + n, b + n); }
  for (const o of [0, (pts.length - 1) * n]) for (let j = 1; j < n - 1; j++) q.push(...(o ? [o, o + j + 1, o + j] : [o, o + j, o + j + 1]));
  const g = shape(p, q);
  if (m === brushed) {
    const uv = [];
    let run = 0;
    pts.forEach((point, i) => {
      if (i) run += point.distanceTo(pts[i - 1]);
      prof.forEach((_, j) => uv.push(j / n, run / .45));
    });
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  }
  const f = n < 6 ? g.toNonIndexed() : g; f.computeVertexNormals(); return solid(f, m, parent);
}
// A round trunk between two places, thicker at the root end, with sawn ends.
function trunk(pts, r, parent, root = 1.12, seed = 1) {
  const N = 14, p = [], u = [], q = [], up = V(0, 1, 0); let far = 0;
  pts.forEach((o, i) => {
    if (i) far += o.distanceTo(pts[i - 1]);
    const dir = V().subVectors(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(0, i - 1)]).normalize(), side = Math.abs(dir.y) > .95 ? V(1, 0, 0) : V().crossVectors(up, dir).normalize(), top = V().crossVectors(dir, side), R = r * mix(root, .94, i / (pts.length - 1));
    for (let j = 0; j <= N; j++) { const a = j / N * 2 * Math.PI, k = R * (1 + (Math.sin(a) > .5 ? 0 : .07 * (rand(j % N + seed * 7) - .5))); p.push(o.x + side.x * Math.cos(a) * k + top.x * Math.sin(a) * k, o.y + side.y * Math.cos(a) * k + top.y * Math.sin(a) * k, o.z + side.z * Math.cos(a) * k + top.z * Math.sin(a) * k); u.push(j / N, far / 1.6); }
    if (i) for (let j = 0; j < N; j++) { const a = (i - 1) * (N + 1) + j, b = a + N + 1; q.push(a, b, a + 1, a + 1, b, b + 1); }
  });
  const g = shape(p, q, u); g.computeVertexNormals(); solid(g, wood().bark, parent);
  for (const [a, b, k] of [[pts[0], pts[1], root], [pts.at(-1), pts.at(-2), .94]]) { const e = solid(new THREE.CircleGeometry(r * k * 1.01, 18), wood().rings, parent); e.position.copy(a); e.quaternion.setFromUnitVectors(V(0, 0, 1), V().subVectors(a, b).normalize()); }
}
// Orange tape right round a trunk, the way crews mark what is meant to be ridden.
function tape(a, b, r, parent) { const d = V().subVectors(b, a), t = solid(new THREE.CylinderGeometry(r, r, .13, 16, 1, true), paint(TAPE, { emissive: '#8a2c00', side: THREE.DoubleSide }), parent); t.position.copy(a); t.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); }

// The backbone of something very big: a knuckle of bone every two metres under the part you ride, each with a spike to either side.
function vertebrae(f, at, top, parent) {
  const n = Math.floor((f.off - f.on) / 2), o = new THREE.Object3D(), m = paint('#e3d8c0', { shininess: 18 }), body = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), m, n), wing = new THREE.InstancedMesh(new THREE.ConeGeometry(.2, 1.5, 6).rotateZ(-Math.PI / 2).translate(.95, 0, 0), m, n * 2);
  for (let i = 0; i < n; i++) { const d = f.on + 1 + i * 2, a = at(d, 0, top(d) - f.w * .95), b = at(d + .5, 0, top(d + .5) - f.w * .95), k = .8 + .5 * Math.sin(Math.PI * i / n); o.position.copy(a); o.lookAt(b); o.scale.set(.52 * k, .4 * k, .62); o.updateMatrix(); body.setMatrixAt(i, o.matrix);
    for (const s of [0, 1]) { o.lookAt(b); if (s) o.rotateZ(Math.PI + .35); else o.rotateZ(-.35); o.scale.setScalar(k); o.updateMatrix(); wing.setMatrixAt(i * 2 + s, o.matrix); } }
  for (const x of [body, wing]) { x.castShadow = true; x.computeBoundingSphere(); parent.add(x); }
}

/* One rail, box, ledge, log or stump. `top(d)` is how high its top is and `floor(d,x)` the snow. `leg(a,b,wide,deep)` puts up a steel leg. */
export function drawRail(f, at, top, floor, leg, parent, firstLight = false) {
  if (f.side) { const straight = at, snow = floor; at = (d, x, y) => straight(d, x + f.side(d), y); floor = (d, x) => snow(d, x + f.side(d)); } // it bends
  const steps = Math.max(2, Math.ceil((f.off - f.on) / .3)), pts = []; for (let i = 0; i <= steps; i++) { const d = mix(f.on, f.off, i / steps); pts.push(at(d, 0, top(d))); }
  if (f.look && drawLook(f, at, top, floor, parent)) return;
  const r = f.w / 2;
  if (f.bonk) { const d = (f.on + f.off) / 2, y = top(d), a = at(d, 0, y), g = at(d, 0, floor(d, 0) - .35); trunk([g, V(a.x, mix(g.y, a.y, .5), a.z), a], r, parent, 1.45, f.s | 0); tape(V(a.x, a.y - .14, a.z), a, r * 1.07, parent); return; }
  if (f.log) {
    trunk(pts.map(p => p.clone().setY(p.y - r)), r, parent, f.jam ? 1 : 1.12, f.s | 0);
    for (const [i, j] of [[2, 3], [pts.length - 3, pts.length - 2]]) if (!(f.jam && i === 2)) tape(pts[i].clone().setY(pts[i].y - r), pts[j].clone().setY(pts[j].y - r), r * 1.09, parent);
    // What holds it up: a short round under each end, or a post under the high end of a leaning one.
    for (const d of f.jam ? [f.off - .7] : [f.on + .8, f.off - .8]) { const y = top(d) - f.w * .8, g = Math.min(floor(d, 0), y) - .3; if (y - g > .34) f.jam ? trunk([at(d, 0, g), at(d, 0, (g + y) / 2), at(d, 0, y)], .15, parent, 1.1, 3) : trunk([at(d, -.55, y - .1), at(d, 0, y - .1), at(d, .55, y - .1)], .14, parent, 1, 5); }
    return;
  }
  const color = f.glass ? paint(f.colour, { shininess: 120, specular: '#ffffff', emissive: '#1b7fa8', transparent: true, opacity: .72 }) : paint(f.colour, { shininess: 70, specular: '#667', ...(f.giant && !f.bone ? { emissive: f.colour, emissiveIntensity: .35 } : {}) });
  if (f.box) {
    const w = r; sweep(pts, [[-w, -.02], [-w, -.3], [w, -.3], [w, -.02]], color, parent);
    sweep(pts, [[-w + .03, 0], [-w + .03, -.02], [w - .03, -.02], [w - .03, 0]], f.ledge ? paint('#b9c1cb', { shininess: 40, specular: '#667180' }) : paint('#e9eef5', { shininess: 90, specular: '#8898aa' }), parent);
    for (const s of [-1, 1]) sweep(pts, [[s * w - .025, .004], [s * w - .025, -.05], [s * w + .025, -.05], [s * w + .025, .004]], steel(), parent);
  } else {
    const sides = f.tube ? 18 : 12; sweep(pts, Array.from({ length: sides }, (_, i) => [Math.cos(-i * Math.PI * 2 / sides) * r, Math.sin(-i * Math.PI * 2 / sides) * r - r]), color, parent);
    if (f.tube) for (const [p, q, way] of [[pts[0], pts[1], -1], [pts.at(-1), pts.at(-2), 1]]) { const hole = new THREE.Mesh(new THREE.CircleGeometry(r * .86, 18), paint('#1c2433')); hole.position.copy(p); hole.position.y -= r; hole.position.z += way * .012; if (way < 0) hole.rotation.y = Math.PI; hole.rotation.x = Math.atan2(q.y - p.y, Math.abs(q.z - p.z)); parent.add(hole); } // an open pipe, dark inside
    else sweep(pts.map(p => p.clone().setY(p.y - (f.street ? .4 : .27))), [[.025, 0], [.025, -.05], [-.025, -.05], [-.025, 0]], steel(), parent); // the second bar that keeps a thin rail stiff
  }
  // A fat barrel is rolled out of sheet steel, with a hoop round it every metre or so.
  if (f.tube && f.w > .5) for (let d = f.on + .06; d < f.off; d += (f.off - f.on - .12) / Math.round((f.off - f.on) / 1.3)) { const a = at(d, 0, top(d) - r), b = at(d + .05, 0, top(d + .05) - r), hoop = solid(new THREE.CylinderGeometry(r + .012, r + .012, .07, 24, 1, true), steel(), parent); hoop.position.copy(a); hoop.quaternion.setFromUnitVectors(V(0, 1, 0), b.sub(a).normalize()); }
  // Boxes with solid sides, the way small parks build them: painted boards from the deck down into the snow. One without a ramp is closed at both ends too.
  if (f.solid) {
    const p = [], q = [], put = (d, x) => { const y = top(d) - .05; p.push(...at(d, x, y).toArray(), ...at(d, x, Math.min(y, floor(d, x)) - .25).toArray()); }, n = Math.ceil(f.off - f.on), join = k => q.push(k - 2, k, k - 1, k - 1, k, k + 1);
    for (const side of [-1, 1]) for (let i = 0; i <= n; i++) { put(mix(f.on, f.off, i / n), side * (r + .01)); if (i) join(p.length / 3 - 2); }
    if (f.bare) for (const d of [f.on - .01, f.off + .01]) { put(d, -r - .01); put(d, r + .01); join(p.length / 3 - 2); }
    const g = shape(p, q); g.computeVertexNormals(); solid(g, paint(f.colour, { side: THREE.DoubleSide, shininess: f.ledge ? 12 : 60 }), parent);
    if (f.ledge) for (const d of [f.on - .03, f.off + .03]) { const e = solid(new THREE.BoxGeometry(f.w + .04, .13, .02), paint(TAPE, { emissive: '#8a2c00' }), parent); e.position.copy(at(d, 0, top(d) - .12)); } // both ends in orange, so the block shows against the snow
    if (f.ledge) return;
  }
  // Printed wraps, bolted on over the paint: artwork.js.
  const print = wrapOf(f); if (print >= 0) for (const side of [-1, 1]) {
    const n = Math.max(2, Math.ceil((f.off - f.on) / (f.solid ? 1 : .6))), len = (f.off - f.on) / n, along = shape => Array.from({ length: n + 1 }, (_, i) => { const d = f.on + len * i; return [shape(d, top(d)), i ? len : 0]; });
    if (f.solid) { const deep = d => Math.min(.75, Math.max(.06, top(d) + .2 - Math.min(floor(d, side * r), top(d) - .05))); strip(along((d, y) => [0, 1].map(k => at(d, side * (r + .02), y - .05 - k * deep(d)))), 'tall', print, parent, side > 0, 1, firstLight); }
    else if (f.box) strip(along((d, y) => [at(d, side * (r + .004), y - .06), at(d, side * (r + .004), y - .295)]), 'thin', print, parent, side > 0, 1, firstLight);
    else { const wide = Math.min(1.05, .4 / r), R = r + .006; strip(along((d, y) => [2, 1, 0, -1, -2].map(k => at(d, side * Math.cos(k / 2 * wide) * R, y - r + Math.sin(k / 2 * wide) * R))), 'tall', print, parent, side > 0, 1, firstLight); }
  }
  // A printed board under a thin rail, from the steel to just over the snow.
  if (f.skirt) { const n = Math.max(3, Math.ceil((f.off - f.on) / .4)), len = (f.off - f.on) / n, which = Math.floor(rand(f.s * 3 + f.x) * 4) % 4;
    for (const side of [-1, 1]) strip(Array.from({ length: n + 1 }, (_, i) => { const d = f.on + len * i, y = top(d) - .06; return [[at(d, side * .022, y), at(d, side * .022, Math.min(y - .02, floor(d, 0) + .03))], i ? len : 0]; }), 'tall', which, parent, side > 0, 1, firstLight); }
  // A handrail with upright bars, 14 cm apart, down to a lower rail.
  if (f.bars) { const p = [], q = [], n = Math.round((f.off - f.on) / .14), W = .009; for (let i = 0; i <= n; i++) { const d = mix(f.on + .06, f.off - .06, i / n), y = top(d) - .03, low = Math.min(y - .05, floor(d, 0) + .14); for (const [x, z] of [[-W, 0], [W, 0], [0, -W], [0, W]]) p.push(...at(d + z, x, y).toArray(), ...at(d + z, x, low).toArray()); const k = i * 8; q.push(k, k + 1, k + 2, k + 2, k + 1, k + 3, k + 4, k + 5, k + 6, k + 6, k + 5, k + 7); }
    const g = shape(p, q); g.computeVertexNormals(); solid(g, paint(f.colour, { side: THREE.DoubleSide }), parent);
    sweep(Array.from({ length: steps + 1 }, (_, i) => { const d = mix(f.on + .06, f.off - .06, i / steps); return at(d, 0, Math.min(top(d) - .08, floor(d, 0) + .16)); }), [[.02, 0], [.02, -.035], [-.02, -.035], [-.02, 0]], color, parent); }
  if (f.bone) vertebrae(f, at, top, parent);
  if (f.giant) dress(f, at, top, floor, parent);
  for (const o of postsOf(f, top, floor)) { leg(at(o.d, o.x, o.y), at(o.d, o.out, o.g), o.w, o.l); if (!f.street && !f.box && !f.tube && o.x > 0) leg(at(o.d, 0, o.y), at(o.d, 0, o.y - .28), .04, .06); }
}
/* Snow packed up along both sides of a tube or box, the way a crew buries one: nearly to the top beside it, then sloping out to the hill.
   `light(d, x)` is the colour the night gives the snow there. It wears the same snow as the hill, so it needs the same details on every corner. */
export function drawBank(f, at, top, floor, light, snow, parent) {
  const pos = [], uv = [], col = [], soft = [], q = [], r = f.w / 2, m = 9, n = Math.ceil((f.off - f.on) / .3), lump = (a, b) => .5 + .5 * Math.sin(a * 2.3 + b * 4.1 + f.s) * Math.sin(a * 5.1 - b * 1.7);
  for (const s of [-1, 1]) for (let i = 0; i <= n; i++) {
    const d = mix(f.on - .25, f.off + .25, i / n), end = Math.min(1, Math.min(d - f.on + .25, f.off + .25 - d) / .9), t = Math.max(f.on, Math.min(f.off, d)), high = top(t) - (f.box ? .16 : r * .75);
    for (let j = 0; j <= m; j++) { const u = j / m, x = s * (r * (f.box ? .9 : .55) + u * (1.05 + .35 * lump(d, s))), g = floor(d, x), y = g - .05 + Math.max(0, high - g) * Math.sqrt(Math.max(0, end)) * (1 - u) ** 1.35 * (.86 + .2 * lump(d * 1.7, u * 3)), p = at(d, x, y), c = light(d, x);
      pos.push(p.x, p.y, p.z); uv.push(p.x / 2.4, p.z / 2.4); col.push(...c); soft.push(.36);
      if (i && j) { const k = pos.length / 3 - 1, a = k - m - 1; if (s > 0) q.push(a - 1, k - 1, a, a, k - 1, k); else q.push(a - 1, a, k - 1, a, k, k - 1); } }
  }
  const g = new THREE.BufferGeometry(); for (const [k, v, size] of [['position', pos, 3], ['uv', uv, 2], ['color', col, 3], ['soft', soft, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, size)); g.setIndex(q); g.computeVertexNormals();
  const o = solid(g, snow, parent); o.renderOrder = 2; return o;
}
export function drawLegs(legs, parent) {
  if (!legs.length) return; const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), steel(), legs.length), o = new THREE.Object3D(), d = V();
  legs.forEach(([a, b, w, l], i) => { o.position.addVectors(a, b).multiplyScalar(.5); d.subVectors(a, b); o.scale.set(w, d.length(), l); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = true; m.computeBoundingSphere(); parent.add(m);
}
/* Where the marker flags of a feature stand, as [metres along, metres to its left]: a gate you ride in through, clear of where you ride beside it to hop on. */
export const gate = f => { const w = (f.width || f.w) / 2 + (f.kind === 'rail' ? 1.9 : .5), d = f.kind === 'rail' ? f.on - (f.bonk ? .5 : 1) : f.kind === 'jump' || f.kind === 'knuckle' ? f.lip : f.end * .25; return [[d, -w], [d, w]]; };
// Thin bamboo with an orange flag, all of them in one piece.
export function drawFlags(spots, parent) {
  if (!spots.length) return; const p = [], c = [], q = [], bamboo = [.83, .66, .36], orange = [1, .3, .03];
  for (const o of spots) {
    const base = p.length / 3; for (const [y, r] of [[-.25, .017], [1.55, .013]]) for (let j = 0; j < 4; j++) { p.push(o.x + Math.cos(j * Math.PI / 2) * r, o.y + y, o.z + Math.sin(j * Math.PI / 2) * r); c.push(...bamboo); }
    for (let j = 0; j < 4; j++) { const a = base + j, b = base + (j + 1) % 4; q.push(a, a + 4, b, b, a + 4, b + 4); }
    const k = base + 8; p.push(o.x, o.y + 1.53, o.z, o.x, o.y + 1.17, o.z, o.x + .42, o.y + 1.35, o.z + .08); for (let j = 0; j < 3; j++) c.push(...orange); q.push(k, k + 1, k + 2);
  }
  const g = shape(p, q); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, flagged ||= new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: '#a03a08' })); m.castShadow = true; parent.add(m); return m;
}
let flagged = null;
// One jib in free roam, with everything that belongs to it.
export function drawJib(f, height) {
  const g = new THREE.Group(), legs = [], floor = (d, x) => height(f.s + d * f.c - x * f.n, f.x + d * f.n + x * f.c), sway = f.side || (() => 0), at = (d, x, y) => V(x + sway(d), y, d), under = (d, x) => floor(d, x + sway(d));
  g.position.set(f.x, 0, f.s); g.rotation.y = f.way; drawRail(f, at, d => f.steel(f.s + d), under, (...a) => legs.push(a), g); drawLegs(legs, g);
  drawFlags(gate(f).map(([d, x]) => at(d, x, floor(d, x))), g); return g;
}
