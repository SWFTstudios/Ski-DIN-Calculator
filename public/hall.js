/* The indoor snow hall: a white steel roof over the snow, panel walls, bright round lamps, the quad hung from the roof, moving carpets and
   the lodge at the bottom. Laid out like the park map of Big SNOW American Dream, drawn by us. All sizes are estimates: see docs/indoor-park.md.
   Walls and roof only show from the inside, so a camera that ends up outside still sees the ride. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;
export const CABLE = 8.4, TOP = -16; // the chairlift's rope above the snow, and where the hall begins
const RIDGE = 7, EAVE = 10.6, PEAK = 15.6, LOW = 8.6, BAY = 12, LAMPS = [-2.5, 9.5, 17.5];

function picture(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
// One bay of wall, six metres wide: insulated panels, two rails across them and the black crash mats along the snow.
const panels = () => picture(512, 1024, (x, w, h) => {
  x.fillStyle = '#d9dcdb'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 6; i++) { const a = i * w / 6; x.fillStyle = i % 2 ? '#d2d6d6' : '#dee1e0'; x.fillRect(a, 0, w / 6, h); x.fillStyle = '#aab1b3'; x.fillRect(a, 0, 3, h); x.fillStyle = '#eef0ef'; x.fillRect(a + 3, 0, 2, h); }
  for (const y of [.26, .56]) { x.fillStyle = '#eceeed'; x.fillRect(0, h * y, w, 14); x.fillStyle = '#9aa2a5'; x.fillRect(0, h * y + 14, w, 5); }
  x.fillStyle = '#c3b594'; x.fillRect(0, h * .80, w, h * .06); x.fillStyle = '#9c906f'; x.fillRect(0, h * .855, w, 4); // a plywood kick board
  for (let i = 0; i < 3; i++) { x.fillStyle = '#1b1e22'; x.fillRect(i * w / 3, h * .86, w / 3, h * .14); x.fillStyle = '#33383e'; x.fillRect(i * w / 3 + 3, h * .863, w / 3 - 6, 5); x.fillStyle = '#0c0e10'; x.fillRect(i * w / 3, h * .86, 3, h * .14); }
}, true);
const deck = () => picture(256, 256, (x, w, h) => { // ribbed steel roof sheets
  x.fillStyle = '#b4babb'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 16; i++) { const a = i * h / 16; x.fillStyle = '#c6cbcb'; x.fillRect(0, a, w, 7); x.fillStyle = '#969ea1'; x.fillRect(0, a + 11, w, 4); }
  x.fillStyle = '#8c9497'; x.fillRect(0, 0, 3, h);
}, true);
// The lodge end: brick, timber and lit windows, with the mall behind them.
const lodge = () => picture(1024, 256, (x, w, h) => {
  x.fillStyle = '#d4d7d6'; x.fillRect(0, 0, w, h); x.fillStyle = '#8b4a30'; x.fillRect(0, h * .34, w, h * .66);
  for (let r = 0; r < 22; r++) for (let i = 0; i < 52; i++) { x.fillStyle = ['#94523a', '#7f4129', '#a05c40', '#884730'][(i * 7 + r * 5 + (i * r) % 3) % 4]; x.fillRect(i * 20 + r % 2 * 10 - 10, h * .34 + r * 8, 19, 7); }
  x.fillStyle = '#4d3423'; x.fillRect(0, h * .32, w, 9); x.fillRect(0, h * .6, w, 6);
  for (let i = 0; i < 12; i++) { const a = 16 + i * 84; for (const [y, k] of [[.39, .18], [.65, .28]]) {
    if (y > .5 && i % 4 === 2) { x.fillStyle = '#26405f'; x.fillRect(a, h * .64, 62, h * .36); x.fillStyle = '#bcd6ea'; x.fillRect(a + 6, h * .68, 22, h * .2); x.fillRect(a + 34, h * .68, 22, h * .2); continue; }
    const g = x.createLinearGradient(0, h * y, 0, h * (y + k)); g.addColorStop(0, '#fff0c8'); g.addColorStop(1, '#e79a49'); x.fillStyle = '#4d3423'; x.fillRect(a - 4, h * y - 4, 70, h * k + 8); x.fillStyle = g; x.fillRect(a, h * y, 62, h * k);
    x.fillStyle = '#4d3423'; x.fillRect(a + 29, h * y, 4, h * k); x.fillStyle = 'rgba(70,40,24,.55)'; if (y > .5) for (let n = 0; n < 3; n++) { const p = a + 8 + (i * 13 + n * 21) % 48; x.fillRect(p, h * (y + k) - 26, 9, 26); x.beginPath(); x.arc(p + 4.5, h * (y + k) - 30, 5, 0, 7); x.fill(); } } }
});
const glowDot = () => picture(64, 64, x => { const r = x.createRadialGradient(32, 32, 0, 32, 32, 32); for (let i = 0; i <= 12; i++) { const k = i / 12; r.addColorStop(k, `rgba(${236 - 30 * k | 0},${245 - 14 * k | 0},255,${(1 - k) ** 3 * .75 + .25 * Math.exp(-60 * k * k)})`); } x.fillStyle = r; x.fillRect(0, 0, 64, 64); });

// Boxes, tubes and balls joined into one shape, so a whole crowd or a whole chairlift is one thing to draw.
export function weld(list, tones) { // `tones`: a colour for each piece
  const p = [], n = [], c = []; list.forEach((g, i) => { const f = g.index ? g.toNonIndexed() : g; p.push(...f.attributes.position.array); n.push(...f.attributes.normal.array); if (tones) for (let k = 0; k < f.attributes.position.count; k++) c.push(...tones[i]); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); if (tones) g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g;
}
const block = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), pill = (r, l, x, y, z, a = 0) => new THREE.CapsuleGeometry(r, l, 1, 6).rotateX(a).translate(x, y, z), ball = (r, x, y, z) => new THREE.SphereGeometry(r, 7, 5).translate(x, y, z);
/* Four-seat chairs: [shape, material, only on chairs with people]. Hung from the rope, facing up the hill. */
export function quadParts(M) {
  const seats = [-.84, -.28, .28, .84], some = [-.84, -.28, .84];
  return [
    [weld([block(.07, 1.3, .07, 0, -.6, 0), block(2.4, .07, .07, 0, -1.22, .1), ...[-1.18, 0, 1.18].map(x => block(.05, 1, .05, x, -1.7, .22)), block(2.4, .05, .05, 0, -2.0, -.5), block(2.3, .05, .05, 0, -2.75, -.62), ...[-.7, .7].map(x => block(.04, .78, .04, x, -2.37, -.56))]), M('#2c3138')],
    [weld(seats.flatMap(x => [block(.5, .07, .46, x, -2.2, -.04), block(.5, .5, .06, x, -1.86, .24)])), M('#23272d')],
    [weld(some.flatMap(x => [pill(.17, .36, x, -1.82, 0), pill(.09, .3, x - .19, -1.86, -.12, .7), pill(.09, .3, x + .19, -1.86, -.12, .7)]), [[1, 1, 1], [.3, .34, .42], [.95, .8, .5]].flatMap(c => [c, c, c])), M('#ffffff', { vertexColors: true }), 1],
    [weld(some.flatMap(x => [ball(.14, x, -1.34, -.02), pill(.09, .34, x - .1, -2.08, -.28, Math.PI / 2), pill(.09, .34, x + .1, -2.08, -.28, Math.PI / 2), pill(.08, .34, x - .1, -2.36, -.52), pill(.08, .34, x + .1, -2.36, -.52), block(.1, .04, 1.6, x - .1, -2.68, -.6), block(.1, .04, 1.6, x + .1, -2.68, -.6)])), M('#30353d'), 1]
  ];
}

