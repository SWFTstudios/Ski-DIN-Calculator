// Half-on landings and free tricks: each foot meets the ground by itself, and a spin is what you threw, in the shape you hold it.
import test from 'node:test'; import assert from 'node:assert/strict';
import * as F from '../public/freeride.js'; import K from '../public/keys.js'; import { makeCourse, RUNS } from '../public/course.js';
import { spawn, advance, animateRide } from '../public/freeride.js'; import { plainSlope } from '../public/course.js'; import { makeRider } from '../public/rider.js'; import { halves } from '../public/footing.js'; import { LAYOUT } from '../public/net.js';
const DT = 1 / 60, both = (name, run) => { for (const board of [false, true]) test(`${name}, ${board ? 'board' : 'skis'}`, () => run(board)); };
const flat = () => plainSlope(12), rider = (c, board, more) => Object.assign(spawn(c, 100, 0), { own: true, free: true, going: true, level: 'advanced', v: 11, board, din: 9, dinFit: 6, ...more });
// Snow that is `h` metres higher on your left from `s` on.
const stepped = (h, s = 100) => { const c = flat(), was = c.height; c.height = (a, x) => was(a, x) + (x > .02 && a > s ? h : 0); return c; };
function ride(c, p, sec, stick) { const r = makeRider({ sport: p.board ? 'board' : 'ski', poles: !p.board }), log = []; for (let t = 0; t < sec; t += DT) { p.move = 0; p.gas = 0; Object.assign(p, stick?.(t, p)); advance(p, c, DT, p.board, !p.board); animateRide(p, r, c); r.root.updateMatrixWorld(true);
    for (const k of LAYOUT) if (typeof p[k] === 'number') assert.ok(Number.isFinite(p[k]), k); log.push({ t, surface: p.surface, teeter: p.teeter, a: p.legA, b: p.legB, yaw: p.yaw, pitch: p.pitch, spin: p.spin, half: p.half, falls: p.stats.falls, msg: p.msg, settle: p.settleYaw, rattle: p.rattle, y: p.y, x: p.x }); } r.dispose(); return log; }
const drop = (p, c, up, vy = 0) => Object.assign(p, { surface: 'air', y: c.height(p.s, p.x) + up, vy, popped: true, airTime: .5, startYaw: p.yaw, spinReady: true, flipReady: true, left: .5 });

test('One ski on a step and one off: that leg folds, the ski chatters, it tips you to the low side and your legs save it', () => {
  const c = stepped(.22, 0), p = rider(c, false, { x: -.02 }); drop(p, c, .5); const log = ride(c, p, 2), on = log.filter(q => q.surface === 'snow');
  assert.ok(Math.max(...on.map(q => q.a)) > .15, 'left leg up'); assert.ok(Math.max(...on.map(q => q.rattle)) > .3); assert.ok(Math.min(...log.map(q => q.teeter)) < -.12, 'tips right'); assert.equal(p.stats.falls, 0);
  const jump = Math.max(...log.slice(1).map((q, i) => Math.abs(q.a - log[i].a))); assert.ok(jump < .16, 'folds, never teleports ' + jump);
});
test('Come down hard on it and only the stick saves you: pushing back holds it, doing nothing is a fall', () => {
  const run = (push, late = 0) => { let since = 0; const c = stepped(.36, 0), p = rider(c, false, { x: -.02 }); drop(p, c, 2.2, -2.5); ride(c, p, 1.6, (t, p) => ({ move: push && p.teeter && (since += DT) > late ? -push * Math.sign(p.teeter) : 0 })); return p.stats.falls; };
  assert.equal(run(0), 1); assert.equal(run(1), 0); // and it is slow enough for a person: a quarter of a second late still does it
  assert.equal(run(1, .25), 0);
});
both('Even snow leaves you alone, on the flat and across the hill', board => { for (const turn of [0, .7]) { const c = flat(), p = rider(c, board, { turn, yaw: turn, heading: 0 }); drop(p, c, 1); const log = ride(c, p, 1.5); assert.ok(Math.max(...log.map(q => Math.abs(q.teeter))) < .12, 'turn ' + turn); assert.equal(p.stats.falls, 0); } });

