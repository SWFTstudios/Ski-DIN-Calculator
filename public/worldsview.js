/* What is odd about the made-up mountains in worlds.js: the colour of their snow, the things that throw you, what you can smash, and the scenery.
   Everything is made here in code. Where it all stands is in worlds.js and what it does to a rider is in freeride.js (`wonders`). */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import { roll, touching } from './roam.js';
import { V, paint, glow, mesh, horn, merge, tint, words } from './peaksview.js';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, ease = t => { t = clamp(t); return t * t * (3 - 2 * t); }, pi = Math.PI;
const wave = (x, y, k) => Math.sin(x * .031 + k) * Math.sin(y * .043 + k * 2) + .5 * Math.sin(x * .083 + y * .061 + k * 3);
const at = (course, s, x, up = 0) => { const g = new THREE.Group(); g.position.set(x, course.ground(s, x) + up, s); return g; };
const many = (geo, mat, n, parent, put) => { const m = new THREE.InstancedMesh(geo, mat, n), o = new THREE.Object3D(), c = new THREE.Color(); for (let i = 0; i < n; i++) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); const k = put(o, i); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (k) m.setColorAt(i, c.set(k)); } m.computeBoundingSphere(); parent.add(m); return m; };
const canvas = (w, h, draw) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
const once = make => { let v; return (...a) => v ||= make(...a); };

/* ---------- the snow ---------- */
const CLIFF = { ash: [[.13, .11, .14], [.24, .19, .21]], felt: [[.16, .12, .34], [.10, .20, .42]], dust: [[.36, .36, .39], [.50, .50, .53]], icing: [[.36, .20, .13], [.98, .62, .76]] }, SWEET = [[1, .70, .84], [.74, .95, .84], [1, .93, .72], [.84, .78, 1]];
/* The colour of the ground here, and in `k` how much of it covers the white. Null on plain snow. */
export function skin(course, s, x) {
  const look = course.decor.look, a = course.ground(s + 5, x) - course.ground(s - 5, x), b = course.ground(s, x + 5) - course.ground(s, x - 5), steep = Math.hypot(a, b) / 10, n = course.near(s, x), on = n && n.edge < 3; let out = null, k = 0;
  if (steep > .74 && !on) { const y = course.ground(s, x), [p, q] = CLIFF[look], band = look === 'icing' ? ease((Math.sin(y * .5) + .3) * 3) : .5 + .5 * Math.sin(y * .42 + 3 * roll(Math.round(s / 9), Math.round(x / 9), 11)); out = p.map((v, i) => mix(v, q[i], band)); k = ease((steep - .74) / .3) * .94; }
  if (look === 'ash') {
    for (const o of course.pads) if (o.mid && touching(o, s, x, 15)) { if (touching(o, s, x, -1)) { out = [1, .36, .08]; k = 1; } else { const w = touching(o, s, x, 4) ? .95 : touching(o, s, x, 9) ? .75 : .4; if (w > k) { out = [.10, .08, .09]; k = w; } } }
    if (!out) { k = clamp((on ? .28 : .80) + (on ? .2 : .36) * wave(s, x, 1)); out = [.17, .14, .16]; }
  } else if (look === 'dust') { if (!out) out = [.44, .44, .47]; else out = out.slice(); const w = .1 * wave(s * .6, x * .6, 2); out = out.map(v => v + w); k = Math.max(k, on ? .72 : .86); }
  else if (look === 'icing') { if (!out) { const u = wave(s * .8, x * .8, 4) * 2 + s / 90, i = Math.floor(u), f = ease((u - i - .82) / .18), c = SWEET[(i % 4 + 4) % 4], d = SWEET[((i + 1) % 4 + 4) % 4]; out = c.map((v, j) => mix(v, d[j], f)); k = on ? .42 : .8; } }
  else if (look === 'felt' && !out) { if (n && Math.abs(n.edge + 1.6) < 1.5 && n.t.title) { out = { green: [.3, 1, .53], black: n.off > 0 ? [.1, .9, 1] : [1, .88, .3], double: [1, .17, .84] }[n.t.level]; k = .85; } else { out = [.34, .26, .86]; k = on ? .3 : .72; } }
  if (out) out.k = k; return out;
}

