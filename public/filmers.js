/* The person holding the camera in a replay. They are a rider too: they ride down with you, only take jumps they could really land,
   go round or wait for the rest, and hold a camera as steadily as their hands allow. crew.js turns this into pictures.
   On a clip with cam 'follow' this is clip.filmer, plain JSON:
   {who, gear, side, tricks:{'12.40':'up'}, keys:[{t, ang, dist, high, size, stand}]}
   tricks: how they take a trick, by its take-off time in ride seconds with two decimals. Missing means they decide.
   ang: degrees round you from the way you travel. 0 behind, 90 on your right, -90 on your left, 180 ahead.
   dist: metres from you. high: metres from the snow to the lens. size: -1 wide to 1 close. stand: planted there until the next key. */
const FILMER = (() => {
  const has = (o, k) => typeof k === 'string' && Object.hasOwn(o, k), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, u) => a + (b - a) * u;
  /* air, beside: the longest flight in seconds they follow over, and ride past beside; longer than that they wait by the landing.
     speed: as fast as they dare, m/s. push: how hard they can speed up or brake, m/s². late: seconds before they react.
     eye: how quickly the lens finds you again (higher is better). round: how far round you they can ride. ang, dist, high: where they like to be. fill: how much of the picture you take up. */
  const WHO = {
    rookie: { name: 'First-timer', about: 'Phone in one hand, hangs back, shaky. Waits at the bottom of anything big.', gear: 'phone', air: .4, beside: .9, speed: 16, push: 5, late: .35, eye: 4.2, shake: 2.1, round: 45, ang: 16, dist: 6.5, high: 1.45, fill: 0.34 },
    buddy: { name: 'Your buddy', about: 'Rides with you every day. Follows small jumps, goes round big ones.', gear: 'pole', air: 1.15, beside: 2, speed: 20, push: 6, late: .2, eye: 6.5, shake: 1.1, round: 95, ang: 24, dist: 4.8, high: 1.15, fill: 0.42 },
    pro: { name: 'Park filmer', about: 'Close, low and smooth. Hits most jumps right behind you.', gear: 'gimbal', air: 1.6, beside: 2.8, speed: 27, push: 9, late: .08, eye: 10, shake: .55, round: 136, ang: 26, dist: 3.9, high: .85, fill: 0.46 },
    legend: { name: 'Follow-cam legend', about: 'In the air with you, almost close enough to touch. Only the very biggest are too much.', gear: 'pole', air: 2.1, beside: 3.4, speed: 34, push: 12, late: .03, eye: 14, shake: .5, round: 150, ang: 32, dist: 2.7, high: .6, fill: 0.6 },
    oldie: { name: 'Old-school', about: 'Tape camcorder, quick zooms, stands by the rail and shouts.', gear: 'camcorder', air: .5, beside: 1.1, speed: 20, push: 6, late: .18, eye: 5.5, shake: 1.4, round: 80, ang: 30, dist: 4.4, high: .95, fill: 0.5, punch: true },
    tech: { name: '360 crew', about: '360° camera on a three metre pole. Floats round you and the horizon stays level.', gear: 'cam360', air: 1.2, beside: 2.4, speed: 22, push: 7, late: .12, eye: 12, shake: .8, round: 120, ang: 34, dist: 4, high: 2.1, fill: 0.4 }
  };
  // tight, wide: the lens from fully zoomed in to fully out, degrees up and down in a wide picture. reach: the highest they can hold it above the snow. lean: how far the picture tips as they ride round you. low: metres the stick hangs under their feet in the air, to look up at you.
  const GEAR = {
    phone: { name: 'Phone', about: 'Held in the hand.', tight: 26, wide: 54, reach: 2, shake: 1 },
    pole: { name: 'Action cam on a pole', about: 'Wide lens, low to the snow or up over you.', tight: 50, wide: 78, reach: 3, shake: .75 },
    superwide: { name: 'Superwide action cam', about: 'The widest lens. Get close, or you are tiny.', tight: 84, wide: 100, reach: 3, shake: .7, lean: .24, low: .75 },
    gimbal: { name: 'Camera on a gimbal', about: 'Motors take the shake out.', tight: 28, wide: 58, reach: 2.2, shake: .3 },
    cam360: { name: '360° camera on a pole', about: 'Steady and always level.', tight: 40, wide: 82, reach: 3.8, shake: .18, level: true },
    camcorder: { name: 'Tape camcorder', about: 'Long zoom, heavy, every bump shows.', tight: 7, wide: 50, reach: 1.9, shake: 1.15 }
  };
  const SIDES = { auto: 'They choose', left: 'Your left', right: 'Your right' };
  const ROUTES = { auto: 'They decide', up: 'Follow up the ramp', beside: 'Ride past beside it', wait: 'Wait by the landing' };
  const LIMITS = { ang: [-180, 180], dist: [1.8, 40], high: [.3, 4], size: [-1, 1] }, START = { ang: 25, dist: 4.5, high: 1.1, size: 0 }, PARTS = Object.keys(LIMITS), NEAR = .06;
  const turn = a => ((a + 180) % 360 + 360) % 360 - 180, name = t => (+t).toFixed(2);
  const key = (t, k = {}) => { const o = { t }; for (const p of PARTS) o[p] = clamp(Number.isFinite(k[p]) ? k[p] : START[p], ...LIMITS[p]); if (k.stand === true) o.stand = true; return o; };
  const sort = f => f.keys.sort((a, b) => a.t - b.t);
  function tidy(o) {
    const s = o && typeof o === 'object' ? o : {}, tricks = {};
    for (const k in s.tricks || {}) if (Number.isFinite(+k) && has(ROUTES, s.tricks[k]) && s.tricks[k] !== 'auto') tricks[name(k)] = s.tricks[k];
    const f = { who: has(WHO, s.who) ? s.who : 'buddy', gear: has(GEAR, s.gear) ? s.gear : 'auto', side: has(SIDES, s.side) ? s.side : 'auto', tricks, keys: (Array.isArray(s.keys) ? s.keys : []).filter(k => k && Number.isFinite(k.t)).map(k => key(k.t, k)) };
    sort(f); return f;
  }
  const gear = f => GEAR[f.gear] || GEAR[WHO[f.who].gear];
  // Which key a moment is on, or -1.
  const on = (f, t) => f.keys.findIndex(k => Math.abs(k.t - t) < NEAR);
  // Where the keys put them at a moment, or null when there are none. How much that counts is `pull`.
  function at(f, t) {
    const ks = f.keys, n = ks.length; if (!n) return null; if (t <= ks[0].t) return { ...ks[0], t }; if (t >= ks[n - 1].t) return { ...ks[n - 1], t };
    const i = ks.findIndex(k => k.t > t) - 1, a = ks[i], b = ks[i + 1]; if (a.stand) return { ...a, t };
    let u = (t - a.t) / (b.t - a.t); u = u * u * (3 - 2 * u); const out = { t };
    for (const p of PARTS) out[p] = p === 'ang' ? turn(a.ang + turn(b.ang - a.ang) * u) : mix(a[p], b[p], u);
    return out;
  }
  // 1 between keys, and easing back to the filmer's own ideas over two seconds before the first and after the last.
  function pull(f, t) { const ks = f.keys; if (!ks.length) return 0; const u = clamp(1 - Math.max(ks[0].t - t, t - ks.at(-1).t, 0) / 2, 0, 1); return u * u * (3 - 2 * u); }
  /* Change the key at a moment, or set a new one there. `from` is where the filmer is without it (W.filming(f).at(t)), so a new key starts from what you see. */
  function put(f, t, change, from) { let i = on(f, t); if (i < 0) { f.keys.push(key(t, from || at(f, t) || START)); sort(f); i = on(f, t); } f.keys[i] = key(f.keys[i].t, { ...f.keys[i], ...change }); return i; }
  function add(f, t, from) { if (on(f, t) >= 0) return false; put(f, t, {}, from); return true; }
  function drop(f, t) { const i = on(f, t); if (i < 0) return false; f.keys.splice(i, 1); return true; }
  const next = (f, t, d) => d > 0 ? f.keys.find(k => k.t > t + NEAR) : f.keys.findLast(k => k.t < t - NEAR);
  const route = (f, off) => f.tricks[name(off)] || 'auto';
  function setRoute(f, off, how) { if (how === 'auto' || !has(ROUTES, how)) delete f.tricks[name(off)]; else f.tricks[name(off)] = how; }
  // The same filmer with every moment `by` seconds later, for films cut from several runs.
  const shift = (f, by) => ({ ...f, keys: (f.keys || []).map(k => ({ ...k, t: k.t + by })), tricks: Object.fromEntries(Object.entries(f.tricks || {}).map(([k, v]) => [name(+k + by), v])) });
  return { shift, WHO, GEAR, SIDES, ROUTES, LIMITS, START, tidy, gear, on, at, pull, put, add, drop, next, route, setRoute, turn };
})();
globalThis.FILMER = FILMER;
if (typeof module !== 'undefined') module.exports = FILMER;
