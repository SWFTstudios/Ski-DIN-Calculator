/* The same question as measure.mjs, asked of the real shapes: jacket, pants, boots, bindings, skis, board, poles and gloves.
   node tools/solid/real.mjs [id ...]   prints how deep, in cm, points of one thing sit inside another.
   A piece of clothing is open at its ends, so being inside is judged by how much of it a point sees around itself. Wind and folds are drawn by the
   graphics card and are not in here, so look at a picture too. */
import fs from 'node:fs'; import * as THREE from '../../public/vendor/three-0.170.0.module.min.js';
import { unpack } from '../../public/tailor.js'; import { check } from './measure.mjs'; import { MOVES } from '../../public/movelist.js';
for (const n of ['baggy', 'wide', 'shell', 'jacket', 'body']) { const b = fs.readFileSync(new URL(`../../public/cloth/${n}.cloth`, import.meta.url)); unpack(n, b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); }
const GRID = .035, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), GROUP = [-1, 0, 1, 2, 1, 2, 3, 4, 3, 4, 0, 0], NAMES = ['jacket', 'L pants', 'R pants', 'L sleeve', 'R sleeve'];
const v = V(), one = V(), un = new THREE.Matrix4();
// how much of a surface a point sees all around itself: about 1 inside it, about 0 outside
function around(T, x, y, z) { let w = 0; for (let i = 0; i < T.length; i += 9) { const ax = T[i] - x, ay = T[i + 1] - y, az = T[i + 2] - z, bx = T[i + 3] - x, by = T[i + 4] - y, bz = T[i + 5] - z, cx = T[i + 6] - x, cy = T[i + 7] - y, cz = T[i + 8] - z, A = Math.sqrt(ax * ax + ay * ay + az * az), B = Math.sqrt(bx * bx + by * by + bz * bz), C = Math.sqrt(cx * cx + cy * cy + cz * cz);
  w += Math.atan2(ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx), A * B * C + (ax * bx + ay * by + az * bz) * C + (bx * cx + by * cy + bz * cz) * A + (cx * ax + cy * ay + cz * az) * B); } return w / (2 * Math.PI); }