const ledge = (h, w = 1) => plainSlope(12, [{ kind: 'rail', name: 'L', s: 100, x: 0, bare: true, box: true, w, path: [[0, h], [30, h]] }]);
const onto = (h, stick, more = {}) => { const c = ledge(h), p = rider(c, false, { s: 106, x: .5, ...more }); p.y = c.railY(c.rails[0], 106) + .3; Object.assign(p, { surface: 'air', vy: 0, popped: true, airTime: .5, startYaw: 0, left: .3 }); const log = ride(c, p, 1.6, stick); return { p, log }; };
test('Half on a ledge you stay half on it: one ski on top, the other down on the snow', () => {
  const { p, log } = onto(.3, null), half = log.filter(q => q.half); assert.ok(half.length > 40, half.length + ' frames'); assert.ok(half.every(q => q.half === 1 && Math.abs(q.x - .5) < .1)); assert.ok(Math.min(...half.map(q => q.a)) < -.2, 'left leg reaches down'); assert.equal(p.stats.falls, 0);
});
test('The stick decides: towards the ledge pulls the other ski up, away from it steps down', () => {
  const up = onto(.3, (t, p) => ({ move: p.half ? -1 : 0 })); assert.ok(up.log.some(q => /Pulled it up/.test(q.msg))); assert.equal(up.p.stats.falls, 0);
  const down = onto(.3, (t, p) => ({ move: p.half ? 1 : 0 })); assert.ok(!down.log.some(q => /Pulled/.test(q.msg))); assert.equal(down.p.surface, 'snow'); assert.equal(down.p.stats.falls, 0);
});
test('Feet on a ledge', () => { const p = { board: false }; assert.equal(halves(p, 1, 0, 0).side, 0); assert.equal(halves(p, 1, .5, 0).side, 1); assert.equal(halves({ board: true }, 1, -.45, Math.PI / 2).side, -1); assert.equal(halves({ board: true }, 1, .2, 0).side, 0); });

