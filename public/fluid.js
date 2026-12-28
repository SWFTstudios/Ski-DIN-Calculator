/* Fluid: nobody starts or stops moving at full speed. A muscle takes a moment to pull, and the arm or the back it moves has weight, so every
   part of the body speeds up, flies and slows down again, however quick the move is. Everything here only changes how the body gets from one
   shape to the next. The shapes themselves, the ride, its speed and its line stay the same.
   Without a time step (stills, lessons, tests) the exact shape comes back. */
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
/* From 0 to 1 the way a hand reaches for something: slow off the mark, quickest half way, and settling softly. (The path with the least jerk.) */
export const glide = t => { t = clamp(t); return t * t * t * (t * (6 * t - 15) + 10); };
/* How far through its time a grab is, 0 to 1, from how much of it you see. A hold is eased in once already; easing it again makes it a snap. */
export const through = k => .5 - Math.sin(Math.asin(1 - 2 * clamp(k)) / 3);
/* A number that follows another one like a limb: the muscle tightens first (m), then the part picks up speed, so it never jumps, never starts
   with a jerk and never overshoots. w is how strong the muscle is. */
export function follow(s, to, w, dt) {
  if (!s.on) { s.on = 1; s.x = s.m = to; s.v = 0; return to; }
  for (let n = Math.max(1, Math.ceil(dt / .012)), h = dt / n; n--;) { s.m += (to - s.m) * (1 - Math.exp(-1.6 * w * h)); const e = Math.exp(-w * h), d = s.x - s.m, k = (s.v + w * d) * h; s.v = (s.v - w * k) * e; s.x = s.m + (d + k) * e; }
  return s.x;
}
// How strong each part is. The legs are quick, the back and hips are heavy, the arms are loose, and the head has its own way of turning (poseHead).
const PARTS = { crouch: 38, lean: 26, tilt: 40, twist: 24, sway: 24, hipX: 26, shift: 26, drive: 26, sit: 26, long: 30, arms: 22, swing: 22, hang: 20, spread: 20, throw: 20, flare: 20, wide: 28, nod: 24, tweak: 22, bone: 22, ready: 22, balance: 22, drape: 22, back: 20, crossRail: 36, turnBack: 26, turnSide: 26, push: 26, tuck: 24, sitBack: 24 };
const LISTS = { hands: 26, steps: 80, footZ: 36 }; // hands on steel, and what each foot does on its own
const FADE = ['long', 'push']; // absent means none of it
const from0 = (s, n) => s[n] ||= { on: 1, x: 0, m: 0, v: 0 };
export function fluid(pose, kept, dt) {
  const now = kept.now ||= {}, was = kept.raw ||= {}; dt = Math.max(0, dt);
  // No time has gone by. The same shape drawn again stays as it was; a new one is a still, and comes out exactly.
  if (!dt && Object.keys(PARTS).some(k => typeof pose[k] === 'number' && was[k] !== undefined && Math.abs(pose[k] - was[k]) > 1e-6)) for (const k in now) delete now[k];
  const fresh = !Object.keys(now).length; if (!fresh) for (const k of FADE) if (pose[k] === undefined && now[k]?.x > .004) pose[k] = 0;
  const quick = 1 + 1.5 * clamp(pose.push || 0); // poling, the back swings in step with the arms, which are smooth already
  for (const k in PARTS) {
    const to = pose[k]; if (typeof to !== 'number' || !Number.isFinite(to)) { delete now[k]; continue; }
    if (!fresh && FADE.includes(k)) from0(now, k); was[k] = to; pose[k] = follow(now[k] ||= { on: 0 }, to, PARTS[k] * (k === 'push' ? 1 : quick), dt);
  }
  // The same for lists of places, one for each side. A hand that is wanted somewhere fades in there and fades out again; feet come from and go back to where they stand.
  for (const k in LISTS) {
    let to = pose[k]; const s = now[k]; if (!to && s && dt) to = s.map(o => { const v = {}; for (const n in o) v[n] = k === 'hands' && n !== 'w' ? o[n].m : 0; return v; });
    if (!to) { delete now[k]; continue; } const own = now[k] ||= [{}, {}];
    const out = to.map((v, i) => {
      const one = (o, n) => typeof o === 'number' && Number.isFinite(o) ? follow(fresh || k === 'hands' && n !== 'w' || k === 'footZ' ? own[i][n] ||= { on: 0 } : from0(own[i], n), o, LISTS[k], dt) : o;
      if (typeof v === 'number') return one(v, 'v'); const o = { ...v }; for (const n in v) o[n] = one(v[n], n); return o; });
    if (!pose[k] && own.every(o => Object.entries(o).every(([n, q]) => k === 'hands' && n !== 'w' || Math.abs(q.x) < .004))) { delete now[k]; continue; }
    pose[k] = out;
  }
  // The poles keep going round while the push fades out.
  if (pose.strokes) kept.strokes = pose.strokes; else if (pose.push > .004) pose.strokes = kept.strokes;
  return pose;
}
/* The last safety net, for one point of the body: a hand, a foot, or the way a knee points. Where a point would leap or start with a jerk because one
   move handed over to another, it carries on the way it was going and melts into the new move instead. While it moves smoothly nothing is added, so
   it is never late. `most` is how hard it may be pushed, per second per second, and `far` how much it can be off. */
export function melt(most, far, w = 20) {
  const was = [0, 0, 0], v = [0, 0, 0], off = [0, 0, 0], ov = [0, 0, 0], nv = [0, 0, 0]; let on = 0;
  return { off, reset() { on = 0; off.fill(0); ov.fill(0); }, hush() { off.fill(0); ov.fill(0); }, // hush: exactly where it belongs, from now on
    follow(x, y, z, dt, keep) {
      if (!(dt > 0)) return off; const to = [x, y, z];
      if (!on) { if (keep) { on = 1; to.forEach((n, i) => { was[i] = n; v[i] = 0; }); } return off; }
      let a = 0; for (let i = 0; i < 3; i++) { nv[i] = (to[i] - was[i]) / dt; a += (nv[i] - v[i]) ** 2; } a = Math.sqrt(a) / dt;
      const k = on > 1 && a > most ? 1 - most / a : 0, e = Math.exp(-w * dt), out = [0, 0, 0], ow = [0, 0, 0]; let long = 0;
      for (let i = 0; i < 3; i++) { const s = ov[i] - k * (nv[i] - v[i]), q = (s + w * off[i]) * dt; ow[i] = (s - w * q) * e; out[i] = (off[i] + q) * e; long += out[i] ** 2; }
      long = Math.sqrt(long); if (long > far) for (let i = 0; i < 3; i++) { out[i] *= far / long; ow[i] *= .5; }
      if (keep) { on = 2; for (let i = 0; i < 3; i++) { was[i] = to[i]; v[i] = nv[i]; off[i] = out[i]; ov[i] = ow[i]; } }
      return out;
    } };
}