/* ---------- what throws you ---------- */
// Bake a seamless field of broken crust once. The two nearest cell
// centres define a hot seam, with smaller fractures near its edges.
function lavaTile(c, w) {
  const pixels = c.createImageData(w, w), data = pixels.data, count = 9;
  const centres = Array.from({ length: count * count }, (_, i) =>
    [.1 + .8 * roll(i, 1, 71), .1 + .8 * roll(i, 2, 71)]);
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
    const u = x / w * 2 * pi, v = y / w * 2 * pi;
    const a = x * count / w + .19 * Math.sin(v * 4 + Math.sin(u * 3)) + .042 * Math.sin(17 * v + 4 * u);
    const b = y * count / w + .14 * Math.cos(u * 3 + v) + .028 * Math.sin(21 * u - 8 * v);
    let d = 9, next = 9;
    for (let j = Math.floor(b) - 1; j <= Math.floor(b) + 1; j++)
      for (let i = Math.floor(a) - 1; i <= Math.floor(a) + 1; i++) {
        const centre = centres[(j + count) % count * count + (i + count) % count];
        const r = (i + centre[0] - a) ** 2 + (j + centre[1] - b) ** 2;
        if (r < d) { next = d; d = r; } else next = Math.min(next, r);
      }
    const gap = Math.sqrt(next) - Math.sqrt(d), grit = roll(x, y, 93);
    const heat = 1 - ease(gap / (.43 + .1 * Math.sin(u + v * 3) + .09 * grit));
    const k = 4 * (y * w + x);
    data[k] = 66 + 26 * grit + 295 * heat;
    data[k + 1] = 14 + 13 * grit + 190 * heat ** 3;
    data[k + 2] = 17 + 86 * heat ** 7;
    data[k + 3] = 255;
  }
  c.putImageData(pixels, 0, 0);
}
const molten = once(() => new THREE.MeshBasicMaterial({
  vertexColors: true, polygonOffset: true, polygonOffsetFactor: -3,
  polygonOffsetUnits: -8, map: canvas(512, 512, lavaTile)
}));
function river(course, o, from, to) {
  const p = [], c = [], uv = [], q = [], n = Math.ceil((to - from) / 3), W = 6, mid = (from + to) / 2;
  for (let i = 0; i <= n; i++) { const u = mix(from, to, i / n), m = o.mid(u), end = ease(Math.min(u - o.from, o.to - u) / 14); for (let j = 0; j <= W; j++) { const e = j / W * 2 - 1, v = m + e * o.w / 2 * (.35 + .65 * end), [s, x] = o.across ? [v, u] : [u, v], k = 1 - Math.abs(e) ** 3 * .8; p.push(x, course.height(s, x) + .3 - .2 * Math.abs(e), s); c.push(k * 1.15, k * k, k ** 3); uv.push(v / 13, u / 26); if (i && j) { const a = i * (W + 1) + j, b = a - W - 1; o.across ? q.push(b - 1, a - 1, b, b, a - 1, a) : q.push(b - 1, b, a - 1, a - 1, b, a); } } }
  const g = new THREE.BufferGeometry(); for (const [name, list, w] of [['position', p, 3], ['color', c, 3], ['uv', uv, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, w)); g.setIndex(q); const all = new THREE.Group(), m = new THREE.Mesh(g, molten()); m.material.side = THREE.DoubleSide; m.renderOrder = 3; all.add(m); return all;
}
const mist = (colour, k) => { const key = colour + k; return mist[key] ||= new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: k, depthWrite: false }); };
// Puffs that rise, grow and start again at the bottom.
function plume(g, colour, tall, wide, n = 16, k = .2, speed = .5) {
  const m = many(new THREE.IcosahedronGeometry(1, 2), mist(colour, k), n, g, () => {}), o = new THREE.Object3D(); m.frustumCulled = false; m.renderOrder = 5;
  return t => { for (let i = 0; i < n; i++) { const u = (t * speed * (.8 + .4 * roll(i, 1, 72)) + i / n) % 1, a = i * 2.4 + t * .4; o.position.set(Math.cos(a) * wide * .45 * u, u * tall, Math.sin(a) * wide * .45 * u); o.scale.setScalar(wide * (.25 + .6 * u) * (1 - u ** 4)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.instanceMatrix.needsUpdate = true; };
}
// Fused, low relief fragments. Keep all geometry within the original apron.
function ventRim(low, o) {
  const chunks = [], seed = Math.round(o.s * 17 + o.x);
  for (let i = 0; i < 46; i++) {
    const angle = i * 2.4, radius = o.r * (.82 + .47 * roll(seed, i, 2));
    const width = o.r * (.055 + .105 * roll(seed, i, 3));
    const height = .34 - (radius / o.r - .82) * .91;
    const piece = new THREE.DodecahedronGeometry(width, 0).scale(1.28, .58, 1)
      .rotateY(angle).translate(radius * Math.sin(angle), height, radius * Math.cos(angle));
    chunks.push(tint(piece, ['#452e34', '#291f29', '#6b4137', '#332832'][i % 4]));
  }
  mesh(merge(chunks), paint('#ffffff', { vertexColors: true, flatShading: true, shininess: 6 }), low, false);
}
const lean = (course, o) => Math.atan((course.ground(o.s - 3, o.x) - course.ground(o.s + 3, o.x)) / 6);
const moltenCore = once(() => new THREE.MeshBasicMaterial({ map: molten().map, color: '#ffdc99' }));
function drawVent(course, o) {
  const g = at(course, o.s, o.x), low = new THREE.Group(); low.rotation.x = lean(course, o); g.add(low); const jet = o.kind === 'jet';
  if (jet) { mesh(new THREE.TorusGeometry(o.r, .28, 8, 28).rotateX(pi / 2), paint('#dfe5ee'), low); mesh(new THREE.TorusGeometry(o.r - .5, .1, 6, 28).rotateX(pi / 2).translate(0, .15, 0), glow('#5ee0ff', 1.2), low, false); for (let i = 0; i < 6; i++) mesh(new THREE.BoxGeometry(o.r * 2, .12, .16).rotateY(i * pi / 6), paint('#5b6472'), low); }
  else { ventRim(low, o); const rim = new THREE.LatheGeometry([[0, -.1], [o.r * .62, .02], [o.r * .8, .42], [o.r * 1.5, -.25]].map(([x, y]) => new THREE.Vector2(x, y)), 18); mesh(rim, paint('#241d22', { side: THREE.DoubleSide, flatShading: true, shininess: 6 }), low); mesh(new THREE.CircleGeometry(o.r * .66, 20).rotateX(-pi / 2).translate(0, .12, 0), moltenCore(), low, false); }
  g.tick = plume(g, jet ? '#bdf3ff' : '#ffd9c2', o.tall * 1.5, o.r * (jet ? 1 : 1.5), jet ? 14 : 20, jet ? .16 : .2, jet ? 1.1 : .55); return g;
}
function drawBumper(course, o) {
  const g = at(course, o.s, o.x), b = new THREE.Group(), r = o.r - .4; b.rotation.x = lean(course, o) * .7; g.add(b);
  if (o.drop) { const p = [[r, -.6], [r * .98, .5], [r * .8, 1.7], [r * .45, 2.3], [0, 2.45]].map(([x, y]) => new THREE.Vector2(x, y)); mesh(new THREE.LatheGeometry(p, 24), paint(o.colour, { shininess: 90, specular: '#ffffff', emissive: o.colour, emissiveIntensity: .28, side: THREE.DoubleSide }), b); many(new THREE.OctahedronGeometry(.09), paint('#ffffff', { shininess: 120, specular: '#fff' }), 150, b, (m, i) => { const u = roll(i, 1, 73) * 1.9, a = i * 2.4, w = r * Math.cos(u * .42) ** .7 + .03; m.position.set(Math.cos(a) * w, u, Math.sin(a) * w); }); }
  else { mesh(new THREE.CylinderGeometry(r * .72, r * .8, 2.4, 24).translate(0, .6, 0), paint('#f2f4fb'), b); mesh(new THREE.TorusGeometry(r * .92, .3, 10, 32).rotateX(pi / 2).translate(0, .95, 0), paint('#1b1c2c'), b); mesh(new THREE.CylinderGeometry(r, r * .9, .5, 28).translate(0, 1.95, 0), glow(o.colour, 1), b); mesh(new THREE.CylinderGeometry(r * .6, r * .6, .1, 28).translate(0, 2.25, 0), glow('#ffffff', .9), b, false); mesh(new THREE.CylinderGeometry(r * .36, r * .36, .1, 28).translate(0, 2.31, 0), glow(o.colour, 1), b, false); }
  g.bang = u => { const k = Math.exp(-u * 5) * Math.cos(u * 26) * .32; b.scale.set(1 + k, 1 - k, 1 + k); }; return g;
}
// A slab of jelly that lies along the hill and wobbles when something lands on it.
function drawJelly(course, o) {
  const g = new THREE.Group(), p = [], q = [], n = Math.ceil(o.l / 1.1), W = Math.ceil(o.w / 1.1), H = .75, set = (i, j) => { const u = i / n * 2 - 1, v = j / W * 2 - 1, s = o.s + u * o.l / 2, x = o.x + v * o.w / 2, e = ease(Math.min((1 - Math.abs(u)) * o.l / 3, (1 - Math.abs(v)) * o.w / 3)); return [x, course.height(s, x) - .3 + (H + .3) * e + .16 * e * Math.sin(s * 1.15) * Math.sin(x * 1.15), s]; };
  for (let i = 0; i <= n; i++) for (let j = 0; j <= W; j++) { p.push(...set(i, j)); if (i && j) { const a = i * (W + 1) + j, b = a - W - 1; q.push(b - 1, a - 1, b, b, a - 1, a); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setIndex(q); geo.computeVertexNormals(); const m = mesh(geo, paint(o.colour, { transparent: true, opacity: .74, shininess: 190, specular: '#ffffff', emissive: o.colour, emissiveIntensity: .12, side: THREE.DoubleSide }), g, false); m.renderOrder = 4;
  many(new THREE.SphereGeometry(.1, 8, 6), paint('#ffffff', { transparent: true, opacity: .5 }), 90, m, (b, i) => { const [x, y, z] = set(4 + roll(i, 1, 82) * (n - 8), 3 + roll(i, 2, 82) * (W - 6)); b.position.set(x, y + .02, z); b.scale.setScalar(.5 + 1.3 * roll(i, 3, 82)); });
  g.bang = u => { m.position.y = Math.exp(-u * 3) * Math.sin(u * 22) * .35; }; return g;
}
const pulse = (colour, i) => { const k = colour + i; return pulse[k] ||= new THREE.MeshBasicMaterial({ color: colour, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }); }, base = new THREE.Color();
// Arrows on the snow that run the way you are going.
function arrows(course, s0, x, w, n, gap, colour, follow = () => x) {
  const g = new THREE.Group(), parts = [[], [], []];
  for (let i = 0; i < n; i++) for (const k of [-1, 1]) { const list = parts[i % 3], put = (d, e) => { const s = s0 + i * gap + d, q = follow(s) + e; return [q, course.height(s, q) + .12, s]; }; for (let j = 0; j < 4; j++) { const a = j / 4, b = (j + 1) / 4, A = put(3 - 3 * a, k * w / 2 * a), B = put(3 - 3 * b, k * w / 2 * b), C = put(4.6 - 3 * a, k * w / 2 * a), D = put(4.6 - 3 * b, k * w / 2 * b); list.push(...A, ...C, ...B, ...B, ...C, ...D); } }
  parts.forEach((p, i) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const m = new THREE.Mesh(geo, pulse(colour, i)); m.renderOrder = 3; g.add(m); });
  g.tick = t => { for (let i = 0; i < 3; i++) pulse(colour, i).color.copy(base.set(colour)).multiplyScalar(.45 + .75 * ease(1 - Math.abs((((t * 2.2 - i) % 3 + 3) % 3) - 1.5) / 1.5)); }; return g;
}
function drawBoost(course, o) {
  const g = arrows(course, o.s - o.l / 2, o.x, o.w * .8, Math.floor(o.l / 7), 7, o.colour); if (!o.plunger) return g;
  // The spring behind you, and the lane it fires you down.
  const s = o.s - o.l / 2 - 16, y = course.ground(s, o.x), k = horn(Array.from({ length: 60 }, (_, i) => V(Math.cos(i * .75) * 4, 5 + Math.sin(i * .75) * 4, i * .3 - 14)), () => .42, 7, 200); const c = new THREE.Group(); c.position.set(o.x, y, s); g.add(c); mesh(k, paint('#c9d2e0', { shininess: 160, specular: '#fff' }), c); mesh(new THREE.CylinderGeometry(4.6, 4.6, 1.2, 28).rotateX(pi / 2).translate(0, 5, 4), glow('#ff5a3c', .7), c); mesh(new THREE.SphereGeometry(3, 20, 16).translate(0, 5, -17), glow('#ff2bd6', .5), c); return g;
}
function drawCannon(course, o) {
  const g = at(course, o.s, o.x), b = new THREE.Group(), long = 17, r = 3.9; b.position.y = .9; b.rotation.x = -o.angle; g.add(b); const skin_ = paint(o.colour, { side: THREE.DoubleSide, shininess: 90, specular: '#fff', emissive: o.colour, emissiveIntensity: .15 });
  mesh(new THREE.CylinderGeometry(r, r * 1.12, long, 28, 1, true).rotateX(pi / 2).translate(0, 1, long / 2 - 1), skin_, b); for (const [z, w] of [[-1, r * 1.16], [long * .45, r * 1.08], [long - 1, r * 1.12]]) mesh(new THREE.TorusGeometry(w, .5, 10, 32).translate(0, 1, z), paint('#fff6e8'), b);
  for (const k of [-1, 1]) { mesh(new THREE.CylinderGeometry(4.2, 4.2, 1, 24).rotateZ(pi / 2).translate(k * (r + 1.3), 2.2, 5), paint('#fffaf5'), g); mesh(new THREE.CylinderGeometry(1.4, 1.4, 1.3, 18).rotateZ(pi / 2).translate(k * (r + 1.3), 2.2, 5), skin_, g); }
  const smoke = new THREE.Group(); smoke.position.set(0, 1, long + 1); smoke.visible = false; b.add(smoke); mesh(merge(Array.from({ length: 9 }, (_, i) => new THREE.SphereGeometry(1.6, 10, 8).translate(Math.cos(i * 2.4) * 2.4 * (i > 0), Math.sin(i * 2.4) * 2.4 * (i > 0), i * .3))), mist('#ffffff', .7), smoke, false);
  g.bang = u => { b.position.z = -2.2 * Math.exp(-u * 4); smoke.visible = u < .9; smoke.scale.setScalar(.4 + 2.4 * u); }; return g;
}
const PADS = { vent: [drawVent, 520], jet: [drawVent, 520], bumper: [drawBumper, 420], jelly: [drawJelly, 560], boost: [drawBoost, 420], cannon: [drawCannon, 700] };
// Puts a prop on the list that plays `tick` all the time and `bang` for a moment after each hit.
const prop = (o, s, x, far, make) => ({ s, x, far, make() { o.seen = o.hits; this.t = -9; return make(); }, tick(t) { if (o.hits !== o.seen) { o.seen = o.hits; this.t = t; } this.g.tick?.(t); const u = t - this.t; if (u >= 0 && u < 8) this.g.bang?.(u); } });
export function drawPad(course, o) {
  if (!o.mid) return [prop(o, o.s, o.x, PADS[o.kind][1], () => PADS[o.kind][0](course, o))];
  const n = Math.ceil((o.to - o.from) / 180), out = []; for (let i = 0; i < n; i++) { const a = mix(o.from, o.to, i / n), b = mix(o.from, o.to, (i + 1) / n), m = (a + b) / 2; out.push({ s: o.across ? o.s : m, x: o.across ? m : o.mid(m), far: 1500, make: () => river(course, o, a, b), tick(t) { molten().map.offset.set(0, -t * .03); } }); } return out;
}

/* ---------- what you can smash ---------- */
export function drawPane(course, o) {
  return prop(o, o.s, o.x, 480, () => {
    const g = new THREE.Group(), whole = new THREE.Group(); g.position.set(o.x, o.y, o.s); g.add(whole); const { w, h, colour: c } = o, box = (w, h, d, m, x, y, z = 0) => mesh(new THREE.BoxGeometry(w, h, d).translate(x, y, z), m, whole); let bit;
    if (o.kind === 'wafer') { bit = paint('#dba45f'); for (let i = 0; i < 3; i++) box(w, h, .28, i === 1 ? paint('#ff9cc4') : bit, 0, h / 2, (i - 1) * .3); for (let i = 1; i < 6; i++) box(.12, h, 1.02, paint('#b97f3f'), -w / 2 + w * i / 6, h / 2); for (let i = 1; i < 4; i++) box(w, .12, 1.02, paint('#b97f3f'), 0, h * i / 4); }
    else if (o.kind === 'paper') { bit = paint(c); box(w, h, .1, bit, 0, h / 2); for (let i = 0; i < w / 2; i++) for (let j = 0; j < 4; j++) mesh(new THREE.CircleGeometry(.32, 10).rotateY(pi).translate(-w / 2 + 1 + i * 2, 1 + j * 2.2 + i % 2 * 1.1, -.07), paint('#fff4e0'), whole, false); for (const [a, b, x, y] of [[1.2, h, 0, h / 2], [w, 1.2, 0, h * .5]]) box(a, b, .16, paint('#ffc21a'), x, y); for (const k of [-1, 1]) mesh(new THREE.TorusGeometry(1.1, .32, 8, 18).scale(1.2, .8, 1).rotateZ(k * .5).translate(k * 1.2, h * .5 + .4, -.3), paint('#ffc21a'), whole); }
    else if (o.kind === 'sale') { bit = paint(c, { side: THREE.DoubleSide }); box(w, h, .1, bit, 0, h / 2); for (let i = 0; i < w / 2; i++) mesh(new THREE.BoxGeometry(1, .9, .14).translate(-w / 2 + 1 + i * 2, i % 2 ? .45 : h - .45, 0), paint('#ffffff'), whole, false); const b = words('SALE', '#ff3b4e', w * .7, h * .62); b.position.set(0, h * .5, -.12); whole.add(b); }
    else if (o.kind === 'wall') { bit = paint('#d9c662', { emissive: '#8a7a30', emissiveIntensity: .4 }); box(w, h, .3, bit, 0, h / 2); for (let i = 0; i < w / 1.2; i++) if (i % 2) mesh(new THREE.BoxGeometry(.6, h, .34).translate(-w / 2 + .6 + i * 1.2, h / 2, 0), paint('#cbb650', { emissive: '#7d6d28', emissiveIntensity: .4 }), whole, false); box(w, .8, .5, paint('#8d7a34'), 0, .4); box(3, 5.4, .5, paint('#8a5f3a'), 0, 2.7); box(.3, .3, .8, paint('#ffc21a'), 1, 2.6); const b = words('STAFF ONLY', '#ff3d5a', 5, 1.1); b.position.set(0, 6.2, -.3); whole.add(b); }
    else if (o.kind === 'closed') { bit = paint('#ffb21a'); for (const y of [.75, 1.75, 2.75]) { box(w, .62, .1, bit, 0, y); for (let i = 0; i < w / 1.6; i++) if (i % 2) mesh(new THREE.BoxGeometry(.8, .6, .12).translate(-w / 2 + .8 + i * 1.6, y, 0), paint('#1a1d29'), whole, false); } for (let x = -w / 2; x <= w / 2; x += w / 4) box(.16, h, .16, paint('#6d4a33'), x, h / 2 - .2, .1); const b = words('TRAIL CLOSED', '#ff3d5a', Math.min(w, 6), 1.05); b.position.set(0, h + .35, -.1); whole.add(b); }
    else if (o.kind === 'target') { bit = glow(c, .55); box(w, h, .35, bit, 0, h / 2); for (const [r, m] of [[.4, glow('#ffffff', .8)], [.27, bit], [.13, glow('#ffffff', .8)]]) mesh(new THREE.CylinderGeometry(h * r, h * r, .4 + (.45 - r) * .3, 28).rotateX(pi / 2).translate(0, h / 2, -.03), m, whole, false); }
    else { bit = o.kind === 'solar' ? paint('#1c3fae', { shininess: 160, specular: '#cfe0ff', emissive: '#16308a', emissiveIntensity: .6 }) : paint(c, { transparent: true, opacity: .42, shininess: 200, specular: '#ffffff', emissive: c, emissiveIntensity: .35, side: THREE.DoubleSide }); box(w, h, .12, bit, 0, h / 2); if (o.kind === 'solar') { for (let i = 0; i <= 6; i++) box(.12, h, .2, paint('#dfe5ee'), -w / 2 + w * i / 6, h / 2); for (let i = 0; i <= 5; i++) box(w, .12, .2, paint('#dfe5ee'), 0, h * i / 5); } }
    for (const [a, b, x, y] of [[w + .5, .35, 0, h], [w + .5, .35, 0, 0], [.35, h, -w / 2, h / 2], [.35, h, w / 2, h / 2]]) if (h > 8) box(a, b, .4, glow(c, 1), x, y);
    const n = 40, shards = many(new THREE.TetrahedronGeometry(1), bit, n, g, () => {}), d = new THREE.Object3D(); shards.visible = false; shards.frustumCulled = false;
    g.bang = u => { whole.visible = u > 6.5; shards.visible = u < 2.2; if (u < 2.2) { for (let i = 0; i < n; i++) { const a = roll(i, 1, 74) - .5, b = roll(i, 2, 74), e = roll(i, 3, 74); d.position.set(a * w * (1 + 1.2 * u), b * h + (3 * e) * u - 4.2 * u * u, (6 + 13 * e) * u); d.rotation.set(u * 9 * a, u * 7 * e, u * 8 * b); d.scale.setScalar(Math.max(.01, (w * .05 + .16) * (.6 + e) * (1 - u / 2.2))); d.updateMatrix(); shards.setMatrixAt(i, d.matrix); } shards.instanceMatrix.needsUpdate = true; } }; return g;
  });
}

/* ---------- how the long rails are dressed ---------- */
export function dress(f, along, top, floor, parent) {
  const line = (every, d0 = 0) => { const n = Math.floor((f.off - f.on - d0 * 2) / every); return Array.from({ length: n }, (_, i) => f.on + d0 + (i + .5) * every); }, face = (o, d, y) => { const a = along(d, 0, top(d) + y); o.position.copy(a); o.lookAt(along(d + .5, 0, top(d + .5) + y)); };
  if (f.cane || f.ember) { const spots = line(f.ember ? 5 : 1.5); many(new THREE.CylinderGeometry(f.w / 2 * 1.06, f.w / 2 * 1.06, f.ember ? 1.6 : .62, 16, 1, true).rotateX(pi / 2).rotateY(f.ember ? 0 : .5), f.ember ? glow('#ffd23a', 1.2) : paint(f.cane, { shininess: 90, specular: '#fff' }), spots.length, parent, (o, i) => face(o, spots[i], -f.w / 2)); }
  if (f.cane) { const d = f.off, y = top(d), r = 3.4; mesh(horn(Array.from({ length: 9 }, (_, i) => { const a = i / 8 * pi * 1.15, p = along(d, 0, y); return V(p.x + 3 + r - Math.cos(a) * r, y + 3 + Math.sin(a) * r, p.z); }).concat([]), () => f.w * .5, 10, 24), paint('#fffaf5'), parent); const p = along(d, 0, y); mesh(new THREE.CylinderGeometry(f.w * .5, f.w * .5, y + 3 - floor(d, 3) + 1, 12).translate(p.x + 3, (y + 3 + floor(d, 3) - 1) / 2, p.z), paint(f.cane), parent); }
  // The wires of a pinball ramp: hoops you ride through, joined by two thin wires.
  if (f.wire) { const spots = line(9), hoop = paint('#dfe6f2', { shininess: 180, specular: '#ffffff', emissive: f.colour, emissiveIntensity: .35 }); many(new THREE.TorusGeometry(2.5, .1, 8, 32), hoop, spots.length, parent, (o, i) => face(o, spots[i], 1)); for (const [x, y] of [[-2.38, .3], [2.38, .3], [-1.7, 2.75], [1.7, 2.75]]) { const p = Array.from({ length: 40 }, (_, i) => { const d = mix(f.on, f.off, i / 39); return along(d, x, top(d) + y); }); mesh(horn(p, () => .06, 5, 90), hoop, parent, false); } }
  if (f.choc) { const spots = line(2.2); many(new THREE.BoxGeometry(f.w * .94, .26, 1.9), paint('#6b3a26', { shininess: 70, specular: '#a98' }), spots.length, parent, (o, i) => face(o, spots[i], -.17)); }
  if (f.hull) { // a rocket lying on its side: you ride along its back
    const r = 3.1, p = Array.from({ length: 36 }, (_, i) => { const d = mix(f.on - 3, f.off + 3, i / 35), e = clamp(d, f.on, f.off); return along(d, 0, top(e) - r - .05); }), end = p.at(-1), nose = new THREE.Group(), tail = new THREE.Group(), white = paint('#eef1f7', { shininess: 80, specular: '#cfd8e8' });
    mesh(horn(p, () => r, 24, 70), white, parent); parent.add(nose, tail); nose.position.copy(end); nose.lookAt(end.clone().multiplyScalar(2).sub(p.at(-3))); mesh(new THREE.ConeGeometry(r, 9, 24).rotateX(pi / 2).translate(0, 0, 4.5), paint('#ff4b2e'), nose);
    tail.position.copy(p[0]); tail.lookAt(p[2]); mesh(new THREE.CylinderGeometry(r * .7, r * 1.15, 5, 24, 1, true).rotateX(pi / 2).translate(0, 0, -2.4), paint('#59616e', { side: THREE.DoubleSide }), tail); for (const a of [-.25, pi + .25, -1.2, pi + 1.2]) mesh(new THREE.BoxGeometry(5.5, .4, 7).translate(r + 2, 0, 3).rotateZ(a), paint('#ff4b2e'), tail);
    const spots = line(26, 8); many(new THREE.TorusGeometry(r + .02, .14, 8, 32), paint('#2c3340'), spots.length, parent, (o, i) => face(o, spots[i], -r - .05)); many(new THREE.SphereGeometry(.7, 12, 10), glow('#5ee0ff', .8), spots.length * 2, parent, (o, i) => { const d = spots[i >> 1] + 8, k = i % 2 ? 1 : -1; o.position.copy(along(d, k * r * .82, top(d) - r * .5)); });
  }
}

/* ---------- scenery ---------- */
const stone = once(() => new THREE.MeshPhongMaterial({ vertexColors: true, flatShading: true, shininess: 10, specular: '#2a2a35' })), sweet = once(() => new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: '#ffffff' })), CREAM = ['#ffd9e8', '#c9f2dd', '#fff0c4', '#b98a63', '#e5d6ff'], POP = ['#ff3d7f', '#22b8d8', '#8a5cff', '#36b85a', '#ff8a1f'];
function drawBasalt(course, o) {
  const list = []; for (let i = 0; i < 17; i++) { const a = i * 2.4, d = o.r * .24 * Math.sqrt(i), h = o.tall * (1 - .7 * d / o.r) * (.7 + .5 * roll(o.seed, i, 75)), w = o.r * .27; list.push(tint(new THREE.CylinderGeometry(w, w, h + 8, 6).translate(Math.cos(a) * d, h / 2 - 4, Math.sin(a) * d), '#17131a', i % 5 ? '#3c343c' : '#5a2a20')); }
  const g = at(course, o.s, o.x); mesh(merge(list), stone(), g); return g;
}
function drawFang(course, o) {
  const g = at(course, o.s, o.x), list = [], y = course.ground(o.s, o.x); for (const k of [-1, 1]) for (let i = 0; i < 3; i++) { const z = (i - 1) * 7, x = k * (o.wide + (i === 1 ? 0 : 5)), t = o.tall * (i === 1 ? 1 : .62), f = course.ground(o.s + z, o.x + x) - y; list.push(tint(horn([V(x, f - 4, z), V(x + k * 5, f + t * .35, z), V(x + k * 1, f + t * .75, z), V(x - k * 11, f + t, z - 3)], u => 3.6 * (1 - u) ** .8 + .12, 7, 14), '#120e14', '#4a2620')); } mesh(merge(list), stone(), g); return g;
}
function drawCrater(course, o) { const g = at(course, o.s - 40, 0, 10); const low = plume(g, '#ff8a4a', 60, 90, 14, .12, .05), high = plume(g, '#3a2830', 420, 120, 26, .3, .035); g.tick = t => { low(t); high(t); }; return g; }
function drawBall(course, o) { const g = at(course, o.s, o.x), b = new THREE.SphereGeometry(o.r * .85, 36, 26), p = b.attributes.position, c = new Float32Array(p.count * 3), k = new THREE.Color(); for (let i = 0; i < p.count; i++) { const u = p.getY(i) / o.r / .85; k.set(u < -.05 ? '#1a1438' : u < .08 ? '#ff7ad9' : u < .55 ? '#8fa0d8' : '#eef3ff'); k.toArray(c, i * 3); } b.setAttribute('color', new THREE.BufferAttribute(c, 3)); mesh(b.translate(0, o.r * .7, 0), new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 260, specular: '#ffffff' }), g); return g; }
function drawPost(course, o) { const g = at(course, o.s, o.x), c = ['#ff2bd6', '#19e3ff', '#ffe14d', '#4dff88'][o.hue * 4 | 0], r = o.r * .7; mesh(new THREE.CylinderGeometry(r * .8, r, o.tall + 8, 20).translate(0, o.tall / 2 - 4, 0), paint('#262044'), g); for (let i = 1; i < 4; i++) mesh(new THREE.TorusGeometry(r * 1.02, r * .13, 10, 32).rotateX(pi / 2).translate(0, o.tall * i / 4, 0), glow(c, .9), g, false); mesh(new THREE.SphereGeometry(r * .82, 20, 10, 0, 7, 0, pi / 2).translate(0, o.tall, 0), glow(c, .6), g, false); return g; }
function drawScore(course, o) {
  const g = at(course, o.s, o.x), W = 76, b = words('EXTRA BALL', '#ff2bd6', W, 17); b.position.set(0, 25, -.8); g.add(b); mesh(new THREE.BoxGeometry(W + 5, 36, 1.2).translate(0, 26, 0), paint('#1a1330'), g); for (const k of [-1, 1]) mesh(new THREE.BoxGeometry(2, 30, 2).translate(k * 30, 2, .5), paint('#262044'), g);
  for (const [w, h, x, y] of [[W + 5, 1, 0, 44], [W + 5, 1, 0, 8], [1, 36, -W / 2 - 2.5, 26], [1, 36, W / 2 + 2.5, 26]]) mesh(new THREE.BoxGeometry(w, h, 1.6).translate(x, y, -.3), glow('#19e3ff', 1), g, false); many(new THREE.SphereGeometry(.7, 10, 8), glow('#ffe14d', 1), 34, g, (m, i) => { m.position.set((i % 17 - 8) * 4.5, i < 17 ? 40 : 11.5, -1); }); return g;
}
function drawLander(course, o) { const g = at(course, o.s, o.x), gold = paint('#c99a3a', { flatShading: true, shininess: 90, specular: '#ffe9b0' }), grey = paint('#c8ced8', { flatShading: true }); mesh(new THREE.CylinderGeometry(2.6, 2.6, 2, 8).translate(0, 3, 0), gold, g); mesh(new THREE.DodecahedronGeometry(2.1).translate(0, 5.3, 0), grey, g); for (let i = 0; i < 4; i++) { const a = pi / 4 + i * pi / 2, x = Math.cos(a), z = Math.sin(a); mesh(horn([V(x * 2.3, 3.4, z * 2.3), V(x * 4.4, .3, z * 4.4), V(x * 4.8, -1, z * 4.8)], () => .16, 6, 4), grey, g); mesh(new THREE.CylinderGeometry(.8, .8, .2, 12).translate(x * 4.6, .1, z * 4.6), gold, g); } mesh(new THREE.ConeGeometry(1.2, 1.3, 14, 1, true).translate(0, 1.7, 0), paint('#444a55', { side: THREE.DoubleSide }), g); mesh(new THREE.SphereGeometry(1.2, 14, 8, 0, 7, 0, 1).rotateX(1).translate(1.2, 7.7, 0), paint('#eef1f7', { side: THREE.DoubleSide }), g); return g; }
function drawDomes(course, o) { const g = at(course, o.s, o.x), glass = paint('#8fd6ff', { transparent: true, opacity: .34, shininess: 200, specular: '#ffffff', side: THREE.DoubleSide }); for (const [z, x, r] of [[0, 0, 15], [4, 24, 9]]) { mesh(new THREE.CylinderGeometry(r, r + .6, 9, 32).translate(x, -2.6, z), paint('#d5dbe6'), g); mesh(new THREE.TorusGeometry(r, .35, 8, 40).rotateX(pi / 2).translate(x, 2, z), glow('#5ee0ff', .9), g, false); const m = mesh(new THREE.SphereGeometry(r, 28, 12, 0, 7, 0, pi / 2).translate(x, 1.9, z), glass, g, false); m.renderOrder = 4; for (let i = 0; i < 5; i++) { const a = i * 1.26, h = r * (.25 + .3 * roll(o.seed, i, 76)); mesh(new THREE.BoxGeometry(r * .3, h, r * .3).translate(x + Math.cos(a) * r * .5, 1.9 + h / 2, z + Math.sin(a) * r * .5), i % 2 ? glow('#ffd68a', .6) : paint('#46a05c'), g); } } return g; }
function drawBoulder(course, o) { const b = new THREE.IcosahedronGeometry(1, 2), p = b.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + .22 * Math.sin(x * 3.1 + o.seed) * Math.cos(z * 2.7 + o.seed) + .12 * Math.sin(y * 6 + o.seed * 2); p.setXYZ(i, x * k * o.r, y * k * o.tall * .8, z * k * o.r); } const g = at(course, o.s, o.x); mesh(tint(b, '#4a4a50', '#9a9aa2'), stone(), g); return g; }
// Home, hanging over the valley, and more stars than you ever see from there.
function drawPlanet() {
  const g = new THREE.Group(), p = []; for (let i = 0; i < 1500; i++) { const a = roll(i, 1, 77) * 2 * pi, h = .13 + roll(i, 2, 77) ** 1.3 * 1.3, /* above the far peaks */ r = 1750; p.push(Math.cos(a) * Math.cos(h) * r, Math.sin(h) * r, Math.sin(a) * Math.cos(h) * r); }
  const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const dots = new THREE.Points(s, new THREE.PointsMaterial({ color: '#dfe8ff', size: 2, sizeAttenuation: false, fog: false, transparent: true, depthWrite: false })); dots.renderOrder = -1; dots.frustumCulled = false; g.add(dots);
  const map = canvas(1024, 512, (c, w, h) => { const sea = c.createLinearGradient(0, 0, 0, h); sea.addColorStop(0, '#e8f4ff'); sea.addColorStop(.14, '#2f77c9'); sea.addColorStop(.5, '#1553a6'); sea.addColorStop(.86, '#2f77c9'); sea.addColorStop(1, '#eef7ff'); c.fillStyle = sea; c.fillRect(0, 0, w, h); for (let i = 0; i < 240; i++) { const land = i < 110, k = Math.floor(i / 11), x = land ? roll(k, 1, 78) * w + (roll(i, 3, 78) - .5) * 150 : roll(i, 1, 78) * w, y = land ? h * (.2 + .6 * roll(k, 2, 78)) + (roll(i, 4, 78) - .5) * 110 : h * roll(i, 2, 78); c.fillStyle = land ? ['#4f8f4a', '#7d9a52', '#b99d63'][i % 3] : 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(x, y, land ? 18 + 34 * roll(i, 5, 78) : 20 + 80 * roll(i, 5, 78), land ? 12 + 22 * roll(i, 6, 78) : 3 + 7 * roll(i, 6, 78), land ? roll(i, 7, 78) * 3 : .2, 0, 7); c.fill(); } });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(215, 48, 32), new THREE.MeshLambertMaterial({ map, fog: false, emissive: '#0c1a33' })); ball.position.set(-430, 330, 1450); g.add(ball); g.ball = ball; return g;
}
const swirl = i => swirl[i] ||= new THREE.MeshPhongMaterial({ shininess: 120, specular: '#ffffff', map: canvas(256, 256, (c, w) => { c.fillStyle = '#fffaf5'; c.fillRect(0, 0, w, w); c.fillStyle = POP[i]; for (let k = 0; k < 6; k++) { c.beginPath(); c.moveTo(w / 2, w / 2); for (let u = 0; u <= 1; u += .05) c.lineTo(w / 2 + Math.cos(k * pi / 3 + u * 2.2) * u * w * .55, w / 2 + Math.sin(k * pi / 3 + u * 2.2) * u * w * .55); for (let u = 1; u >= 0; u -= .05) c.lineTo(w / 2 + Math.cos(k * pi / 3 + .52 + u * 2.2) * u * w * .55, w / 2 + Math.sin(k * pi / 3 + .52 + u * 2.2) * u * w * .55); c.fill(); } }) });
function drawLolly(course, o) { const g = at(course, o.s, o.x), r = o.tall * .32; mesh(new THREE.CylinderGeometry(.32, .32, o.tall + 2, 10).translate(0, o.tall / 2 - 1, 0), paint('#fffaf5'), g); const d = mesh(new THREE.CylinderGeometry(r, r, .9, 36).rotateX(pi / 2).translate(0, o.tall + r * .7, 0), swirl(o.hue * 5 | 0), g); d.rotation.y = (roll(o.seed, 1, 79) - .5) * .9; mesh(new THREE.TorusGeometry(r, .47, 10, 36).translate(0, o.tall + r * .7, 0), paint(POP[o.hue * 5 | 0], { shininess: 120, specular: '#fff' }), g).rotation.y = d.rotation.y; return g; }
function drawDonut(course, o) {
  const g = at(course, o.s, o.x, o.r * .75), c = ['#ff6fae', '#6b3a26', '#8fe0c4', '#ffd35c'][o.seed % 4], t = 5.5; mesh(new THREE.TorusGeometry(o.r, t, 22, 64), paint('#d99a55', { shininess: 20 }), g); const ice = new THREE.TorusGeometry(o.r, t * 1.05, 20, 90), p = ice.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), a = Math.atan2(p.getY(i), p.getX(i)); p.setZ(i, Math.min(z, .2 + .9 * Math.sin(a * 11) + .5 * Math.sin(a * 23)) - .12); } ice.computeVertexNormals(); mesh(ice, paint(c, { shininess: 110, specular: '#fff' }), g);
  many(new THREE.CapsuleGeometry(.2, 1.1, 3, 8), paint('#ffffff', { shininess: 80 }), 230, g, (m, i) => { const a = i * 2.4, b = pi + .35 + (pi - .7) * roll(i, 1, 80), w = o.r + Math.cos(b) * t * 1.07; m.position.set(Math.cos(a) * w, Math.sin(a) * w, Math.sin(b) * t * 1.07); m.rotation.set(roll(i, 2, 80) * .4, 0, roll(i, 3, 80) * 6); return POP[i % 5]; }); return g;
}
function drawCone(course, o) { const g = at(course, o.s, o.x), h = o.tall * 1.25, list = [tint(new THREE.SphereGeometry(o.r, 26, 14).scale(1.12, .5, 1.12), CREAM[o.hue * 5 | 0]), tint(new THREE.ConeGeometry(o.r * .74, h, 24, 8).translate(0, h / 2 + o.r * .2, 0), '#c98b45', '#eabf7d')]; for (let i = 0; i < 9; i++) { const a = i * .7, q = o.r * 1.02; list.push(tint(new THREE.SphereGeometry(o.r * (.22 + .12 * roll(o.seed, i, 81)), 12, 8).scale(1, .5, 1).translate(Math.cos(a) * q, 0, Math.sin(a) * q), CREAM[o.hue * 5 | 0])); } for (let i = 1; i < 8; i++) list.push(tint(new THREE.TorusGeometry(o.r * .75 * (1 - i / 8), .14, 6, 26).rotateX(pi / 2 + .12 * (i % 2 ? 1 : -1)).translate(0, o.r * .2 + h * i / 8, 0), '#9c6428')); mesh(merge(list), sweet(), g); g.rotation.z = (roll(o.seed, 2, 81) - .5) * .5; return g; }
function drawScoop(course, o) { const g = at(course, o.s, o.x), list = []; let y = 0, r = o.r; for (let i = 0; i < 3; i++) { const c = CREAM[((o.hue * 5 | 0) + i) % 5], b = new THREE.SphereGeometry(r, 28, 18), p = b.attributes.position; for (let q = 0; q < p.count; q++) { const k = 1 + .035 * Math.sin(p.getX(q) * 2.1 + i) * Math.sin(p.getY(q) * 2.6) * Math.sin(p.getZ(q) * 2.2); p.setXYZ(q, p.getX(q) * k, p.getY(q) * k * .9, p.getZ(q) * k); } list.push(tint(b.translate(0, y + r * .5, 0), c)); y += r * 1.02; r *= .74; } list.push(tint(new THREE.SphereGeometry(o.r * .19, 16, 12).translate(0, y + r * .75, 0), '#d8142f'), tint(new THREE.CylinderGeometry(.09, .09, o.r * .4, 6).rotateZ(.3).translate(0, y + r + o.r * .1, 0), '#3f7a2f'), tint(new THREE.CylinderGeometry(o.r * .1, o.r * .1, o.r * 1.6, 12).rotateZ(-.55).translate(o.r * .5, y + o.r * .1, 0), '#c98b45')); mesh(merge(list), sweet(), g); return g; }
export const ODD = { basalt: [drawBasalt, 1500], fang: [drawFang, 1100], crater: [drawCrater, 2600], ball: [drawBall, 1200], post: [drawPost, 1200], score: [drawScore, 1500], chevrons: [(c, o) => arrows(c, o.s, o.x, 13, 6, 8, o.colour), 380], lander: [drawLander, 700], domes: [drawDomes, 1100], boulder: [drawBoulder, 1300], planet: [drawPlanet, 1e9], lolly: [drawLolly, 560], donut: [drawDonut, 1300], cone: [drawCone, 1400], scoop: [drawScoop, 1400] };