// A pop with 1.5 seconds of air.
const flight = (board, level, stick, more) => { const c = flat(), p = rider(c, board, { level, ...more }), g = c.height; p.surface = 'air'; p.y = g(100, 0) + 2.2; p.vy = 3.4; Object.assign(p, { popped: true, airTime: 0, fresh: true, crisp: .94, startYaw: 0, spinReady: true, flipReady: true, left: 1.4, ...more }); const log = ride(c, p, 2.6, stick), air = log.filter(q => q.surface === 'air'); return { p, air, log, turned: air.at(-1).yaw * 180 / Math.PI, over: air.at(-1).pitch * 180 / Math.PI }; };
both('What you throw is what you get: longer and harder pushes turn further, and pushing back stops it early', board => {
  const at = f => flight(board, 'advanced', f).turned, full = at(() => ({ move: 1 })), tap = at(t => ({ move: t < .25 ? 1 : 0 })), small = at(() => ({ move: .5 })), back = at(t => ({ move: t < .3 ? 1 : -1 }));
  assert.ok(full > 560, full); assert.ok(tap < full - 120 && tap > 200, tap); assert.ok(small < full - 150, small); assert.ok(back < tap - 60, back);
  const late = at(t => ({ move: t > .6 ? 1 : 0 })); assert.ok(late > 170 && late < full - 200, 'a late push still turns you, but less: ' + late);
});
both('A cleaner pop spins further', board => assert.ok(flight(board, 'advanced', () => ({ move: 1 }), { crisp: 1.04 }).turned > flight(board, 'advanced', () => ({ move: 1 }), { crisp: .84 }).turned + 60));
both('With help your body finds the shape that brings you round straight', board => {
  for (const len of [.12, .2, .3, .45, .7]) { const f = flight(board, 'beginner', t => ({ move: t < len ? 1 : 0 })), off = Math.abs(f.turned - Math.round(f.turned / 180) * 180); assert.ok(off < 25, `${len}: ${f.turned.toFixed()}`); assert.equal(f.p.stats.falls, 0); }
});
both('A flip goes round with help, and without it you have to open up in time', board => {
  for (const y of [-1, 1]) { const f = flight(board, 'beginner', t => ({ gas: t < .4 ? y : 0 })); assert.ok(Math.abs(Math.abs(f.over) - 360) < 25, y + ': ' + f.over); assert.equal(f.p.stats.falls, 0, y); }
  // Flicked, it goes on as long as you stay tucked. A push is one long flip however long you hold it (whip.test.mjs).
  const flick = end => flight(board, 'advanced', t => ({ gas: t < end ? -Math.min(1, t / .04) : 0 })).over; assert.ok(Math.abs(flick(9)) > Math.abs(flick(.4)) + 60);
});
both('A shifty: the legs go round under the chest and come back', board => { const f = flight(board, 'advanced', t => ({ move: t > .5 && t < .95 ? .5 : 0 })), most = Math.max(...f.air.map(q => q.yaw)) * 57.3; assert.ok(most > 40 && most < 75, most); assert.ok(Math.abs(f.turned) < 20, f.turned); assert.equal(f.p.stats.falls, 0); });
both('Landing a little short, the feet come round on the snow over a moment', board => {
  const c = flat(), p = rider(c, board, { yaw: .6 }); drop(p, c, .6); p.startYaw = 0; p.left = .2; p.spinH = 0; const log = ride(c, p, 1), at = log.findIndex(q => q.surface === 'snow'); assert.ok(at > 0); assert.equal(p.stats.falls, 0);
  assert.ok(Math.abs(log[at + 4].settle) > .1, 'still coming round ' + log[at + 4].settle); assert.ok(Math.abs(log.at(-1).settle) < .03);
});
both('The seven steps of help reach free tricks: less help leaves more of the landing to you, and your hands get their note', board => {
  const go = air => { let off = 0; for (const len of [.12, .2, .3, .45, .7]) { const f = flight(board, 'beginner', t => ({ move: t < len ? 1 : 0 }), { help: { pop: air, rails: air, balance: air, air }, goes: [] }); off += Math.abs(f.turned - Math.round(f.turned / 180) * 180); if (air === 2) assert.ok(f.p.goes.some(g => g.skill === 'air' && g.aided), 'a note, and it says you had help'); } return off; };
  const [easy, hard, none] = [2, 5, 7].map(go); assert.ok(easy < hard && hard < none, [easy, hard, none].join(' '));
});
// Elombe, 28 December: "when I pop I can't spin right or left". Real keys, off flat snow and off a jump, down before the pop or well after it.
function keyed(o) {
  const c = o.jump ? makeCourse(RUNS.laps) : plainSlope(12), k = c.features.find(f => f.kind === 'jump'), DT = 1 / 60;
  const p = Object.assign(F.spawn(c, o.jump ? k.s - 22 : 100, o.jump ? k.x : 0), { own: true, free: !o.guided, going: true, board: !!o.board, level: 'beginner', v: 15, din: 9, dinFit: 6 });
  const keys = K.makeKeys({ drive(x, y) { p.move = x; p.gas = y; }, load(x, y, t) { F.loadPad(p, x, y, c, t); }, release() { F.release(p, c); } });
  let popped = false, down = false, air = -1, from = 0, most = 0; keys.press('Space');
  for (let t = 0; t < 6; t += DT) {
    const togo = o.jump ? (k.s + k.lip - p.s) / Math.max(1, p.v) - .14 : 1 - t;
    if (!popped && togo < 0) { keys.lift('Space'); popped = true; }
    if (popped && air < 0 && p.surface === 'air') { air = 0; from = p.yaw; }
    if (!down && (o.at < 0 ? togo <= -o.at : air >= o.at)) { keys.press(o.key); down = true; }
    keys.step(DT, p); F.advance(p, c, DT, !!o.board, !o.board);
    if (air >= 0) { air += DT; if (Math.abs(p.yaw - from) > Math.abs(most)) most = p.yaw - from; if (air > .2 && p.surface !== 'air') break; }
  }
  return most * 57.3;
}
both('A and D always spin you after a pop, whenever the key goes down while there is room to come round', board => {
  for (const at of [-.3, -.2, -.1, -.05, 0, .1, .2]) { const a = keyed({ key: 'KeyA', at, board }), d = keyed({ key: 'KeyD', at, board }); assert.ok(a > 165, `flat snow, A at ${at}: ${a}`); assert.ok(Math.abs(a + d) < 3, `D is the mirror at ${at}: ${a} ${d}`); }
  for (const at of [-.2, -.05, 0, .3, .5, .7]) for (const key of ['KeyA', 'KeyD']) { const n = Math.abs(keyed({ key, at, board, jump: true })); assert.ok(n > 340, `jump, ${key} at ${at}: ${n}`); }
  for (const at of [-.2, -.1, 0]) assert.ok(Math.abs(keyed({ key: 'KeyD', at, board, guided: true })) > 165, 'guided, flat snow at ' + at);
});
test('A board turned across works with free tricks: front flip and backflip, and it comes back straight to land', () => {
  for (const y of [-1, 1]) { const f = flight(true, 'beginner', t => ({ gas: t < .4 ? y : 0, held: t > .1 && t < .9 })), sq = f.p.squared; assert.ok(Math.abs(sq) === 1, 'never turned across ' + y); assert.ok(Math.abs(Math.abs(f.over) - 360) < 30, String(f.over)); assert.ok(Math.abs(f.p.square) < .1); assert.equal(f.p.stats.falls, 0); }
});
