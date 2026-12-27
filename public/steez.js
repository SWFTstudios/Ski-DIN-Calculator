/* Style as motion. One jump, from the last carve on the run-in to rolling away tall, written as a performance:
   loose and low-handed on the way in, one slow squeeze, legs last off the lip, a long quiet float with a single push into the grab,
   feet found early, a deep soft landing with the chest over the knees, then no hurry at all to stand back up.
   Every line is a smooth curve through a few key moments, timed from the lip and from the landing.
   Timing comes from footage: about 2 s of air on a big jump, 0.5 to 0.85 s to come up from a landing. */
import { orient, lay } from './rider.js';
const { sin, cos, tan, atan, atan2, hypot, min, max, abs, PI } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), ease = t => { t = clamp(t); return t * t * (3 - 2 * t); }, D = PI / 180;

/* A curve through [time, value] points with no corners and no overshoot between them. */
export function line(pts) {
  const n = pts.length, x = pts.map(p => p[0]), y = pts.map(p => p[1]), h = [], d = [], m = [];
  for (let i = 0; i < n - 1; i++) { h[i] = x[i + 1] - x[i]; d[i] = (y[i + 1] - y[i]) / h[i]; }
  m[0] = m[n - 1] = 0; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 3 * (h[i - 1] + h[i]) / ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i]);
  return t => { if (t <= x[0]) return y[0]; if (t >= x[n - 1]) return y[n - 1]; let i = 0, j = n - 1; while (j - i > 1) { const k = (i + j) >> 1; if (t > x[k]) i = k; else j = k; } const u = (t - x[i]) / h[i], u2 = u * u, u3 = u2 * u;
    return y[i] * (2 * u3 - 3 * u2 + 1) + h[i] * m[i] * (u3 - 2 * u2 + u) + y[i + 1] * (3 * u2 - 2 * u3) + h[i] * m[i + 1] * (u3 - u2); };
}

// The same curve with its bends spread out, `wide` metres to each side: a carve builds and fades, it never switches on.
export function flowing(pts, wide) {
  const f = line(pts), from = -60, step = .25, n = 800, w = Math.round(wide / step); let a = Array.from({ length: n }, (_, i) => f(from + i * step));
  for (let pass = 0; pass < 3; pass++) a = a.map((_, i) => { let k = 0, sum = 0; for (let j = max(0, i - w); j <= min(n - 1, i + w); j++) { sum += a[j]; k++; } return sum / k; });
  return line(a.map((v, i) => [from + i * step, v]));
}

/* ---------- the jump ---------- */
export const LIP = 27 * D, WIDE = 3.2;
const STEP = .05, FROM = -60, TO = 130, slopeAt = line([[-60, -11], [-26, -11], [-16, -8], [-9.5, 6], [-4, 22], [0, 27]]), after = line([[0, 4], [12, 3], [16.5, 4], [20, 31], [32, 31], [46, 20], [62, 8], [130, 6]]);
const up = [], count = Math.round((TO - FROM) / STEP) + 1; { let y = 0; const k0 = Math.round(-FROM / STEP); up[k0] = 0; for (let k = k0 - 1; k >= 0; k--) up[k] = up[k + 1] - tan(slopeAt(FROM + (k + .5) * STEP) * D) * STEP; y = -.75; for (let k = k0 + 1; k < count; k++) { y -= tan(after(FROM + (k - .5) * STEP) * D) * STEP; up[k] = y; } }
export const height = z => { const k = clamp((z - FROM) / STEP, 0, count - 1.001), i = Math.floor(k), f = k - i; return z > 0 && z < STEP ? up[i + 1] : up[i] + (up[i + 1] - up[i]) * f; };
export const pitchAt = z => atan((height(z - .3) - height(z + .3)) / .6); // + is downhill

