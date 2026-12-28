/* Phones: an old brick, a flip phone, a slim slide phone and two smartphones, in the rider's hand and as cameras for a clip. Plain data and maths, no 3D in here.
   rider.js draws and holds them, actionview.js films from them, studio.js offers them. The designs are nobody's in particular.
   A recording is movement, so any run can be filmed on any phone afterwards, also one ridden with empty hands: `carry` puts it in the hand. */
const CELL = (() => {
  const POLE = globalThis.SELFIE || (typeof require === 'function' ? require('./selfie.js') : null);
  /* fov is along the long side of the picture: [selfie, handheld], `ultra` is the second lens. rows is how many lines the short side has, nothing for
     as sharp as the screen. fps is pictures a second. cheap is how badly the video is squeezed, rough how much of your hand gets through.
     grade is as in selfie.js. These are the style of their time, not measured from a real phone. */
  const MODELS = {
    brick: { name: 'Brickett 5', short: 'Brickett', note: 'Old-school phone. Barely a video at all.', fov: [56, 54], rows: 120, fps: 10, cheap: 1, rough: 1.4, lag: .03, iso: 800, sharp: 'high', grade: { c: 1.15, s: .6, lift: .06, tint: [.96, 1.05], open: 0, ev: .1 } },
    flip: { name: 'Snapjack', short: 'Snapjack', note: 'Flip phone. Tiny, blocky video. Early 2000s.', fov: [58, 56], rows: 176, fps: 15, cheap: 1, rough: 1.35, lag: .03, iso: 800, sharp: 'high', grade: { c: 1.1, s: .74, lift: .05, tint: [.97, 1.06], open: 0, ev: .1 } },
    slide: { name: 'Glider', short: 'Glider', note: 'Slide phone. Slim metal, soft and warm video.', fov: [60, 60], rows: 288, fps: 20, cheap: .55, rough: 1.15, lag: .04, iso: 400, sharp: 'medium', grade: { c: 1.09, s: .92, lift: .03, tint: [1.05, .95], open: .1, ev: .06 } },
    droid: { name: 'Fennec 8', short: 'Fennec', note: 'Smartphone. Bright, with the widest lens.', fov: [76, 76], ultra: 112, rows: 0, fps: 0, cheap: 0, rough: .6, lag: .08, iso: 100, sharp: 'high', grade: { c: 1.08, s: 1.2, lift: 0, tint: [1.02, .99], open: .5, ev: .03 } },
    smart: { name: 'Pomelo 12', short: 'Pomelo', note: 'Smartphone. Sharp and steady, with a wide lens.', fov: [74, 73], ultra: 106, rows: 0, fps: 0, cheap: 0, rough: .55, lag: .08, iso: 100, sharp: 'medium', grade: { c: 1.04, s: 1.1, lift: 0, tint: [1.01, 1], open: .6, ev: 0 } }
  };
  /* The two ways to hold it. `reach` is how far the arm is stretched, and the pairs are degrees round from the chest and up, as in SELFIE.HOLDS. */
  const SHOTS = {
    selfie: { name: 'Selfie', reach: .93, ski: [24, 10], lead: [54, 10], rear: [14, 14] },
    pov: { name: 'Handheld POV', reach: .72, ski: [-4, 12], lead: [40, 12], rear: [-34, 14] }
  };
  const has = (o, k) => typeof k === 'string' && Object.hasOwn(o, k), R = Math.PI / 180;
  // `shell` is its color and `skin` the case on it, both optional (phonekit.js).
  const hex = v => /^#[\da-f]{6}$/i.test(v);
  const clean = (o, board = false, goofy = false) => {
    const s = o && typeof o === 'object' ? o : {};
    return { on: s.on === true, model: has(MODELS, s.model) ? s.model : 'droid', shot: has(SHOTS, s.shot) ? s.shot : 'selfie', hand: s.hand === 1 || s.hand === -1 ? s.hand : board && goofy ? -1 : 1, ...hex(s.shell) ? { shell: s.shell } : {}, ...hex(s.skin) ? { skin: s.skin } : {} };
  };
  // Which way the hand is stretched out, in body space (left, up, chest).
  function way(shot, s, board, front = 1) {
    const h = SHOTS[shot] || SHOTS.selfie, [round, up] = !board ? h.ski : s === front ? h.lead : h.rear, a = round * R, e = up * R;
    return [s * Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)];
  }
  // What a clip keeps: {model, shot, hand, ultra}. It starts as the phone you carried, or the one everybody starts with.
  function tidy(o, worn, board, goofy) { const { model, shot, hand } = clean(o || worn, board, goofy); return { model, shot, hand, ultra: !!(o?.ultra && MODELS[model].ultra) }; }
  const view = c => c.ultra && MODELS[c.model].ultra || MODELS[c.model].fov[+(c.shot === 'pov')];
  // Put a phone in the hand at one moment of a recording. A grab that needs that hand is done with the other one, as when you ride with it.
  function carry(p, c) {
    const [x, y, z] = way(c.shot, c.hand, p.board && !p.foot, p.goofy ? -1 : 1);
    Object.assign(p, { pole: 1, cell: c.model, poleHold: c.shot, poleHand: c.hand, poleTo: c.hand, poleLen: SHOTS[c.shot].reach, poleX: x, poleY: y, poleZ: z });
    // In a selfie you look into the lens, whichever way you ride. The phone is held out from the shoulder, so from the head it is further round than the arm.
    if (c.shot === 'selfie') p.neck = Math.atan2(c.hand * .2 + .56 * x, .56 * z);
    const holds = {}; for (const id in p.holds) { const to = POLE.free(p, id); holds[to] = Math.max(holds[to] || 0, p.holds[id]); } p.holds = holds;
  }
  return { MODELS, SHOTS, clean, way, tidy, view, carry };
})();
globalThis.CELL = CELL;
if (typeof module !== 'undefined') module.exports = CELL;
