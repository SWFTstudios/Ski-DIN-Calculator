// Mistakes that aren't bad ones: you skid, stumble or lean on a pole and stay up. Hard ones still put you down.
import test from 'node:test'; import assert from 'node:assert/strict';
import { spawn, advance, animateRide } from '../public/freeride.js'; import { plainSlope } from '../public/course.js'; import { makeRider } from '../public/rider.js'; import { LAYOUT } from '../public/net.js';
const DT = 1 / 60, both = (name, run) => { for (const board of [false, true]) test(`${name} ${board ? 'on a board' : 'on skis'}`, () => run(board)); };
const slope = (deg, rails = []) => plainSlope(deg, rails.map(([x, h]) => ({ kind: 'rail', name: 'R' + x, s: 100, x, bare: true, w: .08, path: [[0, h], [14, h]] })));
const rider = (c, s, board, more) => Object.assign(spawn(c, s, 0), { own: true, going: true, level: 'intermediate', free: true, v: 8, board, din: 6, dinFit: 6, ...more });
function play(c, p, sec, poles = !p.board) { const r = makeRider({ sport: p.board ? 'board' : 'ski', poles }); let slash = 0, floor = 0; for (let i = 0; i < sec / DT; i++) { p.move = 0; advance(p, c, DT, p.board, poles); animateRide(p, r, c); slash = Math.max(slash, Math.abs(Math.sin(p.slash * 1.4 + p.settleYaw))); if (p.tumble) floor = 1; assert.ok(Number.isFinite(p.v + p.yaw + p.settleYaw + r.root.position.y)); } return { p, slash, floor }; }
const land = (board, more, drop) => { const c = slope(14), p = rider(c, 60, board, { surface: 'air', airTime: .8, popped: true, v: 10, ...more }); p.y = c.height(60, 0) + .02; p.vy = c.pitch(60) * p.v - drop; return play(c, p, 4); };
both('Land across the hill and you skid to a crawl on your edges, either way round', board => {
  for (const yaw of [1.57, -1.57]) { const { p, slash, floor } = land(board, { yaw }, 3); assert.equal(floor, 0); assert.equal(p.stats.falls, 0); assert.equal(p.stats.caught, 1); assert.ok(slash > .9); assert.equal(p.points, 0, 'no points for it'); assert.ok(!p.stum); }
});
both('Come down hard, very fast or still spinning, and the edge throws you', board => {
  for (const [more, drop] of [[{ yaw: 1.57 }, 9], [{ yaw: 1.57, v: 19 }, 3], [{ yaw: 1.4, spin: 9, spinH: 9, cinch: .5 }, 3]]) { const { p, floor } = land(board, more, drop); assert.equal(floor, 1, JSON.stringify(more)); assert.equal(p.stats.falls, 1); }
});
both('Run into the side of a rail: slowly you step it out, fast you go over it', board => {
  const into = v => { const c = slope(9, [[0, .5]]); return play(c, rider(c, 104, board, { x: -1.2, turn: .6, yaw: .6, heading: 0, v }), 3); };
  const slow = into(7), fast = into(14); assert.equal(slow.floor, 0); assert.equal(slow.p.stats.caught, 1); assert.equal(fast.floor, 1);
});
both('Sideways over two rails side by side and off them again, from low down, never ends in a crash', board => {
  for (const x of [0, .35, .7]) for (const yaw of [1.57, -1.57]) for (const v of [5, 8]) { const c = slope(9, [[0, .5], [1.1, .5]]), p = rider(c, 103, board, { x, v, surface: 'air', airTime: .5, popped: true, yaw, heading: 0, startYaw: 0 }); p.y = c.railY(c.rails[0], 103) + .35; p.vy = -1; assert.equal(play(c, p, 5).floor, 0, [x, yaw, v].join()); }
});
test('With poles you lean on one, without them you step', () => {
  const kind = poles => { const c = slope(9, [[0, .5]]), p = rider(c, 104, false, { x: -1.2, turn: .7, yaw: .7, heading: 0, v: 6 }); let k = 0; for (let i = 0; i < 90; i++) { advance(p, c, DT, false, poles); k ||= p.stum && p.stumKind; } return k; };
  assert.equal(kind(true), 3); assert.equal(kind(false), 2);
});
test('Lessons and computer riders are as they were, and others see you stumble', () => {
  for (const more of [{ own: false }, { taught: 'intermediate' }]) assert.ok(!land(false, { yaw: 1.57, ...more }, 3).p.stats.caught);
  for (const k of ['stum', 'stumKind', 'stumSide', 'stumT']) assert.ok(LAYOUT.includes(k), k);
});