// The path of the rider's feet, worked out once: rolling on snow, thrown off the lip, and falling like anything falls.
function path(pop) {
  const dt = 1 / 240, out = []; let z = -39, v = 16.8, y = height(z), t = 0, vy = 0, vz = 0, lip = 0, land = 0;
  while (z < 124 && t < 14) { const air = lip && !land; out.push([z, y, air ? hypot(vy, vz) : v]); t += dt;
    if (air) { vy -= 9.81 * dt; z += vz * dt; y += vy * dt; if (y <= height(z)) { y = height(z); land = t; const a = pitchAt(z); v = vz * cos(a) - vy * sin(a); } }
    else { const a = z < 0 ? -slopeAt(z) * D : pitchAt(z), g = z < 0 ? -9.81 * sin(slopeAt(z) * D) : 9.81 * sin(a); v += (g - .28 - .0042 * v * v - (land ? .28 * max(0, v - 11) : 0)) * dt; z += v * cos(a) * dt; if (z >= 0 && !lip) { z = 0; y = height(0); lip = t; vz = v * cos(LIP) - pop * sin(LIP); vy = v * sin(LIP) + pop * cos(LIP); } else y = height(z); } }
  return { out, dt, lip, land, end: t };
}

/* ---------- the riders' tricks ----------
   Times: ['-', s] counts from the lip, ['+', s] from the landing, and a plain number is a share of the time in the air. */
const both = (a, b) => ({ ...a, ...b });
const SKI = {
  crouch: [[-9, .2], [-1.75, .2], [-.5, .5], [-.2, .46], [.0, .1], [.16, .1], ['f.3', .42], ['f.62', .42], [']-.16', .12], [']0', .2], [']+.2', .88], [']+.32', .84], [']+.8', .36], [']+1.5', .15], [']+3', .22]],
  lean: [[-9, .16], [-1.5, .18], [-.45, .34], [-.05, .02], [.2, -.05], ['f.6', .04], [']-.2', .2], [']0', .16], [']+.25', .5], [']+.42', .44], [']+.95', .02], [']+1.8', -.08], [']+3.4', .1]],
  hang: [[-9, 1], [-.9, 1], [-.3, .75], [.05, 0], [']-.1', 0], [']+.35', .55], [']+.8', 1], [']+9', 1]],
  arms: [[-9, .15], [-.4, .2], [.05, .62], [.35, .5], ['f.6', .45], [']-.25', .62], [']+.18', .66], [']+.9', .22], [']+2', .12]],
  swing: [[-1.2, 0], [-.42, -.55], [-.02, .7], [.4, .1], [']-.4', 0], [']-.08', .3], [']+.2', -.45], [']+.8', -.05], [']+1.3', 0]],
  wide: [[-9, .02], [-.4, .3], [.1, .16], [']-.25', .3], [']0', .5], [']+.3', .62], [']+1.2', .16], [']+2.5', 0]],
  spread: [[-9, .1], [-.3, .25], [0, .5], [']0', .7], [']+.25', .85], [']+.9', .2], [']+1.8', .06]],
  flare: [[-9, .12], [-.3, .3], [.1, .8], [']-.2', .6], [']+.2', .8], [']+1.2', .12]],
  float: [[.0, 0], [.34, 1], [']-.3', 1], [']-.02', 0]],
  sway: [[-9, 0], [']+.9', 0], [']+1.6', .05], [']+2.6', -.04], [']+3.4', .02]],
  fz: [[-1.2, 0], [-.4, .04], [.2, .07], [']-.1', .05], [']+.3', .07], [']+1.4', .02]],
  nod: [[-9, 0], [-.6, .02], [.1, -.08], [']-.5', .14], [']+.1', .1], [']+.8', 0], [']+1.5', .1], [']+1.9', -.06], [']+2.4', 0]]
};
const BOARD = both(SKI, {
  crouch: [[-9, .24], [-1.7, .24], [-.5, .62], [-.2, .56], [0, .1], [.16, .12], ['f.3', .5], ['f.62', .5], [']-.16', .16], [']0', .26], [']+.24', 1], [']+.38', .95], [']+.9', .42], [']+1.6', .14], [']+3.2', .2]],
  lean: [[-9, .02], [-1.5, .04], [-.45, .22], [-.05, -.08], [.2, -.08], [']-.2', .1], [']0', .1], [']+.28', .58], [']+.48', .5], [']+1.1', .06], [']+1.9', -.08], [']+3.4', 0]],
  arms: [[-9, .16], [-.4, .2], [.05, .7], [.35, .55], ['f.6', .42], [']-.25', .6], [']+.2', .52], [']+.9', .2], [']+2', .1]],
  wide: [[-9, .4]], flare: [[-9, 0]], fz: [[-9, 0]]
});
/* turn: full spin in radians, + to the rider's left. dip and axis: how far the body tips off level in the middle, and which way.
   grab: [[id, on, full, tweaked, letting go, off]] as shares of the air. x: the line taken, in metres across the run. */
