/* Everything a rider wears that is not sewn down: scarf ends, capes, tails, chains, passes, packs, hood strings, floppy ears. Each piece is a few
   weights joined by threads that never stretch. They live in the world and not on the rider, so nothing here knows about tricks: a scarf streams
   behind you because the air hits it, wraps round your front when you ride switch, flies out in a spin and drops over your face upside down.

   A piece: { parts, nodes, links, bind, feel }.
     nodes  { at: [x,y,z] on the resting body, on: which bones carry it, hold: 0 free .. 1 fixed, spring, most }
     links  [a, b, slack] pairs that keep their distance: with slack over 1 a rope that only pulls, under 1 a strut that only pushes. Left out: each node hangs from the one before.
     bind   point => [[node, share], ...], how the shape follows the weights
     hang   on a node: `spring` and `most` let go when the rider tips over, so it can fall
     face   for each point of a thin sheet: 1 on the outside, -1 on the lining, 0 for all else
     feel   air: how much wind it catches, flap: how rough, calm: how fast it settles, lee: what is left of the wind behind the body, meets: how far to stay off each limb, by bone */
import * as THREE from './vendor/three-0.170.0.module.min.js';
const G = 9.81, STEP = 1 / 120, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const FEEL = { air: .4, flap: .3, calm: .6, lee: .75, thick: 0 };

