/* What New York under snow looks like: the towers, the brownstones, water tanks, fire escapes, yellow cabs, steam, and the park. The numbers are in newyork.js and
   the rooms you ride through are drawn by roomsview.js. Everything is made up: no real building, shop or logo. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import { HALF, EAST, WEST, WALL, BACK, PLAN } from './newyork.js';
import { drawRooms, sheet, cube, shape, side } from './roomsview.js';
import { fronts, KINDS, WIDE, TALL } from './cityview.js';
import { weld } from './hall.js';
import { along } from './rooms.js';
const block = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), rod = (r, h, x, y, z, n = 8) => new THREE.CylinderGeometry(r, r, h, n).translate(x, y, z);
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const SHOPS = [['BAGEL WEATHER', '#b3422b'], ['ALL NIGHT NOODLES', '#1e5a4a'], ['SOCK MARKET', '#28304f'], ['SLICE & DICE PIZZA', '#a8322a'], ['WARM BOOTS', '#7a4a2a'], ['SOUP. JUST SOUP.', '#c0702a'], ['HATS BY PAULINE', '#3f4a3a'], ['LATE COFFEE', '#4b2f3f']];

export function makeNewYork({ course, all, M, R, board, dark }) {
  const own = new THREE.Group(), pics = [], at = s => along(PLAN.line, s), END = PLAN.finish + 90, FRONT = HALF + .04, folk = []; all.add(own);
  const add = (g, m, cast = true) => { const x = new THREE.Mesh(g, m); x.castShadow = cast; x.receiveShadow = true; own.add(x); return x; };
  const many = (g, m, list, put, cast = true) => { if (!list.length) return null; const x = new THREE.InstancedMesh(g, m, list.length), o = new THREE.Object3D(); list.forEach((l, i) => { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); put(o, l, i, x); o.updateMatrix(); x.setMatrixAt(i, o.matrix); }); x.computeBoundingSphere(); x.castShadow = cast; x.receiveShadow = true; own.add(x); return x; };
  const inBlock = (s, x, m = 0) => PLAN.blocks.some(b => s > b.s0 - m && s < b.s1 + m && x > b.x0 - m && x < b.x1 + m);
  const iron = M('#252b33'), white = M('#eef3fb', { shininess: 8 }), GLOW = dark ? 1.15 : .55;
  pics.push(...drawRooms(PLAN, own, { floor: (s, x) => course.height(s, x), dark }));

  /* ---------- houses ---------- */
  const names = Object.keys(KINDS), skins = Object.fromEntries(names.map(k => [k, sheet()])), snow = sheet(), trim = sheet(), escapes = sheet(), shops = sheet(), tanks = []; let shop = 0;
  // A block of four walls, `v` counted from the street so that the doors stand on it.
  const tower = (x0, x1, s0, s1, y0, y1, kind, base = y0) => {
    const k = skins[kind], fit = m => Math.max(1, Math.round(m / WIDE * 4)) / 4, off = (R() * 4 | 0) / 4, V = y => (y - base) / TALL, wall = (a, b, n) => side(k, [[...a.slice(0, 1), y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], n, [[off, V(y0)], [off + fit(Math.hypot(b[0] - a[0], b[1] - a[1])), V(y0)], [off + fit(Math.hypot(b[0] - a[0], b[1] - a[1])), V(y1)], [off, V(y1)]]);
    wall([x1, s1], [x1, s0], [1, 0, 0]); wall([x0, s0], [x0, s1], [-1, 0, 0]); wall([x0, s1], [x1, s1], [0, 0, 1]); wall([x1, s0], [x0, s0], [0, 0, -1]);
    cube(snow, [x0 - .25, x1 + .25, y1 - .1, y1 + .4, s0 - .25, s1 + .25]);
  };
  // Tall ones step back as they go up, the way the old skyscrapers do.
  const sky = (x0, x1, s0, s1, y0, high, kind) => { let a = 0, h = y0; const n = 1 + (R() * 3 | 0), w = x1 - x0, l = s1 - s0; for (let i = 0; i <= n; i++) { const up = high * [.55, .28, .17, .1][i]; tower(x0 + a * w, x1 - a * w, s0 + a * l, s1 - a * l, h - (i ? 0 : 3), h + up, kind, y0); h += up; a += .09 + .05 * R(); }
    if (R() < .45) { const m = (x0 + x1) / 2, z = (s0 + s1) / 2; cube(trim, [m - .25, m + .25, h, h + 12 + 14 * R(), z - .25, z + .25], [1, 1], [.5, .53, .58]); } };
  const water = (x, y, z) => tanks.push([x, y, z, .85 + .4 * R()]);
  // Brownstones and shops along a pavement, `k` 1 on your left and -1 on your right.
  const row = (from, to, k, near = FRONT) => {
    const n = Math.max(1, Math.round((to - from) / 13));
    for (let j = 0; j < n; j++) {
      const a = from + (to - from) * j / n, b = from + (to - from) * (j + 1) / n, lo = Math.min(at(a), at(b)), hi = Math.max(at(a), at(b)), high = 13 + 14 * R(), kind = R() < .62 ? 'brick' : 'stone', [x0, x1] = k > 0 ? [near, near + 15] : [-near - 15, -near], f = k * near, y1 = hi + high;
      tower(x0, x1, a, b, lo - 2, y1, kind, hi + 4); cube(trim, k > 0 ? [f - .5, f + .3, y1 - .7, y1 - .1, a, b] : [f - .3, f + .5, y1 - .7, y1 - .1, a, b], [1, 1], kind === 'brick' ? [.35, .2, .15] : [.5, .46, .4]);
      if (R() < .6) water(k * (near + 5 + 5 * R()), y1, (a + b) / 2);
      const m = (a + b) / 2, w = Math.min(9, b - a - 1), i = shop++ % 8, u = i % 4 / 4, v = 1 - (i >> 2) / 2 - .5, y = hi - .3, z = k > 0 ? [m + w / 2, m - w / 2] : [m - w / 2, m + w / 2], X = f - k * .12;
      side(shops, [[X, y, z[0]], [X, y, z[1]], [X, y + 4.3, z[1]], [X, y + 4.3, z[0]]], [-k, 0, 0], [[u, v], [u + .25, v], [u + .25, v + .5], [u, v + .5]]);
      cube(snow, k > 0 ? [f - 1.3, f, y + 4.3, y + 4.55, m - w / 2, m + w / 2] : [f, f + 1.3, y + 4.3, y + 4.55, m - w / 2, m + w / 2]);
      // The iron stairs down the front: a landing at each floor and a slanting ladder between.
      if (kind === 'brick') for (let y = hi + 7.4, i = 0; y < y1 - 2; y += 3.4, i++) { const o = f - k * 1.2, q = [Math.min(o, f), Math.max(o, f)]; cube(escapes, [...q, y, y + .07, m - 2.6, m + 2.6]); cube(escapes, [o - .03, o + .03, y + .9, y + .96, m - 2.6, m + 2.6]); for (let p = -2.6; p < 2.7; p += .65) cube(escapes, [o - .02, o + .02, y, y + .95, m + p - .02, m + p + .02]);
        for (let p = 0; p < 10; p++) { const t = p / 10 * (i % 2 ? 1 : -1), h = y - 3.4 + 3.4 * p / 10; cube(escapes, [o + k * .25 - .3, o + k * .25 + .3, h, h + .05, m + t * 4 - (i % 2 ? 2 : -2) - .12, m + t * 4 - (i % 2 ? 2 : -2) + .12]); } cube(snow, [...q, y + .07, y + .16, m - 2.6, m + 2.6]); if (near < HALF + 1 && i < 3) for (let p = -2; p < 2.4; p += .7 + R()) if (R() < .4) folk.push([f - k * .55, y + .12, m + p, -k * Math.PI / 2]); }
    }
  };
  const [c1, c2] = PLAN.crossings, W = 8;
  const [, , SUB] = PLAN.towers; for (const [a, b, n] of [[-46, 60], [66, c1 - W], [c1 + W, SUB.s0], [SUB.s0, c2 - W, HALF + 3]]) { row(a, b, -1, n); for (let s = a; s < b - 10; s += 26 + 8 * R()) sky(-HALF - 49 - 8 * R(), -HALF - 17, s, Math.min(b, s + 22 + 6 * R()), at(s), 45 + 85 * R(), names[1 + (R() * 3 | 0)]); }
  for (const [a, b, n] of [[-46, 60], [68, c1 - W], [c1 + W, SUB.s0], [SUB.s0, c2 - W, HALF + 3]]) row(a, b, 1, n); for (const [a, b] of [[-46, 60], [68, c1 - W], [c1 + W, c2 - W]]) for (let s = a; s < b - 10; s += 26 + 8 * R()) sky(HALF + 17, HALF + 49 + 8 * R(), s, Math.min(b, s + 21 + 6 * R()), at(s), 50 + 90 * R(), names[1 + (R() * 3 | 0)]);
  for (let x = -126; x < 126; x += 28) sky(x, x + 24, -78, -50, at(-46), 40 + 70 * R(), names[1 + (R() * 3 | 0)]);
  // Across the park: the row of towers that looks down on it, on three sides.
  for (let x = -160; x < 160; x += 32) sky(x, x + 22 + 6 * R(), END + 70, END + 96, at(END), 60 + 110 * R(), names[1 + (R() * 3 | 0)]);
  for (const k of [-1, 1]) for (let s = PLAN.park + 6; s < END + 60; s += 28) { const [a, b] = k > 0 ? [HALF + 12, HALF + 36] : [-HALF - 36, -HALF - 12]; sky(a, b, s, s + 20 + 6 * R(), at(s), 40 + 80 * R(), names[1 + (R() * 3 | 0)]); }

  // A sign on two sides of a plate, so it never reads backwards.
  const plate = (text, w, h, back, ink, x, y, z, turn = Math.PI, sub) => { const g = new THREE.Group(); for (const k of [0, 1]) { const b = board(text, w, h, back, ink, sub); b.position.z = k ? -.03 : .03; b.rotation.y = k ? Math.PI : 0; b.material.side = THREE.FrontSide; g.add(b); } g.position.set(x, y, z); g.rotation.y = turn; own.add(g); return g; };
  /* The houses that stand by themselves, in the square, the plaza and along the park: walls, a cornice, and a barrel of water on the roof. */
  PLAN.blocks.forEach((b, i) => { const kind = b.park || i % 2 ? 'brick' : 'stone'; tower(b.x0 + .02, b.x1 - .02, b.s0 + .02, b.s1 - .02, b.y0, b.y1, kind, b.foot + 4); cube(trim, [b.x0 - .4, b.x1 + .4, b.y1 - .7, b.y1 - .1, b.s0 - .4, b.s1 + .4], [1, 1], kind === 'brick' ? [.35, .2, .15] : [.5, .46, .4]); water((b.x0 + b.x1) / 2, b.y1 + .3, (b.s0 + b.s1) / 2); });
  const band = sheet(), pipes = sheet(), lit = sheet(), sills = sheet(), doors = sheet();
  // A window with a stone sill and snow on it, and a front door, for walls somebody drew in bricks. `k` is the way they face.
  const pane = (x, y, z, k) => { if (over(x, y, z)) return; cube(lit, [x - .02, x + .02, y, y + 1.5, z - .5, z + .5], [1, 1], R() < .5 ? [1, .78, .45] : [.16, .2, .26]); cube(sills, [x - .1, x + .1, y - .14, y, z - .62, z + .62]); cube(sills, [x - .05, x + .05, y + 1.5, y + 1.66, z - .62, z + .62]); cube(snow, [x - .12, x + .12, y, y + .07, z - .6, z + .6]); };
  const door = (x, y, z, k) => { cube(doors, [x - .03, x + .03, y - .3, y + 2.3, z - .55, z + .55], [1, 1], [[.48, .14, .1], [.1, .26, .4], [.14, .34, .22]][R() * 3 | 0]); cube(sills, [x - .16, x + .16, y + 2.3, y + 2.5, z - .75, z + .75]); };
  /* A window over every sill you can ride, wherever there is no shop front. The others keep out of their way. */
  const ledges = PLAN.solids.filter(b => b.sill && Math.abs(b.x0) < HALF - 1), over = (x, y, z) => ledges.some(b => Math.min(Math.abs(b.x0 - x), Math.abs(b.x1 - x)) < .4 && z > b.s0 - .8 && z < b.s1 + .8 && Math.abs(b.y1 - y) < 2.2);
  for (const b of ledges) { if (b.sill === 'belt' || Math.abs(b.x1 - WALL) < .4) continue; const x = b.face > 0 ? b.x0 : b.x1, n = Math.floor((b.s1 - b.s0) / 1.5), d = (b.s1 - b.s0) / n; for (let i = 0; i < n; i++) { const z = b.s0 + (i + .5) * d; if (!PLAN.solids.some(w => !w.sill && w.y1 > b.y1 + 1.9 && z > w.s0 && z < w.s1 && x - b.face * .15 > w.x0 && x - b.face * .15 < w.x1)) continue; const c = R() < .7 ? [1, .78, .45] : [.16, .2, .26]; cube(lit, [x - .03, x + .03, b.y1, b.y1 + 1.7, z - .5, z + .5], [1, 1], c); cube(sills, [x - .06, x + .06, b.y1 + 1.7, b.y1 + 1.9, z - .62, z + .62]); for (const j of [-.55, 0, .55]) cube(sills, [x - .05, x + .05, b.y1, b.y1 + 1.7, z + j - .04, z + j + .04]); cube(sills, [x - .05, x + .05, b.y1 + 1.05, b.y1 + 1.12, z - .5, z + .5]); } }
  // The little houses along Stoop Street, with the backs of the depot behind them.
  PLAN.houses.forEach((h, i) => { const y = Math.min(at(h.s0), at(h.s1)), m = (h.s0 + h.s1) / 2; tower(h.x0, h.x1, h.s0, h.s1, h.y0, h.y1, i % 2 ? 'stone' : 'brick', y + 1); cube(trim, [h.x0 - .4, h.x0 + .2, h.y1 - .6, h.y1, h.s0, h.s1], [1, 1], [.35, .2, .15]); water((h.x0 + h.x1) / 2, h.y1 + .3, m); door(h.x0 - .05, y + .7, m, -1); });
  { const h = PLAN.houses[0], b = board('BUS DEPOT', 4, 1.1, '#1f5fb8', '#ffffff', 'closed for the season'); b.position.set((h.x0 + h.x1) / 2, at(h.s0) + 4, h.s0 - .06); b.rotation.y = Math.PI; own.add(b); }
  // The backs of the tower and the car park, along the other side of Stoop Street.
  for (const b of PLAN.solids.filter(b => b.x0 === EAST && b.x1 === EAST + .4 && b.s1 - b.s0 > 50)) for (let z = b.s0 + 3; z < b.s1 - 2; z += 4) { const y = at(z); if (b.cap) { if ((z | 0) % 3 === 0) door(b.x1 + .03, y, z, 1); } else for (let h = y + 1.6; h < b.y1 - 2; h += 3.3) pane(b.x1 + .03, h, z, 1); }
  /* ---------- the tower and the car park, from outside ---------- */
  for (const t of PLAN.towers) {
    if (t.kind === 'glass') { sky(t.x0, t.x1, t.s0, t.s1, t.roof + 3.4, t.storeys * 3.7, 'glass'); for (const [a, b, n] of [[t.x0, t.x1, t.s0], [t.x0, t.x1, t.s1]]) cube(trim, [a - .3, b + .3, t.roof + .05, t.roof + .75, n - .3, n + .3], [1, 1], [.22, .27, .33]);
      const b = board('THE PAPER TOWER', 11, 1.1, '#1b222b', '#ffd98a', 'please use the door'); b.position.set(4, t.roof + 1.4, t.s0 - .34); b.rotation.y = Math.PI; own.add(b); }
    else if (t.kind === 'station') { // offices on top of the station
      const n = 4, l = (t.s1 - t.s0) / n; for (let i = 0; i < n; i++) sky(t.x0, t.x1, t.s0 + i * l + (i ? .6 : 0), t.s0 + (i + 1) * l, t.roof + 3.4, 26 + 46 * R(), names[1 + (R() * 3 | 0)]);
      const m = (t.x0 + t.x1) / 2, b = board('SUBWAY', 9, 1.6, '#15191d', '#ffffff', 'DOWN TO THE LAST TRAIN'); b.position.set(m, t.roof + 1.5, t.s0 - .3); b.rotation.y = Math.PI; own.add(b); }
    else if (t.kind === 'roofs') { // houses under the hidden park, seen from Stoop Street
      const walls = PLAN.solids.filter(b => b.look === 'brick' && b.what === 'Wall' && b.x0 < BACK + 1), a = walls[0].s0, n = Math.max(1, Math.round((walls.at(-1).s1 - a) / 12)); let i = 0;
      for (const w of walls) { const y = Math.min(at(w.s0), at(w.s1)); for (const z of [w.s0 + 1.6, w.s0 + 4.4]) for (let h = y + 1.5; h < w.y1 - 2.2; h += 3) pane(w.x0 - .03, h, z, -1); if (i++ % 2 && w.y1 - y > 3.4) door(w.x0 - .04, y, w.s0 + 3, -1); } void n;
      for (const b of PLAN.solids.filter(b => b.what === 'Stair head')) water((b.x0 + b.x1) / 2, b.y1, (b.s0 + b.s1) / 2);
      plate('ROOF CLOSED', 2.6, .8, '#c4392b', '#ffffff', t.x0 + 19, t.floor + 3.4, t.s0 - .1, Math.PI, 'really'); }
    else { 
      plate('PARK', 5, 1.5, '#1f5fb8', '#ffffff', -4, t.floor + 3.6, t.s0 + .4, Math.PI, 'ALL FULL. SKI ONLY.'); add(weld([rod(.09, 4.6, -6, t.floor + 2.1, t.s0 + .55), rod(.09, 4.6, -2, t.floor + 2.1, t.s0 + .55)]), iron);
      // The number of the storey on the far wall, as tall as a door.
      for (const r of PLAN.rooms.filter(r => r.kind === 'carPark')) r.lanes.filter(l => l.x0 === WALL && l.x1 === EAST).forEach((l, i, a) => { const n = a.length - i, c = ['#2f9a72', '#efb52b', '#d6452f', '#1d5fb8', '#8a4fa3'][i % 5], to = a[i + 1]?.s0 ?? l.s1, y = l.line[0][1]; cube(band, [EAST - .03, EAST, y + .2, y + 2.7, l.s0, l.s1], [1, 1], new THREE.Color(c).toArray(), 'lfbtu'); if (i) for (const x of [WALL + 4, 4, EAST - 4]) cube(pipes, [x - .05, x + .05, y + 2.86, y + 2.96, l.s0, to - 4]);
        const p = board(String(n), 2.6, 2.2, c, '#ffffff'); p.material.side = THREE.FrontSide; p.position.set(EAST - .05, l.line[0][1] + 1.45, l.s0 + 10); p.rotation.y = -Math.PI / 2; own.add(p); }); }
  }
  add(shape(lit), M('#ffffff', { vertexColors: true, emissive: '#4a3a22', shininess: 80 }), false); add(shape(sills), M('#a59c8e'), false); add(shape(doors), M('#ffffff', { vertexColors: true, shininess: 30 }), false);
  add(shape(band), M('#ffffff', { vertexColors: true, emissive: '#26221d', shininess: 12 }), false); add(shape(pipes), M('#c4392b', { emissive: '#3a0f08' }), false);
  for (const k of names) if (skins[k].p.length) { const { map, light } = fronts(k, R); map.wrapS = map.wrapT = light.wrapS = light.wrapT = THREE.RepeatWrapping; pics.push(map, light); add(shape(skins[k]), new THREE.MeshPhongMaterial({ map, emissive: '#ffffff', emissiveMap: light, emissiveIntensity: GLOW, shininess: k === 'glass' ? 90 : 6, specular: k === 'glass' ? '#8fa3b8' : '#15181c' })); }
  add(shape(snow), white); add(shape(trim), M('#ffffff', { vertexColors: true, shininess: 10 })); add(shape(escapes), iron, false);
  { const map = canvas(2048, 512, x => SHOPS.forEach(([name, back], i) => { const X = i % 4 * 512, Y = (i >> 2) * 256, g = x.createLinearGradient(0, Y + 70, 0, Y + 240); x.fillStyle = '#23272d'; x.fillRect(X, Y, 512, 256); g.addColorStop(0, '#ffe6b4'); g.addColorStop(1, '#c98a48'); x.fillStyle = g; x.fillRect(X + 18, Y + 76, 330, 150); x.fillRect(X + 384, Y + 76, 96, 170);
      x.fillStyle = 'rgba(60,34,20,.6)'; for (let n = 0; n < 9; n++) x.fillRect(X + 26 + n * 36, Y + 206 - (n * 29 + i * 17) % 60, 24, 20 + (n * 29 + i * 17) % 60); x.fillStyle = back; x.fillRect(X, Y, 512, 60); x.fillStyle = '#fff6e4'; x.font = '700 40px Saira, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(name, X + 256, Y + 33); })); pics.push(map);
    add(shape(shops), new THREE.MeshPhongMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: GLOW * .6 }), false); }
  // Water tanks: wooden barrels on legs with a pointed hat, on half the roofs.
  many(weld([new THREE.CylinderGeometry(1.7, 1.7, 3.2, 14).translate(0, 4.2, 0), ...[-1, 1].flatMap(a => [-1, 1].map(b => rod(.09, 2.8, a, 1.3, b, 5)))]), M('#6a4a34'), tanks, (o, [x, y, z, k]) => { o.position.set(x, y, z); o.scale.setScalar(k); });
  many(new THREE.ConeGeometry(1.95, 1.3, 14).translate(0, 6.45, 0), white, tanks, (o, [x, y, z, k]) => { o.position.set(x, y, z); o.scale.setScalar(k); });

  /* ---------- streets ---------- */
  const lamps = [], lights = [], hydrants = [], steam = [], crossing = [], clear = s => !PLAN.crossings.some(c => Math.abs(c - s) < 9);
  lamps.push(...PLAN.lamps); for (let s = -20; s < PLAN.park; s += 22) if (clear(s)) for (const k of [-1, 1]) { if (k < 0 && s > c1 && s < c2) continue; hydrants.push([k * (HALF - .5), s + 6]); }
  for (let s = PLAN.park + 12; s < PLAN.finish + 60; s += 24) for (const k of [-1, 1]) if (!inBlock(s, k * (HALF - .6), .6)) lamps.push([k * (HALF - .6), s, k, 1]);
  const post = l => !l[3], foot = (s, x) => Math.abs(x) < HALF ? Math.min(course.height(s, x), at(s)) - .02 : at(s);
  many(weld([rod(.07, 7, 0, 3.5, 0), rod(.14, .9, 0, .45, 0), block(2.2, .08, .08, -1.05, 7, 0), block(.7, .14, .28, -2, 6.96, 0)]), iron, lamps.filter(post), (o, [x, z, k]) => { o.position.set(x, foot(z, x), z); o.rotation.y = k > 0 ? 0 : Math.PI; });
  many(weld([rod(.05, 3.2, 0, 1.6, 0), rod(.14, .5, 0, .25, 0), rod(.24, .06, 0, 3.75, 0), rod(.17, .05, 0, 3.2, 0)]), M('#1f3a30'), lamps.filter(l => l[3]), (o, [x, z]) => o.position.set(x, at(z), z));
  many(new THREE.SphereGeometry(.2, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffe2ae' }), lamps, (o, [x, z, k, p]) => { if (p) o.position.set(x, at(z) + 3.45, z); else { o.position.set(x - k * 2, foot(z, x) + 6.86, z); o.scale.set(1.3, .3, .6); } }, false);
  many(weld([rod(.14, .7, 0, .35, 0), new THREE.SphereGeometry(.15, 8, 6).translate(0, .72, 0), rod(.06, .5, 0, .45, 0).rotateZ(0)]), M('#c4392b'), hydrants, (o, [x, z]) => o.position.set(x, at(z), z));
  for (const c of PLAN.crossings) { for (let x = -HALF + 2; x < HALF; x += 1.7) crossing.push([x, c - 6], [x, c + 6]);
    plate(c === c1 ? '5TH & FROSTY' : 'PARK SIDE', 2.4, .5, '#17603a', '#ffffff', WEST - .35, at(c - 7) + 4.1, c - 7.15); plate(c === c1 ? 'STOOP STREET' : 'PARK SIDE', 2.4, .5, '#17603a', '#ffffff', BACK + .35, at(c - 7) + 4.1, c - 7.15); steam.push([-14, c + 2], [3, c - 2], [30, c]); }
  lights.push(...PLAN.signals);
  many(new THREE.BoxGeometry(.7, .012, 2), M('#c4a94e'), crossing, (o, [x, z]) => { o.position.set(x, course.height(z, x) + .012, z); o.rotation.x = Math.atan(-(at(z + .5) - at(z - .5))); }, false);
  many(weld([rod(.09, 6.4, 0, 3.2, 0), block(7, .11, .11, -3.4, 6.2, 0), block(.42, 1.15, .34, -4, 5.6, 0), block(.42, 1.15, .34, -6.7, 5.6, 0)]), M('#c99a1d'), lights, (o, [x, z, k]) => { o.position.set(x, at(z), z); o.rotation.y = k > 0 ? 0 : Math.PI; });
  many(new THREE.SphereGeometry(.12, 10, 8), new THREE.MeshBasicMaterial({ color: '#3dff8e' }), lights.flatMap(([x, z, k]) => [[x - k * 4, z], [x - k * 6.7, z]]), (o, [x, z]) => o.position.set(x, at(z) + 5.25, z - .19), false);
  // Huts: green boards, a lit hatch with a shelf uphill, a striped awning, and snow on the lid.
  { const hut = PLAN.huts.map(([s, x], i) => [x, Math.max(course.height(s - 1, x), course.height(s + 1, x)), s, i]); many(block(3.2, 5, 2.2, 0, 0, 0), M('#2f5a46'), hut, (o, [x, y, z]) => o.position.set(x, y + .1, z)); many(block(3.5, .3, 2.6, 0, 2.72, 0), white, hut, (o, [x, y, z]) => o.position.set(x, y, z));
    many(block(2.5, 1, .06, 0, 1.55, -1.11), new THREE.MeshBasicMaterial({ color: '#ffd592' }), hut, (o, [x, y, z]) => o.position.set(x, y, z), false); many(block(2.8, .08, .4, 0, 1, -1.25), M('#8a5a34'), hut, (o, [x, y, z]) => o.position.set(x, y, z));
    const c = new THREE.Color(); for (let j = 0; j < 7; j++) many(new THREE.BoxGeometry(.44, .05, .8).rotateX(-.5).translate(-1.32 + j * .44, 2.2, -1.4), M('#ffffff'), hut, (o, [x, y, z, i], n, m) => { o.position.set(x, y, z); m.setColorAt(n, c.set(j % 2 ? '#f6f1e2' : ['#c4392b', '#1f5fb8', '#d8a21b'][i % 3])); }, false);
    hut.forEach(([x, y, z, i]) => { const b = board(['HOT NUTS', 'COCOA', 'PRETZELS', 'SOUP'][i % 4], 2.4, .42, '#1c2620', '#ffe2ae'); b.position.set(x, y + 2.36, z - 1.13); b.rotation.y = Math.PI; own.add(b); }); }
  // Strings of bulbs from house to house over the start and the avenue.
  { const bulbs = [], [T, , S] = PLAN.towers, string = (x0, x1, y0, y1, s, n, sag) => { for (let i = 0; i <= n; i++) { const t = i / n; bulbs.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - sag * 4 * t * (1 - t), s, i]); } };
    for (const s of [6, 26, 46]) string(-FRONT, FRONT, at(s) + 13, at(s) + 13, s, 110, 5.5);
    for (let s = S.s0 + 12; s < S.s1 - 6; s += 24) string(WEST, WALL, at(s) + 7, at(s) + 6, s, 18, 1.2); for (const h of PLAN.houses) string(EAST + .4, h.x0, at(h.s0) + 6, at(h.s0) + 6, h.s0 + 1, 13, .9); for (let s = S.s0 + 20; s < S.s0 + 100; s += 26) string(EAST + .4, BACK - .2, at(s) + 5.4, course.height(s, BACK + 1) + 1, s, 13, .7);
    const c = new THREE.Color(); many(new THREE.SphereGeometry(.075, 7, 5), new THREE.MeshBasicMaterial({ color: '#ffffff' }), bulbs, (o, [x, y, z, i], n, m) => { o.position.set(x, y, z); m.setColorAt(n, c.set(['#ffd98a', '#ff9d6b', '#ffe9bf', '#ffd98a'][i % 4])); }, false); }

  /* ---------- the park ---------- */
  { const k = sheet(), cap = sheet(); for (const j of [-1, 1]) for (let s = PLAN.park + 6; s < PLAN.finish + 40; s += 4) { if (Math.abs(s - PLAN.bridge - 3) < 6 || inBlock(s + 2, j * (HALF - 1), -1)) continue; const y = at(s + 2); cube(k, [j * (HALF + .5) - .3, j * (HALF + .5) + .3, y - 1.5, y + .95, s, s + 4], [1.4, .7], [.52 + .06 * R(), .5, .46]); cube(cap, [j * (HALF + .5) - .4, j * (HALF + .5) + .4, y + .93, y + 1.12, s, s + 4]); } add(shape(k), M('#ffffff', { vertexColors: true, shininess: 4 })); add(shape(cap), white); }
  { const z = PLAN.finish + 40, y = at(z); add(new THREE.CylinderGeometry(19, 19, .12, 48).scale(1, 1, .8).translate(0, y + .1, z), M('#a9cfe2', { shininess: 120, specular: '#e8f6ff' }), false); }
  { plate('THE PARK', 5, 1, '#17423a', '#ffffff', -14, at(PLAN.park + 6) + 2.6, PLAN.park + 5.9, Math.PI, 'open all winter'); add(weld([rod(.06, 2.8, -16.2, at(PLAN.park + 6) + 1.3, PLAN.park + 6.1), rod(.06, 2.8, -11.8, at(PLAN.park + 6) + 1.3, PLAN.park + 6.1)]), iron); }
  /* ---------- what people left behind, and the people ---------- */
  // Eight pictures for the walls: notices, charts, a whiteboard, lift doors. Drawn here, about nobody real.
  { const P = [['#f3ead2', '#c4392b', 'HANG IN', 'THERE'], ['#1d3b5a', '#ffd98a', 'CASUAL', 'SNOW DAY'], ['#ffffff', '#1d5fb8', 'Q4: ALL', 'DOWNHILL'], ['#2f6b4f', '#f6f1e2', 'PLEASE', 'WIPE SKIS'], ['#f2b51d', '#1c2126', 'MIND', 'THE GAP'], ['#e8e4da', '#7a4a2a', 'LOST:', 'ONE GLOVE'], ['#c4392b', '#ffffff', 'EXIT', '→ DOWN'], ['#8c959e', '#3c444d', '', '']];
    const map = canvas(1024, 512, x => P.forEach(([back, ink, a, b], i) => { const X = i % 4 * 256, Y = (i >> 2) * 256; x.fillStyle = back; x.fillRect(X, Y, 256, 256); if (!a) { x.fillStyle = ink; x.fillRect(X + 124, Y, 8, 256); x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(X + 20, Y, 26, 256); x.fillRect(X + 170, Y, 26, 256); return; }
      x.strokeStyle = ink; x.lineWidth = 6; x.strokeRect(X + 12, Y + 12, 232, 232); x.fillStyle = ink; x.textAlign = 'center'; x.font = '700 46px Saira, system-ui, sans-serif'; x.fillText(a, X + 128, Y + 84, 216); x.fillText(b, X + 128, Y + 136, 216);
      if (i === 2) { x.beginPath(); x.moveTo(X + 34, Y + 160); for (let j = 1; j < 7; j++) x.lineTo(X + 34 + j * 31, Y + 160 + j * 9 + (j % 2) * 9); x.stroke(); } else { x.beginPath(); x.moveTo(X + 50, Y + 212); x.lineTo(X + 128, Y + 160); x.lineTo(X + 206, Y + 212); x.fill(); } })); pics.push(map);
    const k = sheet(), hang = (n, x, y, s, face, w = 1.5, h = 1.5) => { const u = n % 4 / 4, v = .5 - (n >> 2) / 2, a = -face * w / 2; side(k, [[x, y, s - a], [x, y, s + a], [x, y + h, s + a], [x, y + h, s - a]], [face, 0, 0], [[u, v], [u + .25, v], [u + .25, v + .5], [u, v + .5]]); };
    const T = PLAN.towers[0], room = n => PLAN.rooms.find(r => r.kind === n).lanes[0], o = room('office'), f = room('stairwell'), l = room('lobby');
    for (let i = 0; i < 6; i++) hang([0, 2, 5, 1, 3, 2][i], EAST - .03, along(o.line, o.s0 + 4 + i * 5.2) + 1.1, o.s0 + 4 + i * 5.2, -1, 1.7, 1.7);
    for (let s = o.s1 + 5, i = 0; s < l.s0 - 3; s += 7, i++) { hang([4, 6, 3][i % 3], EAST - .03, course.height(s, 20) + 1.2, s, -1, 1.2, 1.2); hang([1, 0, 2, 5][i % 4], 15 - .2, course.height(s, 10) + 1.3, s, -1, 2.2, 2.2); }
    for (let i = 0; i < 4; i++) hang(7, EAST - .03, along(l.line, l.s0 + 5 + i * 4.6) - .05, l.s0 + 5 + i * 4.6, -1, 2, 2.6);
    add(shape(k), new THREE.MeshPhongMaterial({ map, emissive: '#777777', emissiveMap: map, shininess: 8 }), false);
    // Loose paper all over the office floor.
    const paper = []; for (let i = 0; i < 90; i++) { const s = o.s0 + 2 + R() * 33, x = WALL + 1 + R() * (EAST - WALL - 2); paper.push([x, s, R() * 6]); } many(new THREE.BoxGeometry(.21, .004, .3), M('#ffffff', { emissive: '#4a4a48' }), paper, (q, [x, s, a]) => { q.position.set(x, course.height(s, x) + .02, s); q.rotation.set(.1 * Math.sin(a), a, .1); }, false);
  }
  { const put = (x, s, a) => folk.push([x, course.height(s, x), s, a]), r = n => PLAN.rooms.find(q => q.kind === n), o = r('office').lanes[0], l = r('lobby').lanes[0];
    for (const [s, x, k] of PLAN.queues) for (const d of [-.7, 0, .75]) put(x + (R() - .5) * .2, s + d, k * Math.PI / 2 + (R() - .5));
    // Two deep behind the shovelled walls, and across both ends of every crossing.
    for (const p of PLAN.pens) for (const d of [.4, 1]) for (let s = p.s0 + .5 + d / 3; s < p.s1 - .4; s += .62 + .5 * R()) put(p.x + p.face * d, s, p.face * Math.PI / 2 + (R() - .5) * .7);
    for (const c of PLAN.crossings) for (const k of [-1, 1]) for (let s = c - 7; s < c + 7; s += .8 + R()) put(k * (HALF + .9 + R()), s, -k * Math.PI / 2 + (R() - .5));
    for (let i = 0; i < 6; i++) put(EAST - .35, o.s0 + 6.6 + i * 4.8, -Math.PI / 2); for (let i = 0; i < 4; i++) put(EAST - .35, l.s0 + 3 + i * 4.6, -Math.PI / 2);
    for (const q of r('carPark').lanes.filter(q => q.x0 === WALL && q.x1 === EAST)) for (const d of [5, 7.2]) put(EAST - .35, q.s0 + d, -Math.PI / 2);
    for (let s = PLAN.park + 10; s < PLAN.finish + 20; s += 6 + 5 * R()) for (const k of [-1, 1]) if (Math.abs(s - PLAN.bridge - 3) > 6 && !inBlock(s, k * (HALF - 1), .4)) put(k * (HALF + 1.2), s, -k * Math.PI / 2); for (let i = 0; i < 7; i++) folk.push([-9 + 3 * i, at(PLAN.bridge) + 6.75, PLAN.bridge + .8, Math.PI]);
    const c = new THREE.Color(), pill = (r, h, x, y, z, a = 0) => new THREE.CapsuleGeometry(r, h, 1, 6).rotateX(a).translate(x, y, z), stand = (q, [x, y, z, a], i) => { q.position.set(x, y, z); q.rotation.y = a; q.scale.setScalar(.92 + .14 * (i * .37 % 1)); };
    many(weld([pill(.21, .5, 0, 1.13, 0), pill(.085, .42, -.24, 1.12, .03, -.12), pill(.085, .42, .24, 1.12, .03, -.12)]), M('#ffffff'), folk, (q, p, i, m) => { stand(q, p, i); m.setColorAt(i, c.set(['#d6452f', '#1d5fb8', '#efb52b', '#2f9a72', '#e8ebee', '#7c4fa3', '#30343b', '#c98a5a'][i * 5 % 8])); });
    many(weld([pill(.1, .55, -.11, .42, 0), pill(.1, .55, .11, .42, 0)]), M('#2c3036'), folk, stand);
    many(new THREE.SphereGeometry(.155, 9, 7).translate(0, 1.74, -.01), M('#ffffff'), folk, (q, p, i, m) => { stand(q, p, i); m.setColorAt(i, c.set(['#28304f', '#a8322a', '#3a2b22', '#d8a21b', '#2c3036'][i * 3 % 5])); }); many(new THREE.SphereGeometry(.125, 9, 7).translate(0, 1.68, .055), M('#ffffff'), folk, (q, p, i, m) => { stand(q, p, i); m.setColorAt(i, c.set(['#c99a78', '#8a5a3c', '#e0b794', '#5c3a28'][i * 7 % 4])); }); }
  /* Steam out of the street, soft grey puffs that never move much. A plain table of numbers for the picture, because painted see-through ones speckle on some phones. */
  { const N = 32, d = new Uint8Array(N * N * 4); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const r = Math.hypot(i - 15.5, j - 15.5) / 15.5, q = (j * N + i) * 4; d[q] = d[q + 1] = d[q + 2] = 255; d[q + 3] = 255 * Math.max(0, 1 - r) ** 2; } const map = new THREE.DataTexture(d, N, N); map.needsUpdate = true; pics.push(map);
    const p = []; for (const [x, s] of steam) for (let i = 0; i < 9; i++) p.push(x + .25 * i * Math.sin(i * 1.7), at(s) + .4 + i * .62, s + .2 * i); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ map, size: 3, transparent: true, opacity: dark ? .16 : .34, depthWrite: false, color: '#f2f5fa' })); m.frustumCulled = false; own.add(m); }
  return { dispose() { pics.forEach(t => t.dispose()); } };
}
