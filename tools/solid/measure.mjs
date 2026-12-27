/* How deep the parts of a rider go into each other, in cm: legs, boots, skis or board, arms, chest, head and poles.
   node tools/solid/measure.mjs [id ...]   rides moves from the motion library and prints the worst moment of each clash.
   clashes(r) measures a rider that has just been posed. A limb is as thick here as the leg or arm itself with thin clothes on,
   so loose pants may touch, and what is left is something solid going through something solid. */
import * as THREE from '../../public/vendor/three-0.170.0.module.min.js';
import { makeRider } from '../../public/rider.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export function apart(a, b, c, d) { // shortest gap between two lines
  const u = b.clone().sub(a), v = d.clone().sub(c), r = a.clone().sub(c), A = u.dot(u), E = v.dot(v), F = v.dot(r), C = u.dot(r), B = u.dot(v), den = A * E - B * B;
  let s = den > 1e-9 ? cl((B * F - C * E) / den) : 0, t = (B * s + F) / E; if (t < 0) { t = 0; s = cl(-C / A); } else if (t > 1) { t = 1; s = cl((B - C) / A); }
  return a.clone().addScaledVector(u, s).distanceTo(c.clone().addScaledVector(v, t));
}
const box = (p, w, lo, hi, z0, z1) => { const x = Math.abs(p.x) - w, y = Math.max(lo - p.y, p.y - hi), z = Math.max(z0 - p.z, p.z - z1); return Math.hypot(Math.max(x, 0), Math.max(y, 0), Math.max(z, 0)) + Math.min(0, Math.max(x, y, z)); };
// `pants` counts the legs as wide as baggy pants wherever a ski, a board or a boot comes near them, and the jacket and sleeves too.
// `lost` is what has flown off in a crash (skis 1 and 2, poles 4 and 8).
// `foot` is for a rider out of the bindings: 1 with nothing, 2 carrying the skis or board, which then may not go through any part of them.
export function clashes(r, pants = 0, lost = 0, foot = 0) {
  const j = r.joints(), H = r.H, out = {}, put = (n, d) => { d *= 100; if (d > 0 && !(out[n] >= d)) out[n] = d; }, mix = (a, b, t) => a.clone().lerp(b, t);
  const skis = !r.board, mid = skis ? cl(-(r.o.mount ?? -2), -8, 14) / 100 : 0, B = r.boots.map(b => { b.updateMatrix(); return { m: b.matrix, un: b.matrix.clone().invert() }; });
  const slabs = foot ? [] : skis ? B.map((b, i) => ({ n: 'LR'[i] + ' ski', i, un: b.un, m: b.m, w: .046, lo: .005, hi: .035, z0: -r.half + .02 + mid, z1: r.half - .02 + mid })).filter(b => !(lost >> b.i & 1)) : [];
  if (foot === 2) r.packs.forEach((g, i) => { g.updateMatrix(); slabs.push({ n: 'carried ' + (skis ? 'LR'[i] + ' ski' : 'board'), i: -2, un: g.matrix.clone().invert(), m: g.matrix.clone(), w: skis ? .046 : .125, lo: .005, hi: .035, z0: -r.half + .02 + mid, z1: r.half - .02 + mid }); });
  if (r.deck && !foot) { r.deck.updateMatrix(); const turn = new THREE.Matrix4().makeRotationY(Math.PI / 2), m = r.deck.matrix.clone().multiply(turn); slabs.push({ n: 'board', i: -1, un: m.clone().invert(), m, w: .125, lo: .005, hi: .035, z0: -r.half + .02, z1: r.half - .02 }); }
  const at = (i, x, y, z) => V(x, y, z).applyMatrix4(B[i].m), limbs = [];
  for (const i of [0, 1]) { const s = 'LR'[i], hip = j.hips[i], knee = j.knees[i], foot = j.feet[i];
    limbs.push({ n: s + ' thigh', i, a: mix(hip, knee, .4), b: knee, r: .038 * H, leg: 1 }, { n: s + ' shin', i, a: knee, b: mix(knee, foot, .8), r: .035 * H, leg: 1 }, { n: s + ' boot', i, a: at(i, 0, .09, -.08), b: at(i, 0, .09, .1), r: .045, leg: 1, foot: 1 }, { n: s + ' cuff', i, a: at(i, 0, .12, -.035), b: at(i, 0, .26, -.02), r: .055, leg: 1, foot: 1 },
      { n: s + ' upper arm', i, a: mix(j.shoulders[i], j.elbows[i], .35), b: j.elbows[i], r: .026 * H, arm: 1 }, { n: s + ' forearm', i, a: j.elbows[i], b: mix(j.elbows[i], j.hands[i], foot === 2 ? .8 : .92), r: (pants ? .028 : .022) * H, arm: 1 });
  }
  limbs.push({ n: 'chest', i: -1, a: mix(j.hip, j.neck, .35), b: mix(j.hip, j.neck, .85), r: .066 * H }, { n: 'head', i: -1, a: mix(j.hip, j.neck, 1.2), b: mix(j.hip, j.neck, 1.24), r: .06 * H });
  if (pants) { limbs.push({ n: 'jacket', i: -1, a: mix(j.hip, j.neck, -.02), b: mix(j.hip, j.neck, .8), r: .092 * H, cloth: 1 }); for (const i of [0, 1]) limbs.push({ n: 'LR'[i] + ' lap', i: -1, a: mix(j.hip, j.hips[i], .6), b: mix(j.hips[i], j.knees[i], .45), r: .07 * H, cloth: 1, lap: 1 }, { n: 'LR'[i] + ' side', i: -1, a: mix(j.hip, j.hips[i], 1.1), b: mix(j.hip, j.neck, .75).lerp(j.shoulders[i], .6), r: .085 * H, cloth: 1, lap: 1 }, { n: 'LR'[i] + ' hem', i: -1, a: mix(j.knees[i], j.feet[i], .7), b: mix(j.knees[i], j.feet[i], .97), r: (skis ? .064 : .088) * H, cloth: 1, lap: 1 }); for (const i of [0, 1]) limbs.push({ n: 'LR'[i] + ' sleeve', i, a: mix(j.shoulders[i], j.elbows[i], .6), b: mix(j.elbows[i], j.hands[i], .7), r: .036 * H, cloth: 1 }); }
  if (skis) r.poles.forEach((p, i) => { if (lost >> 2 + i & 1) return; const h = r.H * .66 / 2, a = V(0, -h, 0).applyQuaternion(p.quaternion).add(p.position), b = V(0, h, 0).applyQuaternion(p.quaternion).add(p.position); limbs.push({ n: 'LR'[i] + ' pole', i, a: mix(a, b, .04), b: mix(a, b, .82), r: .006, pole: 1 }); });
  for (let x = 0; x < limbs.length; x++) for (let y = x + 1; y < limbs.length; y++) { const p = limbs[x], q = limbs[y]; if (p.cloth || q.cloth) { if (!(p.foot || q.foot || (p.n === 'jacket' || p.lap) && q.pole || /lap/.test(p.n) && /sleeve/.test(q.n) || /lap/.test(q.n) && /sleeve/.test(p.n) || /hem/.test(p.n) && /hem|shin/.test(q.n) && p.n[0] !== q.n[0] || /hem/.test(q.n) && /shin/.test(p.n) && p.n[0] !== q.n[0] || /hem/.test(p.n) && /forearm/.test(q.n) || /hem/.test(q.n) && /forearm/.test(p.n))) continue; if ((p.lap || q.lap) && (p.foot || q.foot)) continue; }
    if (p.i === q.i && (p.leg && q.leg || p.arm && q.arm || p.arm && q.pole)) continue; if (p.i < 0 && q.i < 0 && !(/hem/.test(p.n) && /hem/.test(q.n))) continue; if (p.foot && q.foot && !skis) continue;
    if ((p.arm || q.arm) && (p.i < 0 || q.i < 0) && /upper/.test(p.n + q.n)) continue; if (/pole/.test(p.n) && /pole/.test(q.n)) continue;
    const hems = /hem/.test(p.n) && /hem/.test(q.n) ? -.026 * H : 0, soft = (p.leg && !p.foot) + (q.leg && !q.foot), wide = !pants ? 0 : p.leg && q.leg ? (soft === 2 ? .03 : .02) * H : !soft ? 0 : p.pole || q.pole ? .046 * H : p.arm || q.arm ? (skis ? .026 : .062) * H : 0; put(p.n + ' + ' + q.n, hems + wide + p.r + q.r - apart(p.a, p.b, q.a, q.b)); }
  for (const s of slabs) for (const l of limbs) { if (l.lap || l.leg && (s.i === l.i || s.i === -1 && (l.foot || /shin/.test(l.n)))) continue; if (s.i === -2 && l.pole) continue; let d = 9; for (let k = 0; k <= 24; k++) d = Math.min(d, box(mix(l.a, l.b, k / 24).applyMatrix4(s.un), s.w, s.lo, s.hi, s.z0, s.z1)); put(l.n + ' + ' + s.n, l.r + (pants && l.leg && !l.foot ? .016 * H : 0) - d); }
  if (slabs.length > 1 && !foot) for (const [p, q] of [slabs, [...slabs].reverse()]) for (const x of [-p.w, 0, p.w]) { let was = null; const n = 60; for (let k = 0; k <= n; k++) { const v = V(x, .02, p.z0 + (p.z1 - p.z0) * k / n).applyMatrix4(p.m).applyMatrix4(q.un);
      if (was && (was.y - .02) * (v.y - .02) <= 0) { const t = (was.y - .02) / (was.y - v.y || 1), X = was.x + (v.x - was.x) * t, Z = was.z + (v.z - was.z) * t; put('skis', Math.min(q.w - Math.abs(X), Z - q.z0, q.z1 - Z)); } was = v; } }
  return out;
}
// How suddenly hands, elbows, knees, boots and pole tips change speed from one picture to the next, seen from the hips, in cm. A joint that snaps shows up here.
export function jolts() { let a, b; return r => { const j = r.joints(), now = { hand: j.hands, elbow: j.elbows, knee: j.knees, foot: j.feet, pole: (r.poles || []).map(p => V(0, r.H * .33, 0).applyQuaternion(p.quaternion).add(p.position)) }, c = {}, out = {}; for (const k in now) c[k] = now[k].map(v => v.clone().sub(j.hip));
  if (a) for (const k in c) c[k].forEach((v, i) => { out['LR'[i] + ' ' + k] = v.clone().sub(b[k][i]).sub(b[k][i].clone().sub(a[k][i])).length() * 100; }); a = b; b = c; return out; }; }