export const TRICKS = {
  safety360: { sport: 'ski', name: '360 safety', pop: 1.5, turn: 2 * PI, wind: -.3, dip: [[.05, 0], [.5, .34], [.95, 0]], axis: -.5, grabs: [['safety', .12, .3, .5, .66, .82]],
    x: [[-40, 1.10], [-30, 0.95], [-17, -0.10], [-5, 0.00], [0, 0.00], [24, 0.30], [40, 1.00], [58, -0.38], [78, 0.46], [104, 0.00]], look: [[-9, 0], [-.7, .05], [-.1, .5], ['f.4', 1.0], ['f.75', .7], [']-.1', .15], [']+.9', 0], [']+1.6', .75], [']+2.5', .7], [']+3.1', 0]] },
  cork720: { sport: 'ski', name: 'Cork 720 japan', pop: 1.9, turn: 4 * PI, wind: -.45, dip: [[.0, 0], [.22, .85], [.5, 1.25], [.72, .8], [.96, 0]], axis: -.7, grabs: [['japan', .14, .28, .42, .62, .76]],
    x: [[-40, -1.20], [-30, -1.00], [-17, 0.15], [-5, 0.00], [0, 0.00], [24, -0.20], [40, -0.90], [58, 0.42], [78, -0.34], [104, 0.00]], look: [[-9, 0], [-.7, -.05], [-.1, .7], ['f.5', 1.1], ['f.8', .8], [']-.08', .2], [']+.9', 0], [']+1.7', -.7], [']+2.4', -.6], [']+3', 0]] },
  method: { sport: 'board', name: 'Method', pop: 1.5, turn: 0, drift: [[0, 0], [.2, -.16], [.5, -.42], [.78, -.12], [.97, 0]], wind: .2, dip: [[0, 0], [.5, -.2], [.95, 0]], axis: PI / 2, grabs: [['method', .12, .34, .54, .64, .84]],
    x: [[-40, 0.90], [-30, 1.20], [-17, 0.10], [-5, -0.05], [0, 0.00], [24, 0.10], [40, 0.70], [58, -0.55], [80, 0.38], [104, 0.00]], look: [[-9, 1.05], ['f.5', .9], [']0', 1.1], [']+.9', 1.0], [']+1.6', .5], [']+2.4', .45], [']+3.1', 1.05]] },
  front540: { sport: 'board', name: 'Frontside 540 indy', pop: 1.8, turn: 3 * PI, wind: -.55, dip: [[0, 0], [.22, .42], [.5, .62], [.75, .3], [.96, 0]], axis: -.4, grabs: [['indy', .12, .32, .46, .58, .86]],
    x: [[-40, -1.10], [-30, -1.20], [-17, 0.05], [-5, 0.10], [0, 0.00], [24, 0.20], [40, 0.90], [58, -0.42], [80, 0.34], [104, 0.00]], look: [[-9, 1.05], [-.3, 1.2], ['f.3', 1.3], ['f.62', 1.1], ['f.85', -.2], [']0', -1.0], [']+1', -1.05], [']+1.8', -.5], [']+2.5', -.5], [']+3.1', -1.05]], back: 1 }
};

