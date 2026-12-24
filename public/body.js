/* The rider's body as one smooth surface. It is sculpted once from rounded shapes in a relaxed A-pose, then bent by bones.
   Units are metres for a rider of height H and build g (1 is average). +x is the rider's left, +z is the way the chest faces.
   The middle of the hips is the origin. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
export const BONES = ['pelvis', 'chest', 'thighL', 'thighR', 'shinL', 'shinR', 'upperL', 'upperR', 'foreL', 'foreR'];
export const REGIONS = ['core', 'shoulders', 'arms', 'hips', 'thighs', 'knees', 'shins', 'neck'];
const SPLAY = .17, ARM = .85; // how far the legs and arms stand away from the body in the sculpting pose
const cache = new Map();

export function sculpt(H, g, L, R) {
  const key = [H, g].map(n => n.toFixed(2)).join(); if (cache.has(key)) return cache.get(key);
  const w = Math.sqrt(g), sh = R.sh * 1.12, limb = (x, y, a, l) => ({ x, y, dx: Math.sin(a), dy: -Math.cos(a), l });
  const thigh = limb(R.hipW, 0, SPLAY, L.thigh), shin = limb(thigh.x + thigh.dx * thigh.l, thigh.y + thigh.dy * thigh.l, SPLAY, L.shin), upper = limb(sh, L.torso * .86, ARM, L.up), fore = limb(upper.x + upper.dx * upper.l, upper.y + upper.dy * upper.l, ARM, L.fore);
  const on = (b, x, y) => ((x - b.x) * b.dx + (y - b.y) * b.dy) / b.l; // how far along a limb, 0 at the top joint
  // A limb with a radius that changes along it: r is a list of [where, thickness]
  const cone = (b, x, y, z, r, ox = 0, oz = 0) => { const t = clamp(on(b, x, y), r[0][0], r.at(-1)[0]); let i = 1; while (i < r.length - 1 && t > r[i][0]) i++; const k = clamp((t - r[i - 1][0]) / (r[i][0] - r[i - 1][0])), q = mix(r[i - 1][1], r[i][1], k * k * (3 - 2 * k)) * H; return Math.hypot(x - b.x - b.dx * b.l * t - ox * H, y - b.y - b.dy * b.l * t, z - oz * H) - q; };
  const egg = (x, y, z, cx, cy, cz, a, b, c) => { const p = (x - cx * H) / (a * H), q = (y - cy * H) / (b * H), r = (z - cz * H) / (c * H), l = Math.hypot(p, q, r); return (l - 1) * Math.min(a, b, c) * H * (l > 1 ? 1 : .9); };
  const T = L.torso / H, hem = -.062; // the jacket ends below the hips
  const field = (x0, y, z) => {
    const x = Math.abs(x0), h = y / H;
    // pelvis, glutes and legs
    let legs = egg(x, y, z, 0, .012, -.004, .094 * w, .07, .068 * g);
    legs = smin(legs, egg(x, y, z, .044 * w, -.034, -.042 * g, .054 * w, .058, .05 * g), .05 * H);
    let leg = cone(thigh, x, y, z, [[0, .06 * g], [.35, .061 * g], [.8, .046 * w], [1, .043 * w]], 0, .004);
    leg = smin(leg, cone(shin, x, y, z, [[0, .043 * w], [.28, .046 * w], [.62, .043 * w], [.9, .05]], 0, -.006), .02 * H);
    legs = smin(legs, leg, .035 * H) - .006 * H;
    // loose cloth gathers behind the knee and over the boot
    const t = on(thigh, x, y), u = on(shin, x, y); legs -= .0016 * H * Math.sin(h * 210 + z / H * 60) * (ease(.75, 1, t) * ease(.35, .05, u) + ease(.6, .85, u));
    // waist, ribs, shoulders, neck
    let top = egg(x, y, z, 0, T * .3, .002, .078 * w, .1, .06 * g);
    top = smin(top, egg(x, y, z, 0, T * .66, -.002, .094 * w, .105, .07 * w), .06 * H);
    top = smin(top, egg(x, y, z, .046 * w, T * .74, .026, .052, .05, .042), .04 * H);        // chest
    top = smin(top, egg(x, y, z, .05 * w, T * .8, -.032, .05, .062, .036), .04 * H);          // shoulder blades
    top = smin(top, egg(x, y, z, sh / H * .5, T * .97, -.008, .066, .024, .034), .045 * H); // slope of the neck into the shoulder
    top = smin(top, egg(x, y, z, 0, -.03, -.016, .113 * w, .09, .094 * g), .06 * H);           // jacket over the hips
    let arm = cone(upper, x, y, z, [[0, .043 * w], [.35, .038 * w], [1, .032 * w]]);
    arm = smin(arm, cone(fore, x, y, z, [[0, .032 * w], [.3, .034 * w], [.94, .028]]), .02 * H);
    top = smin(top, arm, .028 * H) - .009 * H;
    const e = on(fore, x, y); top -= .0015 * H * (Math.sin((x + y) / H * 190) * ease(.7, 1, on(upper, x, y)) * ease(.45, .1, e) + Math.sin(h * 170 + x / H * 40) * ease(.13, .05, h) * ease(-.02, .02, h));
    top = Math.max(top, hem * H - y);
    const neck = Math.max(egg(x, y, z, 0, T + .02, .002, .04, .05, .042), -(y - T * .9 * H));
    return [Math.min(top, neck), legs, neck < top];
  };
  /* Surface nets: find the cells the surface passes through, put one point in each, and join neighbours. */
  const s = .0145 * H, lo = [-.37 * H, -.5 * H, -.165 * H * Math.max(1, g)], N = [Math.ceil(.74 * H / s), Math.ceil((L.torso + .57 * H) / s), Math.ceil(.31 * H * Math.max(1, g) / s)], id = (i, j, k) => i + (N[0] + 1) * (j + (N[1] + 1) * k);
  const D = new Float32Array((N[0] + 1) * (N[1] + 1) * (N[2] + 1));
  for (let k = 0; k <= N[2]; k++) for (let j = 0; j <= N[1]; j++) for (let i = 0; i <= N[0]; i++) { const [a, b] = field(lo[0] + i * s, lo[1] + j * s, lo[2] + k * s); D[id(i, j, k)] = Math.min(a, b); }
  const P = [], cell = new Int32Array(D.length).fill(-1), quads = [], corner = []; for (let c = 0; c < 8; c++) corner.push([c & 1, c >> 1 & 1, c >> 2]);
  for (let k = 0; k < N[2]; k++) for (let j = 0; j < N[1]; j++) for (let i = 0; i < N[0]; i++) {
    const v = corner.map(([a, b, c]) => D[id(i + a, j + b, k + c)]); let n = 0, m = [0, 0, 0]; if (v.every(d => d < 0) || v.every(d => d >= 0)) continue;
    for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b) && v[a] < 0 !== v[a | b] < 0) { const t = v[a] / (v[a] - v[a | b]); corner[a].forEach((q, x) => m[x] += q + (corner[a | b][x] - q) * t); n++; }
    cell[id(i, j, k)] = P.length; P.push([lo[0] + (i + m[0] / n) * s, lo[1] + (j + m[1] / n) * s, lo[2] + (k + m[2] / n) * s]);
  }
  for (let k = 1; k < N[2]; k++) for (let j = 1; j < N[1]; j++) for (let i = 1; i < N[0]; i++) { const d = D[id(i, j, k)] < 0;
    for (const [e, a, b] of [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]]]) { if (D[id(i + e[0], j + e[1], k + e[2])] < 0 === d) continue;
      const q = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([m, n]) => cell[id(i - a[0] * m - b[0] * n, j - a[1] * m - b[1] * n, k - a[2] * m - b[2] * n)]); quads.push(d ? q : q.reverse()); } }
  const pos = [], nor = [], si = [], sw = [], col = [], part = [], cloth = [];
  for (const [x, y, z] of P) {
    const e = s * .7, f = (a, b, c) => { const q = field(a, b, c); return Math.min(q[0], q[1]); }, nx = f(x + e, y, z) - f(x - e, y, z), ny = f(x, y + e, z) - f(x, y - e, z), nz = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(nx, ny, nz) || 1;
    pos.push(x, y, z); nor.push(nx / l, ny / l, nz / l);
    const ax = Math.abs(x), right = x < 0 ? 1 : 0, [a, b, isNeck] = field(x, y, z), isTop = a < b, h = y / H, _ = cloth.push(clamp((h + .052) / .016, -1, 1)), t = on(thigh, ax, y), u = on(shin, ax, y), v = on(upper, ax, y), q = on(fore, ax, y), W = new Float32Array(10);
    const off = Math.abs((ax - upper.x) * upper.dy - (y - upper.y) * upper.dx), arm = isTop ? ease(-.12, .26, v) * ease(.085 * H, .056 * H, off) * ease(sh * .5, sh * .92, ax) : 0, elbow = ease(-.17, .17, q);
    const leg = mix(ease(.03, .34, t) * ease(.012, -.05, h), ease(.1, .48, t) * ease(-.045, -.115, h), ease(.01 * H, -.05 * H, z)), // the seat stays with the pelvis
      knee = ease(-.16, .16, u), bend = ease(-.02, .62 * T, h);
    W[6 + right] = arm * (1 - elbow); W[8 + right] = arm * elbow; const rest = 1 - arm; W[2 + right] = rest * leg * (1 - knee); W[4 + right] = rest * leg * knee; W[1] = rest * (1 - leg) * bend; W[0] = rest * (1 - leg) * (1 - bend);
    // seen from between the legs, both thighs share the middle
    if (!isTop && ax < .014 * H) { const m = W[2 + right] * .5 * (1 - ax / (.014 * H)); W[2 + right] -= m; W[3 - right] += m; }
    const best = [...W.keys()].sort((m, n) => W[n] - W[m]).slice(0, 4), sum = best.reduce((n, i) => n + W[i], 0) || 1; si.push(...best); sw.push(...best.map(i => W[i] / sum));
    part.push(isNeck ? 7 : isTop ? (arm > .72 ? 2 : h > T * .62 ? 1 : h > .045 ? 0 : 3) : u > .22 ? 6 : t > .74 ? 5 : t > .24 && h < -.07 ? 4 : 3);
    const seam = isTop ? (Math.abs(ax) < .0055 * H && z > 0 ? .72 : 1) * (h < hem + .014 ? .84 : 1) * (q > .84 && arm > .7 ? .8 : 1) : (u > .8 ? .86 : 1), under = .88 + .12 * clamp(ny / l + 1); col.push(seam * under, seam * under, seam * under);
  }
  // Triangles are grouped by body part so one part can light up on its own. `cloth` is above 0 on the jacket and below 0 on the
  // pants, which lets the material draw the hem as a clean line instead of following the triangles.
  const groups = new Map();
  for (const q of quads) for (const tri of [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]) { const k = part[tri[0]]; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(...tri); }
  const geo = new THREE.BufferGeometry(), idx = [], kinds = []; geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('cloth', new THREE.Float32BufferAttribute(cloth, 1)); geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  for (const [k, list] of groups) { geo.addGroup(idx.length, list.length, kinds.length); for (const i of list) idx.push(i); kinds.push(REGIONS[k]); }
  geo.setIndex(idx);
  // Where each bone sits in the sculpting pose. A bone's own -Y runs down the limb.
  const at = (b, s) => new THREE.Matrix4().makeRotationZ(s * (b === thigh || b === shin ? SPLAY : ARM)).setPosition(s * b.x, b.y, 0), I = () => new THREE.Matrix4();
  const bind = [I(), I(), at(thigh, 1), at(thigh, -1), at(shin, 1), at(shin, -1), at(upper, 1), at(upper, -1), at(fore, 1), at(fore, -1)];
  const made = { geo, kinds, bind }; cache.set(key, made); if (cache.size > 12) { const first = cache.keys().next().value; cache.delete(first); }
  return made;
}

// One material per body part. All of them wear the same jacket and pants.
export function clothe(jacket, pants, skin, region) {
  const m = new THREE.MeshPhongMaterial({ color: region === 'neck' ? skin : '#ffffff', vertexColors: true, specular: '#1b2130', shininess: 14 });
  if (region !== 'neck') { const u = { jacket: { value: new THREE.Color(jacket) }, pants: { value: new THREE.Color(pants) } };
    m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float cloth;varying float vCloth;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCloth=cloth;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 jacket,pants;varying float vCloth;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat edge=fwidth(vCloth)*.75+.0001;diffuseColor.rgb*=mix(pants,jacket,smoothstep(-edge,edge,vCloth))*mix(1.,.72,smoothstep(.22,.0,abs(vCloth-.12)));'); };
    m.customProgramCacheKey = () => 'suit'; }
  return m;
}