/* Rides a move and plays it back on a rider, 60 pictures a second. Gives { clash: [deepest, when, how long in ms] }. */
export async function check(m, look = {}, seen, ready) {
  const { rideMove } = await import('../../public/movelist.js'), { makePlayer } = await import('../../public/replay.js'), { spawn, animateRide } = await import('../../public/freeride.js');
  const ride = rideMove(m), c = ride.course, p = spawn(c, 0, 0), play = makePlayer(ride.tape), r = makeRider({ sport: m.sport, poles: m.sport === 'ski', cm: 178, kg: 74, ...look }), out = {}; p.board = m.sport === 'board'; ready?.(r);
  for (let t = 0; t < ride.length; t += 1 / 60) { play(p, t, c); r.equip(!p.foot); animateRide(p, r, c); r.root.updateMatrixWorld(true); r.cloth(1 / 60);
    const now = clashes(r, +process.env.PANTS || 0, p.lost | (p.foot && !p.haul ? 12 : 0), p.foot ? p.haul > .05 ? 2 : 1 : 0); seen?.(t, now, r, p); for (const k in now) { const o = out[k] ||= [0, 0, 0]; o[2] += 1000 / 60; if (now[k] > o[0]) { o[0] = now[k]; o[1] = t; } } }
  r.dispose(); return out;
}
if (process.argv[1]?.endsWith('solid/measure.mjs')) {
  const { MOVES } = await import('../../public/movelist.js'), want = process.argv.slice(2), least = +process.env.LEAST || 1; let total = 0;
  for (const m of MOVES) { if (want.length && !want.some(w => m.id === w || w.endsWith('*') && m.id.startsWith(w.slice(0, -1)))) continue;
    const bad = Object.entries(await check(m)).filter(([, v]) => v[0] > least).sort((a, b) => b[1][0] - a[1][0]); total += bad.length;
    console.log(m.id + (bad.length ? '' : '  ok')); for (const [k, [d, t, ms]] of bad) console.log(`   ${k.padEnd(24)} ${d.toFixed(1)} cm at ${t.toFixed(2)} s, ${ms.toFixed(0)} ms`); }
  console.log(total + ' clashes');
}