// How deep a point is behind the nearest cloth, 0 if it is on the outside of it.
const behind = (A, N, x, y, z) => { let d = 9, k = 0; for (let i = 0; i < A.length; i += 3) { const a = A[i] - x, b = A[i + 1] - y, c = A[i + 2] - z, e = a * a + b * b + c * c; if (e < d) { d = e; k = i; } } return (x - A[k]) * N[k] + (y - A[k + 1]) * N[k + 1] + (z - A[k + 2]) * N[k + 2] < 0 ? Math.sqrt(d) : 0; };
export function shapes(r) {
  const body = r.boots[0].parent, cloth = []; body.updateMatrixWorld(true);
  body.traverse(m => { if (!m.isSkinnedMesh || !m.visible || !m.geometry.attributes.wear || !m.geometry.index) return; cloth.push(m); });
  // The clothes are thinned to one point every GRID metres, which keeps their shape and makes this fast.
  const parts = cloth.flatMap(m => { const g = m.geometry, id = g.index.array, po = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, lists = [[], [], [], [], []], bone = new Int8Array(po.count).fill(-1), cell = new Map(), rep = new Int32Array(po.count).fill(-1);
    const own = i => { if (bone[i] >= 0) return bone[i]; let k = 0; for (let n = 1; n < 4; n++) if (sw.getComponent(i, n) > sw.getComponent(i, k)) k = n; return bone[i] = si.getComponent(i, k); };
    const to = i => { if (rep[i] >= 0) return rep[i]; const key = [GROUP[own(i)] ?? -1, ...[po.getX(i), po.getY(i), po.getZ(i)].map(x => Math.round(x / GRID))].join(); if (!cell.has(key)) cell.set(key, i); return rep[i] = cell.get(key); };
    for (let t = 0; t < id.length; t += 3) { const b = own(id[t]), k = b === 0 ? 0 : GROUP[b] ?? -1; if (k < 0) continue; const [x, y, z] = [to(id[t]), to(id[t + 1]), to(id[t + 2])]; if (x !== y && y !== z && x !== z) lists[k].push(x, y, z); }
    return lists.map((l, k) => { const used = [...new Set(l)], at = new Map(used.map((v, n) => [v, n])); return { k, m, name: NAMES[k], used, l: l.map(v => at.get(v)), low: used.map(v => k > 0 && (k < 3 ? own(v) === k + 3 : own(v) === k + 5)) }; }).filter(p => p.l.length > 200); });
  // gear: a few hundred points of each thing, in its own space
  const some = (m, n) => { const p = m.geometry.attributes.position, out = [], step = Math.max(1, Math.floor(p.count / n)); for (let i = 0; i < p.count; i += step) out.push(V().fromBufferAttribute(p, i)); return out; };
  const gear = []; r.boots.forEach((G, i) => { const ms = G.children.filter(c => c.isMesh && c.visible); for (const m of ms) { const long = m.geometry.boundingBox || (m.geometry.computeBoundingBox(), m.geometry.boundingBox), ski = long.max.z - long.min.z > .8; gear.push({ name: 'LR'[i] + (ski ? ' ski' : ' boot'), i, m, foot: !ski, pts: some(m, ski ? 90 : 60) }); } });
  if (r.deck) gear.push({ name: 'board', i: -1, m: r.deck.children[0], pts: some(r.deck.children[0], 140) });
  (r.poles || []).forEach((m, i) => { m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; gear.push({ name: 'LR'[i] + ' pole', i, pole: 1, m, pts: Array.from({ length: 26 }, (_, k) => V(0, b.min.y + (b.max.y - b.min.y) * k / 25, 0)) }); });
  return { cloth, parts, gear };
}
export function inside(r, S, lost = 0) {
  const out = {}, put = (n, d) => { d *= 100; if (d > .5 && !(out[n] >= d)) out[n] = d; }; r.root.updateMatrixWorld(true);
  const M = new Map(), home = r.boots[0].parent.matrixWorld.clone().invert(); for (const m of S.cloth) M.set(m, m.skeleton.bones.map((b, k) => home.clone().multiply(b.matrixWorld).multiply(m.skeleton.boneInverses[k])));
  const P = S.parts.map(p => { const n = p.used.length, A = new Float32Array(n * 3), T = new Float32Array(p.l.length * 3), b = new THREE.Box3(); // seen from the body itself, because the shares of the bones don't add up to quite 1 and the start of the run is far away
      const po = p.m.geometry.attributes.position, si = p.m.geometry.attributes.skinIndex, sw = p.m.geometry.attributes.skinWeight; for (let k = 0; k < n; k++) { const i = p.used[k]; let all = 0; v.set(0, 0, 0); for (let c = 0; c < 4; c++) { const w = sw.getComponent(i, c); if (w) { all += w; v.addScaledVector(one.fromBufferAttribute(po, i).applyMatrix4(M.get(p.m)[si.getComponent(i, c)]), w); } } v.divideScalar(all).toArray(A, k * 3); b.expandByPoint(v); }
    p.l.forEach((i, k) => { T[k * 3] = A[i * 3]; T[k * 3 + 1] = A[i * 3 + 1]; T[k * 3 + 2] = A[i * 3 + 2]; }); const N = new Float32Array(n * 3); for (let k = 0; k < p.l.length; k += 3) { const i = k * 3, e = [T[i + 3] - T[i], T[i + 4] - T[i + 1], T[i + 5] - T[i + 2]], f = [T[i + 6] - T[i], T[i + 7] - T[i + 1], T[i + 8] - T[i + 2]], u = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; for (let c = 0; c < 3; c++) for (let a = 0; a < 3; a++) N[p.l[k + c] * 3 + a] += u[a]; }
    return { ...p, A, N, T, b }; });
  for (const g of S.gear) { if (g.pole ? lost >> 2 + g.i & 1 : /ski/.test(g.name) && lost >> g.i & 1) continue; const W = g.pts.map(p => p.clone().applyMatrix4(g.m.matrixWorld).applyMatrix4(home));
    for (const p of P) { const leg = p.k === 1 || p.k === 2, arm = p.k > 2; if (leg && (g.i === p.k - 1 && !g.pole || g.i < 0) || arm && g.pole && g.i === p.k - 3) continue; if (leg && g.foot && !r.poles?.length) continue;
      for (const w of W) if (p.b.containsPoint(w) && around(p.T, w.x, w.y, w.z) > .55) { const d = behind(p.A, p.N, w.x, w.y, w.z); if (d && (!p.k || d < .13)) put(p.name + ' + ' + g.name, d); }; } }
  // the lower half of one pants leg inside the other, the lower half of of a sleeve inside the pants (a sleeve may lie against the jacket)
  for (const p of P) for (const q of P) { if (p.k === q.k || p.k === 0 || q.k === 0 || q.k > 2) continue; const n = p.used.length, step = Math.max(1, Math.floor(n / 90)); for (let i = 0; i < n; i += step) { if (!p.low[i]) continue; v.fromArray(p.A, i * 3); if (q.b.containsPoint(v) && around(q.T, v.x, v.y, v.z) > .55) { const d = behind(q.A, q.N, v.x, v.y, v.z); if (d < .13) put([p.name, q.name].sort().join(' + '), d); } } }
  // boots, bindings and skis of one foot against those of the other, as boxes that fit them closely
  if (r.poles?.length) for (const g of S.gear) { if (g.i < 0) continue; const o = g.pole ? [0, 1] : [1 - g.i]; for (const k of o) { if (!g.pole && lost >> k & 1 && lost) continue; un.copy(r.boots[k].matrixWorld).invert(); const half = r.half - .02;
    for (const w of g.pts) { v.copy(w).applyMatrix4(g.m.matrixWorld).applyMatrix4(un); const to = (x, lo, hi, a, b) => Math.min(x - Math.abs(v.x), v.y - lo, hi - v.y, v.z - a, b - v.z), foot = Math.max(to(.05, .03, .13, -.13, .17), to(.05, .1, .2 + .05, -.12, .03)), ski = Math.min(.05 - Math.abs(v.x), v.z + half, half - v.z) > 0 && v.y > .01 && v.y < .04 ? .02 : 0;
      if (foot > 0) put(g.name + ' + ' + 'LR'[k] + ' boot', foot); if (ski && !g.foot) put(g.name + ' + ' + 'LR'[k] + ' ski', ski); if (ski && g.foot) put(g.name + ' + ' + 'LR'[k] + ' ski', ski); } } }
  return out;
}
export async function real(m, every = 4) { let S, k = 0; const out = {}, dt = every / 60;
  await check(m, {}, (t, c, r, p) => { S ||= shapes(r); if (k++ % every) return; const now = inside(r, S, p.lost); for (const n in now) { const o = out[n] ||= [0, 0, 0]; o[2] += dt * 1000; if (now[n] > o[0]) { o[0] = now[n]; o[1] = t; } } }); return out; }
if (process.argv[1]?.endsWith('solid/real.mjs')) { const want = process.argv.slice(2), least = +process.env.LEAST || 1.5;
  for (const m of MOVES) { if (want.length && !want.some(w => m.id === w || w.endsWith('*') && m.id.startsWith(w.slice(0, -1)))) continue; const bad = Object.entries(await real(m, +process.env.EVERY || 4)).filter(([, d]) => d[0] > least).sort((a, b) => b[1][0] * b[1][2] - a[1][0] * a[1][2]);
    console.log(m.id + (bad.length ? '' : '  ok')); for (const [k, [d, t, ms]] of bad) console.log(`   ${k.padEnd(24)} ${d.toFixed(1)} cm at ${t.toFixed(2)} s, ${ms.toFixed(0)} ms`); } }