/* Makes a take you can play at any time t, forwards or back. */
export function take(id) {
  const k = TRICKS[id], board = k.sport === 'board', p = path(k.pop), A = p.lip, B = p.land, air = B - A;
  const when = t => typeof t === 'number' ? A + t : t[0] === 'f' ? A + air * +t.slice(1) : B + +t.slice(1), c = {}, curves = both(board ? BOARD : SKI, { look: k.look });
  for (const n in curves) c[n] = line(curves[n].map(([t, v]) => [when(t), v]));
  const share = list => line(list.map(([t, v]) => [A + air * t, v])), dip = share(k.dip), drift = k.drift ? share(k.drift) : () => 0, x = flowing(k.x, 2.2);
  // The shoulders wind up against the spin, lead it off the lip, and stop before the feet do.
  const wind = line([[A - 1.3, 0], [A - .42, k.wind], [A + .1, -k.wind * 1.1], [A + air * .45, -k.wind * .35], [B - .2, k.wind * .5], [B + .25, k.wind * .4], [B + 1.1, 0]]);
  const rate = line([[A - .1, 0], [A + .16, .82], [A + air * .3, 1.12], [A + air * .68, 1.05], [B - .22, .5], [B + .1, .06], [B + .34, 0]]), N = 400, sum = [0], t0 = A - .1, span = B + .34 - t0; for (let i = 1; i <= N; i++) sum[i] = sum[i - 1] + rate(t0 + span * (i - .5) / N);
  const turned = t => { const u = clamp((t - t0) / span) * N, i = min(N - 1, Math.floor(u)); return k.turn * (sum[i] + (sum[i + 1] - sum[i]) * (u - i)) / sum[N]; };
  const grabs = k.grabs.map(([g, a, b, d, e, f]) => ({ g, on: share([[a, 0], [b, 1], [e, 1], [f, 0]]), push: share([[b, .35], [d, 1.12], [e, 1], [f, .5]]) }));
  const lie = line([[A - .12, -LIP], [A, -LIP], [A + air * .35, -LIP * .45], [A + air * .7, 14 * D], [B - .04, pitchAt(p.out[Math.round(B / p.dt)][0])], [B, pitchAt(p.out[Math.round(B / p.dt)][0])]]);
  const place = t => { const u = clamp(t / p.dt, 0, p.out.length - 1.001), i = Math.floor(u), f = u - i, a = p.out[i], b = p.out[i + 1]; return a.map((v, n) => v + (b[n] - v) * f); };
  const bump = (t, w) => { const d = t - B; return d > 0 && d < 1.2 ? Math.exp(-d * 7) * sin(d * w) : 0; };
  return { ...k, id, lip: A, land: B, air, end: B + 3.9, start: 0, place, across: x, pathAt: place,
    // Everything about the rider at time t. Root and pose go straight to a rider from makeRider.
    show(r, t) {
      const [z, y, v] = place(t), flying = t > A && t < B, d = .8, dx = (x(z + d) - x(z - d)) / (2 * d), bow = (x(z + d) - 2 * x(z) + x(z - d)) / d / d, ground = flying ? 0 : t <= A ? ease((A - t) / .4) : ease((t - B) / .45), turn = atan(dx) * ground, pull = .62 * Math.tanh(v * v * bow / 9.81 / .62) * ground, lean = -atan(pull) * .8;
      const w = t * 1.7, breath = .012 * sin(w * 1.3), wander = (sin(w * .41) + .6 * sin(w * .83 + 1)) / 1.6, holds = {}; let tweak = 1, K = 0; for (const g of grabs) { const n = g.on(t); if (n > .003) { holds[g.g] = n; tweak = g.push(t); K = max(K, n); } }
      const back = k.back && t > B - .05 ? -1 : 1, edge = clamp(abs(pull) * 1.2), s = 1, sw = turned(t) + drift(t), yaw = sw, toe = board ? clamp(pull * 1.7, -1, 1) * back * ground : 0, twist = wind(t) * (1 - .8 * K), settle = ease((t - B - .8) / .8);
      const pose = { crouch: c.crouch(t) + breath + .16 * edge * ground + .05 * bump(t, 16), lean: c.lean(t) + (board ? 0 : .04 * edge), hang: c.hang(t) * (1 - .25 * edge), arms: c.arms(t) + .03 * wander + .08 * edge, swing: c.swing(t), wide: c.wide(t), spread: c.spread(t) + .05 * wander, flare: c.flare(t), float: c.float(t), holds, tweak,
        look: c.look(t) + .05 * wander, nod: c.nod(t), sway: c.sway(t) * 1 + .012 * wander, edge: toe, twist: twist + (board ? -.1 * toe : .28 * pull * ground), tilt: board ? .12 * lean * back : .55 * lean, hipX: board ? .012 * wander * ground : -.03 * lean + .008 * wander, footZ: board ? [0, 0] : [c.fz(t) + .055 * lean, -c.fz(t) - .055 * lean], lift: [0, 0],
        throw: board ? (flying ? sin(PI * clamp((t - A) / air)) * .5 * (1 - K) : -.08 * wander * ground) : .5 * (1 - K) * ease((t - A) / .2) * ease((B - t) / .45) * Math.sign(k.turn || 1), drape: (board ? .5 : .25) * ease((B - t) / .4) * ease((t - A - .05) / .25), sweep: board ? .5 * pull * ground : .3 * pull, pitch: [0, 0],
        balance: .5 * bump(t, 11) + .12 * wander * ground * settle, vibration: board ? [.004 * sin(t * 47) * ground] : [.004 * sin(t * 43) * ground, .004 * sin(t * 51 + 1) * ground] };
      if (flying) { pose.press = 0; } r.pose(pose);
      if (flying) orient(r, yaw, dip(t), k.axis); else r.spin.rotation.set(0, yaw, 0);
      lay(r, 0, flying ? lie(t) : z < 0 ? -slopeAt(z) * D : pitchAt(z), turn, board ? lean * .95 : lean);
      r.root.position.set(x(z), y, z); return { z, y, x: x(z), v, flying, lean, turn, edge, pull };
    } };
}

