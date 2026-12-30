/* A jacket worn open. The front is cut along the zip, so it has two loose edges, and everything below the chest hangs from a net of weights (dangle.js)
   and not from the hips. That is why it streams out behind like a cape, wraps the legs in a crouch, and drops over the head upside down.
   The net is `COLS` weights round the body, from the left front edge round the back to the right one, and `ROWS` down. The top row is sewn to the chest.
   The graphics card lays a smooth sheet through the weights, now and at rest, and carries every point of the cloth along from one to the other. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
export const COLS = 13, ROWS = 6, TOP = .2; // TOP: how high the loose part starts, in body heights from the hips
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const FULL = Math.PI * 2, edge = y => mix(1.95, .66, ease(.05, .15, y)) + .5 * ease(.24, .32, y); // the front is folded back as far round as this (radians from the middle of the chest): on the chest only up to the sleeve, or it would buckle in the armpit
const gapAt = y => mix(mix(.36, .27, ease(-.1, .12, y)), .5, ease(.24, .33, y)); // half the opening, seen from the middle of the body
const round = y => mix(1.35, 1.02, ease(.24, .32, y)); // the chest is wider than it is deep, the neck is not

/* Cuts the front of a garment open, from the hem to the collar. Points on the zip are doubled, one for each side. */
export function cutOpen(geo, hem, spread = 0) {
  const at = geo.attributes, cut = at.cut.array, wear = at.wear.array, tri = geo.index.array, n = at.position.count, half = 1e-6, sideOf = i => cut[i * 3] >= 0 ? 1 : -1;
  const names = Object.keys(at), more = Object.fromEntries(names.map(k => [k, []])), side = Array.from({ length: n }, (_, i) => sideOf(i)), made = new Map(), out = []; let count = n;
  function between(a, b) { const key = a < b ? a * n + b : b * n + a; let two = made.get(key); if (two) return two; if (a > b) [a, b] = [b, a];
    const t = clamp(cut[a * 3] / ((cut[a * 3] - cut[b * 3]) || half)); two = [count, count + 1]; made.set(key, two); count += 2; side.push(1, -1);
    const share = new Map(); for (const [v, w] of [[a, 1 - t], [b, t]]) for (let j = 0; j < 4; j++) { const k = at.skinIndex.array[v * 4 + j], s = at.skinWeight.array[v * 4 + j] * w; if (s) share.set(k, (share.get(k) || 0) + s); }
    const top = [...share].sort((p, q) => q[1] - p[1]).slice(0, 4), all = top.reduce((s, p) => s + p[1], 0) || 1, whole = at.skinWeight.normalized ? 255 : 1;
    for (let twice = 0; twice < 2; twice++) for (const k of names) { const w = at[k].itemSize, s = at[k].array; for (let j = 0; j < w; j++) more[k].push(k === 'skinIndex' ? top[j]?.[0] ?? 0 : k === 'skinWeight' ? (top[j]?.[1] ?? 0) / all * whole : k === 'cut' && !j ? 0 : mix(s[a * w + j], s[b * w + j], t)); }
    return two; }
  for (let i = 0; i < tri.length; i += 3) { const v = [tri[i], tri[i + 1], tri[i + 2]], s = v.map(sideOf);
    if (s[0] === s[1] && s[1] === s[2] || !v.every(k => cut[k * 3 + 2] > .012 && cut[k * 3 + 1] < .385 && wear[k * 3 + 2] < .5)) { out.push(...v); continue; }
    const o = s[0] === s[1] ? 2 : s[0] === s[2] ? 1 : 0, a = v[o], b = v[(o + 1) % 3], c = v[(o + 2) % 3], ab = between(a, b), ac = between(a, c), l = s[o] > 0 ? 0 : 1; out.push(a, ab[l], ac[l], ab[1 - l], b, c, ab[1 - l], c, ac[1 - l]); }
  const next = new THREE.BufferGeometry(); for (const k of names) { const a = at[k], arr = new a.array.constructor(count * a.itemSize); arr.set(a.array); const ints = !(arr instanceof Float32Array); more[k].forEach((v, i) => { arr[n * a.itemSize + i] = ints ? Math.round(v) : v; }); next.setAttribute(k, new THREE.BufferAttribute(arr, a.itemSize, a.normalized)); }
  next.setIndex(new THREE.BufferAttribute(count > 65535 ? new Uint32Array(out) : new Uint16Array(out), 1));
  // Fold both fronts back, more the closer to the zip, and note where on the net each point lies.
  const p = next.attributes.position.array, d = next.attributes.dpos.array, N = next.attributes.normal.array, D = next.attributes.dnor.array, c = next.attributes.cut.array, w = next.attributes.wear.array, net = new Float32Array(count * 3);
  for (let i = 0, j = 0; i < count; i++, j += 3) { const y = c[j + 1], k = round(y), s = side[i], turn = Math.min(Math.PI, Math.abs(Math.atan2(c[j] / k, c[j + 2]))), body = 1 - ease(.12, .6, w[j + 2]), g = gapAt(y) + spread * (1 - ease(.22, .31, y)), by = turn < edge(y) && y < .42 ? s * g * (1 - turn / edge(y)) * body * (1 - ease(.36, .4, y)) : 0;
    if (by) { const C = Math.cos(by), S = Math.sin(by), out_ = 1 + .05 * (1 - ease(0, .5, turn)), spin = (a, o, keep) => { const x = a[o] / k, z = a[o + 2]; a[o] = (x * C + z * S) * k * keep; a[o + 2] = (z * C - x * S) * keep; };
      const far = [p[j] + d[j], 0, p[j + 2] + d[j + 2]]; spin(p, j, out_); spin(far, 0, out_); d[j] = far[0] - p[j]; d[j + 2] = far[2] - p[j + 2]; spin(N, j, 1); const q = i * 4, b = [D[q], 0, D[q + 2]]; spin(b, 0, 1); D[q] = clamp(b[0], -127, 127); D[q + 2] = clamp(b[2], -127, 127); }
    const a = s > 0 ? turn : FULL - turn; net[j] = a / FULL * (COLS - 1); net[j + 1] = (TOP - y) / (TOP - hem) * (ROWS - 1); net[j + 2] = body * ease(TOP, TOP - .055, y); }
  next.setAttribute('net', new THREE.BufferAttribute(net, 3)); return next;
}

