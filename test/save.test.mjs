// Slipping off rails, clipping them, and landings that are a bit off: whether you stay up comes from height, spin, angle and speed.
import test from 'node:test'; import assert from 'node:assert/strict';
import { spawn, advance, animateRide } from '../public/freeride.js'; import { plainSlope, postsOf } from '../public/course.js'; import { makeRider } from '../public/rider.js';
import { comeOff, roomOver } from '../public/save.js'; import { LAYOUT } from '../public/net.js';
const DT = 1 / 60, both = (name, run) => { for (const board of [false, true]) test(`${name} ${board ? 'on a board' : 'on skis'}`, () => run(board)); };
const rail = h => plainSlope(9, [{ kind: 'rail', name: 'R', s: 100, x: 0, bare: true, w: .08, path: [[0, h], [30, h]] }]);
const rider = (c, s, board, more) => Object.assign(spawn(c, s, 0), { own: true, going: true, level: 'advanced', v: 9, board, din: 6, dinFit: 6, ...more });
function play(c, p, sec, each) { const r = makeRider({ sport: p.board ? 'board' : 'ski', poles: !p.board }); for (let i = 0; i < sec / DT; i++) { p.move = 0; advance(p, c, DT, p.board, !p.board); animateRide(p, r, c); each?.(i); } return p; }
// Balance goes while you slide `yaw` radians across a rail `h` metres off the snow.
function slip(h, yaw, board, more = {}) {
  const c = rail(h), f = c.rails[0], p = rider(c, 104, board, { surface: 'air', airTime: .5, popped: true, v: 8, vy: -.5, yaw, heading: yaw, startYaw: yaw }); p.y = c.railY(f, 104) + .05; let on = 0, apart = 0; const said = []; // everything it told you: a ski can pop off in the tumble after "Racked it"
  play(c, p, 4, () => { if (p.rail && !on) { on = 1; Object.assign(p, { tip: .6, tipV: 1.2, ...more }); } apart = Math.max(apart, p.astride); if (p.msg !== said.at(-1)) said.push(p.msg); }); assert.ok(on); return { p, apart, said: said.join(' ') };
}
test('Lose it on a low rail and you put a foot down on each side and ride on. On a tall one the rail gets there first', () => {
  for (const h of [.3, .45, .6]) { const { p, apart } = slip(h, 0, false); assert.equal(p.stats.falls, 0, h); assert.ok(p.v > 7 && apart > .8, h); assert.ok(!p.straddle); if (h < .5) assert.ok(Math.abs(p.x) > .2, 'both skis end up on one side: ' + p.x); }
  for (const h of [.85, 1.1]) { const { p, said } = slip(h, 0, false); assert.equal(p.stats.falls, 1, h); assert.ok(said.includes('Racked') || said.includes('Yard'), said); }
  assert.ok(roomOver({ tall: 1 }, { w: .1 }, .5) > 0 && roomOver({ tall: 1 }, { w: .1 }, .9) < 0);
});
test('A board has both feet on it, so there is no straddling: low is a step off, tall is a fall', () => {
  const low = slip(.45, 0, true); assert.equal(low.p.stats.falls, 0); assert.equal(low.apart, 0); assert.ok(low.p.v > 7); assert.equal(slip(1.1, 0, true).p.stats.falls, 1);
});
both('Turning already, you can bring your feet round in time', board => {
  const p = { level: 'advanced', board, v: 8 }, f = { w: .1 }, at = spin => comeOff(p, f, { tall: .2, rate: 1, across: 1.4, spin });
  assert.ok(at(5).far < at(0).far - .05); assert.equal(comeOff(p, f, { tall: 1.4, rate: 1.2, across: 1.4, spin: 5 }).how, 'fall');
  if (board) { assert.equal(slip(.65, Math.PI / 2, true).p.stats.caught, 1, 'only just, with a stumble'); assert.equal(slip(1.2, Math.PI / 2, true).p.stats.falls, 1); assert.equal(slip(.65, Math.PI / 2, true, { twirl: 5 }).p.stats.falls, 0); }
});
// Riding at the side of a rail: the first knock, and where the body went.
const clip = (h, board, turn, more) => { const c = rail(h), p = rider(c, 104, board, { x: -1.2, turn, yaw: turn, heading: turn, v: 10, ...more }); let over = -9, high = 0; play(c, p, 2.5, () => { if (p.doll) { over = Math.max(over, p.x); } }); return { p, over }; };
both('Clip the steel and your feet stop there while the rest goes on. Brushing along it only turns you', board => {
  const low = clip(.5, board, .5, { v: 13 }), tall = clip(1.05, board, .5, { v: 13 }), brush = clip(.5, board, .1);
  assert.equal(low.p.stats.falls, 1); assert.match(low.p.msg, /Clipped|Yard|off/); assert.equal(tall.p.stats.falls, 1); assert.equal(brush.p.stats.falls, 0); assert.ok(brush.p.v > 8);
  assert.ok(low.over > .1, 'over the low one: ' + low.over); assert.ok(tall.over < low.over, 'held by the tall one: ' + tall.over);
  assert.equal(clip(.5, board, .5, { din: 99 }).p.stats.falls, 0, 'not in a lesson'); assert.equal(clip(.5, board, .5, { own: false }).p.stats.falls, 0);
});
test('A low DIN lets the skis go when they jam, and a high one keeps them on', () => {
  const lost = din => { const c = rail(.6), p = rider(c, 97, false, { din }); play(c, p, 2); assert.equal(p.stats.falls, 1); return p.lost & 3; };
  assert.ok(lost(2.5)); assert.equal(lost(12), 0);
});
const land = (board, more, drop = 3) => { const c = plainSlope(14, []), p = rider(c, 60, board, { surface: 'air', airTime: .8, popped: true, v: 11, ...more }); p.y = c.height(60, 0) + .02; p.vy = c.pitch(60) * 11 - drop; let hand = 0, save = 0; play(c, p, 1.6, i => { hand = Math.max(hand, p.saveHand); save = Math.max(save, p.save); }); return { p, hand, save }; };
both('A landing a bit off staggers you, a worse one takes a hand on the snow, and past that you go down', board => {
  const clean = land(board, { yaw: .2 }), light = land(board, { yaw: .7 }), hand = land(board, { yaw: 1 }), bad = land(board, { yaw: 1.4 }, 9);
  assert.equal(clean.save, 0); assert.ok(light.save > .3 && light.hand < .1); assert.ok(hand.hand > .8); assert.match(hand.p.msg, /Saved it/); assert.ok(hand.p.v < light.p.v);
  for (const o of [clean, light, hand]) assert.equal(o.p.stats.falls, 0); assert.equal(bad.p.stats.falls, 1);
});
both('How you came in decides how you go down', board => {
  const head = more => { const c = plainSlope(14, []), p = rider(c, 60, board, { surface: 'air', airTime: .8, popped: true, v: 11, ...more }); p.y = c.height(60, 0) + .02; p.vy = c.pitch(60) * 11 - 3; let at = null; play(c, p, .3, () => { if (p.sim) { const x = p.sim.x; at = (x[4][2] - (x[0][2] + x[1][2]) / 2); } }); return at; };
  assert.ok(head({ pitch: 1.2 }) > head({ pitch: -1.2 }) + .3, 'over the front, or onto your back');
});
test('Every rail stands on its posts, and a wobble reaches everyone who is watching', () => {
  const c = rail(.6), f = c.rails[0], posts = postsOf(f, d => c.railY(f, f.s + d), () => 0); assert.ok(posts.length > 3); for (const o of posts) assert.ok(o.d >= f.on - .01 && o.d <= f.off + .01);
  for (const k of ['save', 'saveSide', 'saveHand', 'astride']) assert.ok(LAYOUT.includes(k), k);
});
test('High steel can be ridden under', () => {
  const c = rail(2.8), p = rider(c, 104, false, { x: -1.2, turn: .5, yaw: .5, heading: .5, v: 10 }); play(c, p, 1); assert.equal(p.stats.falls, 0); assert.ok(p.x > .5, 'through to the other side: ' + p.x);
});
