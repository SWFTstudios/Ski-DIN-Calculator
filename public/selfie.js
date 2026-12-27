/* The 360° camera on a pole, as gear: how it is held, which grabs are left while a hand is busy with it, and how its footage is framed
   afterwards. Plain data and maths, no 3D in here. rider.js holds the pole, actionview.js films from it, studio.js edits.
   A 360° camera sees every way at once, so nothing is lost by choosing the view later: a frame is only a direction and a lens. */
const SELFIE = (() => {
  const R = Math.PI / 180, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
  /* The three looks. `hold` is how long the picture takes to follow the rider, in seconds. grade is contrast, colour, lifted shadows, tint,
     `open` (shadows opened and bright snow held back) and exposure in stops. The looks follow each maker's style, not measured footage. */
  const PROFILES = {
    flow: { name: 'Insta360 style', note: 'Wide and very smooth, made for reframing.', fov: 110, bend: 45, hold: .16, sharp: 'medium', grade: { c: 1.05, s: 1.1, lift: .005, tint: [1, 1.01], open: .35, ev: 0 } },
    cine: { name: 'Osmo 360 style', note: 'Natural color, open shadows, snow that keeps its detail.', fov: 100, bend: 25, hold: .11, sharp: 'low', grade: { c: 1, s: .97, lift: .012, tint: [1.02, .985], open: .75, ev: -.2 } },
    punch: { name: 'GoPro 360 style', note: 'Punchy color and a wide, curved picture.', fov: 128, bend: 90, hold: .07, sharp: 'high', grade: { c: 1.16, s: 1.27, lift: 0, tint: [1.01, 1.02], open: 0, ev: .05 } }
  };
  /* How you carry the pole, as degrees round from the chest (skis) and up. + is out to the side of the hand that holds it.
     On a board the chest faces across the hill, so there it depends on whether the front or the back hand has it. */
  const HOLDS = {
    front: { name: 'In front', ski: [16, 12], lead: [58, 14], rear: [-52, 22] }, high: { name: 'Raised', ski: [24, 50], lead: [52, 50], rear: [12, 54] },
    side: { name: 'To the side', ski: [82, 16], lead: [6, 12], rear: [2, 12] }, back: { name: 'Behind', ski: [148, 26], lead: [-50, 30], rear: [66, 22] },
    low: { name: 'Low', ski: [28, -22], lead: [50, -18], rear: [8, -16] }
  };
  const START = { on: false, cam: 'flow', len: 1.2, hold: 'front' }, LENGTH = [.3, 3];
  const has = (o, k) => typeof k === 'string' && Object.hasOwn(o, k), num = (v, [a, b], or) => v !== null && v !== '' && Number.isFinite(+v) ? clamp(+v, a, b) : or;
  // Settings that exist, whatever was saved. The hand starts as the left one, and on a board as the front one: that leaves the usual hand free to grab.
  function clean(o, board = false, goofy = false) {
    const s = o && typeof o === 'object' ? o : {};
    return { on: s.on === true, cam: has(PROFILES, s.cam) ? s.cam : START.cam, len: num(s.len, LENGTH, START.len), hold: has(HOLDS, s.hold) ? s.hold : START.hold, hand: s.hand === 1 || s.hand === -1 ? s.hand : board && goofy ? -1 : 1 };
  }
  // Which way the pole points in body space (left, up, chest) when hand `s` has it: 1 left, -1 right. `front` is the side the front foot is on.
  function way(hold, s, board, front = 1) {
    const h = HOLDS[hold] || HOLDS.front, [round, up] = !board ? h.ski : s === front ? h.lead : h.rear, a = round * R, e = up * R;
    return [s * Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)];
  }

  /* One hand is busy, so a grab that needs it becomes the nearest one the other hand can do. On skis every one-handed grab is simply done
     with the free hand, which rider.js mirrors. On a board each grab belongs to a hand, so it is swapped. */
  const TWO = { truck: 'nose', dubtail: 'tail', dubblunt: 'blunt', octo: 'mute' };
  const LEAD = { nose: 'crail', rocket: 'crail', melon: 'stale', method: 'stale', mute: 'indy', truck: 'indy' }, REAR = { tail: 'melon', stale: 'melon', crail: 'nose', rocket: 'nose', indy: 'mute', truck: 'mute' };
  const grab = (board, lead, id) => (board ? lead ? LEAD : REAR : TWO)[id] || id;
  // The same, from what is known about someone riding. `p` has pole, poleHand and goofy.
  const free = (p, id) => p.pole ? grab(p.board, Math.sign(p.poleHand || p.poleTo || 1) === (p.goofy ? -1 : 1), id) : p.boom ? grab(p.board, (p.board && p.goofy ? -1 : 1) === (p.goofy ? -1 : 1), id) : id; // a boombox takes a hand too

  /* ---------- framing afterwards ----------
     A key is one framing at one moment of the ride: `t` seconds, yaw (+ turns right), pitch (+ up), roll, field of view along the long side
     of the picture, pole length in metres and lens distortion in percent. One key is a view that never changes. */
  const LIMITS = { yaw: [-180, 180], pitch: [-90, 90], roll: [-180, 180], fov: [40, 300], len: [.3, 3], bend: [0, 100] }, PARTS = Object.keys(LIMITS);
  const EASES = { smooth: 'Smooth', linear: 'Steady', cut: 'Cut' };
  const turn = a => ((a + 180) % 360 + 360) % 360 - 180;
  const PRESETS = {
    selfie: { name: 'Selfie', yaw: 0, pitch: 0, roll: 0 }, third: { name: 'Third person', yaw: 0, pitch: -4, roll: 0, len: 2.6, fov: 92, bend: 20 }, ahead: { name: 'Look ahead', yaw: 180, pitch: 0, roll: 0 },
    planet: { name: 'Tiny planet', yaw: 0, pitch: -90, roll: 0, fov: 286, bend: 50 }, hole: { name: 'Rabbit hole', yaw: 0, pitch: 90, roll: 0, fov: 290, bend: 50 }
  };
  const key = (t, k = {}) => Object.assign({ t }, Object.fromEntries(PARTS.map(p => [p, num(k[p], LIMITS[p], { fov: 110, len: START.len, bend: 45 }[p] ?? 0)])));
  // How a clip starts out: you in the middle, filmed with the camera you wore.
  function clip(worn, t = 0) { const s = clean(worn), p = PROFILES[s.cam]; return { cam: s.cam, track: true, horizon: true, steady: true, ease: 'smooth', keys: [key(t, { fov: p.fov, bend: p.bend, len: s.len })] }; }
  function tidy(o, worn) {
    const c = clip(worn), s = o && typeof o === 'object' ? o : c, keys = Array.isArray(s.keys) ? s.keys.filter(k => k && Number.isFinite(k.t)).map(k => key(k.t, k)).sort((a, b) => a.t - b.t) : [];
    return { cam: has(PROFILES, s.cam) ? s.cam : c.cam, track: s.track !== false, horizon: s.horizon !== false, steady: s.steady !== false, ease: has(EASES, s.ease) ? s.ease : 'smooth', keys: keys.length ? keys : c.keys };
  }
  const NEAR = .06; // seconds: this close to a key is on it
  const on = (c, t) => c.keys.length < 2 ? 0 : c.keys.findIndex(k => Math.abs(k.t - t) < NEAR);
  function at(c, t) {
    const ks = c.keys, n = ks.length; if (t <= ks[0].t || n < 2) return { ...ks[0] }; if (t >= ks[n - 1].t) return { ...ks[n - 1] };
    const i = ks.findIndex(k => k.t > t) - 1, a = ks[i], b = ks[i + 1]; let u = (t - a.t) / (b.t - a.t);
    if (c.ease === 'cut') return { ...a }; if (c.ease === 'smooth') u = u * u * (3 - 2 * u);
    const out = { t }; for (const p of PARTS) out[p] = p === 'yaw' || p === 'roll' ? turn(a[p] + turn(b[p] - a[p]) * u) : p === 'fov' || p === 'len' ? a[p] * (b[p] / a[p]) ** u : mix(a[p], b[p], u); // the short way round, and an even zoom
    return out;
  }
  // Change the framing at one moment. With one key it changes everywhere. With more, it changes the key you are on or sets a new one.
  function put(c, t, change) {
    let i = on(c, t); if (i < 0) { c.keys.push(key(t, at(c, t))); c.keys.sort((a, b) => a.t - b.t); i = c.keys.findIndex(k => k.t === t); }
    c.keys[i] = key(c.keys[i].t, { ...c.keys[i], ...change }); return i;
  }
  function add(c, t) { if (c.keys.some(k => Math.abs(k.t - t) < NEAR)) return false; c.keys.push(key(t, at(c, t))); c.keys.sort((a, b) => a.t - b.t); return true; }
  function drop(c, t) { const i = on(c, t); if (i < 0 || c.keys.length < 2) return false; c.keys.splice(i, 1); return true; }
  const next = (c, t, d) => d > 0 ? c.keys.find(k => k.t > t + NEAR) : c.keys.findLast(k => k.t < t - NEAR);
  /* An edit made for you: a selfie between tricks, further out and wider in the air, and a tiny planet for the biggest one. */
  function reframe(c, tricks, from, to) {
    const p = PROFILES[c.cam], len = c.keys[0].len, base = { fov: p.fov, bend: p.bend, len }, list = tricks.filter(k => k.off >= from && k.land <= to), big = list.reduce((a, b) => !a || b.land - b.off > a.land - a.off ? b : a, null), keys = [key(from, base)];
    const push = (t, k) => { if (t > keys.at(-1).t + NEAR * 2 && t < to) keys.push(key(t, k)); };
    list.forEach((k, i) => {
      const d = k.land - k.off, mid = k.off + d / 2, side = i % 2 ? -1 : 1;
      push(k.off - .5, { ...base, yaw: 14 * side });
      if (k === big && !k.rail && d > .7) push(mid, { ...PRESETS.planet, len }); else push(mid, { ...base, yaw: -10 * side, fov: Math.min(150, p.fov * 1.2), len: Math.min(3, len * 1.5) });
      push(k.land + .45, { ...base });
    });
    c.keys = keys; c.ease = 'smooth'; return c;
  }

  /* The lens for a framing, in the form actioncam.js uses. Without distortion straight lines stay straight, until the view is too wide for that:
     past about 140 degrees no flat picture exists, so some curve always comes back. */
  function optics(k, shape) {
    const t = clamp(k.fov, ...LIMITS.fov) * R / 2, b = Math.min(1 - clamp(k.bend, 0, 100) / 100, 1.25 / t), w = b > .001 ? Math.tan(b * t) / b : t;
    return shape < 1 ? { w: w * shape, h: w, ax: 1, ay: 1, k: b > .001 ? b : 0, box: [1, 1], shape } : { w, h: w / shape, ax: 1, ay: 1, k: b > .001 ? b : 0, box: [1, 1], shape };
  }
  return { PROFILES, HOLDS, START, LENGTH, LIMITS, EASES, PRESETS, clean, way, grab, free, key, clip, tidy, on, at, put, add, drop, next, reframe, optics, turn };
})();
globalThis.SELFIE = SELFIE;
if (typeof module !== 'undefined') module.exports = SELFIE;