/* A vest was cut on a rider with the arms held out, so its shoulders stood up like wings once they came down. Here they are laid over the shoulder,
   and the bottom of the armhole goes with the ribs and no longer with the elbow. `wide` is how broad the shoulders are, 1 as cut. */
export function vestFit(geo, H, wide = 1) {
  const { position: p, cut, wear: w, skinIndex: I, skinWeight: W } = geo.attributes, x0 = .082 * wide;
  for (let i = 0; i < p.count; i++) { const y = cut.getY(i), x = p.getX(i) / H, over = Math.max(0, Math.abs(x) - x0) * ease(.225, .28, y), keep = ease(.2, .275, y);
    if (over) { const drop = Math.min(.062, 9.5 * over * over); p.setY(i, p.getY(i) - drop * H); p.setX(i, p.getX(i) - Math.sign(x) * drop * .42 * H); }
    let arm = 0, trunk = 0; for (let k = 1; k < 4; k++) if (W.getComponent(i, k) && !(I.getComponent(i, k) > 5 && I.getComponent(i, k) < 10) && (I.getComponent(i, trunk) > 5 && I.getComponent(i, trunk) < 10 || W.getComponent(i, k) > W.getComponent(i, trunk))) trunk = k;
    if (I.getComponent(i, trunk) > 5 && I.getComponent(i, trunk) < 10) continue;
    for (let k = 0; k < 4; k++) { const b = I.getComponent(i, k); if (b > 5 && b < 10) { const v = W.getComponent(i, k), left = v * keep * .8; arm += v - left; W.setComponent(i, k, left); } }
    if (arm) W.setComponent(i, trunk, Math.min(1, W.getComponent(i, trunk) + arm)); w.setZ(i, w.getZ(i) * mix(.12, 1, keep)); }
  return geo;
}

