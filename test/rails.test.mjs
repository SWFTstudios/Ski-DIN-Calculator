// Coming at a rail slowly enough to line it up, staying locked on over the kinks, and holding yourself up by pedaling.
import test from 'node:test'; import assert from 'node:assert/strict';
import { makeCourse, RUNS, plainSlope } from '../public/course.js'; import { spawn, advance, pop, paceFor } from '../public/freeride.js';
import './fixtures/load-runs.mjs';
const DT = 1 / 120, laps = makeCourse(RUNS.laps), named = n => laps.rails.find(f => f.name === n);
const balance = p => Math.max(-1, Math.min(1, -p.tip * 1.4 - p.tipV * .46));
const me = (c, s, x, v, more) => { const p = Object.assign(spawn(c, s, x), { own: true, going: true, level: 'beginner', v, ...more }); p.grade = c.pitch(s); p.vy = v * p.grade; return p; };
const line = (p, f) => { const to = Math.max(-.2, Math.min(.2, (f.x - p.x) * .15)), off = to - p.turn - p.rate * .15; return Math.max(-1, Math.min(1, off * 5)); }; // someone steering at the rail
function upTo(c, f, more) { const p = me(c, f.s - 40, f.x, 15, more); let on = 0; for (let i = 0; i < 1500 && p.s < f.s + f.end; i++) { p.move = p.rail ? balance(p) : p.surface === 'snow' && p.s < f.s ? line(p, f) : 0; advance(p, c, DT); if (p.rail === f) on += DT; if (p.s < f.s) p.arrive = p.v; } return { p, on }; }
test('Riding straight at a rail you slow down for it and get time on it', () => {
  for (const name of ['Down-flat-down', 'Down rail', 'Rainbow', 'Kinked rail', 'Down-flat-down box']) for (const level of ['beginner', 'intermediate']) {
    const f = named(name), { p, on } = upTo(laps, f, { level });
    assert.ok(p.arrive < 9.8 && p.arrive > 6, `${name}: ${p.arrive}`); assert.ok(on > 1.3, `${name}: ${on} s on it`); assert.equal(p.stats.falls, 0); assert.ok(p.chain.length === 0 || p.rail || p.surface === 'air');
  }
});
test('A tuck, no help, or a rail that is not on your line leaves your speed alone', () => {
  const f = named('Down-flat-down'), v = (more, x = 0, gas = 0) => { const p = me(laps, f.s - 40, f.x + x, 15, more); while (p.s < f.s - 2) { p.gas = gas; p.move = line(p, { x: f.x + x }); advance(p, laps, DT); } return p.v; };
  assert.ok(v({}) < 10); assert.ok(v({}, 0, .6) > 14); assert.ok(v({ level: 'advanced' }) > 14); assert.ok(v({}, 3.6) > 14); assert.ok(v({ own: false }) > 14);
});
test('Slowing down never turns you', () => {
  const c = plainSlope(12, [{ kind: 'rail', name: 'R', s: 100, x: 0, path: [[0, .5], [12, .5]] }]), go = v => { const p = me(c, 60, -.4, 15, { turn: .02, yaw: .02, ...v }), t = []; while (p.s < 90) { advance(p, c, DT); t.push(p.turn); } return [p.v, Math.max(...t) - Math.min(...t)]; };
  const [v, turned] = go({}); assert.ok(v < 13, v); assert.ok(turned < 1e-6, turned);
});
test('The legs keep you on the steel over a stair rail kink, and only too much speed throws you off it', () => {
  const k = Math.tan(32 / 57.3) - Math.tan(4 / 57.3), c = plainSlope(4, [{ kind: 'rail', name: 'Stairs', w: .08, s: 100, x: 0, path: [[0, 9], [8, 9 + .07 * 8], [14, 9.56 - 6 * k]] }]), f = c.rails[0];
  const go = v => { const p = me(c, 100 + f.on + 3, 0, v, { board: true }); Object.assign(p, { surface: 'air', y: c.railY(f, p.s) + .05, vy: -.5, popped: true }); let float = false, drop = 0; for (let i = 0; i < 400 && p.s < f.s + f.off; i++) { p.move = p.rail ? balance(p) : 0; advance(p, c, DT, true); float ||= p.float || p.surface === 'air' && p.airTime > .1 && p.s > 100 + f.on + 9; drop = Math.max(drop, p.drop); } return { float, drop }; };
  for (const v of [7, 9, 11]) assert.equal(go(v).float, false, v + ' m/s'); assert.ok(go(11).drop > .1, 'the legs stretch'); assert.equal(go(16).float, true);
  assert.ok(paceFor(f) >= 5 && paceFor(f) <= 9);
});
const long = plainSlope(9, [{ kind: 'rail', name: 'Long', s: 100, x: 0, path: [[0, .5], [120, .5]] }]);
const ride = (level, act) => { const p = me(long, 100, 0, 8, { level }); let t = 0; while (!p.rail) advance(p, long, DT); while (t < 4 && (p.rail || p.railFlight) && !p.stats.falls) { p.move = 0; act(p, t); advance(p, long, DT); t += DT; } return { p, t }; };
// The same rides every time, so chance can't fail this.
const dice = f => { const was = Math.random; let n = 7; Math.random = () => { n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; try { f(); } finally { Math.random = was; } };
test('Hands off you tip over, sooner with less help. Quick pushes the other way hold you', () => dice(() => {
  const off = level => { const l = Array.from({ length: 121 }, () => ride(level, () => {}).t).sort((a, b) => a - b); return l[60]; };
  const a = off('beginner'), b = off('intermediate'); assert.ok(a > .9 && a < 2.6, a); assert.ok(b > .6 && b < a, b);
  // Someone who sees it a fifth of a second late and only taps.
  for (const level of ['beginner', 'intermediate']) { let up = 0; for (let i = 0; i < 11; i++) { const seen = []; up += ride(level, p => { seen.push(p.tip + p.tipV * .25); const o = seen[seen.length - 25] || 0; p.move = Math.abs(o) > .2 ? -Math.sign(o) : 0; }).t >= 4; } assert.ok(up >= 8, level + ' ' + up); }
}));
test('Balancing is pedaling: the feet scissor with the push and the shoulders turn against them', () => {
  const { p } = ride('beginner', (p, t) => { p.tip = p.tipV = 0; p.move = 1; if (t > .3) p.stats.falls = 1; });
  assert.ok(p.pedal > .8, p.pedal); assert.ok(p.shoulders < -.15, p.shoulders); assert.ok(p.footL + p.footR < 1.02 && p.footL >= 0);
});
test('A swap wants to carry on, and you catch it by turning back', () => {
  for (const way of [1, -1]) { const after = []; ride('intermediate', (p, t) => { p.tip = p.rail && !after.length ? 0 : p.tip; if (p.rail && t > .3 && !p.did) { p.did = true; pop(p, long); } if (p.surface === 'air') p.move = way; else if (p.did && !after.length) { after.push(p.tipV, p.chain.join()); p.stats.falls = 1; } }); assert.ok(after[0] * way > .3, after.join()); assert.match(after[1], /swap/); }
});
test('The shoulders lead a swap and turn back against it before the feet land', () => {
  const seen = []; ride('beginner', (p, t) => { if (p.rail && t > .3 && !p.did) { p.did = true; pop(p, long); } if (p.did && p.surface === 'air') { p.move = 1; seen.push(p.shoulders); } else if (p.did && seen.length) p.stats.falls = 1; });
  assert.ok(Math.max(...seen.slice(0, 25)) > .2, 'led'); assert.ok(seen.at(-1) < 0, 'caught ' + seen.at(-1));
});
test('A down-flat-down gives time for a K-Fed: on, front swap, and 270 out the other way', () => {
  for (const name of ['Down-flat-down', 'Kinked rail']) for (const level of ['beginner', 'intermediate']) for (const way of [1, -1]) {
    const f = named(name), p = me(laps, f.s - 40, f.x, 15, { level }); let pops = 0, at = 0, best = '';
    for (let i = 0; i < 1500 && !(pops === 3 && p.surface === 'snow') && !p.stats.falls; i++) {
      p.move = 0;
      if (p.surface === 'snow') { p.move = pops ? 0 : line(p, f); if (!pops && p.nextRail === f && p.s > f.s + f.on - p.v * .3) { pop(p, laps); pops = 1; } }
      else if (p.rail) { at += DT; p.move = balance(p); if (pops === 1 && at > .12) { pop(p, laps); pops = 2; } else if (pops === 2 && f.s + f.off - p.s < p.v * .3) { pop(p, laps); pops = 3; } }
      else p.move = pops === 1 ? way : pops === 2 ? (Math.sin(p.startYaw) > 0 ? -1 : 1) : pops === 3 ? (p.swap?.dir > 0 ? -1 : 1) : 0;
      advance(p, laps, DT); if (/K-Fed/.test(p.msg)) best = p.msg;
    }
    assert.match(best, /Front swap.*K-Fed/, `${name} ${level} ${way}: ${p.msg} ${pops}`); assert.equal(p.stats.falls, 0);
  }
});
