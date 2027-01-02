/* What free roam looks like. The mountain is far too big to build at once, so three layers follow you: fine snow close by, coarser snow out to
   the haze, and a rough shape of the whole mountain under that. Trees, lifts and signs come and go the same way. The shapes are in roam.js. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import { floodlights, makeFirs, noise, snowMaterials, trailPoles } from './mountain.js';
import { RICH } from './rich.js';
import { cover } from './powder.js';
import { onSquare } from './prints.js';
import { drawJib } from './jibs.js';
import { CELL } from './roam.js';
import { makeWildview } from './wildview.js';
import { peakProps, rocky } from './peaksview.js';
import { makeVillages } from './villageview.js';
import { liftLine } from './liftline.js';
import { partsOf } from './chairs.js';
const FINE = 48, MID = 192, NEAR = 70, PARTS = MID / FINE; // metres: the side of each kind of square, and how far fine snow reaches
const INK = { green: '#1c9a55', blue: '#1f63e0', black: '#1b1f2a', double: '#1b1f2a' };
const ease_ = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, WHITE = [1, 1, 1], clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;

export function makeRoam(course, dark) {
  const all = new THREE.Group(), see = course.decor.see, M = (c, o) => new THREE.MeshPhongMaterial({ color: c, specular: '#222831', shininess: 30, ...o });
  const mats = snowMaterials(), side = course.wide, add = m => { all.add(m); return m; }, drop = m => { m.removeFromParent(); m.geometry?.dispose(); };
  /* By night the named trails are floodlit, a lamp at every third point along them, and the moon does for the rest. `glow` is the light that falls
     on a spot: warm white under the lamps, blue in the woods. The same way of painting it as on the single trails (mountain.js). */
  const EVERY = 3, STEP = 14; let glow = null;
  if (dark) { const at = { s: 0, x: 0, c: null }; glow = (s, x) => {
    if (at.c && at.s === s && at.x === x) return at.c; const n = course.near(s, x); let l = 0;
    if (n && n.t.title) { const u = (n.i - 1 + n.k) / EVERY, a = (u - Math.floor(u)) * EVERY * STEP / 15, b = (EVERY * STEP / 15) - a, w = Math.max(8, n.half) + 6, k = 1.1 * ((n.off - 3) / w) ** 2; l = 1 - Math.exp(-2.2 * (1 / (1 + a * a + k) ** 2 + 1 / (1 + b * b + k) ** 2)); }
    at.s = s; at.x = x; return at.c = [.15 + .83 * l, .20 + .78 * l, .33 + .64 * l]; }; }
  /* One square of snow. The slope at each corner is measured, not averaged from the triangles, so squares meet without a seam. `skirt` hangs
     a little snow off the edges to hide the step to coarser snow. */
  const top = (s, x) => course.height(s, x) + cover(course.snow(s, x), s, x); // deep snow lies on top of the firm hill (powder.js)
  // The walls of a halfpipe are far too steep for squares, so the snow under one is drawn flat and the pipe itself is a shape of its own on top.
  const inPipe = (s, x) => course.pipes.some(f => s > f.s + .5 && s < f.s + f.end - .5 && Math.abs(x - f.x) < f.half + 6), bed = (s, x, size = FINE) => inPipe(s, x) ? course.ground(s, x) - .8 : heaped(s, x) ? course.ground(s, x) - (size > FINE ? .05 : .5) : top(s, x);
  /* A booter somebody dug (dig.js) is far too small and sharp for these squares, so it has a finer mesh of its own, and the snow under it is out of the way. */
  const works = course.works, heaped = (s, x) => works.near(s, x).some(o => { const f = works.shape(o.id); if (!f) return false; const a = s - f.s, b = x - f.x, u = a * f.c + b * f.n; return u > -1.6 && u < f.end && Math.abs(b * f.c - a * f.n) < f.width / 2 + 1.3; });
  function pile(f) {
    const D = .2, a = Math.ceil((f.end + 4.4) / D), W = f.width / 2 + 2.5, b = Math.ceil(2 * W / D), pos = [], uv = [], col = [], soft = [], q = [];
    for (let i = 0; i <= a; i++) for (let j = 0; j <= b; j++) {
      const u = -3 + i * D, v = -W + j * D, s = f.s + u * f.c - v * f.n, x = f.x + u * f.n + v * f.c, h = course.lump(s, x), rim = i === 0 || j === 0 || i === a || j === b, side = Math.max(ease_((Math.abs(v) - f.width / 2 + .15) / .4), ease_((u - f.lip - .1) / .3)) * Math.min(1, h * 3); // the sides and the back are as the shovel left them, the ramp is patted smooth
      const lumpy = (noise(s * 5.1, x * 4.7) - .5) * .16 * side + (noise(s * 13, x * 12) - .5) * .05 * side, t = glow ? glow(s, x) : WHITE, k = .985 - .05 * side * noise(s * 7, x * 7);
      pos.push(x, top(s, x) + lumpy + (rim ? -.12 : .012), s); uv.push(v / 2.4, u / 2.4); col.push(k * .97 * t[0], k * .985 * t[1], k * t[2]); soft.push(side * .3);
      if (i && j) { const n = i * (b + 1) + j; q.push(n - b - 2, n - 1, n - b - 1, n - b - 1, n - 1, n); }
    }
    const g = new THREE.BufferGeometry(); for (const [name, list, w] of [['position', pos, 3], ['uv', uv, 2], ['color', col, 3], ['soft', soft, 1]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, w)); g.setIndex(q); g.computeVertexNormals();
    // The mesh is laid out along the ramp, so it can be the other way round from the squares: up is always up.
    if (g.attributes.normal.getY(Math.floor(pos.length / 6)) < 0) { for (let i = 0; i < q.length; i += 3) [q[i + 1], q[i + 2]] = [q[i + 2], q[i + 1]]; g.setIndex(q); g.computeVertexNormals(); }
    const o = new THREE.Mesh(g, mats[0]); o.receiveShadow = o.castShadow = true; o.renderOrder = 2; return add(o);
  }
  function tube(f) {
    const n = 110, xs = f.columns(n, 25), pos = [], uv = [], col = [], soft = [], q = [], W = xs.length; let j = 0;
    for (let d = 0; d <= f.end + .01; d += Math.min(1.5, Math.max(.01, f.end - d)), j++) { let along = 0, was = 0; for (let i = 0; i < W; i++) {
      const s = f.s + d, x = f.x + xs[i], y = top(s, x) + .03, wide = i ? xs[i] - xs[i - 1] : 0, rise = i ? Math.abs(y - was) / Math.max(.01, wide) : 0; along += i ? Math.hypot(wide, y - was) : 0; was = y;
      const cut = Math.abs(xs[i]) < 20 ? 1 - .2 * Math.min(1, rise / 1.6) - .13 * noise(along * 1.9, s * .015 + 5) * Math.min(1, rise * 2) : 1, t = glow ? glow(s, x) : WHITE; pos.push(x, y, s); uv.push(along / 2.4, s / 2.4); col.push(cut * .975 * (.6 + .4 * cut) * t[0], cut * .988 * (.8 + .2 * cut) * t[1], cut * t[2]); soft.push(0);
      if (i && j) { const k = j * W + i; q.push(k - W - 1, k - 1, k - W, k - W, k - 1, k); } } if (d >= f.end) break; }
    const g = new THREE.BufferGeometry(); for (const [name, list, w] of [['position', pos, 3], ['uv', uv, 2], ['color', col, 3], ['soft', soft, 1]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, w)); g.setIndex(q); g.computeVertexNormals();
    const o = new THREE.Mesh(g, mats[0]); o.receiveShadow = true; o.renderOrder = 2; return o;
  }
  function sheet(s0, x0, size, n, skirt = 0) {
    const d = size / n, W = n + 3, Y = new Float32Array(W * W), pos = [], nor = [], uv = [], col = [], groomed = [], wild = [];
    for (let i = 0; i < W; i++) for (let j = 0; j < W; j++) Y[i * W + j] = bed(s0 + (i - 1) * d, x0 + (j - 1) * d, size);
    const m = course.near(s0 + size / 2, x0 + size / 2, null, true), way = m ? m.t.dir[m.i] : 0, c = Math.cos(way), e = Math.sin(way), soft = new Float32Array((n + 1) ** 2); // the groomer's ridges run along the trail
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
      const s = s0 + i * d, x = x0 + j * d, k = (i + 1) * W + j + 1, a = (Y[k + 1] - Y[k - 1]) / 2 / d, b = (Y[k + W] - Y[k - W]) / 2 / d, l = Math.hypot(a, b, 1), f = soft[i * (n + 1) + j] = wild ? Math.max(.8, course.snow(s, x)) : course.snow(s, x); // where nobody has been there are no old tracks to draw
      pos.push(x, Y[k], s); nor.push(-a / l, 1 / l, -b / l); uv.push((x * c - s * e) / 2.4, (s * c + x * e) / 2.4);
      const shade = 1 - (size > FINE ? .3 : .08) * course.woods(s, x) * Math.min(1, f * 2), v = (f > .3 ? .985 : 1 - .05 * noise(s * .33, x * .5)) * shade, lip = size > FINE ? 0 : Math.max(Math.min(1, course.lump(s, x)), course.trod(s, x) ? .8 * (1 - course.trod(s, x).deep) : 0), rock = course.made ? rocky(course, s, x) : wide && course.land.inside(s, x) < 1 ? wide.stone(s, x, l) : null; const t = glow ? glow(s, x) : WHITE; if (rock) col.push(...rock.map((r, i) => mix(v * [.975, .988, 1][i], r, rock.k) * t[i])); else col.push(v * (.975 - .2 * lip) * t[0], v * (.988 - .11 * lip) * t[1], v * t[2]);
    }
    // The skirt goes straight down from the edge, all the way round. The edge itself stays where the snow is, or there would be a dip to step in.
    const rim = []; if (skirt) { for (let j = n; j > 0; j--) rim.push(j); for (let i = 0; i < n; i++) rim.push(i * (n + 1)); for (let j = 0; j < n; j++) rim.push(n * (n + 1) + j); for (let i = n; i > 0; i--) rim.push(i * (n + 1) + n); }
    for (const a of rim) { const copy = (l, w) => l.push(...l.slice(a * w, a * w + w)); copy(pos, 3); pos[pos.length - 2] -= skirt; copy(nor, 3); copy(uv, 2); copy(col, 3); }
    const under = (n + 1) ** 2, softs = [...soft, ...rim.map(a => soft[a])];
    const g = new THREE.BufferGeometry(); for (const [name, list, w] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3], ['soft', softs, 1]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, w));
    g.grid = { s0, x0, d, n, soft, rim, under };
    // `gaps` are the parts that finer snow covers now.
    g.fill = gaps => {
      groomed.length = wild.length = 0; const q = n / PARTS;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { if (gaps?.has((i / q | 0) * PARTS + (j / q | 0))) continue; const a = i * (n + 1) + j, b = a + n + 1; (Math.min(soft[a], soft[b + 1]) < .32 ? groomed : wild).push(a, b, a + 1, a + 1, b, b + 1); }
      rim.forEach((a, i) => { const e = (i + 1) % rim.length, b = rim[e]; (soft[a] < .32 ? groomed : wild).push(a, under + i, b, b, under + i, under + e); });
      g.setIndex([...groomed, ...wild]); g.clearGroups(); g.addGroup(0, groomed.length, 0); g.addGroup(groomed.length, wild.length, 1);
    };
    g.fill(); g.computeBoundingSphere(); const o = new THREE.Mesh(g, mats); o.receiveShadow = size === FINE; o.renderOrder = 2; /* after everything else: see powder.js */ return add(o);
  }
  // Squares are counted from this corner, so none ever has a number below zero. The corner itself is a whole number of squares from where the mountain begins.
  const [S0, S1, X0, X1] = course.ends, O = [Math.floor(S0 / MID) * MID, Math.floor((X0 + side) / MID) * MID - side];
  // Bare rock where it is too steep for snow to lie, out on the land around the resorts. The same places as on the far mountains.
  const wide = course.land ? makeWildview(course) : null; if (wide) { const was = wide.group.parent; if (!was) all.add(wide.group); }
  // The whole mountain in 48 metre steps, a little lower than it is so it never shows through, with its forests painted on.
  if (!wide) {
    // Made-up ground has craters and cracks narrower than these steps, so the lowest snow nearby counts.
    const low = course.made ? (s, x) => { let y = 1e9; for (const a of [-20, -10, 0, 10, 20]) for (const b of [-20, -10, 0, 10, 20]) y = Math.min(y, course.ground(s + a, x + b)); return y; } : course.ground;
    const D = course.made ? 32 : 48, a = Math.ceil((S1 - S0) / D), b = Math.ceil((X1 - X0) / D), pos = [], nor = [], col = [], q = [];
    for (let i = 0; i <= a; i++) for (let j = 0; j <= b; j++) {
      const s = i * D + S0, x = j * D + X0, k = [(course.ground(s, x + D) - course.ground(s, x - D)) / 2 / D, (course.ground(s + D, x) - course.ground(s - D, x)) / 2 / D], l = Math.hypot(...k, 1), w = clamp(course.woods(s, x) * 1.15) * .86, edge = Math.min(s - S0, S1 - s, x - X0, X1 - x);
      pos.push(x, low(s, x) - 5 - Math.max(0, 90 - edge) * 2, s); nor.push(-k[0] / l, 1 / l, -k[1] / l); const t = glow ? glow(s, x) : WHITE, rock = course.made ? rocky(course, s, x) : null; col.push(...[[.97, .12], [.98, .19], [1, .24]].map(([a, b], i) => mix(rock ? mix(a, rock[i], rock.k) : a, b, w) * t[i]));
      if (i && j) { const u = i * (b + 1) + j; q.push(u - b - 2, u - 1, u - b - 1, u - b - 1, u - 1, u); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(q);
    add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })));
  }

  /* trees: every one near you, the same ones you can ride into. Far off, one bigger tree stands for nine. */
  function wood(s0, x0, size, every) {
    const list = [], a = Math.round(s0 / CELL), b = Math.round((x0 + side) / CELL), n = size / CELL;
    for (let i = 0; i < n; i += every) for (let j = 0; j < n; j += every) { const t = course.tree(a + i, b + j); if (t) list.push({ x: t.x, z: t.s, y: course.ground(t.s, t.x) - .3, k: t.k * (every > 1 ? 1.35 : 1), w: every > 1 ? 2.2 : 1, a: t.a, c: glow?.(t.s, t.x) }); }
    const g = new THREE.Group(); makeFirs(list, g, every === 1, !!course.decor.laden, RICH.leafless); return add(g);
  }

  /* Who it all has to be there for: you, or in split screen everyone on this screen, and they can be a mountain apart. `here` is the first of them. */
  let here = { s: 0, x: 0 }, eyes = [here], watched = null; const gap = (s, x) => { let d = 1e9; for (const e of eyes) d = Math.min(d, Math.hypot(s - e.s, x - e.x)); return d; };
  /* lifts: towers and cables all stand from the start, chairs only near you */
  const steel = M('#39424f'), pads = M('#f06a1f'), d = new THREE.Object3D(), lines = course.lifts.filter(l => !l.carpet).map(l => liftLine(course, l));
  const posts = lines.flatMap(l => l.pts.map((p, i) => ({ p, l, end: i === 0 || i === l.pts.length - 1 }))), many = (g, m, put, list = posts) => { const x = new THREE.InstancedMesh(g, m, list.length); list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.l.way, 0); d.scale.set(1, 1, 1); put(o); d.updateMatrix(); x.setMatrixAt(i, d.matrix); }); x.castShadow = true; x.computeBoundingSphere(); add(x); };
  many(new THREE.CylinderGeometry(.2, .26, 1, 10).translate(0, -.5, 0), steel, o => { d.scale.y = o.p[1] - course.ground(o.p[2], o.p[0]) + .5; });
  many(new THREE.CylinderGeometry(.36, .36, 1.9, 10).translate(0, .95, 0), pads, o => { d.position.y = course.ground(o.p[2], o.p[0]) - .1; });
  many(new THREE.BoxGeometry(4.6, .24, .34), steel, o => { d.position.y += .16; });
  // The big wheel the cable goes round at each end, under its housing.
  { const ends = posts.filter(o => o.end); if (ends.length) { many(new THREE.CylinderGeometry(2.1, 2.1, .16, 40), steel, () => {}, ends); many(new THREE.CylinderGeometry(1.5, 1.75, .5, 6).translate(0, .5, 0), M('#eef3f6'), () => {}, ends); } }
  { const p = []; for (const l of lines) { const round = [], n = 10; for (let i = 0; i < l.pts.length; i++) round.push(l.go(l.along[i] - 1e-6 * (i === l.pts.length - 1)).at); for (let i = 1; i <= n; i++) round.push(l.go(l.long + l.turn * i / n).at); for (let i = l.pts.length - 2; i >= 0; i--) round.push(l.go(l.long * 2 + l.turn - l.along[i]).at); for (let i = 1; i <= n; i++) round.push(l.go(l.long * 2 + l.turn + l.turn * i / n - 1e-6).at);
    for (let i = 1; i < round.length; i++) p.push(...round[i - 1], ...round[i]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#26303f' }))); }
  // Chairs, or cabins on a gondola. The one you ride up on is drawn by rideup.js, and the rest of its line keeps step with it.
  const kinds = [false, true].filter(cabin => lines.some(l => l.cabin === cabin)).map(cabin => ({ cabin, n: 0, most: cabin ? 90 : 200, parts: partsOf(cabin, true).map(([g, color, glass]) => { const x = new THREE.InstancedMesh(g, M(color, glass ? { transparent: true, opacity: glass, depthWrite: false } : { side: THREE.DoubleSide }), cabin ? 90 : 200); x.frustumCulled = false; return add(x); }) }));
  function ride(clock) {
    const R = 420, mine = course.view?.lift; for (const k of kinds) k.n = 0;
    if (course.view) { course.view.lines = lines; course.view.phase = l => mine?.name === l.l ? mine.d : clock * l.speed; } // for the ears (liftsound.js)
    for (const { s, x } of eyes) for (const l of lines) {
      const o = l.l, c = Math.cos(o.way), e = Math.sin(o.way), u = (s - o.foot[0]) * c + (x - o.foot[1]) * e, off = Math.abs((x - o.foot[1]) * c - (s - o.foot[0]) * e); if (off > R || u < -R || u > l.long + R) continue;
      const K = kinds.find(k => k.cabin === l.cabin), m = Math.sqrt(R * R - off * off), lo = u - m, hi = u + m, on = mine?.name === o ? mine.d : null, first = on ?? clock * l.speed, down = l.long * 2 + l.turn;
      for (const [from, to] of [[Math.max(0, lo), hi >= l.long ? l.long + l.turn : hi], [down - Math.min(l.long, hi), lo <= 0 ? l.loop : down - lo]])
        for (let i = Math.ceil((from - first) / l.gap); K.n < K.most; i++) { const at = first + i * l.gap; if (at >= to) break; if (on !== null && Math.abs(at - on) < 1) continue;
          const g = l.go(at); d.position.set(...g.at); d.rotation.set(0, g.yaw, 0); d.scale.set(1, 1, 1); d.updateMatrix(); for (const q of K.parts) q.setMatrixAt(K.n, d.matrix); K.n++; }
    }
    for (const k of kinds) for (const q of k.parts) { q.count = k.n; q.instanceMatrix.needsUpdate = true; }
  }

  /* signs at the top of each trail, a hut at each end of a lift, and a lodge at the foot */
  const box = (w, h, l, m, x, y, z, g) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; g.add(b); return b; }, wood_ = M('#6d4a33'), white = M('#f4f8ff');
  const board = (text, back, w, h, sub) => {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.round(512 * h / w); const x = cv.getContext('2d'), H = cv.height; x.fillStyle = back; x.fillRect(0, 0, 512, H); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    let z = H * (sub ? .44 : .6); do x.font = `700 ${z}px Saira, system-ui, sans-serif`; while (x.measureText(text).width > 470 && (z -= 4)); x.fillText(text, 256, H * (sub ? .38 : .53)); if (sub) { x.font = `600 ${H * .2}px system-ui, sans-serif`; x.fillText(sub, 256, H * .77); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const b = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t })); b.rotation.y = Math.PI; b.sign = t; return b;
  };
  // The hut at the top stands on the side where it is least in the way of anyone setting off.
  const hutSide = l => { const p = l.pts.at(-1), room = k => { const s = p[2] + 2 * l.on[2] + 11 * k * l.wide[2], x = p[0] + 2 * l.on[0] + 11 * k * l.wide[0]; let least = 99; for (const o of course.spots) if (Math.hypot(o.s - s, o.x - x) < 50) for (let d = 0; d < 30; d += 3) least = Math.min(least, Math.hypot(o.s + d * Math.cos(o.base) - s, o.x + d * Math.sin(o.base) - x)); return least; }; return room(1) >= room(-1) ? 1 : -1; };
  const hut = (g, w, h, l, wall) => { box(w, h, l, wall, 0, h / 2 - .4, 0, g); box(w + 1, .5, l + 1, white, 0, h - .1, 0, g); };
  const wild = !!course.decor.wild; // backcountry: no signs, no poles, no lamps
  const props = [...course.trails.filter(t => t.title && !wild).map(t => ({ s: t.p[2][0], x: t.p[2][1], far: 170, make() {
    const g = new THREE.Group(), a = t.dir[2], off = t.r[2] + 1.2, s = this.s + Math.sin(a) * off, x = this.x - Math.cos(a) * off; g.position.set(x, course.ground(s, x), s); g.rotation.y = a;
    for (const k of [-.9, .9]) box(.09, 2.3, .09, wood_, k, 1.1, 0, g); box(2.3, 1.1, .08, wood_, 0, 1.9, 0, g); const b = board(t.title.toUpperCase(), t.kind === 'park' ? '#e07a12' : INK[t.level] || INK.blue, 2.2, 1, t.level === 'double' ? '◆◆ Experts only' : t.kind === 'glade' ? 'Through the trees' : t.level === 'black' ? '◆ Advanced' : ''); b.position.set(0, 1.9, -.07); g.add(b); return g; } })),
  ...lines.flatMap(l => [0, 1].map(top => ({ s: (top ? l.pts.at(-1) : l.pts[0])[2], x: (top ? l.pts.at(-1) : l.pts[0])[0], far: 700, make() {
    const g = new THREE.Group(), c = Math.cos(l.way), e = Math.sin(l.way), k = top ? 2 : -2, w = top ? 11 * hutSide(l) : 9, s = this.s + c * k - e * w, x = this.x + e * k + c * w;/* beside the lift, not where riders step off or ski in to the village */ g.position.set(x, course.ground(s, x), s); g.rotation.y = l.way; hut(g, 5.4, 4, 4.4, M(top ? '#8a2f22' : '#4d5b70')); const b = board(l.name.toUpperCase(), '#173a8f', 5, 1, top ? '' : 'Stop here to ride up'); b.position.set(0, 2.7, -2.25); g.add(b); const b2 = b.clone(); b2.rotation.y = 0; b2.position.z = 2.25; g.add(b2); return g; } })))];
  const town = makeVillages(course.village && { ...course.village, bases: [...course.village.bases, ...course.village.hoods || []] }, { ground: top, dark: !!dark }); all.add(town.group);

  /* Poles down both edges of every trail in its color, the ones near you. None where another trail crosses, so the way across stays open. */
  // A path has a board somebody painted by hand, nailed to a post at its start. A lane through cabins has a bigger one.
  for (const t of course.paths) props.push({ s: t.p[2][0], x: t.p[2][1], far: t.hood ? 260 : 120, make() {
    const g = new THREE.Group(), a = t.dir[2], off = t.half[0] + 1, s = this.s + Math.sin(a) * off, x = this.x - Math.cos(a) * off, w = t.hood ? 2.6 : 1.5, y = t.hood ? 2 : 1.45; g.position.set(x, top(s, x), s); g.rotation.y = a;
    for (const k of t.hood ? [-1, 1] : [0]) box(.11, y + .9, .11, wood_, k * w * .4, y / 2 - .1, .06, g); const b = board(t.name, t.hood ? '#4b2f1d' : '#8a5f3c', w, w * .27); b.position.set(0, y, -.02); b.rotation.z = t.hood ? 0 : .06; g.add(b); return g; } });
  const edges = course.trails.filter(t => t.title && !wild).flatMap(t => { const out = []; for (let i = 3; i < t.p.length - 1; i += 3) for (const k of [-1, 1]) {
    const off = k * ((k > 0 ? t.l[i] : t.r[i]) + .9), s = t.p[i][0] - Math.sin(t.dir[i]) * off, x = t.p[i][1] + Math.cos(t.dir[i]) * off, n = course.near(s, x); if (n && n.t !== t && n.edge < 1.5 || course.lump(s, x) > .05 || course.block(s, x)?.r > .5) continue;
    out.push({ s, x, way: t.dir[i], level: t.kind === 'park' || t.kind === 'pipe' ? 'park' : t.level }); } return out; });
  const stakes = add(trailPoles([], 840)); let staked = [];
  function stake() { if (staked.length === eyes.length && eyes.every((e, i) => Math.hypot(e.s - staked[i].s, e.x - staked[i].x) < 40)) return; staked = eyes.map(e => ({ s: e.s, x: e.x }));
    lamps?.put(lights.map(o => [gap(o.s, o.x), o]).filter(o => o[0] < 420).map(([, o]) => o));
    stakes.put(edges.map(o => [gap(o.s, o.x), o]).filter(o => o[0] < 280).sort((a, b) => a[0] - b[0]).map(([, o]) => (o.p ||= new THREE.Vector3(o.x, course.height(o.s, o.x), o.s), o))); }
  // The lamps stand on the left, clear of the open snow. Every one of them glows from afar; the poles are only the ones near you.
  const lights = !dark || wild ? [] : course.trails.filter(t => t.title).flatMap(t => { const out = []; for (let i = 0; i < t.p.length; i += EVERY) { const off = t.l[i] + 3.4, s = t.p[i][0] - Math.sin(t.dir[i]) * off, x = t.p[i][1] + Math.cos(t.dir[i]) * off, n = course.near(s, x); if (n && n.t !== t && n.edge < 1.5) continue; out.push({ s, x, way: t.dir[i], p: new THREE.Vector3(x, course.ground(s, x), s) }); } return out; });
  const lamps = lights.length ? add(floodlights(lights)) : null;
  for (const f of course.rails) props.push({ s: f.s, x: f.x, far: f.giant ? 520 + f.end : 190, make: () => drawJib(f, course.height) });
  if (course.made) props.push(...peakProps(course));
  for (const f of course.pipes) props.push({ s: f.s + f.end / 2, x: f.x, far: see + f.end / 2, make: () => tube(f) });

  /* ---------- what is there now ---------- */
  const fine = new Map(), mid = new Map(), trees = new Map(), few = new Map();
  let clock = 0, busy = 0;
  const away = (s0, x0, size) => { let d = 1e9; for (const e of eyes) d = Math.min(d, Math.hypot(Math.max(s0 - e.s, 0, e.s - s0 - size), Math.max(x0 - e.x, 0, e.x - x0 - size))); return d; }; // metres from you, or whoever is nearest, to a square
  // Squares of one size within `far`, nearest first.
  function around(size, far) {
    const out = [], seen = eyes.length > 1 ? new Set() : null; for (const e of eyes) { const u = e.s - O[0], v = e.x - O[1]; for (let i = Math.max(0, Math.floor((u - far) / size)); i <= (u + far) / size; i++) for (let j = Math.max(0, Math.floor((v - far) / size)); j <= (v + far) / size; j++) {
      if (seen) { const k = i * 4096 + j; if (seen.has(k)) continue; seen.add(k); } const s0 = i * size + O[0], x0 = j * size + O[1], a = away(s0, x0, size); if (a <= far && s0 + 10 < S1 && x0 + 10 < X1) out.push([i * 4096 + j, s0, x0, a, i, j]); } } return out.sort((a, b) => a[3] - b[3]); }
  const clear = (map, size, far) => { for (const [k, o] of map) if (away(o.s0, o.x0, size) > far) { map.delete(k); if (o.m.isGroup) { o.m.children.forEach(c => { c.geometry.dispose(); c.dispose?.(); }); o.m.removeFromParent(); } else drop(o.m); } };
  function keep(map, size, far, make, budget) { let n = 0; for (const [k, s0, x0, , i, j] of around(size, far)) if (!map.has(k)) { if (n >= budget) break; n++; map.set(k, { m: make(s0, x0), s0, x0, i, j }); } return n; }
  let covered = '';
  function refresh(budget) {
    let made = 0; const patch = (s, x) => { covered = ''; return sheet(s, x, MID, 32); };
    // What you could run into comes first, then the view, near to far.
    for (const [map, size, far, make] of [[fine, FINE, NEAR, (s, x) => sheet(s, x, FINE, 64, .25)], [mid, MID, 200, patch], [trees, MID, 200, (s, x) => wood(s, x, MID, 1)], [mid, MID, 430, patch], [trees, MID, 430, (s, x) => wood(s, x, MID, 1)], [mid, MID, see, patch], [few, MID, see, (s, x) => wood(s, x, MID, 3)]])
      if (made < budget) made += keep(map, size, far, make, budget - made);
    clear(fine, FINE, NEAR + 40); clear(mid, MID, see + 200); clear(trees, MID, 560); clear(few, MID, see + 200);
    // Coarse snow has a hole wherever there is fine snow.
    const now = [...fine.keys()].sort().join(); if (now !== covered) { covered = now; const holes = new Map(); for (const o of fine.values()) { const k = Math.floor(o.i / PARTS) * 4096 + Math.floor(o.j / PARTS); if (!holes.has(k)) holes.set(k, new Set()); holes.get(k).add((o.i % PARTS) * PARTS + o.j % PARTS); }
      for (const [k, o] of mid) { const h = holes.get(k), was = o.holes || '', next = h ? [...h].sort().join() : ''; if (was !== next) { o.holes = next; o.m.geometry.fill(h); } } }
    // The one tree in nine is only for squares where the real ones are not standing.
    for (const [k, o] of few) o.m.visible = !trees.has(k);
    // What stands on the mountain comes nearest first: one at a time while you ride, more when you have just dropped in.
    const wait = [];
    for (const p of props) { const a = gap(p.s, p.x), far = course.made && p.far < 1e3 ? p.far * RICH.keen : p.far; if (a < far && !p.g) wait.push([p.far > 9e3 ? 0 : a, p]); if (a > far + 60 && p.g) { p.g.traverse(o => { o.geometry?.dispose(); if (o.sign) { o.sign.dispose(); o.material.dispose(); } }); p.g.removeFromParent(); p.g = null; } }
    for (const [, p] of wait.sort((a, b) => a[0] - b[0]).slice(0, budget > 1 ? 50 : 1)) p.g = add(p.make());
    return made + wait.length;
  }
  const move = () => { const p = course.here(); here = { s: p.s, x: p.x }; eyes = watched?.length ? watched.map(p => ({ s: p.s, x: p.x })) : [here]; };
  /* What has been dug or packed since the last picture: the snow there is worked out again, and nothing else is. */
  const piles = new Map(), boxes = new Map(); let dugAt = -1;
  function mend(o, [s0, s1, x0, x1]) {
    const g = o.m.geometry, { d, n, soft, rim, under } = g.grid, pos = g.attributes.position, nor = g.attributes.normal, sof = g.attributes.soft, lo = (v, w) => clamp(Math.floor((v - w) / d) - 1, 0, n), hi = (v, w) => clamp(Math.ceil((v - w) / d) + 1, 0, n);
    if (s1 < o.s0 - d || s0 > o.s0 + FINE + d || x1 < o.x0 - d || x0 > o.x0 + FINE + d) return;
    for (let i = lo(s0, o.s0); i <= hi(s1, o.s0); i++) for (let j = lo(x0, o.x0); j <= hi(x1, o.x0); j++) {
      const s = o.s0 + i * d, x = o.x0 + j * d, k = i * (n + 1) + j, a = (bed(s, x + d) - bed(s, x - d)) / 2 / d, b = (bed(s + d, x) - bed(s - d, x)) / 2 / d, l = Math.hypot(a, b, 1);
      pos.setY(k, bed(s, x)); nor.setXYZ(k, -a / l, 1 / l, -b / l); soft[k] = course.snow(s, x); sof.setX(k, soft[k]);
    }
    rim.forEach((a, i) => { pos.setY(under + i, pos.getY(a) - .25); sof.setX(under + i, soft[a]); }); pos.needsUpdate = nor.needsUpdate = sof.needsUpdate = true; g.fill();
  }
  function dig() {
    if (dugAt !== works.rev) { dugAt = works.rev; const now = new Set(works.list.map(o => o.id)), again = [];
      for (const [id, b] of boxes) if (!now.has(id)) { again.push(b.box); boxes.delete(id); if (piles.has(id)) { drop(piles.get(id)); piles.delete(id); } }
      for (const o of works.list) { const was = boxes.get(o.id); if (was?.rev === o.rev) continue; again.push(was && o.tail || o.box); boxes.set(o.id, { rev: o.rev, box: o.box }); if (piles.has(o.id)) { drop(piles.get(o.id)); piles.delete(o.id); } }
      for (const b of again) for (const o of fine.values()) mend(o, b); }
    for (const f of works.hits) { const id = f.dug.id, far = gap(f.s, f.x); if (far < 260 && !piles.has(id)) piles.set(id, pile(f)); else if (far > 320 && piles.has(id)) { drop(piles.get(id)); piles.delete(id); } }
  }
  // The height of the fine snow as it is drawn at a spot, triangle by triangle (prints.js).
  function drawn(s, x) {
    const i = Math.floor((s - O[0]) / FINE), j = Math.floor((x - O[1]) / FINE), o = fine.get(i * 4096 + j); if (!o || inPipe(s, x) || heaped(s, x)) return top(s, x);
    const n = 64, d = FINE / n, u = clamp(Math.floor((s - o.s0) / d), 0, n - 1), v = clamp(Math.floor((x - o.x0) / d), 0, n - 1), a = u * (n + 1) + v; return onSquare(o.m.geometry.attributes.position.array, a, a + n + 1, a + 1, a + n + 2, x, s);
  }
  return { group: all, ground: top, drawn, floor: course.made ? (s, x) => rocky(course, s, x) : null, see: course.decor.far || see, tint: glow, night: dark ? 1 : 0, north: false, hall: false, lamp: () => null,
    watch(list) { watched = list; }, // [{s, x}] for everyone on this screen, or null for just you
    // Laid out a piece at a time round a spot you are on your way to, before anyone sees it. Gives back how much there is still to do.
    ready(s, x) { eyes = [here = { s, x }]; return refresh(1); },
    wide: !!wide, air: (near, far) => wide?.clear(near, far), build() { move(); if (wide) all.add(wide.group); wide?.follow(here.s, here.x, 1e4); town.update(here.s, here.x, 0, 1e9, eyes); refresh(200); dig(); stake(); },
    update(s, dt) { move(); wide?.follow(here.s, here.x, 1); dig(); stake(); clock += dt; for (const p of props) if (p.g && p.tick) p.tick(clock, here); town.update(here.s, here.x, dt, 2, eyes); if (!(busy = (busy + 1) % 2)) refresh(1); ride(clock); },
    dispose() { wide?.group.removeFromParent(); /* a neighbour can go on using it */ town.dispose(); all.removeFromParent(); all.traverse(o => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); o.sign?.dispose(); }); } };
}
