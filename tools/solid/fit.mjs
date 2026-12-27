/* Rebuilds a grab so nothing solid goes through anything solid, held, tweaked, and all the way in and out, on small and tall riders.
   node tools/solid/fit.mjs ski japan out.json [seed] [seconds]    then   node tools/solid/apply.mjs ski out.json ...
   It starts from the pose in rider.js and stays as near to it as it can. SHAPE says what a grab should look like where the old pose was wrong. */
import fs from 'node:fs'; import * as THREE from '../../public/vendor/three-0.170.0.module.min.js';
import { makeRider, grabInfo } from '../../public/rider.js'; import { clashes } from './measure.mjs'; import { SHAPE } from './shapes.mjs';
const [, , sport, id, out, sd = '1', secs = '45'] = process.argv, board = sport === 'board', D = 180 / Math.PI, g = grabInfo(board, id), shape = SHAPE[sport]?.[id] || {};
let seed = +sd * 7919; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }, gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.283 * rnd());
const riders = [178, 150, 198].map(cm => makeRider({ sport, cm, kg: 22 * (cm / 100) ** 2, poles: !board, draped: false })), limbs = board ? ['B'] : ['L', 'R'];
// Bodies whose hands have the furthest to go: they only have to reach.
const { createRequire } = await import('node:module'), W_ = createRequire(import.meta.url)('../../public/wardrobe.js'), far = [W_.SHAPES.compact, W_.SHAPES.solid, { tall: 10, reach: -10, stride: 10, shoulders: -10 }, Object.fromEntries(W_.PARTS.map(k => [k, 10]))].map(body => makeRider({ sport, cm: 175, kg: 70, body, draped: false }));
const reached = (b, why) => { let c = 0; for (const r of far) { show(r, 1, b); c += .6 * Math.max(0, Math.max(...r.touch.gap) * 100 - 1.4) ** 2; } if (why && c > .3) why.reach = +c.toFixed(1); return c; };
const show = (r, w, bone, crouch = .5) => r.pose({ holds: { [id]: w }, float: 1, crouch, tweak: bone ? .5 + bone / 2 : .5 + .5 * Math.max(0, w * 4 - 3), bone: w > .6 || bone === 0 ? bone : 0 });
const turned = (r, i, x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(r.hands[i].quaternion);
// How the rider really holds themselves in the air just before a grab and after it, off a straight jump and in a spin, taken from the ride code.
const { check } = await import('./measure.mjs'), { moveById } = await import('../../public/movelist.js'), REST = [];
for (const [move, ...times] of [[(board ? 'b-' : '') + 'grab-' + (board ? 'method' : 'safety'), .24, .92], [(board ? 'b-' : '') + 'spin-540', .3, .6]]) { const all = []; let from = null; await check(moveById(move), {}, (t, c, r, p) => { if (p.surface === 'air') { from ??= t; all.push([p.left, r.last]); } }, r => { const was = r.pose; r.pose = p => { r.last = p; return was(p); }; }); const long = all.length; for (const f of times) REST.push({ ...all[Math.floor(f * (long - 1))][1] }); }
const rested = (r, k, w) => r.pose({ ...REST[k], holds: { [id]: w }, float: 1, bone: 0, tweak: Math.max(0, w * 4 - 3) });
const pts = r => { const j = r.joints(); return [...j.feet, ...j.knees, j.neck, ...j.hands, ...j.elbows].map(v => v.clone().sub(j.hip)); }, WEIGH = [1, 1, 1, 1, 1.5, .3, .3, .2, .2];
g.open ||= [0, 0];
const at = (r, i) => [new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0)].map(v => v.applyQuaternion(r.boots[i].quaternion));
const like = [0, 1].map(b => { show(riders[0], 1, b); return { p: pts(riders[0]), q: [0, 1].map(i => at(riders[0], i)) }; });
const lim = (v, [a, b]) => Math.max(0, a - v) ** 2 + Math.max(0, v - b) ** 2;
// How bad one posed moment is. `room` is how much may touch, in cm.
function bad(r, w, held, why) {
  let c = 0; const add = (n, v) => { c += v; if (why && v > .3) why[n] = +((why[n] || 0) + v).toFixed(1); };
  for (const [k, d] of Object.entries(clashes(r, 1))) { const pole = /pole/.test(k), arm = /arm/.test(k), over = d - (pole ? 1.5 : arm ? (+process.env.ARM || 1.2) : /skis/.test(k) ? .2 : .5); if (over > 0) add(k, (pole ? 1.5 : /jacket|sleeve/.test(k) ? 1 : arm ? (process.env.ARM ? 2.5 : 1) : 2.2) * (over ** 2 + over)); }
  const j = r.joints(), H = r.H, body = r.touch.body;
  const head = j.neck.clone().add(j.neck.clone().sub(j.hip).normalize().multiplyScalar(.085 * H));
  for (const i of [0, 1]) { const d = (.112 * H - j.knees[i].distanceTo(head)) * 100 - 1.5; if (d > 0) add('knee head', d * d); add('ankle', .02 * Math.max(0, body.ankles[i] - (board ? 38 : 30)) ** 2 * (held ? 1 : .3)); add('knee', .02 * Math.max(0, 38 - (180 - body.knees[i])) ** 2);
    if (held) { add('off', 1.2 * Math.max(0, r.touch.off[i] * 100 - 2) ** 2); add('gap', .5 * Math.max(0, r.touch.gap[i] * 100 - 2) ** 2);
      add('wrist', .03 * Math.max(0, turned(r, i, 0, -1, 0).angleTo(j.hands[i].clone().sub(j.elbows[i])) * D - 62) ** 2); } }
  const a = j.shoulders[0].clone().sub(j.shoulders[1]), b = j.hips[0].clone().sub(j.hips[1]); add('wring', .1 * Math.max(0, a.angleTo(b) * D - 66) ** 2);
  return c * w;
}
function looks(bone, why) { // how far from the look wanted, on the middle rider
  const r = riders[0], s = shape[bone ? 'tw' : 'held']; let c = 0; const add = (n, v) => { c += v; if (why && v > .3) why['look ' + n] = +v.toFixed(1); }, p = pts(r), l = like[bone], keep = s?.keep ?? 1;
  add('joints', keep * p.reduce((n, v, i) => n + WEIGH[i] * v.distanceToSquared(l.p[i]) * 260, 0)); for (const i of [0, 1]) at(r, i).forEach((v, k) => add('ski turned', keep * (k ? 7 : 12) * v.angleTo(l.q[i][k]) ** 2));
  if (!board && ['safety', 'tail', 'dubtail', 'blunt', 'dubblunt', 'japan', 'cuban', 'stale', 'nose', 'truck'].includes(id)) { add('together', 900 * Math.max(0, p[0].distanceTo(p[1]) - (s?.feet || .36)) ** 2); add('tucked', 900 * Math.max(0, -(p[0].y + p[1].y) / 2 - .52) ** 2); }
  add('high', 900 * Math.max(0, (p[0].y + p[1].y) / 2 - .07) ** 2);
  if (s?.knees) add('knees', 900 * Math.max(0, p[2].distanceTo(p[3]) - s.knees) ** 2);
  if (s) { const b = r.touch.body, u = p[4].clone().normalize(), sole = [0, 1].map(i => at(r, i)), get = { kneeL: 180 - b.knees[0], kneeR: 180 - b.knees[1], up: u.y * 60, fold: u.z * 60, side: u.x * 60 };
    [0, 1].forEach(i => { const n = 'LR'[i]; ['x', 'y', 'z'].forEach(k => { get['foot' + n + k] = p[i][k] * 100; get['knee' + n + k] = p[2 + i][k] * 100; get['tip' + n + k] = sole[i][0][k] * 60; get['sole' + n + k] = sole[i][1][k] * 60; }); });
    for (const k in s) if (k in get) { const m = /knee[LR]$/.test(k) ? .03 : 1; add(k, .04 * lim(get[k], s[k].map(v => /^(up|fold|side|tip|sole)/.test(k) ? v * 60 : /^(foot|knee).[xyz]/.test(k) ? v * 100 : v)) * m); } }
  return c;
}
// Where the pole of a grabbing hand points: a little toward the palm or away from it, and how far up off the ski.
const lying = o => (g.hl && g.hr ? ['pole', 'poleL'] : g.hl ? ['poleL'] : g.hr ? ['pole'] : []).flatMap(k => { o[k] ||= (o === g.tw && g[k] || [-.08, .36, -.93]).slice(); return [{ ...num(o[k], 0, .12), r: [-1, .2] }, { ...num(o[k], 1, .15), r: [.22, 1.4] }]; });
// `m` is the most it may be: a foot asked for metres away is pulled back to where the leg can reach, so it looks right held but wild on the way there.
const num = (o, k, s, m) => ({ get: () => o[k] || 0, set: v => { o[k] = v; }, s, m }), rows = (o, w) => [num(o, 'cr', .1), num(o, 'lean', .1), num(o, 'tilt', .1), num(o, 'twist', .1), num(o, 'hips', .1), num(o.open, 0, .25), num(o.open, 1, .25), ...limbs.flatMap(l => [0, 1, 2, 3, 4, 5].map(n => num(o[l], n, n < 3 ? .05 : .12, n < 3 ? .62 : 1.75))), ...(board ? [] : lying(o))];
// Where along the edge the hand holds, a few centimetres either way, so it can keep clear of the pants beside the boot.
const slides = ['hr', 'hl', 'front', 'back'].filter(k => g[k]).map(k => [g[k], g[k].length - 1]).filter(([a, n]) => Math.abs(a[n]) < .5).map(([a, n]) => ({ ...num(a, n, .03), r: [a[n] - .1, a[n] + .1] }));
const LIM = [[0, 1.1], [-1.2, 1.05], [-1.1, 1.1], [-1.5, 1.8], [-.64, .64], [-.8, 2.3], [-.8, 2.3]];
g.by ||= { ...(board ? { B: [0, 0, 0, 0, 0, 0] } : { L: [0, 0, 0, 0, 0, 0], R: [0, 0, 0, 0, 0, 0] }), open: [0, 0], hand: [.1, 0, .05] };
const byKeys = [...limbs.flatMap(l => [0, 1, 2, 3, 4, 5].map(n => num(g.by[l], n, n < 3 ? .04 : .1, n < 3 ? .35 : .9))), num(g.by.open, 0, .2, 1.2), num(g.by.open, 1, .2, 1.2), num(g.by.hand, 0, .04, .35), num(g.by.hand, 1, .04, .35), num(g.by.hand, 2, .04, .35)];
const WAY = [.12, .22, .32, .42, .52, .62, .71, .79, .87, .95];
const jobs = {
  held: { keys: [...rows(g), ...slides], lim: 1, cost(why) { let c = 0; for (const r of riders) { show(r, 1, 0); c += bad(r, r === riders[0] ? 1.4 : .8, 1, why); if (r === riders[0]) c += looks(0, why); for (const soft of [0, .3, .6, .8, .92]) { r.pose({ holds: { [id]: 1 }, float: 1, crouch: .5, tweak: soft, bone: 0 }); c += bad(r, .3, 1, why); } } return c + reached(0, why); } },
  way: { keys: byKeys, cost(why) { let c = byKeys.reduce((n, k, i) => n + .15 * ((k.get() - (i === byKeys.length - 3 ? .1 : i === byKeys.length - 1 ? .05 : 0)) / k.s) ** 2 * .1, 0), was = null, step = null;
    for (const r of riders) for (const w of [.5, .75]) { r.pose({ holds: { [id]: w }, float: 1, crouch: .5, tweak: .5, bone: 0 }); c += bad(r, .4, 0, why); }
    for (const w of WAY) { for (const [r, k] of [[riders[0], 0], [riders[0], 1], [riders[0], 2], [riders[1], 0], [riders[2], 1]]) { rested(r, k, w); c += bad(r, k === 2 ? .15 : .4, 0, why);
      if (r === riders[0] && k === 0) { const p = pts(r); if (was) { const d = p.map((v, i) => v.clone().sub(was[i])); d.forEach((v, i) => { c += 60 * Math.max(0, v.length() - .13) ** 2 * 10; if (step) c += 25 * v.distanceTo(step[i]) ** 2; }); step = d; } was = p; } } }
    if (process.env.JUMP) { const r = riders[0]; let had = null; for (let w = .3; w <= 1; w += .01) { r.pose({ holds: { [id]: w }, float: 1, crouch: .5 }); const now = r.hands.map(h => [h.position.clone(), h.quaternion.clone()]); if (had) now.forEach(([p, q], i) => { const d = p.distanceTo(had[i][0]) * 100, a = q.angleTo(had[i][1]) * D; c += .3 * Math.max(0, d - 4) ** 2 + .08 * Math.max(0, a - 10) ** 2; }); had = now; } }
    return c; } },
  tw: { keys: g.tw ? rows(g.tw) : [], lim: 1, cost(why) { let c = 0; for (const r of riders) for (const b of [.2, .4, .6, .8, 1]) { show(r, 1, b); c += bad(r, (r === riders[0] ? 1 : .6) * (b === 1 ? 1.2 : .6), 1, why); if (b === 1 && r === riders[0]) c += looks(1, why); } return c + reached(1, why); } }
};
function solve(name, secs) {
  const { keys, lim: bound, cost } = jobs[name]; if (!keys.length) return; const all = () => cost() + keys.reduce((n, k) => n + (k.m ? 3000 * Math.max(0, Math.abs(k.get()) - k.m) ** 2 : 0), 0) + keys.reduce((n, k) => n + (k.r ? 900 * lim(k.get(), k.r) : 0), 0) + (bound ? keys.reduce((n, k, i) => n + (i < 7 ? 80 * lim(k.get(), LIM[i]) : 0), 0) : 0), x0 = keys.map(k => k.get()), put = x => keys.forEach((k, i) => k.set(x[i]));
  let best = x0, bc = all(); const was = bc, end = Date.now() + secs * 1000, laps = 4; let n = 0;
  for (let lap = 0; lap < laps; lap++) { const from = Date.now(), long = (end - from) / (laps - lap); let cur = lap ? best : x0, cc = bc; for (;;) { const u = (Date.now() - from) / long; if (u >= 1) break; n++;
    const y = cur.slice(), sig = [1.5, 1, .5, .18][lap] * (1 - .6 * u), m = rnd() < .45 ? 1 : 1 + Math.floor(rnd() * 5); for (let k = 0; k < m; k++) { const z = Math.floor(rnd() * y.length); y[z] += gauss() * keys[z].s * sig; }
    put(y); const c = all(), temp = [14, 4, .8, 0][lap] * (1 - u); if (c < cc || temp && rnd() < Math.exp((cc - c) / temp)) { cur = y; cc = c; if (c < bc) { bc = c; best = y; } } } }
  put(best.map(v => +v.toFixed(3))); const why = {}; cost(why); return `${name} ${was.toFixed(0)} -> ${bc.toFixed(1)} (${n}) ${JSON.stringify(Object.fromEntries(Object.entries(why).sort((a, b) => b[1] - a[1]).slice(0, 7)))}`;
}
const start = !process.env.WAY && !process.env.WARM && shape.start && structuredClone(shape.start); if (start) { const { tw, ...rest } = start; Object.assign(g, rest); if (tw) Object.assign(g.tw, tw); jobs.held.keys = [...rows(g), ...slides]; if (g.tw) jobs.tw.keys = rows(g.tw); }
const T = +secs, only = process.env.WAY, said = [solve("held", only ? .3 : T * .25), solve("way", only ? T : T * .45), solve("tw", only ? .3 : T * .3)]; console.log(id, sd, '\n  ' + said.join('\n  '));
fs.writeFileSync(out, JSON.stringify({ id, cost: said.map(s => +s?.match(/-> ([\d.]+)/)[1] || 0), g }));
process.exit(0);