/* The weights of the net, read off the finished jacket. `held` keeps the back in place under a pack. */
export function netOf(geo, H, { held = false, stiff = 1, padded = false, vest = false, cape = false, ease: slack = 0 } = {}) {
  const p = geo.attributes.position.array, d = geo.attributes.dpos.array, net = geo.attributes.net.array, wear = geo.attributes.wear.array, si = geo.attributes.skinIndex.array, sw = geo.attributes.skinWeight.array, sum = Array.from({ length: COLS * ROWS }, () => new Float64Array(11)), TRUNK = { 0: 0, 1: 1, 10: 2, 11: 3 };
  for (let i = 0, j = 0; j < net.length; i++, j += 3) { if (wear[j + 2] > .3 || net[j + 1] < -.6) continue; const u = net[j], v = net[j + 1];
    for (let c = Math.max(0, Math.ceil(u - 1)); c <= Math.min(COLS - 1, u + 1); c++) for (let r = Math.max(0, Math.ceil(v - 1)); r <= Math.min(ROWS - 1, v + 1); r++) { const k = Math.exp(-((u - c) ** 2 + (v - r) ** 2) * 9), s = sum[r * COLS + c]; s[0] += k; for (let q = 0; q < 3; q++) { s[1 + q] += p[j + q] * k; s[4 + q] += d[j + q] * k; } for (let q = 0; q < 4; q++) { const b = TRUNK[si[i * 4 + q]]; if (b !== undefined) s[7 + b] += k * sw[i * 4 + q]; } } }
  const nodes = sum.map((s, i) => { const r = i / COLS | 0, c = i % COLS; if (s[0] < .5) return null; const on = [...s.slice(7)], all = on.reduce((a, b) => a + b, 0) || 1; return { at: [s[1] / s[0], s[2] / s[0], s[3] / s[0]], move: [s[4] / s[0], s[5] / s[0], s[6] / s[0]], on: on.map(x => x / all) }; });
  // under the arm there may be no cloth to read from: go by the neighbours
  for (let i = 0; i < nodes.length; i++) if (!nodes[i]) { const r = i / COLS | 0, row = nodes.slice(r * COLS, r * COLS + COLS), l = row.slice(0, i % COLS).reverse().find(Boolean), m = row.slice(i % COLS + 1).find(Boolean), any = l || m || { at: [0, (TOP - r * .06) * H, 0], move: [0, 0, 0], on: [0, 0, 0, 1] }, b = m || any, a = l || any; nodes[i] = { at: a.at.map((v, q) => (v + b.at[q]) / 2 * (q === 0 ? 1.12 : 1)), move: a.move.map((v, q) => (v + b.move[q]) / 2), on: a.on.slice() }; }
  nodes.forEach((n, i) => { const r = i / COLS | 0, c = i % COLS, back = held && c > 3 && c < COLS - 4; n.hold = r ? 0 : 1; n.up = r ? i - COLS : -1; if (r) n.move = n.move.map(v => v * Math.max(0, 1 - r * .5)); if (back && r && r < ROWS - 1) { n.spring = 26; n.most = .02 * H; } });
  /* A jacket is still worn when it is open: the shoulders and arms hold it round you. The side seams stay near the ribs, the fronts and the back swing further,
     more so towards the hem. Without this the wind would drag both fronts back under the arms and crush them there. Upside down it all lets go. */
  nodes.forEach((n, i) => { const r = i / COLS | 0, c = i % COLS; if (!r) return; const t = r / (ROWS - 1), q = Math.min(c, COLS - 1 - c), side = q === 3 ? 1 : q === 2 || q === 4 ? .55 : 0, back = q > 4;
    const most = mix(back ? .05 + .17 * t : .035 + .085 * t, .014 + .05 * t, side) * (cape ? back ? .3 : .6 : 1) * (vest ? .85 : 1);
    if (n.spring && !cape) return; n.hang = 1; n.most = most * H; n.spring = side ? 11 * side : back ? 0 : 5; if (cape && back) n.spring = 16; });
  const links = [], id = (c, r) => r * COLS + c, tie = (a, b, c, d_, slack) => { if (c >= 0 && c < COLS && d_ < ROWS) links.push([id(a, b), id(c, d_), slack]); };
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { tie(c, r, c, r + 1, 1); if (r) { tie(c, r, c + 1, r, 1.2); tie(c, r, c + 1, r, .55 * stiff); tie(c, r, c + 2, r, .5 * stiff); } tie(c, r, c + 1, r + 1, 1.5); tie(c, r, c - 1, r + 1, 1.5); tie(c, r, c, r + 2, .42 * stiff); }
  // How close the net comes to what is worn on each limb: shirt, sleeves, pants, helmet, skis.
  const near = b => vest && b >= 6 && b <= 9 ? -1 : (b < 2 || b === 10 || b === 11 ? .02 : b < 6 ? .03 : b < 10 ? .02 : b === 12 ? .02 : .006) * H;
  return { nodes, links, feel: { air: (padded ? .067 : .11) * (1 + .26 * slack), flap: (padded ? .15 : .42) * (1 + .28 * slack), calm: (padded ? 2.4 : .9) * (1 - .18 * slack), lee: .5, meets: near } };
}

