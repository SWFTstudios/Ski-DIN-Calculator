/* What the rooms in rooms.js look like: walls, floors overhead, columns, stairs, lamps and the cars nobody came back for. Everything with the same look is joined
   into one shape, so a whole building is about a dozen things to draw. Pictures on it are drawn here, in metres. No real brand anywhere. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import { RISE, TREAD } from './city.js';
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const rand = k => { const n = Math.sin(k * 127.1 + 11.7) * 43758.5453; return n - Math.floor(n); };
const specks = (x, w, h, n, dark, light, big = 3) => { for (let i = 0; i < n; i++) { x.fillStyle = rand(i) < .5 ? dark : light; x.fillRect(rand(i + .3) * w, rand(i + .7) * h, 1 + big * rand(i + .1), 1 + big * rand(i + .9)); } };
/* Each picture covers `size` metres of wall. */
const PICTURES = {
  wall: { size: [4, 4], draw(x, w, h) { x.fillStyle = '#d9d2c4'; x.fillRect(0, 0, w, h); specks(x, w, h, 700, 'rgba(90,80,60,.06)', 'rgba(255,255,255,.1)', 9); x.fillStyle = 'rgba(70,60,50,.16)'; x.fillRect(0, 0, 2, h); } },
  concrete: { size: [4, 4], draw(x, w, h) { x.fillStyle = '#a4a5a4'; x.fillRect(0, 0, w, h); specks(x, w, h, 1500, 'rgba(40,40,44,.09)', 'rgba(255,255,255,.1)', 7); for (let i = 0; i < 9; i++) { x.fillStyle = `rgba(60,58,54,${.05 + .07 * rand(i)})`; x.fillRect(rand(i + 4) * w, 0, 3 + 16 * rand(i + 9), h * (.3 + .7 * rand(i + 2))); } x.fillStyle = 'rgba(30,30,34,.3)'; x.fillRect(0, h / 2, w, 2); x.fillRect(w / 2, 0, 2, h); for (const a of [.12, .38, .62, .88]) for (const b of [.2, .7]) { x.beginPath(); x.arc(a * w, b * h, 4, 0, 7); x.fill(); } } },
  ceiling: { size: [2.4, 2.4], draw(x, w, h) { x.fillStyle = '#c9c8c2'; x.fillRect(0, 0, w, h); specks(x, w, h, 900, 'rgba(70,70,66,.25)', 'rgba(255,255,255,.2)', 2); x.fillStyle = '#8f8e88'; for (let i = 0; i < 4; i++) { x.fillRect(i * w / 4, 0, 4, h); x.fillRect(0, i * h / 4, w, 4); } x.fillStyle = 'rgba(80,60,30,.22)'; x.beginPath(); x.ellipse(w * .6, h * .35, w * .1, h * .07, .4, 0, 7); x.fill(); } },
  stone: { size: [3, 2.4], draw(x, w, h) { x.fillStyle = '#6f6a62'; x.fillRect(0, 0, w, h); for (let r = 0; r < 6; r++) for (let i = 0; i < 5; i++) { const g = 120 + 50 * rand(r * 7 + i); x.fillStyle = `rgb(${g + 6},${g},${g - 9})`; x.fillRect((i + (r % 2) / 2 - .5) * w / 4 + 3, r * h / 6 + 3, w / 4 - 6, h / 6 - 6); } specks(x, w, h, 900, 'rgba(30,26,20,.13)', 'rgba(255,250,240,.12)', 6); } },
  marble: { size: [2, 3], draw(x, w, h) { x.fillStyle = '#d6cfc3'; x.fillRect(0, 0, w, h); for (let i = 0; i < 22; i++) { x.strokeStyle = `rgba(110,95,80,${.08 + .16 * rand(i)})`; x.lineWidth = 1 + 3 * rand(i + 5); x.beginPath(); let u = rand(i + 1) * w, v = 0; x.moveTo(u, v); while (v < h) { u += (rand(v + i) - .4) * 40; v += 24; x.lineTo(u, v); } x.stroke(); } } },
  brick: { size: [2.4, 1.6], draw(x, w, h) { x.fillStyle = '#8b7d70'; x.fillRect(0, 0, w, h); const R = 20, C = 10; for (let r = 0; r < R; r++) for (let i = -1; i < C; i++) { const g = rand(r * 13 + i * 3.1), a = 92 + 46 * g; x.fillStyle = `rgb(${a + 28},${a * .56},${a * .42})`; x.fillRect((i + (r % 2) / 2) * w / C + 2, r * h / R + 2, w / C - 3, h / R - 3); } specks(x, w, h, 700, 'rgba(30,14,8,.16)', 'rgba(255,240,226,.12)', 5); } },
  // Inside a mountain lodge: squared logs lying on each other, and boards between heavy beams overhead.
  timber: { size: [4.8, 2.4], draw(x, w, h) { for (let i = 0; i < 8; i++) { const g = rand(i + 40); x.fillStyle = `rgb(${128 + 26 * g},${88 + 18 * g},${54 + 12 * g})`; x.fillRect(0, i * h / 8, w, h / 8); x.fillStyle = 'rgba(40,20,8,.55)'; x.fillRect(0, i * h / 8, w, 5); x.fillStyle = 'rgba(255,220,170,.13)'; x.fillRect(0, i * h / 8 + 6, w, 7); for (let j = 0; j < 9; j++) { x.fillStyle = `rgba(60,32,14,${.05 + .1 * rand(i * 9 + j)})`; x.fillRect(rand(j + i) * w, (i + .2 + .7 * rand(j * 3 + i)) * h / 8, 60 + 150 * rand(j + 7), 2); } } } },
  rafters: { size: [3, 3], draw(x, w, h) { for (let i = 0; i < 12; i++) { const g = rand(i + 80); x.fillStyle = `rgb(${146 + 22 * g},${106 + 16 * g},${68 + 12 * g})`; x.fillRect(i * w / 12, 0, w / 12 - 2, h); } specks(x, w, h, 300, 'rgba(60,34,14,.2)', 'rgba(255,226,180,.1)', 4); x.fillStyle = '#4a2f1c'; x.fillRect(0, 0, w, 64); x.fillStyle = '#6a4629'; x.fillRect(0, 8, w, 34); } },
  // Plywood sheets painted green, with old notices pasted over each other. All made up.
  hoarding: { size: [7.2, 4.6], draw(x, w, h) { for (let i = 0; i < 6; i++) { x.fillStyle = ['#2c5b48', '#29543f', '#30624d'][i % 3]; x.fillRect(i * w / 6, 0, w / 6 - 2, h); } specks(x, w, h, 900, 'rgba(8,20,14,.22)', 'rgba(255,255,255,.07)', 9); x.textAlign = 'center';
    for (const [X, Y, W, H, back, ink, a, b] of [[24, 210, 130, 170, '#f2e9d2', '#c4392b', 'NOTHING', 'UP HERE'], [176, 240, 120, 150, '#e2408f', '#ffffff', 'LOST', 'MITTEN'], [318, 200, 160, 190, '#ceff29', '#15191b', 'SWFT SNOW', 'TONIGHT']]) { x.fillStyle = back; x.fillRect(X, Y, W, H); x.fillStyle = ink; x.font = `800 ${Math.round(W * .2)}px "Barlow Condensed","Arial Narrow",system-ui,sans-serif`; x.fillText(a, X + W / 2, Y + H * .42, W - 12); x.fillText(b, X + W / 2, Y + H * .68, W - 12); } } },
  wood: { size: [2.4, 1.2], draw(x, w, h) { for (let i = 0; i < 6; i++) { x.fillStyle = ['#3d6b52', '#376049', '#437358'][i % 3]; x.fillRect(0, i * h / 6, w, h / 6 - 2); } specks(x, w, h, 500, 'rgba(10,20,14,.2)', 'rgba(255,255,255,.08)', 12); } }
};
const LOOK = { sill: 'stone', wall: 'wall', glazed: null, ceiling: 'ceiling', soffit: 'concrete', slab: 'concrete', column: 'concrete', parapet: 'concrete', cabinet: null, marble: 'marble', stone: 'stone', arch: 'stone', shed: 'wood', timber: 'timber', rafters: 'rafters', post: 'timber', brick: 'brick', hoarding: 'hoarding', pole: null, car: null };
const TINT = { sill: '#fff3df', cabinet: '#7d8790', pole: '#4c545e', column: '#ffffff', soffit: '#e9e9e6' };
// Their lamps are on, so the insides of buildings glow a little by themselves.
const INSIDE = { timber: ['#8f8a84', '#8a7a68'], rafters: ['#8d8882', '#8a7862'], wall: ['#77736e', '#ab9d86'], ceiling: ['#8a8a8a', '#8e8573'], concrete: ['#b4b4b2', '#58524a'], marble: ['#8a857e', '#94866f'] };
// The six sides of a box, for everything that is drawn as one. `skip` leaves some out.
export function side(k, pts, n, uv, c = [1, 1, 1]) { const i = k.p.length / 3; pts.forEach((p, j) => { k.p.push(...p); k.n.push(...n); k.u.push(...uv[j]); k.c.push(...c); }); k.q.push(i, i + 1, i + 2, i, i + 2, i + 3); }
export const sheet = () => ({ p: [], n: [], u: [], c: [], q: [] });
export function cube(k, [x0, x1, y0, y1, z0, z1], [U, V] = [1, 1], c, skip = '') {
  const put = (name, pts, n, f) => { if (!skip.includes(name)) side(k, pts, n, pts.map(f), c); };
  put('l', [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], p => [p[2] / U, p[1] / V]); put('r', [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], p => [p[2] / U, p[1] / V]);
  put('f', [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], p => [p[0] / U, p[1] / V]); put('b', [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], p => [p[0] / U, p[1] / V]);
  put('t', [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], p => [p[0] / U, p[2] / V]); put('u', [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], p => [p[0] / U, p[2] / V]);
}
export const shape = k => { const g = new THREE.BufferGeometry(); for (const [n, v, s] of [['position', k.p, 3], ['normal', k.n, 3], ['uv', k.u, 2], ['color', k.c, 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(v, s)); g.setIndex(k.q); return g; };
const rgb = c => new THREE.Color(c).toArray();
export const PAINTS = ['#a8322a', '#27507d', '#3a3f46', '#c7cbd0', '#5b6b4a', '#7a4d8a'], CAB = '#f2b51d';

/* Draws them into `own`. `plan` has solids, flights and lights. `floor(s, x)` is the snow. Gives back what has to be thrown away afterwards. */
export function drawRooms(plan, own, { floor, dark = false }) {
  const pics = [], kits = {}, kit = n => kits[n] ||= sheet(), snow = sheet(), glow = sheet(), glass = sheet(), frame = sheet(), wheel = [], bulbs = [];
  const add = (k, m, cast = true) => { if (!k.q.length) return null; const x = new THREE.Mesh(shape(k), m); x.castShadow = cast; x.receiveShadow = true; own.add(x); return x; };
  for (const b of plan.solids) {
    const { s0, s1, x0, x1, y0, y1, look } = b, B = [x0, x1, y0, y1, s0, s1];
    if (look === 'none') continue; // drawn by whoever put it there
    if (look === 'bank') { cube(snow, B); continue; } // shovelled snow
    if (look === 'car') { // a body, a cabin with windows, and a thick lid of snow
      const c = rgb(b.cab ? CAB : PAINTS[b.tint % 6]), m = (x0 + x1) / 2, y = y1 - 1.45, k = kit('car'), z = (s0 + s1) / 2; cube(k, [x0, x1, y + .28, y + .85, s0, s1], [1, 1], c); cube(k, [m - .74, m + .74, y + .85, y + 1.38, z - 1.05, z + .95], [1, 1], rgb('#1c232b'));
      cube(snow, [x0 + .04, x1 - .04, y + .85, y + .99, z + 1, s1 - .06]); cube(snow, [x0 + .04, x1 - .04, y + .85, y + .99, s0 + .06, z - 1.1]); cube(snow, [m - .8, m + .8, y + 1.38, y + 1.58, z - 1.1, z + 1]);
      if (b.cab) cube(glow, [m - .3, m + .3, y + 1.56, y + 1.74, z - .16, z + .12], [1, 1], [1, .86, .5]);
      for (const x of [x0 + .06, x1 - .06]) for (const s of [s0 + .8, s1 - .85]) wheel.push(new THREE.CylinderGeometry(.32, .32, .2, 12).rotateZ(Math.PI / 2).translate(x, y + .32, s)); continue;
    }
    if (look === 'glazed') { // floor to ceiling windows between thin posts, so you see the avenue from in here and the room from out there
      side(glass, [[x0, y0, s0], [x0, y0, s1], [x0, y1, s1], [x0, y1, s0]], [-1, 0, 0], [[0, 0], [1, 0], [1, 1], [0, 1]]);
      for (let s = s0; s <= s1 + .01; s += (s1 - s0) / Math.max(1, Math.round((s1 - s0) / 1.9))) cube(frame, [x0, x1, y0, y1, s - .05, s + .05]);
      for (let y = y1; y > y0; y -= 3.7) { cube(frame, [x0 - .06, x1 + .06, y - .34, y, s0, s1]); if (y - 2.6 > y0) cube(frame, [x0, x1, y - 2.66, y - 2.6, s0, s1]); } continue;
    }
    const pic = LOOK[look], P = pic && PICTURES[pic].size;
    if (look === 'ceiling' || look === 'rafters') cube(kit(pic), B, P, [.93, .92, .9], 'lrfbt');
    else if (look === 'arch') { // the vault under the bridge, in stones
      const N = 14, m = (x0 + x1) / 2, r = (x1 - x0) / 2, k = kit('stone'), at = i => { const a = Math.PI * i / N; return [m - r * Math.cos(a), y0 - 1.7 + 1.7 * Math.sin(a)]; };
      for (let i = 0; i < N; i++) { const [a, h] = at(i), [c, g] = at(i + 1), n = Math.PI * (i + .5) / N; side(k, [[a, h, s0], [c, g, s0], [c, g, s1], [a, h, s1]], [Math.cos(n), -Math.sin(n), 0], [[i * .3, 0], [i * .3 + .3, 0], [i * .3 + .3, (s1 - s0) / 2.4], [i * .3, (s1 - s0) / 2.4]], [.72, .7, .68]);
        side(k, [[c, g, s0], [a, h, s0], [a, y1, s0], [c, y1, s0]], [0, 0, -1], [[c / 3, g / 2.4], [a / 3, h / 2.4], [a / 3, y1 / 2.4], [c / 3, y1 / 2.4]]); side(k, [[a, h, s1], [c, g, s1], [c, y1, s1], [a, y1, s1]], [0, 0, 1], [[a / 3, h / 2.4], [c / 3, g / 2.4], [c / 3, y1 / 2.4], [a / 3, y1 / 2.4]]); }
    }
    else if (look === 'hoarding') for (const [z, n] of [[s0, -1], [s1, 1]]) { const w = (x1 - x0) / 7.2, a = n < 0 ? x1 : x0, c = n < 0 ? x0 : x1; side(kit(pic), [[a, y0, z], [c, y0, z], [c, y1, z], [a, y1, z]], [0, 0, n], [[0, -.2], [w, -.2], [w, 1], [0, 1]]); }
    else cube(kit(pic || look), B, P || [1, 1], rgb(TINT[look] || '#ffffff'));
    if (b.stripe !== undefined) for (let i = 0; i < 4; i++) cube(kit('paint'), [x0 - .012, x1 + .012, b.stripe + .15 + i * .3, b.stripe + .45 + i * .3, s0 - .012, s1 + .012], [1, 1], rgb(i % 2 ? '#23272d' : '#e0aa1c'), 'tu');
    if (b.cap) cube(snow, [x0 - .06, x1 + .06, y1 - .02, y1 + .16, s0, s1]);
  }
  for (const n in kits) { const P = PICTURES[n]; let map = null; if (P) pics.push(map = canvas(512, 512, P.draw)); add(kits[n], new THREE.MeshPhongMaterial({ map, ...(INSIDE[n] ? { color: INSIDE[n][0], emissive: INSIDE[n][1], emissiveMap: map } : {}), vertexColors: true, shininess: n === 'car' ? 80 : n === 'marble' ? 50 : 6, specular: n === 'car' ? '#6b7480' : '#22262c' })); }
  add(snow, new THREE.MeshPhongMaterial({ color: '#eef3fb', shininess: 8 })); add(frame, new THREE.MeshPhongMaterial({ color: '#2b333d', shininess: 40 }), false);
  { const g = add(glass, new THREE.MeshPhongMaterial({ color: '#9fc3d6', transparent: true, opacity: .2, shininess: 120, specular: '#cfe4f2', side: THREE.DoubleSide, depthWrite: false }), false); if (g) { g.receiveShadow = false; g.renderOrder = 3; } }
  if (wheel.length) { const k = sheet(); for (const g of wheel) { const o = k.p.length / 3; k.p.push(...g.attributes.position.array); k.n.push(...g.attributes.normal.array); k.u.push(...g.attributes.uv.array); for (let i = 0; i < g.attributes.position.count; i++) k.c.push(1, 1, 1); k.q.push(...Array.from(g.index.array, i => i + o)); } add(k, new THREE.MeshPhongMaterial({ color: '#17191d' })); }
  /* lamps: long tubes under the ceilings and round ones hanging in the halls */
  for (const l of plan.lights) { if (l.ball) { bulbs.push([l.x, l.y, l.s]); cube(frame, [l.x - .02, l.x + .02, l.y + .3, l.y + 2.8, l.s - .02, l.s + .02]); } else cube(glow, [l.x - .16, l.x + .16, l.y - .06, l.y, l.s - l.long / 2, l.s + l.long / 2], [1, 1], [1, .97, .88]); }
  add(glow, new THREE.MeshBasicMaterial({ vertexColors: true }), false);
  if (bulbs.length) { const m = new THREE.InstancedMesh(new THREE.SphereGeometry(.34, 14, 10), new THREE.MeshBasicMaterial({ color: '#ffe9bf' }), bulbs.length), o = new THREE.Object3D(); bulbs.forEach((p, i) => { o.position.set(...p); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.computeBoundingSphere(); own.add(m); }
  /* a step for every step, with a little snow left on each */
  const riser = sheet(), tread = sheet(); for (const f of plan.flights) for (let i = 0; i < f.n; i++) { const z = f.s + i * TREAD, y = f.y - (i + 1) * RISE; cube(riser, [f.x0, f.x1, y, y + RISE, z - .02, z + .02], [4, 4], undefined, 'lrbtu'); cube(tread, [f.x0, f.x1, y - .06, y, z, z + TREAD], [1, 1], undefined, 'lrfbu'); }
  add(riser, new THREE.MeshPhongMaterial({ color: '#8f9194', shininess: 6 }), false); add(tread, new THREE.MeshPhongMaterial({ color: '#cfd4da', shininess: 6 }), false);
  return pics;
}
