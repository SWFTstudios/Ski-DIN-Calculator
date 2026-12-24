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
