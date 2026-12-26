/* Looseness: what the arms, hips and cloth do on their own after the pose is set. Every point here is a small weight on a spring.
   It is dragged along by the joint it belongs to, arrives late and swings past, which is what a relaxed shoulder or a baggy cuff does.
   Nothing in here runs without a time step, so stills, lessons and tests always get the exact pose. */
import { Vector3 } from './vendor/three-0.170.0.module.min.js';
const V = () => new Vector3(), vel = V(), acc = V(), push = V();
const steps = dt => Math.max(1, Math.ceil(dt / .009));

/* A weight that follows a moving point. `at` is how far it trails behind, in world space. w is how tight the spring is, z how fast it settles. */
export function weight(w, z, most) {
  const at = V(), v = V(), was = V(), wasV = V(); let on = 0;
  return { at, v, reset() { on = 0; at.set(0, 0, 0); v.set(0, 0, 0); },
    follow(to, dt, wind) {
      if (!on || was.distanceTo(to) > 2.5) { on = 1; was.copy(to); wasV.set(0, 0, 0); at.set(0, 0, 0); v.set(0, 0, 0); return at; }
      vel.subVectors(to, was).divideScalar(dt); was.copy(to);
      if (on === 1) { on = 2; wasV.copy(vel); } // starting at speed is not a jolt
      acc.subVectors(vel, wasV).divideScalar(dt).clampLength(0, 55); wasV.copy(vel);
      const n = steps(dt), h = dt / n;
      for (let i = 0; i < n; i++) { push.copy(at).multiplyScalar(-w * w).addScaledVector(v, -2 * z * w).sub(acc); if (wind) push.addScaledVector(vel, -wind * w * w); v.addScaledVector(push, h); at.addScaledVector(v, h); }
      if (at.length() > most) { at.setLength(most); v.multiplyScalar(.6); }
      return at;
    } };
}
/* An angle that chases another one and overshoots a little. */
export function chase(w, z) {
  let x = null, v = 0;
  return { reset() { x = null; v = 0; }, follow(to, dt) { if (x === null || Math.abs(to - x) > 2.4) { x = to; v = 0; return 0; } const n = steps(dt), h = dt / n; for (let i = 0; i < n; i++) { v += ((to - x) * w * w - 2 * z * w * v) * h; x += v * h; } return x - to; } };
}
/* A ski pole hanging from the hand: gravity pulls the tip down, the swing of the arm carries it on, and the wrist brings it back. */
export function pendulum() {
  const tip = V(), v = V(), was = V(), hv = V(); let on = false;
  return { tip, reset() { on = false; }, follow(hand, rest, len, dt, grip) {
    if (!on || was.distanceTo(hand) > 2.5) { on = true; tip.copy(rest); v.set(0, 0, 0); was.copy(hand); return tip; }
    hv.subVectors(hand, was).divideScalar(dt); was.copy(hand); const n = steps(dt), h = dt / n;
    tip.addScaledVector(hv, dt); // v is measured against the hand, so speed alone does not blow the pole flat
    push.subVectors(hv, vel.copy(this.hv || hv)).divideScalar(dt).clampLength(0, 50); (this.hv ||= V()).copy(hv); acc.copy(push);
    for (let i = 0; i < n; i++) { push.subVectors(rest, tip).multiplyScalar(grip).addScaledVector(v, -2 * .32 * Math.sqrt(grip)).sub(acc); push.y -= 4; v.addScaledVector(push, h); tip.addScaledVector(v, h); }
    tip.sub(hand); if (tip.lengthSq() < 1e-6) tip.set(0, -1, 0); tip.setLength(len); push.copy(tip).normalize(); v.addScaledVector(push, -v.dot(push)); tip.add(hand); return tip;
  } };
}
/* How each fabric handles, by the names in stuff.js, with padded cloth on its own line. `spring` is how fast it swings back (heavy or stiff cloth
   is slow to start or quick to return), `calm` how soon it stops, `air` how much wind it catches for its weight, `give` how far it can move,
   `flap` how much it flutters and `fine` how tight those flutters are: a shell snaps in small sharp ripples, a hoodie rolls, a puffer barely stirs. */
export const HANDLE = {
  nylon:  { spring: 7.4, calm: .15, air: .03, give: 1, flap: 1, fine: 1 },
  padded: { spring: 12, calm: .42, air: .0095, give: .45, flap: .16, fine: .62 },
  knit:   { spring: 6.3, calm: .25, air: .016, give: .92, flap: .45, fine: .72 },
  fleece: { spring: 8, calm: .34, air: .011, give: .65, flap: .22, fine: .66 },
  canvas: { spring: 8.4, calm: .22, air: .018, give: .85, flap: .5, fine: .86 },
  denim:  { spring: 9.4, calm: .3, air: .011, give: .7, flap: .24, fine: .78 },
  ripstop: { spring: 7.2, calm: .15, air: .031, give: 1, flap: 1, fine: 1 },
  jersey: { spring: 6.6, calm: .26, air: .015, give: .9, flap: .42, fine: .74 },
  wool:   { spring: 7.4, calm: .28, air: .014, give: .8, flap: .36, fine: .74 },
  sherpa: { spring: 8.4, calm: .38, air: .0105, give: .6, flap: .18, fine: .6 },
  suede:  { spring: 9, calm: .3, air: .011, give: .7, flap: .24, fine: .76 },
  corduroy: { spring: 9, calm: .3, air: .012, give: .72, flap: .26, fine: .76 },
};
export const handle = name => HANDLE[name] || HANDLE.canvas;
/* The wind on the hill: a steady breeze that swings round slowly, with gusts that come and go. `t` is in seconds, the answer in metres a second. */
export function breeze(t, out) {
  const lull = .5 + .5 * Math.sin(t * .37 + 1.3 * Math.sin(t * .11)), gust = lull ** 3 * (.75 + .25 * Math.sin(t * 2.3) * Math.sin(t * 1.37)), blow = 2.4 + 6.5 * gust, way = .9 + .7 * Math.sin(t * .053) + .25 * Math.sin(t * .31);
  return out.set(Math.sin(way) * blow, .5 * gust * Math.sin(t * 1.9), Math.cos(way) * blow);
}
/* The free edge of a piece of cloth: `n` weights in a ring round the leg or waist, each tied to its own spot on the body and to its two neighbours.
   Each feels the air for itself, so the side that meets the wind is pressed flat and the far side lifts, and in a spin the hem winds up and then
   swings past. `at` and `out` hold where each spot is and which way it faces, in the world; no `out` means a sleeve, one weight that goes anywhere. */