/* What the graphics card reads: the net now, and below it the net at rest, each with one more row and column all round so the edges stay straight. */
export function sheetOf(rest) {
  const W = COLS + 2, T = ROWS + 2, data = new Float32Array(W * T * 2 * 4), tex = new THREE.DataTexture(data, W, T * 2, THREE.RGBAFormat, THREE.FloatType);
  function put(from, get) { const a = (c, r) => (from + r + 1) * W * 4 + (c + 1) * 4;
    for (let r = 0; r < ROWS; r++) { for (let c = 0; c < COLS; c++) get(r * COLS + c, data, a(c, r)); for (let q = 0; q < 3; q++) { data[a(-1, r) + q] = 2 * data[a(0, r) + q] - data[a(1, r) + q]; data[a(COLS, r) + q] = 2 * data[a(COLS - 1, r) + q] - data[a(COLS - 2, r) + q]; } }
    for (let c = -1; c <= COLS; c++) for (let q = 0; q < 3; q++) { data[a(c, -1) + q] = 2 * data[a(c, 0) + q] - data[a(c, 1) + q]; data[a(c, ROWS) + q] = 2 * data[a(c, ROWS - 1) + q] - data[a(c, ROWS - 2) + q]; } }
  put(T, (i, to, k) => { to[k] = rest[i].at[0]; to[k + 1] = rest[i].at[1]; to[k + 2] = rest[i].at[2]; }); put(0, (i, to, k) => { to[k] = rest[i].at[0]; to[k + 1] = rest[i].at[1]; to[k + 2] = rest[i].at[2]; }); tex.needsUpdate = true;
  return { sheet: { value: tex }, move(now) { put(0, (i, to, k) => { to[k] = now[i * 3]; to[k + 1] = now[i * 3 + 1]; to[k + 2] = now[i * 3 + 2]; }); tex.needsUpdate = true; } };
}
export const SHEET = `
attribute vec3 net;uniform highp sampler2D sheet;
void ply(vec2 at,int from,out vec3 P,out mat3 F){ vec2 i_=clamp(floor(at),vec2(0.),vec2(${COLS - 2}.,${ROWS - 2}.)),f=at-i_;ivec2 o=ivec2(i_);
  vec4 a=vec4(-.5*f.x+f.x*f.x-.5*f.x*f.x*f.x,1.-2.5*f.x*f.x+1.5*f.x*f.x*f.x,.5*f.x+2.*f.x*f.x-1.5*f.x*f.x*f.x,-.5*f.x*f.x+.5*f.x*f.x*f.x),b=vec4(-.5*f.y+f.y*f.y-.5*f.y*f.y*f.y,1.-2.5*f.y*f.y+1.5*f.y*f.y*f.y,.5*f.y+2.*f.y*f.y-1.5*f.y*f.y*f.y,-.5*f.y*f.y+.5*f.y*f.y*f.y);
  vec4 c=vec4(-.5+2.*f.x-1.5*f.x*f.x,-5.*f.x+4.5*f.x*f.x,.5+4.*f.x-4.5*f.x*f.x,-f.x+1.5*f.x*f.x),d=vec4(-.5+2.*f.y-1.5*f.y*f.y,-5.*f.y+4.5*f.y*f.y,.5+4.*f.y-4.5*f.y*f.y,-f.y+1.5*f.y*f.y);
  P=vec3(0.);vec3 U=vec3(0.),V=vec3(0.);for(int y=0;y<4;y++)for(int x=0;x<4;x++){ vec3 k=texelFetch(sheet,ivec2(o.x+x,from+o.y+y),0).xyz;P+=k*a[x]*b[y];U+=k*c[x]*b[y];V+=k*a[x]*d[y]; }
  U=normalize(U+1e-7);vec3 n=cross(U,V);n=length(n)>1e-6?normalize(n):vec3(0.,0.,1.);F=mat3(U,cross(n,U),n); }
// Where this point of the jacket is now, and how it has turned.
mat3 carried(out vec3 p){ vec3 P,Q;mat3 A,B;ply(net.xy,0,P,A);ply(net.xy,${ROWS + 2},Q,B);mat3 T=A*transpose(B);p=P+T*(position-Q);return T; }
`;
// The jacket's shadow has to follow it too, or a closed one would go on shading the shirt.
export function shadeOf(sheet) { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  m.onBeforeCompile = s => { s.uniforms.sheet = sheet; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + SHEET).replace('#include <skinning_vertex>', '#include <skinning_vertex>\nif(net.z>0.){ vec3 p_;carried(p_);transformed=mix(transformed,p_,net.z); }'); };
  m.customProgramCacheKey = () => 'openfront'; return m; }

