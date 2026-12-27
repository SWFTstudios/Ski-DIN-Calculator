/* The made-up mountains: downhill all the way, every giant jump can be landed, every long rail ridden to its end, and real mountains ride as before. */
import test from 'node:test'; import assert from 'node:assert/strict';
import { PEAKS, MOUNTAINS, RUNS, loadRun, makeCourse, roamOf, mountainOf } from '../public/course.js'; import { buildPeak, peakMap } from '../public/peaks.js';
import { spawn, advance, along } from '../public/freeride.js';
const land = buildPeak(); await loadRun('levroam'); await loadRun('freeway'); const c = makeCourse(RUNS.levroam);
test('a made-up mountain is offered as one, and the real ones are not', () => {
  for (const p of PEAKS) { assert.ok(MOUNTAINS.find(m => m.id === p.id).made); assert.equal(roamOf(p.id), p.run); assert.equal(mountainOf(p.run), p.id); assert.ok(RUNS[p.run].open); }
  assert.ok(MOUNTAINS.filter(m => !PEAKS.some(p => p.id === m.id)).every(m => !m.made)); assert.equal(makeCourse(RUNS.freeway).float ?? 1, 1); assert.equal(makeCourse(RUNS.freeway).cushion ?? 1, 1);
});
test('every way down goes down all the way, and there is nowhere to get stuck', () => {
  for (const [id, , , , , line] of land.trails) { let was = 1e9; for (const [s, x] of line) { const y = c.ground(s, x); assert.ok(y < was + .05, `${id} at ${s}`); was = y; } }
  const { H, rows, cols } = land; for (let r = 0; r < rows - 1; r++) for (let q = 2; q < cols - 2; q++) assert.ok([-2, -1, 0, 1, 2].some(j => H[(r + 1) * cols + q + j] < H[r * cols + q]), `a hole at ${r * 8}, ${q}`);
});
test('scenery keeps off the lines you ride', () => {
  for (const h of c.hits.filter(h => h.giant)) for (const [s, x, r] of land.blocks) assert.ok(s < h.s - 20 || s > h.s + h.end + 60 || Math.abs(x - h.x) > h.width / 2 + r + 1, `${h.name} has a pillar at ${s | 0}, ${x | 0}`);
  for (const f of c.rails) if (f.giant) for (const [s, x, r] of land.blocks) { const d = s - f.s; if (d > 0 && d < f.end) assert.ok(Math.abs(x - f.x - (f.bend?.(d) || 0)) > r + 1.2, `${f.name} has a pillar at ${s | 0}`); }
  assert.ok(land.sights.filter(o => o.kind === 'spire').length > 60);
});
// A simple robot: it points itself at `x` and otherwise lets the hill do the work.
const steer = (p, x) => { const d = Math.atan2(x - p.x, 25) - p.base - p.turn; p.move = p.surface === 'air' ? 0 : Math.max(-1, Math.min(1, 2.2 * Math.atan2(Math.sin(d), Math.cos(d)))); };
const drop = (s, x, v, level) => { const p = Object.assign(spawn(c, s, x), { going: true, level, own: true, v }); c.at(p); return p; };
for (const board of [false, true]) test(`every giant jump is landed ${board ? 'on a board' : 'on skis'}`, () => {
  let best = 0; for (const h of c.hits.filter(h => h.giant)) for (const v of [15, 24]) { const p = drop(h.s - 25, h.x, v, 'beginner'); let from = null, to = null;
    for (let t = 0; t < 20 && to === null; t += 1 / 60) { steer(p, h.x); advance(p, c, 1 / 60, board); if (from === null && p.surface === 'air' && p.s > h.s + 5) from = p.s; if (from !== null && p.surface !== 'air') to = p.s; }
    assert.ok(from !== null && to !== null, `${h.name} at ${v} was not jumped`); assert.equal(p.stats.falls, 0, `${h.name} at ${v}`); best = Math.max(best, to - from); }
  assert.ok(best > 60, `the longest was ${best | 0} m`);
});
for (const board of [false, true]) test(`every long rail is ridden to its end ${board ? 'on a board' : 'on skis'}`, () => {
  for (const f of c.rails.filter(f => f.giant)) for (const v of [12, 28]) { const p = drop(f.s - 25, f.x, v, 'beginner'); let far = 0;
    for (let t = 0; t < 30 && p.s < f.s + f.end + 40; t += 1 / 60) { if (p.rail) p.move = Math.max(-1, Math.min(1, -(p.tip * 3 + p.tipV * .9))); else steer(p, f.x); advance(p, c, 1 / 60, board); if (p.rail === f) far = along(f, p); }
    assert.ok(far > f.off - 3, `${f.name} at ${v}: left it after ${far | 0} of ${f.off | 0} m`); }
});
test('nothing slows you down for a giant rail', () => {
  for (const f of c.rails.filter(f => f.giant)) { const p = drop(f.s - 60, f.x, 26, 'beginner'); let on = 0, far = 0;
    for (let t = 0; t < 30 && p.s < f.s + f.end + 40; t += 1 / 60) { p.move = p.rail ? Math.max(-1, Math.min(1, -(p.tip * 3 + p.tipV * .9))) : 0; advance(p, c, 1 / 60, false); if (p.rail === f) { on ||= p.v; far = along(f, p); } }
    assert.ok(on > 20, `${f.name} was met at ${on.toFixed(1)} m/s`); assert.ok(far > f.off - 3, `${f.name} ended after ${far | 0} m`); assert.equal(p.stats.falls, 0, f.name); }
});
test('the trail map has every way down, drawn inside the mountain', () => { const m = peakMap(); assert.equal(m.lines.length, land.trails.length); for (const l of m.lines) for (const p of l[7].split(' ')) { const [x, y] = p.split(',').map(Number); assert.ok(x > -1 && x < 2401 && y > -1 && y < 6001, l[2]); } });