export function edge(n) {
  const N = n * 3, o = new Float64Array(N), v = new Float64Array(N), was = new Float64Array(N), wasV = new Float64Array(N), F = new Float64Array(N); let on = 0;
  const reset = () => { on = 0; o.fill(0); v.fill(0); };
  return { o, reset, follow(at, out, dt, cloth, most, { wind, time = 0, snow = 0 } = {}) {
    if (!on || Math.hypot(at[0] - was[0], at[1] - was[1], at[2] - was[2]) > 2.5) { reset(); on = 1; was.set(at); return o; }
    const first = on === 1, spring = cloth.spring * (1 + snow * .4), w2 = spring * spring; let rush = 0; on = 2;
    for (let i = 0; i < N; i += 3) {
      const x = (at[i] - was[i]) / dt, y = (at[i + 1] - was[i + 1]) / dt, z = (at[i + 2] - was[i + 2]) / dt;
      if (first) { wasV[i] = x; wasV[i + 1] = y; wasV[i + 2] = z; } // starting at speed is not a jolt
      let ax = (x - wasV[i]) / dt, ay = (y - wasV[i + 1]) / dt, az = (z - wasV[i + 2]) / dt; const k = Math.min(1, 55 / (Math.hypot(ax, ay, az) || 1));
      const ux = (wind ? wind.x : 0) - x, uy = (wind ? wind.y : 0) - y, uz = (wind ? wind.z : 0) - z, u = Math.min(30, Math.hypot(ux, uy, uz)), c = cloth.air * u * (1 - snow); rush = Math.max(rush, u);
      let push = 0, drag = .5;
      if (out) { const face = ux * out[i] + uy * out[i + 1] + uz * out[i + 2], lee = Math.max(0, face / (u || 1)); drag = .24;
        // pressed where it meets the wind, sucked outward along the sides and behind, where the air is also rough
        push = c * (face * (face < 0 ? 1 : .5) + u * .3 * (1 - Math.abs(face) / (u || 1)) + u * (.25 + .75 * lee) * (Math.sin(time * 17 + i * 1.9) * .6 + Math.sin(time * 29 + i * 1.1) * .4)); }
      // snow holds the cloth back and packs it against the leg
      F[i] = -ax * k + c * drag * ux - x * snow * 5 + (out ? push * out[i] : 0); F[i + 1] = -ay * k + c * drag * uy - y * snow * 5 + (out ? push * out[i + 1] : 0); F[i + 2] = -az * k + c * drag * uz - z * snow * 5 + (out ? push * out[i + 2] : 0);
      was[i] = at[i]; was[i + 1] = at[i + 1]; was[i + 2] = at[i + 2]; wasV[i] = x; wasV[i + 1] = y; wasV[i + 2] = z;
    }
    const m = steps(dt), h = dt / m, damp = 2 * spring * (cloth.calm + rush * .006 + snow * 1.1), tie = out && n > 2 ? w2 * .55 : 0, inner = most * .14;
    for (let q = 0; q < m; q++) for (let i = 0; i < N; i += 3) {
      const taut = w2 * (1 + 1.6 * (o[i] * o[i] + o[i + 1] * o[i + 1] + o[i + 2] * o[i + 2]) / (most * most)); // cloth pulls harder the nearer it is to its end
      const a = (i + N - 3) % N, b = (i + 3) % N;
      for (let j = 0; j < 3; j++) { const p = i + j; v[p] += (F[p] - taut * o[p] - damp * v[p] + tie * ((o[a + j] + o[b + j]) * .5 - o[p])) * h; o[p] += v[p] * h; }
      if (out) { const d = o[i] * out[i] + o[i + 1] * out[i + 1] + o[i + 2] * out[i + 2]; if (d < -inner) { const e = v[i] * out[i] + v[i + 1] * out[i + 1] + v[i + 2] * out[i + 2]; for (let j = 0; j < 3; j++) { o[i + j] -= (d + inner) * out[i + j]; if (e < 0) v[i + j] -= e * out[i + j]; } } } // the leg is in the way
      const l = Math.hypot(o[i], o[i + 1], o[i + 2]); if (l > most) for (let j = 0; j < 3; j++) { o[i + j] *= most / l; v[i + j] *= .6; }
    }
    return o;
  } };
}