export function makeHall({ course, all, ground, board, M, R }) {
  const { step, left, belts } = course.decor.hall, W = course.half(100), END = course.length + 8, own = new THREE.Group(), base = s => course.base(s), LIFT = course.decor.hall.lift; all.add(own);
  const near = s => { const k = ((s - TOP - 6) / BAY % 1 + 1) % 1; return Math.cos(k * 2 * Math.PI); }; // 1 under a row of lamps, -1 half way to the next
  const roofAt = x => x > RIDGE ? mix(PEAK, EAVE, (x - RIDGE) / (W - RIDGE)) : x > left ? mix(PEAK, EAVE, (RIDGE - x) / (RIDGE - left)) : mix(EAVE, LOW, (left - x) / (W + left));
  /* walls and roof */
  const skin = (map, tint) => ({ p: [], u: [], c: [], q: [], tint, m: new THREE.MeshBasicMaterial({ map, vertexColors: true }) }), wall = skin(panels(), .9), roof = skin(deck(), .94);
  const quad = (k, pts, uv, light, inside) => { // turned so that it faces `inside`
    const n = k.p.length / 3, [a, b, c] = pts, face = V().crossVectors(V().subVectors(b, a), V().subVectors(c, a)).dot(V().subVectors(inside, a)) > 0;
    pts.forEach((v, i) => { k.p.push(v.x, v.y, v.z); k.u.push(...uv[i]); const l = light[i] * k.tint; k.c.push(l * .985, l, l * 1.01); });
    k.q.push(...(face ? [n, n + 1, n + 2, n, n + 2, n + 3] : [n, n + 2, n + 1, n, n + 3, n + 2]));
  };
  for (let a = TOP; a < END; a += 3) {
    const b = Math.min(END, a + 3), A = base(a), B = base(b), low = a >= step, la = .9 + .1 * near(a), lb = .9 + .1 * near(b), mid = V(5, A + 5, a);
    for (const x of [low ? -W : left, W]) { const e = roofAt(x); quad(wall, [V(x, A - 1.2, a), V(x, B - 1.2, b), V(x, B + e, b), V(x, A + e, a)], [[a / 6, 0], [b / 6, 0], [b / 6, 1], [a / 6, 1]], [la, lb, lb * .8, la * .8], mid); }
    const xs = [...(low ? [-W, -16] : []), left, -1, RIDGE, 15, W];
    for (let i = 1; i < xs.length; i++) { const x = xs[i - 1], y = xs[i], g = roofAt(x), h = roofAt(y), l = (x, k) => (.66 + .07 * k) * (Math.abs(x) > W - 1 ? .9 : 1); quad(roof, [V(x, A + g, a), V(y, A + h, a), V(y, B + h, b), V(x, B + g, b)], [[x / 4, a / 4], [y / 4, a / 4], [y / 4, b / 4], [x / 4, b / 4]], [l(x, near(a)), l(y, near(a)), l(y, near(b)), l(x, near(b))], mid); }
  }
  const across = (s, a, b, facing, light) => { const y = base(s), xs = [a, ...[left, RIDGE].filter(x => x > a && x < b), b]; for (let i = 1; i < xs.length; i++) { const x = xs[i - 1], z = xs[i]; quad(wall, [V(x, y - 1.2, s), V(z, y - 1.2, s), V(z, y + roofAt(z), s), V(x, y + roofAt(x), s)], [[x / 6, 0], [z / 6, 0], [z / 6, 1], [x / 6, 1]], [light, light, light * .8, light * .8], V((x + z) / 2, y + 3, s + facing * 9)); } };
  across(TOP, left, W, 1, .86); across(step, -W, left, 1, .92); across(END, -W, W, -1, .9);
  for (const k of [wall, roof]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(k.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(k.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(k.c, 3)); g.setIndex(k.q); own.add(new THREE.Mesh(g, k.m)); }

  /* steel: a truss over every bay, beams along the hall, columns down the walls */
  const bars = [], bar = (a, b, w = .16, tone = .93) => bars.push([a, b, w, tone]), lamps = [];
  for (let s = TOP + 6; s < END - 2; s += BAY) {
    const y = base(s), low = s >= step, at = (x, h) => V(x, y + h, s), a = left, chord = EAVE - .35;
    bar(at(a, chord), at(W, chord), .24); bar(at(a, EAVE - .1), at(RIDGE, PEAK - .25), .24); bar(at(RIDGE, PEAK - .25), at(W, EAVE - .1), .24);
    const n = 8, foot = i => mix(a, W, i / n); for (let i = 1; i < n; i++) { const x = foot(i), t = roofAt(x) - .25; bar(at(x, chord), at(x, t), .11, .86); const to = foot(i < n / 2 ? i + 1 : i > n / 2 ? i - 1 : i); if (to !== x) bar(at(x, t), at(to, chord), .11, .84); }
    bar(at(W - .15, -1), at(W - .15, EAVE), .3, .9); bar(at(a + (low ? 0 : .15), low ? LOW : -1), at(a + (low ? 0 : .15), EAVE), .3, .9);
    if (low) { bar(at(-W, LOW - .35), at(a, EAVE - .35), .24); bar(at(-W + .15, -1), at(-W + .15, LOW), .3, .9); bar(at(-16, LOW + .5), at(-12.5, roofAt(-12.5) - .1), .11, .85); }
    // A pair of braces from each foot of the truss to the beam along the hall.
    if (s + BAY < END) { const z = s + BAY, yy = base(z); for (const x of [left + 4, W - 4]) bar(at(x, roofAt(x) - .3), V(x, yy + chord, z), .09, .82);
      for (const x of [left, 0, RIDGE, 14]) bar(at(x, roofAt(x) - .3), V(x, yy + roofAt(x) - .3, z), .14, .88); }
    for (const x of [...LAMPS, ...(low ? [-16] : [])]) lamps.push(V(x, y + (x < left ? LOW - .1 : chord - .55), s));
    // The rope hangs from the trusses here. There are no towers on the snow.
    for (const o of [-2.1, 2.1]) bar(at(LIFT + o, chord), at(LIFT + o, CABLE + .05), .13, .55); bar(at(LIFT - 2.3, CABLE + .5), at(LIFT + 2.3, CABLE + .5), .16, .55);
  }
  { const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: '#ffffff' }), bars.length), d = V(), o = new THREE.Object3D(), c = new THREE.Color();
    bars.forEach(([a, b, w, tone], i) => { o.position.addVectors(a, b).multiplyScalar(.5); d.subVectors(b, a); o.scale.set(w, d.length(), w); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.setRGB(tone, tone, tone * .99)); }); m.computeBoundingSphere(); own.add(m); }
  const many = (g, m, list, put) => { const x = new THREE.InstancedMesh(g, m, list.length), o = new THREE.Object3D(); list.forEach((l, i) => { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); put(o, l, i, x); o.updateMatrix(); x.setMatrixAt(i, o.matrix); }); x.computeBoundingSphere(); own.add(x); return x; };
  /* lamps: a hood, a bright disc and a soft halo */
  many(new THREE.CylinderGeometry(.12, .36, .42, 12).translate(0, .24, 0), M('#8b9396'), lamps, (o, l) => o.position.copy(l));
  many(new THREE.CylinderGeometry(.34, .34, .06, 14), new THREE.MeshBasicMaterial({ color: '#f4faff', fog: false }), lamps, (o, l) => o.position.copy(l));
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(lamps.flatMap(l => [l.x, l.y - .1, l.z]), 3)); own.add(new THREE.Points(g, new THREE.PointsMaterial({ map: glowDot(), size: 3.4, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }))); }

  /* cold air units along the park wall, joined by a black pipe, and snow guns up in the roof */
  const units = []; for (let s = TOP + 24; s < END - 20; s += 36) units.push(s);
  const onWall = (o, s) => o.position.set(W - .75, base(s) + 8.1, s);
  many(new THREE.BoxGeometry(1.3, 1.5, 4.4), M('#c3c9ca'), units, onWall);
  many(weld([-1.1, 1.1].map(z => new THREE.CylinderGeometry(.58, .58, .08, 18).rotateZ(Math.PI / 2).translate(-.67, 0, z))), M('#23282d'), units, onWall);
  { const p = []; for (let s = TOP; s < END; s += 12) p.push(V(W - .5, base(s) + 9.3, s)); own.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), p.length * 2, .16, 6), M('#2a2e33'))); }
  many(weld([new THREE.CylinderGeometry(.34, .26, .8, 12).rotateX(1.1), block(.06, 1, .06, 0, .7, 0)]), M('#e8c93a'), [40, 112, 184, 256], (o, s) => o.position.set(1, base(s) + EAVE - 1.4, s));

  /* the quad's two stations, and a deck under the top one */
  const box = (w, h, d, colour, x, s, y) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(colour)); b.position.set(x, base(s) + y, s); b.castShadow = b.receiveShadow = true; own.add(b); return b; };
  const { from, to } = course.decor.hall.quad; for (const s of [from, to]) { box(5.6, 1.5, 6, '#59626b', LIFT, s, CABLE + .7); box(5.7, .3, 6.1, '#1d5fb8', LIFT, s, CABLE + .1); for (const x of [-2.3, 2.3]) box(.4, CABLE, .4, '#8d969b', LIFT + x, s + (s === from ? -2 : 2), CABLE / 2); }
  box(3, 2.2, 2.4, '#e4e7e6', LIFT - 5.2, to + 3, 1.1); box(2.6, .9, .1, '#33526e', LIFT - 5.2, to + 1.78, 1.5); // the lift operator's hut

  /* moving carpets for the learners */
  for (const [a, b, x] of belts) { const strip = (w, up, m) => { const p = [], q = []; for (let s = a, i = 0; s <= b; s += 3, i++) { const y = ground(s, x) + up; p.push(x - w, y, s, x + w, y, s); if (i) { const k = i * 2; q.push(k - 2, k, k - 1, k - 1, k, k + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(q); g.computeVertexNormals(); own.add(new THREE.Mesh(g, m)); };
    strip(.62, .12, M('#1d5fb8', { side: THREE.DoubleSide })); strip(.42, .16, M('#191c20', { side: THREE.DoubleSide })); box(1.7, .7, 1.2, '#59626b', x, a - .6, .3); box(1.7, .7, 1.2, '#59626b', x, b + .6, .3); }

  /* people: riding the carpets, queueing for the quad, standing about by the lodge */
  const folk = []; for (const [a, b, x] of belts) for (let s = a + 6 + 8 * R(); s < b - 4; s += 9 + 12 * R()) folk.push([s, x, Math.PI, 1]);
  for (let i = 0; i < 9; i++) folk.push([to + 9 + 2.1 * (i / 3 | 0) + .5 * R(), LIFT - 1.2 + 1.2 * (i % 3) + .3 * R(), Math.PI + .5 * (R() - .5)]); for (let i = 0; i < 12; i++) { const x = -20 + 40 * R(); folk.push([course.finish + 62 + 34 * R(), Math.abs(x) < 4 ? x + 8 : x, 6.3 * R()]); }
  const wearing = ['#d6452f', '#1d5fb8', '#efb52b', '#2f9a72', '#e8ebee', '#23272d', '#7c4fa3', '#e07fa0'], tint = new THREE.Color(), stand = (o, [s, x, a]) => { o.position.set(x, ground(s, x), s); o.rotation.y = a; o.scale.setScalar(.86 + .16 * ((s * 7.3) % 1)); };
  const coat = many(weld([pill(.21, .42, 0, 1.17, 0), pill(.08, .42, -.27, 1.12, .06, -.25), pill(.08, .42, .27, 1.12, .06, -.25)]), M('#ffffff'), folk, (o, l, i, m) => { stand(o, l); m.setColorAt(i, tint.set(wearing[(i * 5 + 3) % 8])); }); coat.castShadow = true;
  many(weld([pill(.1, .6, -.11, .45, 0), pill(.1, .6, .11, .45, 0), ball(.145, 0, 1.68, 0), block(.1, .04, 1.65, -.12, .04, .05), block(.1, .04, 1.65, .12, .04, .05)]), M('#2b3038'), folk, stand).castShadow = true;

  /* the lodge across the far end, and signs of our own */
  const front = new THREE.Mesh(new THREE.PlaneGeometry(W * 2 - .8, 11), new THREE.MeshBasicMaterial({ map: lodge() })); front.rotation.y = Math.PI; front.position.set(0, base(END) + 5.4, END - .35); own.add(front);
  box(W * 2 - 4, .35, 5, '#8a6240', 0, END - 3, .1);
  const hang = (text, sub, w, h, back, x, y, s, turn = Math.PI) => { const b = board(text, w, h, back, '#ffffff', sub); b.position.set(x, base(s) + y, s); b.rotation.y = turn; own.add(b); };
  hang('WARM UP LODGE', '', 11, 1.5, '#3a2a1e', 0, 9.6, END - .6);
  hang('NEW JERSEY', 'Real snow. All year.', 12, 4.2, '#1d4f91', (left - W) / 2, 5.6, step + .3, 0); hang('PARK CREW', '', 7, 1.6, '#1d4f91', RIDGE, 6, TOP + .3, 0);
  for (const s of [course.finish]) { hang('FINISH', 'Slow zone', 13, 1.9, '#1d4f91', 13, 8.6, s - 1.2); }

  // How brightly the lamps light the snow at a spot: a soft pool under each row, dimmer by the walls and between the trusses.
  const pool = (s, x) => .83 + .07 * near(s) * (.6 + .4 * Math.cos((x - 3.5) * Math.PI / 6.5)) + .06 * (1 - (x / W) ** 2);
  return { pool, dispose() { own.traverse(o => { for (const m of [].concat(o.material || [])) { m.map?.dispose(); m.dispose(); } }); } };
}