// Thicknesses are fractions of height. Both faces follow one net, including in a flip.
// Duplicate only the visible torso lining, joining it to the shell at the zip and hem.
const FILL = { puffer: .021, vest: .017, workvest: .011, sherpa: .012, hoodie: .0095,
  knit: .006, flannel: .0062, shell: .0078, anorak: .008 };
export function insulate(geo, cut, H, hem, lite = false) {
  const a = geo.attributes, n = a.position.count, tri = geo.index.array;
  const depth = FILL[cut] || .003, down = cut === 'puffer' || cut === 'vest';
  const lined = !!a.net && !lite;
  if (!down && !lined) return;
  const inner = new Uint32Array(n), copies = [], edges = new Map(), faces = [];
  const copy = i => {
    if (!inner[i]) { inner[i] = n + copies.length; copies.push(i); }
    return inner[i];
  };
  const reaches = new Float32Array(n), loft = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const y = a.cut.getY(i), x = Math.abs(a.cut.getX(i)), z = a.cut.getZ(i);
    const sleeve = a.wear.getZ(i), body = 1 - ease(.04, .42, sleeve);
    const torso = body * (1 - ease(.268, .305, y));
    const pinch = z > 0 ? ease(.002, .018, x) : 1;
    const course = (y - hem - .022) / .058;
    const bulge = Math.pow(Math.abs(Math.sin(Math.PI * course)), .68);
    const seal = ease(hem, hem + .014, y) * pinch;
    reaches[i] = torso;
    loft[i] = depth * H * torso * (down ? .40 + .64 * seal * bulge : .68 + .24 * seal);
  }
  if (lined) {
    for (let j = 0; j < tri.length; j += 3) {
      const x = tri[j], y = tri[j+1], z = tri[j+2];
      if (Math.max(reaches[x], reaches[y], reaches[z]) < .12) continue;
      // Same winding keeps the original lining shader and normals on the inside.
      faces.push(copy(x),copy(y),copy(z));
      for (let k = 0; k < 3; k++) {
        const p = tri[j+k], q = tri[j+(k+1)%3];
        const zip = Math.abs(a.cut.getX(p)) < .00005 && Math.abs(a.cut.getX(q)) < .00005 && a.cut.getZ(p) > .012;
        if (!zip && Math.max(a.cut.getY(p), a.cut.getY(q)) > hem + .009) continue;
        const key = Math.min(p,q)*n + Math.max(p,q);
        if (!edges.delete(key)) edges.set(key,[p,q]);
      }
    }
    for (const [p,q] of edges.values()) faces.push(q,p,inner[p],q,inner[p],inner[q]);
    for (const [name, attr] of Object.entries(a)) {
      const size = attr.itemSize, data = attr.array, both = new data.constructor((n+copies.length)*size);
      both.set(data);
      copies.forEach((from,j) => {
        for (let k=0;k<size;k++) both[(n+j)*size+k] = data[from*size+k];
      });
      geo.setAttribute(name,new THREE.BufferAttribute(both,size,attr.normalized));
    }
    geo.setIndex([...tri,...faces]);
  }
  // A radial offset avoids gaps between UV islands with different vertex normals.
  // Move the same distance in the standing and crouched poses.
  const p = a.position;
  for (let i = 0; i < n; i++) {
    const x = p.getX(i), z = p.getZ(i), length = Math.max(.03 * H, Math.hypot(.8*x,z));
    const offset = loft[i] / length;
    p.setX(i,x + .8*x*offset); p.setZ(i,z + z*offset);
  }
}
