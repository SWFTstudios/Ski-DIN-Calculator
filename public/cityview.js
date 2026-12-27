/* What Foundry Hill looks like: houses, stairs, walls, street lamps, parked cars and people. The numbers are in city.js. Everything is made up.
   Same-looking things are joined into one shape, so the whole district is about thirty things to draw. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import { HALF, WAY, RISE, TREAD, PLAN } from './city.js';
import { weld } from './hall.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), FRONT = HALF + 2.6; // the pavement is 2.6 m wide on each side
const block = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), rod = (r, h, x, y, z) => new THREE.CylinderGeometry(r, r, h, 8).translate(x, y, z);
const pill = (r, l, x, y, z, a = 0) => new THREE.CapsuleGeometry(r, l, 1, 6).rotateX(a).translate(x, y, z), ball = (r, x, y, z) => new THREE.SphereGeometry(r, 7, 5).translate(x, y, z);
const canvas = (w, h, draw, wrap) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

/* Four kinds of front. One picture is four windows wide and four floors high, 12.8 by 13.6 metres, and is laid out over a house as often as it fits.
   `light` is the same picture with only the lit windows in it. */
export const WIDE = 12.8, TALL = 13.6, KINDS = {
  brick: { wall: '#8a4b38', trim: '#c9b8a0', pane: [.24, .2, .5, .62], glass: '#28323e', lit: .4, arch: false },
  stone: { wall: '#a39b8d', trim: '#c8c1b3', pane: [.27, .16, .46, .68], glass: '#2b3643', lit: .3, arch: true },
  plain: { wall: '#7b838b', trim: '#686f77', pane: [.06, .3, .88, .42], glass: '#263444', lit: .5, arch: false },
  glass: { wall: '#3b4b5c', trim: '#566779', pane: [.03, .05, .94, .86], glass: '#4a6680', lit: .28, arch: false }
};
export function fronts(kind, R) {
  const k = KINDS[kind], on = Array.from({ length: 16 }, () => R() < k.lit), warm = Array.from({ length: 16 }, () => ['#ffcf87', '#ffdfae', '#ffc06a', '#dfe9ff'][R() * 4 | 0]), S = 512, C = S / 4;
  const draw = only => canvas(S, S, x => {
    x.fillStyle = only ? '#000' : k.wall; x.fillRect(0, 0, S, S);
    if (!only && kind === 'brick') for (let r = 0; r < 85; r++) for (let i = 0; i < 22; i++) { x.fillStyle = `rgba(${R() < .5 ? '40,12,6' : '235,170,140'},${.05 + .12 * R()})`; x.fillRect(i * 24 + r % 2 * 12 - 12, r * 6, 23, 5); }
    if (!only && kind !== 'brick') for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(${R() < .5 ? '0,0,0' : '255,255,255'},.035)`; x.fillRect(R() * S, R() * S, 10 + 60 * R(), 3 + 20 * R()); }
    if (!only && kind === 'stone') { x.strokeStyle = 'rgba(40,36,30,.28)'; x.lineWidth = 1.5; for (let r = 0; r < 16; r++) { x.beginPath(); x.moveTo(0, r * 32); x.lineTo(S, r * 32); x.stroke(); for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(i * 64 + r % 2 * 32, r * 32); x.lineTo(i * 64 + r % 2 * 32, r * 32 + 32); x.stroke(); } } }
    for (let i = 0; i < 16; i++) {
      const [a, b, w, h] = k.pane, X = (i % 4 + a) * C, Y = ((i / 4 | 0) + b) * C, W = w * C, H = h * C;
      if (!only) { x.fillStyle = k.trim; x.fillRect(X - 5, Y - 6, W + 10, H + 11); x.fillStyle = '#eef4fb'; x.fillRect(X - 7, Y + H + 1, W + 14, 5); }
      else if (!on[i]) continue;
      const g = x.createLinearGradient(0, Y, 0, Y + H); if (on[i]) { g.addColorStop(0, warm[i]); g.addColorStop(1, '#b06a30'); } else { g.addColorStop(0, k.glass); g.addColorStop(1, '#5a6f86'); }
      x.fillStyle = g; x.fillRect(X, Y, W, H);
      if (on[i]) { x.fillStyle = 'rgba(70,40,20,.45)'; x.fillRect(X, Y, W * (.1 + .2 * R()), H); }
      x.fillStyle = only ? '#000' : k.trim; const n = kind === 'plain' || kind === 'glass' ? 3 : 2; for (let j = 1; j < n; j++) x.fillRect(X + W * j / n - 1.5, Y, 3, H); if (kind === 'brick' || kind === 'stone') x.fillRect(X, Y + H * .48, W, 3);
    }
  }, true);
  return { map: draw(false), light: draw(true) };
}
// Shop windows along the pavement, with names nobody has used.
const SHOPS = [['CORNER BREAD', '#b3422b'], ['NOODLES 24', '#1e5a4a'], ['FOUNDRY RECORDS', '#28304f'], ['LAUNDRY', '#2f6f9e'], ['KEYS & SHOES', '#7a4a2a'], ['HOT SOUP', '#c0702a'], ['TOOL LENDING', '#3f4a3a'], ['LATE COFFEE', '#4b2f3f']];
const shops = () => canvas(2048, 512, (x, w, h) => SHOPS.forEach(([name, back], i) => {
  const X = i % 4 * 512, Y = (i >> 2) * 256; x.fillStyle = '#23272d'; x.fillRect(X, Y, 512, 256); const g = x.createLinearGradient(0, Y + 70, 0, Y + 240); g.addColorStop(0, '#ffe6b4'); g.addColorStop(1, '#c98a48'); x.fillStyle = g; x.fillRect(X + 18, Y + 76, 330, 150); x.fillRect(X + 384, Y + 76, 96, 170);
  x.fillStyle = 'rgba(60,34,20,.6)'; for (let n = 0; n < 9; n++) x.fillRect(X + 26 + n * 36, Y + 226 - 20 - (n * 29 + i * 17) % 60, 24, 20 + (n * 29 + i * 17) % 60);
  x.fillStyle = '#23272d'; x.fillRect(X + 180, Y + 76, 7, 150); x.fillStyle = back; x.fillRect(X, Y, 512, 60); x.fillStyle = '#fff6e4'; x.font = '700 40px Saira, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(name, X + 256, Y + 33);
}));

/* `plan` is what stands where: PLAN for Foundry Hill. A street somebody built themselves has only its houses, shops and lamps, and is `packed`: no parked cars,
   because the crowd stands there. */
export function makeCity({ course, all, M, R, board, dark, plan = PLAN }) {
  const own = new THREE.Group(), at = s => course.base(s), END = plan.finish + 84, low = (a, b) => Math.min(at(a), at(b)), pics = []; all.add(own);
  const add = (g, m, cast = true) => { const x = new THREE.Mesh(g, m); x.castShadow = cast; x.receiveShadow = true; own.add(x); return x; };
  const many = (g, m, list, put, cast = true) => { if (!list.length) return null; const x = new THREE.InstancedMesh(g, m, list.length), o = new THREE.Object3D(); list.forEach((l, i) => { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); put(o, l, i, x); o.updateMatrix(); x.setMatrixAt(i, o.matrix); }); x.computeBoundingSphere(); x.castShadow = cast; x.receiveShadow = true; own.add(x); return x; };
  const strip = (pts, m, cast) => { const p = [], q = []; pts.forEach(([a, b], i) => { p.push(...a, ...b); if (i) { const k = i * 2; q.push(k - 2, k, k - 1, k - 1, k, k + 1); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(q); g.computeVertexNormals(); return add(g, m, cast); };
  const concrete = M('#8f9194', { side: THREE.DoubleSide, shininess: 6 }), grit = M('#a9aaab', { side: THREE.DoubleSide, shininess: 6 }), white = M('#eef3fb', { shininess: 8 }), iron = M('#252b33'), GLOW = dark ? 1.15 : .75;

  /* houses: every block from one crossing to the next, on both sides, and a taller row behind them */
  const cuts = [-46, ...plan.crossings.flatMap(c => [c - 7, c + 7]), END], houses = [], skins = Object.fromEntries(Object.keys(KINDS).map(k => [k, { p: [], n: [], u: [], q: [] }])), tops = [], front = { p: [], n: [], u: [], q: [] };
  const face = (k, a, b, y0, y1, side, u0, v0, u1, v1) => { // one flat wall from a to b, each [x, z]
    const i = k.p.length / 3, nx = -(b[1] - a[1]), nz = b[0] - a[0], l = Math.hypot(nx, nz) || 1; k.p.push(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y1, a[1]); for (let j = 0; j < 4; j++) k.n.push(side * nx / l, 0, side * nz / l); k.u.push(u0, v0, u1, v0, u1, v1, u0, v1);
    k.q.push(...(side > 0 ? [i, i + 1, i + 2, i, i + 2, i + 3] : [i, i + 2, i + 1, i, i + 3, i + 2]));
  };
  const house = (a, b, side, near, deep, high, kind) => {
    const k = skins[kind], y0 = low(a, b) - 2, y1 = Math.max(at(a), at(b)) + high, x0 = side * near, x1 = side * (near + deep), base = Math.max(at(a), at(b)) + 4, v = y => (y - base) / TALL, u = m => Math.max(1, Math.round(m / WIDE * 4)) / 4, off = (R() * 4 | 0) / 4;
    face(k, [x0, a], [x0, b], y0, y1, side, off, v(y0), off + u(b - a), v(y1));
    face(k, [x0, a], [x1, a], y0, y1, -side, 0, v(y0), u(deep), v(y1)); face(k, [x0, b], [x1, b], y0, y1, side, 0, v(y0), u(deep), v(y1));
    tops.push([(x0 + x1) / 2, y1, (a + b) / 2, deep, b - a]); houses.push({ a, b, side, y1 });
  };
  const names = Object.keys(KINDS), pick = tall => tall ? names[1 + (R() * 3 | 0)] : names[[0, 0, 1, 2][R() * 4 | 0]]; let shop = 0;
  for (let i = 0; i < cuts.length; i += 2) for (const side of [-1, 1]) {
    const from = cuts[i], to = cuts[i + 1], n = Math.max(1, Math.round((to - from) / 17)); let a = from;
    for (let j = 0; j < n; j++) { const b = j === n - 1 ? to : from + (to - from) * (j + 1) / n + (R() - .5) * 5, high = 11 + 14 * R(); house(a, b, side, FRONT, 15, high, pick(false));
      // A shop on the ground floor wherever the street in front of it is level enough for a door.
      if (Math.abs(at(a + 2) - at(b - 2)) < 1.4 && b - a > 11) { const m = (a + b) / 2, w = 9, y = Math.max(at(m - 4.5), at(m + 4.5)) - .15, k = shop++ % 8, u = k % 4 / 4, v = 1 - (k >> 2) / 2 - .5; face(front, side > 0 ? [side * (FRONT - .12), m + w / 2] : [side * (FRONT - .12), m - w / 2], side > 0 ? [side * (FRONT - .12), m - w / 2] : [side * (FRONT - .12), m + w / 2], y - .5, y + 4, -1, u + .25, v, u, v + .5); }
      a = b; }
    for (let s = from - 6; s < to; s += 24 + 14 * R()) if (R() < .8) house(s, s + 18 + 8 * R(), side, 46 + 8 * R(), 20, 24 + 34 * R(), pick(true));
  }
  // What closes the street off at the top and beyond the square at the bottom.
  for (const [s, way, high] of [[-46, 1, 15], [END + 26, -1, 20]]) for (let x = -44; x < 44; x += 22) { const k = skins[pick(false)], y = at(s), h = high + 9 * R(); face(k, [x, s], [x + 22, s], y - 4, y + h, way, 0, -8 / TALL, 1.75, (h - 4) / TALL); tops.push([x + 11, y + h, s - way * 7, 22, 14]); }
  const mesh = (k, m, cast) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(k.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(k.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(k.u, 2)); g.setIndex(k.q); return add(g, m, cast); };
  for (const k of names) if (skins[k].p.length) { const { map, light } = fronts(k, R); pics.push(map, light); mesh(skins[k], new THREE.MeshPhongMaterial({ map, emissive: '#ffffff', emissiveMap: light, emissiveIntensity: GLOW, shininess: k === 'glass' ? 90 : 6, specular: k === 'glass' ? '#8fa3b8' : '#15181c', side: THREE.DoubleSide }), true); }
  { const map = shops(); pics.push(map); mesh(front, new THREE.MeshPhongMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: GLOW * .6, side: THREE.DoubleSide }), false); }
  many(new THREE.BoxGeometry(1, .5, 1), white, tops, (o, [x, y, z, w, d]) => { o.position.set(x, y + .1, z); o.scale.set(w + .5, 1, d + .3); });

  /* stairs: a step for every step, the riser in concrete and the tread with a little snow left on it */
  const riser = [], tread = []; for (const f of plan.stairs) for (const { s, y, n } of f.flights) for (let i = 0; i < n; i++) { const z = s + i * TREAD, top = y - (i + 1) * RISE, w = FRONT - WAY; riser.push([z, top + RISE / 2, w]); tread.push([z + TREAD / 2, top - .03, w]); }
  const mid = (FRONT + WAY) / 2;
  many(new THREE.BoxGeometry(1, RISE, .04), concrete, riser, (o, [z, y, w]) => { o.position.set(mid, y, z); o.scale.x = w; }, false);
  many(new THREE.BoxGeometry(1, .06, TREAD), M('#cfd4da', { shininess: 6 }), tread, (o, [z, y, w]) => { o.position.set(mid, y, z); o.scale.x = w; }, false);

  /* the walls that hold up the way round each drop, with a stone cap */
  const wall = course.city?.wall, caps = [];
  for (const w of plan.ways) { const up = [], cap = []; for (let s = w.s; s < w.s + 60; s += .5) { const h = wall(s); if (h < .04 && s > w.s + 2) break; const y = at(s); up.push([[WAY + .02, y + h, s], [WAY + .02, y - .4, s]]); if (h > .15) cap.push([[WAY - .2, y + h + .06, s], [WAY + .1, y + h + .06, s]]); } if (up.length > 1) strip(up, concrete); if (cap.length > 1) { strip(cap, grit); strip(cap.map(([, b]) => [b, [b[0], b[1] - .16, b[2]]]), grit); } caps.push(cap); }
  /* the loading dock: its face, rubber bumpers and a striped edge */
  for (const b of plan.blocks) { const w = FRONT - b.from, x = (FRONT + b.from) / 2, h = b.y - b.low; add(block(w, h, .3, x, b.low + h / 2 - .03, b.s + .06), concrete);
    const map = canvas(256, 16, (c, W, H) => { c.fillStyle = '#e0aa1c'; c.fillRect(0, 0, W, H); c.fillStyle = '#1d2024'; for (let i = -1; i < 8; i++) { c.beginPath(); c.moveTo(i * 32, H); c.lineTo(i * 32 + 16, H); c.lineTo(i * 32 + 32, 0); c.lineTo(i * 32 + 16, 0); c.fill(); } }, true); map.repeat.x = w / 3; pics.push(map); add(block(w, .16, .03, x, b.y - .1, b.s + .23), new THREE.MeshPhongMaterial({ map }), false);
    add(weld([0, 4, 8, 12, 16].map(i => block(.3, .6, .16, b.from + 2.4 + i, b.y - .6, b.s + .3))), iron); }
  /* the car park: a height bar over its ramp */
  for (const g of plan.spots.filter(o => o.name === 'Garage Ramp')) { const y = at(g.to - 1), z = g.to - 1; add(weld([block(.4, 6.4, .4, -HALF, y + 3.1, z), block(.4, 6.4, .4, HALF, y + 3.1, z), block(HALF * 2 + .4, .9, .5, 0, y + 6, z)]), M('#d8a21b')); const b = board('CAR PARK', 6, .8, '#1c2126', '#ffffff'); b.position.set(0, y + 6, z - .28); b.rotation.y = Math.PI; own.add(b); }

  /* crossings: a wet black road through the snow, its white stripes and traffic lights */
  const road = M('#565b64', { shininess: 70, specular: '#7a8594' }), marks = [], posts = [];
  for (const c of plan.crossings) { for (const o of [-2.6, 2.6]) strip(Array.from({ length: 5 }, (_, i) => { const z = c + o - .55 + i * .275; return [[-120, at(z) + .025, z], [120, at(z) + .025, z]]; }), road, false); for (let x = -10; x <= 10; x += 1.6) marks.push([x, c - 5.2], [x, c + 5.2]); posts.push([HALF + .5, c - 6.4, 1], [-HALF - .5, c + 6.4, -1]); }
  many(new THREE.BoxGeometry(.6, .02, 1.7), M('#c9ced6'), marks, (o, [x, z]) => { o.position.set(x, at(z) + .02, z); o.rotation.x = Math.atan(-course.pitch(z)); }, false);
  many(weld([rod(.07, 4.6, 0, 2.3, 0), block(1.9, .08, .08, -.9, 4.5, 0), block(.3, .85, .24, -1.7, 4.1, 0)]), iron, posts, (o, [x, z, k]) => { o.position.set(x, at(z), z); o.rotation.y = k > 0 ? 0 : Math.PI; });
  many(new THREE.SphereGeometry(.09, 10, 8), new THREE.MeshBasicMaterial({ color: '#ff5a3c' }), posts, (o, [x, z, k]) => o.position.set(x - k * 1.7, at(z) + 4.35, z - k * .13), false);

  /* street lamps down both sides, which light the snow at night */
  const lamps = []; for (let s = -14, i = 0; s < END; s += 21, i++) for (const k of [-1, 1]) if (!plan.crossings.some(c => Math.abs(c - s) < 8)) lamps.push([k * (HALF + .7), s + (k > 0 ? 0 : 7), k]);
  many(weld([rod(.06, 6, 0, 3, 0), rod(.12, .8, 0, .4, 0), block(1.5, .07, .07, -.7, 6, 0), block(.62, .12, .26, -1.4, 5.97, 0)]), iron, lamps, (o, [x, z, k]) => { o.position.set(x, at(z), z); o.rotation.y = k > 0 ? 0 : Math.PI; });
  many(new THREE.BoxGeometry(.5, .04, .2), new THREE.MeshBasicMaterial({ color: '#ffe2ae' }), lamps, (o, [x, z, k]) => o.position.set(x - k * 1.4, at(z) + 5.88, z), false);
  { const map = canvas(64, 64, x => { const r = x.createRadialGradient(32, 32, 0, 32, 32, 32); for (let i = 0; i <= 12; i++) { const k = i / 12; r.addColorStop(k, `rgba(255,${222 - 40 * k | 0},${160 - 70 * k | 0},${(1 - k) ** 3})`); } x.fillStyle = r; x.fillRect(0, 0, 64, 64); }); pics.push(map);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(lamps.flatMap(([x, z, k]) => [x - k * 1.4, at(z) + 5.8, z]), 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ map, size: dark ? 5 : 2.4, transparent: true, opacity: dark ? .9 : .6, depthWrite: false, blending: THREE.AdditiveBlending })); m.frustumCulled = false; own.add(m); }

  /* on the pavement: cars under last night's snow, bins, water plugs, bare trees, and people who stopped to watch */
  const free = (s, m) => !plan.crossings.some(c => Math.abs(c - s) < 8 + m), steep = s => plan.stairs.some(f => s > f.top - 4 && s < f.end + 5) || plan.blocks.some(b => Math.abs(b.s - s) < 5), cars = [], bins = [], trees = [], folk = [];
  if (!plan.packed) for (const side of [-1, 1]) for (let s = 6; s < END - 10; s += 7.5) { const r = R(); if (!free(s, 2.5) || steep(s)) continue; const x = side * (HALF + 1.5); if (r < .38) cars.push([x, s + R(), R()]); else if (r < .55) trees.push([side * (HALF + 1.2), s, R()]); else if (r < .72) bins.push([side * (HALF + 1.9), s, R()]); }
  for (const o of plan.spots) for (let i = 0; i < 4; i++) { const side = i % 2 ? 1 : -1, s = o.to + 13 + i * 1.7 + R(); if (free(s, 0) && !cars.some(c => c[0] * side > 0 && Math.abs(c[1] - s) < 3.2)) folk.push([side * (HALF + .7 + .8 * R()), s, side > 0 ? -Math.PI / 2 - .5 : Math.PI / 2 + .5]); }
  const tint = new THREE.Color(), lie = (o, x, z) => { o.position.set(x, course.height(z, Math.sign(x) * (HALF - 1)), z); o.rotation.x = Math.atan(-course.pitch(z)); }, PAINTS = ['#a8322a', '#27507d', '#3a3f46', '#c7cbd0', '#5b6b4a', '#c98a2c'];
  many(weld([block(1.75, .55, 4.2, 0, .62, 0), block(1.55, .5, 2.2, 0, 1.12, -.15)]), M('#ffffff', { shininess: 90, specular: '#777f8a' }), cars, (o, [x, z, r], i, m) => { lie(o, x, z); m.setColorAt(i, tint.set(PAINTS[r * 6 | 0])); });
  many(weld([block(1.8, .14, 1.1, 0, .95, 1.5), block(1.8, .14, .85, 0, .95, -1.68), block(1.6, .16, 2.2, 0, 1.44, -.15)]), white, cars, (o, [x, z]) => lie(o, x, z));
  many(weld([-.85, .85].flatMap(x => [-1.3, 1.3].map(z => new THREE.CylinderGeometry(.32, .32, .2, 14).rotateZ(Math.PI / 2).translate(x, .32, z)))), iron, cars, (o, [x, z]) => lie(o, x, z));
  many(weld([rod(.3, .95, 0, .47, 0), rod(.34, .1, 0, 1, 0)]), M('#33513f'), bins, (o, [x, z]) => lie(o, x, z));
  { const twigs = [rod(.09, 3, 0, 1.5, 0)]; for (let i = 0; i < 14; i++) { const l = 1.2 + 1.3 * R(), g = new THREE.CylinderGeometry(.012, .04, l, 5).translate(0, l / 2, 0).rotateZ(.35 + .6 * R()).rotateY(i * 2.4).translate(0, 1.9 + i * .09, 0); twigs.push(g); } many(weld(twigs), M('#3d312a'), trees, (o, [x, z, r]) => { lie(o, x, z); o.rotation.x = 0; o.rotation.y = r * 6; o.scale.setScalar(1 + .5 * r); }); }
  const stand = (o, [x, z, a]) => { lie(o, x, z); o.rotation.set(0, a, 0); o.scale.setScalar(.92 + .14 * ((z * 7.3) % 1)); };
  many(weld([pill(.21, .42, 0, 1.17, 0), pill(.08, .42, -.27, 1.12, .06, -.25), pill(.08, .42, .27, 1.12, .06, -.25)]), M('#ffffff'), folk, (o, l, i, m) => { stand(o, l); m.setColorAt(i, tint.set(['#d6452f', '#1d5fb8', '#efb52b', '#2f9a72', '#e8ebee', '#7c4fa3'][i * 5 % 6])); });
  many(weld([pill(.1, .55, -.11, .42, 0), pill(.1, .55, .11, .42, 0), ball(.15, 0, 1.72, 0)]), M('#2c3036'), folk, stand);
  many(ball(.115, 0, 1.66, .06), M('#c99a78'), folk, stand);

  /* a plate with the name of each spot, on a post where you set off for it, and paint on each snow lip */
  for (const o of plan.spots) { const x = HALF - .1, z = o.to - 9, y = course.height(z, x); add(rod(.04, 3, x, y + 1.5, z), iron); const b = board(o.name.toUpperCase(), 2.3, .72, '#17423a', '#ffffff', o.sub); b.position.set(x - 1.2, y + 2.7, z - .06); b.rotation.y = Math.PI - .25; own.add(b); const back = add(new THREE.BoxGeometry(2.34, .76, .03), iron); back.position.copy(b.position).add(V(.006, 0, .024)); back.rotation.y = b.rotation.y; }
  const spray = M('#e2408f', { side: THREE.DoubleSide }); for (const l of plan.lips) strip(Array.from({ length: 7 }, (_, i) => { const x = l.x - l.w + i / 3 * l.w; return [[x, course.height(l.to - .22, x) + .02, l.to - .22], [x, course.height(l.to - .04, x) + .02, l.to - .04]]; }), spray, false);
  // The fountain on the square, dry for the winter.
  { const z = plan.finish + 34, y = at(z), g = weld([new THREE.CylinderGeometry(4.4, 4.7, .7, 28).translate(0, .35, 0), new THREE.CylinderGeometry(.5, .8, 2.6, 12).translate(0, 1.6, 0), new THREE.CylinderGeometry(1.7, .5, .5, 20).translate(0, 2.9, 0), new THREE.TorusGeometry(1, .16, 8, 24).translate(0, 4.4, 0)]); g.translate(0, y, z); add(g, grit); add(new THREE.CylinderGeometry(4.1, 4.1, .1, 28).translate(0, y + .72, z), white); }
  return { dispose() { pics.forEach(t => t.dispose()); } };
}