export function dangle(pieces, limbs, H) {
  const N = pieces.reduce((n, p) => n + p.nodes.length, 0), node = [], links = [], from = [];
  for (const p of pieces) { const f = { ...FEEL, ...p.feel }, k = node.length; from.push(k);
    p.nodes.forEach((n, i) => node.push({ spring: 0, hold: 0, most: 0, ...n, feel: f, i, up: n.up === undefined ? (i ? k + i - 1 : -1) : n.up < 0 ? -1 : k + n.up, turn: n.turn || 0 }));
    for (const [a, b, slack = 1] of p.links || p.nodes.slice(1).map((n, i) => [n.up ?? i, i + 1])) if (a >= 0) links.push([k + a, k + b, Math.hypot(...[0, 1, 2].map(j => p.nodes[a].at[j] - p.nodes[b].at[j])) * slack, slack > 1 ? 1 : slack < 1 ? -1 : 0]); }
  const P = new Float64Array(N * 3), V = new Float64Array(N * 3), T = new Float64Array(N * 3), T0 = new Float64Array(N * 3), was = new Float64Array(N * 3), off = new Float64Array(N * 3), M = node.map(() => new THREE.Matrix4()), free = node.map(n => n.hold < 1 ? 1 : 0);
  const kids = node.map((n, i) => node.findIndex((m, j) => j > i && m.up === i)); // the next one down, which says which way this one points
  const caps = limbs.map(l => ({ ...l, r0: (l.ra[0] + l.ra[1]) / 2, r1: (l.rb[0] + l.rb[1]) / 2 })), W = new Float64Array(caps.length * 6), TOP_ = Math.max(0, caps.findIndex(c => c.bone === 1)) * 6;
  const near = (x, y, z, c, at, o) => { // from the middle of a limb to a point: how far, and which way
    const ax = at[c], ay = at[c + 1], az = at[c + 2], bx = at[c + 3] - ax, by = at[c + 4] - ay, bz = at[c + 5] - az, t = clamp(((x - ax) * bx + (y - ay) * by + (z - az) * bz) / (bx * bx + by * by + bz * bz || 1)); o[0] = x - ax - bx * t; o[1] = y - ay - by * t; o[2] = z - az - bz * t; o[3] = t; return Math.hypot(o[0], o[1], o[2]); };
  // At rest nothing touches: a string that lies on the jacket keeps that far from the body, whatever is worn between them.
  const o4 = [0, 0, 0, 0]; let room = null;
  function measure(at) { room = node.map((n, i) => caps.map((c, k) => { if (free[i] && n.feel.meets) return n.feel.meets(c.bone); if (!free[i] || n.feel.ghost || (c.bone > 1 && c.bone < 10 && !(c.bone < 4) && !(c.bone > 5 && c.bone < 8))) return -1; const d = near(at[i * 3], at[i * 3 + 1], at[i * 3 + 2], k * 6, W, o4), r = c.r0 + (c.r1 - c.r0) * o4[3]; return clamp(d - r - .002 * H, 0, n.feel.off ?? .045 * H); })); }
  let on = false, clock = 0, touched = 0, blown = 0; const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), rot = new THREE.Matrix4();
  // Where each weight would be if it were sewn on. `carry(on, matrix)` fills in how those bones have moved the resting body.
  function aim(world, carry) { node.forEach((n, i) => { carry(n.on, M[i], n); m4.multiplyMatrices(world, M[i]); v1.set(...n.at).applyMatrix4(m4).toArray(T, i * 3); }); }
  function body(world, bones) { caps.forEach((c, k) => { const b = bones[c.bone]; v1.fromArray(c.a).applyQuaternion(b.quaternion).add(b.position).applyMatrix4(world).toArray(W, k * 6); v1.fromArray(c.b).applyQuaternion(b.quaternion).add(b.position).applyMatrix4(world).toArray(W, k * 6 + 3); }); }
  function advance(dt, wind, snow, still) {
    const n = Math.min(8, Math.max(1, Math.ceil(dt / STEP))), h = dt / n; let hit = 0; const wx = wind ? wind.x : 0, wy = wind ? wind.y : 0, wz = wind ? wind.z : 0;
    const tip = clamp((.55 - (W[TOP_ + 4] - W[1]) / (Math.hypot(W[TOP_ + 3] - W[0], W[TOP_ + 4] - W[1], W[TOP_ + 5] - W[2]) || 1)) / .5); /* 0 upright, 1 lying down or over */ const mx = (W[0] + W[3]) / 2, mz = (W[2] + W[5]) / 2, my = (W[1] + W[4]) / 2;
    const deep = snow && !still ? node.map((_, i) => free[i] ? snow(P[i * 3], P[i * 3 + 2]) : -1e9) : null;
    for (let s = 1; s <= n; s++) { const a = s / n; clock += h; was.set(P);
      for (let i = 0, j = 0; i < N; i++, j += 3) { const m = node[i], f = m.feel, tx = T0[j] + (T[j] - T0[j]) * a, ty = T0[j + 1] + (T[j + 1] - T0[j + 1]) * a, tz = T0[j + 2] + (T[j + 2] - T0[j + 2]) * a, cx = (T[j] - T0[j]) / dt, cy = (T[j + 1] - T0[j + 1]) / dt, cz = (T[j + 2] - T0[j + 2]) / dt;
        if (!free[i]) { P[j] = tx; P[j + 1] = ty; P[j + 2] = tz; V[j] = cx; V[j + 1] = cy; V[j + 2] = cz; continue; }
        // The air as this weight feels it: the wind less its own speed, rough at the edges, and weaker behind the body.
        let rx = wx - V[j], ry = wy - V[j + 1], rz = wz - V[j + 2], u = Math.hypot(rx, ry, rz); if (u > .2) {
          const side = Math.hypot(rx, rz) || 1, ph = i * 1.25 + f.flap * 7, w = clock * (6 + Math.min(20, u) * 1.1), far = 1 - .4 / (1 + m.i), g = f.flap * u * far * Math.sin(w - ph), g2 = f.flap * .6 * u * far * Math.sin(w * .77 - ph * 1.4 + 2), sx = -rz / side, sz = rx / side;
          rx += sx * g; rz += sz * g; ry += g2; const dx = P[j] - mx, dy = P[j + 1] - my, dz = P[j + 2] - mz, lee = (dx * rx + dy * ry + dz * rz) / (u * (Math.hypot(dx, dy, dz) || 1)); u *= lee > .2 ? 1 - (1 - f.lee) * Math.min(1, (lee - .2) * 2) : 1;
          const k = 1 - Math.exp(-f.air * u * h); V[j] += rx * k; V[j + 1] += ry * k; V[j + 2] += rz * k; }
        V[j + 1] -= G * h * (m.float === undefined ? 1 : m.float);
        const c = 1 - Math.exp(-f.calm * h); V[j] += (cx - V[j]) * c; V[j + 1] += (cy - V[j + 1]) * c; V[j + 2] += (cz - V[j + 2]) * c;
        if (m.spring) { const k = m.spring * m.spring * h * (m.hang ? 1 - tip : 1); V[j] += (tx - P[j]) * k; V[j + 1] += (ty - P[j + 1]) * k; V[j + 2] += (tz - P[j + 2]) * k; }
        P[j] += V[j] * h; P[j + 1] += V[j + 1] * h; P[j + 2] += V[j + 2] * h;
        if (m.most) { const x = P[j] - tx, y = P[j + 1] - ty, z = P[j + 2] - tz, l = Math.hypot(x, y, z); const most = m.hang ? m.most * (1 + 8 * tip * tip) : m.most; if (l > most) { const k = most / l; P[j] = tx + x * k; P[j + 1] = ty + y * k; P[j + 2] = tz + z * k; } } }
      for (let it = 0; it < 6; it++) {
        for (const [a_, b_, len, loose] of links) { const j = a_ * 3, k = b_ * 3, x = P[k] - P[j], y = P[k + 1] - P[j + 1], z = P[k + 2] - P[j + 2], l = Math.hypot(x, y, z) || 1e-6, wa = free[a_] * .55, wb = free[b_]; if (!(wa + wb) || (loose && (loose > 0 ? l < len : l > len))) continue; const d = (l - len) / l / (wa + wb); P[j] += x * d * wa; P[j + 1] += y * d * wa; P[j + 2] += z * d * wa; P[k] -= x * d * wb; P[k + 1] -= y * d * wb; P[k + 2] -= z * d * wb; }
        if (it & 1) for (let i = 0, j = 0; i < N; i++, j += 3) { const r = room[i]; if (!free[i]) continue;
          for (let k = 0; k < caps.length; k++) { if (r[k] < 0) continue; const d = near(P[j], P[j + 1], P[j + 2], k * 6, W, o4), R = caps[k].r0 + (caps[k].r1 - caps[k].r0) * o4[3] + r[k]; if (d < R && d > 1e-6) { const e = (R - d) / d; P[j] += o4[0] * e; P[j + 1] += o4[1] * e; P[j + 2] += o4[2] * e; } }
          if (deep && P[j + 1] < deep[i] && deep[i] - P[j + 1] < 1.2) { P[j + 1] = deep[i]; hit = 1; } } }
      for (let i = 0, j = 0; i < N; i++, j += 3) if (free[i]) { const drag = deep && P[j + 1] <= deep[i] + .01 ? Math.exp(-14 * h) : 1; for (let q = 0; q < 3; q++) V[j + q] = clamp((P[j + q] - was[j + q]) / h, -60, 60) * drag; }
    }
    touched += ((hit ? 1 : 0) - touched) * (1 - Math.exp(-dt * (hit ? 1.6 : .12))); if (!Number.isFinite(P[0] + P[N * 3 - 1] + P[(N >> 1) * 3])) on = false;
  }
  const bones = node.map(() => { const b = new THREE.Bone(); b.matrixAutoUpdate = false; return b; }), skeleton = new THREE.Skeleton(bones, node.map(n => new THREE.Matrix4().makeTranslation(-n.at[0], -n.at[1], -n.at[2])));
  // Each bone sits on its weight and points at the next one down. `inv` takes the world back to the body.
  const rest = node.map((n, i) => { const k = kids[i] >= 0 ? kids[i] : -1, a = n.up >= 0 ? node[n.up].at : n.at, b = k >= 0 ? node[k].at : n.at; return new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]); }), now = new Float64Array(N * 3);
  function lay(inv) {
    for (let i = 0; i < N; i++) v1.fromArray(P, i * 3).applyMatrix4(inv).toArray(now, i * 3);
    node.forEach((n, i) => { const k = kids[i] >= 0 ? kids[i] : i, a = n.up >= 0 ? n.up : i, e = M[i].elements, B = bones[i].matrix, r = rest[i];
      B.copy(M[i]).setPosition(0, 0, 0);
      if (r.lengthSq() > 1e-10) { v1.copy(r).applyMatrix4(B).normalize(); v2.set(now[k * 3] - now[a * 3], now[k * 3 + 1] - now[a * 3 + 1], now[k * 3 + 2] - now[a * 3 + 2]).normalize(); rot.makeRotationFromQuaternion(q4.setFromUnitVectors(v1, v2)); B.premultiply(rot); }
      else if (n.tilt) { v1.set(e[0] * n.at[0] + e[4] * n.at[1] + e[8] * n.at[2] + e[12], e[1] * n.at[0] + e[5] * n.at[1] + e[9] * n.at[2] + e[13], e[2] * n.at[0] + e[6] * n.at[1] + e[10] * n.at[2] + e[14]); v2.set(now[i * 3], now[i * 3 + 1], now[i * 3 + 2]).sub(v1); const g = n.tilt / H; rot.makeRotationFromQuaternion(q4.set(v2.z * g, 0, -v2.x * g, 1).normalize()); B.premultiply(rot); }
      if (n.turns) { rot.makeRotationY(blown); B.multiply(rot); }
      B.setPosition(now[i * 3], now[i * 3 + 1], now[i * 3 + 2]); });
  }
  const inv = new THREE.Matrix4();
  function begin(world, carry, body_) { aim(world, carry); body(world, body_); P.set(T); T0.set(T); V.fill(0); if (!room) measure(T); on = true; const n = 24; for (let i = 0; i < n; i++) advance(1 / 30, null, null, true); V.fill(0); }
  return {
    skeleton, bones, nodes: node, at: P, target: T, now, get snowy() { return touched; }, get ready() { return on; },
    // The shapes of pieces `lo` up to `hi`, joined and tied to their bones.
    geometry(join, lo = 0, hi = pieces.length) {
      const ids = [], sh = []; let points = 0; const all = { position: [], normal: [], color: [], stuff: [] }, face = [], index = [];
      pieces.slice(lo, hi).forEach((p, n) => { const g = join(p.parts, p.base), q = g.attributes.position, k = from[lo + n];
        for (let i = 0; i < q.count; i++) { face.push(p.face?.[i] || 0); const l = p.bind([q.getX(i), q.getY(i), q.getZ(i)], i).sort((a, b) => b[1] - a[1]).slice(0, 4), t = l.reduce((s, [, w]) => s + w, 0) || 1; for (let j = 0; j < 4; j++) { ids.push(l[j] ? k + l[j][0] : 0); sh.push(l[j] ? l[j][1] / t : 0); } }
        for (const a in all) for (const v of g.attributes[a].array) all[a].push(v); for (const i of g.index.array) index.push(i + points); points += q.count; g.dispose(); });
      if (!points) return null; const g = new THREE.BufferGeometry(); for (const a in all) g.setAttribute(a, new THREE.Float32BufferAttribute(all[a], a === 'stuff' ? 1 : 3)); g.setAttribute('face', new THREE.Float32BufferAttribute(face, 1)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(ids, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sh, 4)); g.setIndex(index); return g;
    },
    /* After a pose: keep each weight as far from its spot as the last step left it. */
    follow(world, carry, body_) { if (!on) begin(world, carry, body_); else { aim(world, carry); for (let i = 0; i < N * 3; i++) P[i] = T[i] + off[i]; } lay(inv.copy(world).invert()); if (!off.some(Boolean)) for (let i = 0; i < N * 3; i++) off[i] = P[i] - T[i]; },
    step(dt, world, carry, body_, { wind, snow } = {}) {
      if (!(dt > 0)) return; aim(world, carry); body(world, body_); const j = 0;
      if (on) { let far = 0; for (let i = 0; i < N * 3; i += 3) far = Math.max(far, Math.abs(T[i] - T0[i]) + Math.abs(T[i + 1] - T0[i + 1]) + Math.abs(T[i + 2] - T0[i + 2])); if (far > 2.5) on = false; }
      if (!on) begin(world, carry, body_); else { for (let i = 0; i < N * 3; i++) P[i] = T0[i] + off[i]; const x = (T[j] - T0[j]) / dt, z = (T[j + 2] - T0[j + 2]) / dt, y = (T[j + 1] - T0[j + 1]) / dt; blown = (blown + dt * Math.min(42, 2.2 * Math.hypot((wind?.x || 0) - x, (wind?.y || 0) - y, (wind?.z || 0) - z))) % (Math.PI * 2); advance(dt, wind, snow); }
      if (!on) { begin(world, carry, body_); } T0.set(T); for (let i = 0; i < N * 3; i++) off[i] = P[i] - T[i]; lay(inv.copy(world).invert());
    },
    reset() { on = false; off.fill(0); }
  };
}
/* Ways to tie a shape to its weights. */
// along a line of weights: each point goes with the two it lies between
export const along = (nodes, first = 0) => { const p = nodes.map(n => n.at); return ([x, y, z]) => { let best = 1e9, at = 0; for (let i = first; i + 1 < p.length; i++) { const [a, b] = [p[i], p[i + 1]], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], t = clamp(((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2)), e = Math.hypot(x - a[0] - d[0] * t, y - a[1] - d[1] * t, z - a[2] - d[2] * t); if (e < best - 1e-9) { best = e; at = i + t; } } const i = Math.min(p.length - 2, Math.floor(at)), t = at - i; return [[i, 1 - t], [i + 1, t]]; }; };
// a sheet of weights, `cols` across: `uv` says where on it a point lies
export const across = (cols, rows, uv) => p => { const [u, v] = uv(p), x = clamp(u) * (cols - 1), y = clamp(v) * (rows - 1), i = Math.min(cols - 2, Math.floor(x)), j = Math.min(rows - 2, Math.floor(y)), a = x - i, b = y - j; return [[j * cols + i, (1 - a) * (1 - b)], [j * cols + i + 1, a * (1 - b)], [(j + 1) * cols + i, (1 - a) * b], [(j + 1) * cols + i + 1, a * b]]; };
export const all = i => () => [[i, 1]];
/* A thin sheet has two faces close together, and it lies on thick clothes. Whichever face you look at counts as a little nearer than it is and the other as
   further away, so the lining never shows through the cloth, and folds of the jacket never come through the cape. */
export const twoFaced = tall => s => { s.uniforms.tall = { value: tall };
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float face;uniform float tall;').replace('#include <project_vertex>', `#include <project_vertex>
if(face!=0.){ float d_=length(mvPosition.xyz),to_=clamp(dot(normalize(transformedNormal),-mvPosition.xyz/d_)*12.*face,-1.,1.);if(face<0.)to_+=-.06;
  vec4 near_=projectionMatrix*vec4(mvPosition.xyz*(1.-to_*min(.032*tall/d_,.3)),1.);gl_Position.z=near_.z/near_.w*gl_Position.w; }`); };