/* ---------- the same style, on a rider you steer ----------
   The physics owns where the rider is, how they spin and when they land. This only says how the body carries itself:
   the same curves, stretched to however long this jump lasts. A small hop gets a little of it, a big jump all of it. */
const FLY = 2, shared = c => Object.fromEntries(['crouch', 'lean', 'hang', 'arms', 'swing', 'wide', 'spread', 'flare', 'fz', 'sway'].map(k => [k, line(c[k].map(([t, v]) => [typeof t === 'number' ? t : t[0] === 'f' ? FLY * +t.slice(1) : FLY + +t.slice(1), v]))]));
const STYLE = { ski: shared(SKI), board: shared(BOARD) };
// Where in the performance the rider is now, and how much of it to show.
export function moment(p) {
  if (p.foot || p.fix || p.rail || p.slip || p.done || p.down > 0) return { t: FLY + 2, w: 0 };
  if (p.surface === 'air') { const T = p.airTime + p.left, early = Math.min(p.airTime, .4), late = Math.min(p.left, .4), half = Math.min(1, T / .8);
    const t = p.airTime < .4 * half ? early / half : p.left < .4 * half ? FLY - late / half : .4 + (FLY - .8) * (p.airTime - .4 * half) / Math.max(.01, T - .8 * half);
    return { t, w: ease((T - .4) / 1.1) * (1 - .6 * clamp(Math.abs(p.pitch) / .9)) }; }
  if (p.windup) return { t: FLY + 2, w: 0 };
  const busy = Math.max(Math.abs(p.slash || 0), p.plow || 0, p.brake || 0, clamp(Math.abs(p.press) * 3), clamp(Math.max(0, p.gas) * 1.5), clamp(Math.abs(p.edge) * 1.5 - .3), clamp(1 - p.v / 3)), hit = clamp((p.touchForce || 0) / .8) * (1 - ease((p.touchAge - 1.1) / .8));
  return { t: FLY + p.touchAge, w: Math.max(hit * (1 - .5 * busy), p.board ? .5 * (1 - busy) : 0) };
}
// `kept` remembers the last frame, so leaving the lip or landing early flows into the next shape instead of jumping to it.
export function carry(pose, board, { t }, w, kept = {}, dt = 1) {
  const c = STYLE[board ? 'board' : 'ski'], soft = 1 - Math.exp(-24 * dt);
  // Steep ground already tips the rider forward, so on the landing the chest folds less than in the lookbook and never drops past level.
  const calm = ease((t - FLY + (board ? .12 : .5)) / (board ? .15 : .4)), want = { crouch: c.crouch(t) * (1 - .12 * calm), lean: c.lean(t) * (c.lean(t) > 0 ? 1 - (board ? .8 : 1.6) * calm : 1) };
  for (const k of ['hang', 'arms', 'swing', 'spread', 'wide', 'flare', 'fz', 'sway']) want[k] = c[k](t);
  for (const k in want) kept[k] = kept[k] === undefined ? want[k] : mix(kept[k], want[k], soft);
  if (w < .004) return; const to = k => { pose[k] = mix(pose[k] || 0, kept[k], w); };
  ['crouch', 'lean', 'hang', 'arms', 'swing', 'spread'].forEach(to);
  if (!board) { to('wide'); to('flare'); const f = kept.fz * w; pose.footZ[0] += f; pose.footZ[1] -= f; }
  pose.sway = (pose.sway || 0) + kept.sway * w;
}
const mix = (a, b, t) => a + (b - a) * t;
