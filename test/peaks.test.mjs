/* The made-up mountains: downhill all the way, every giant jump can be landed, every long rail ridden to its end, and real mountains ride as before. */
import test from 'node:test'; import assert from 'node:assert/strict';
import { PEAKS, MOUNTAINS, RUNS, loadRun, makeCourse, roamOf, mountainOf } from '../public/course.js'; import { buildPeak, peakMap } from '../public/peaks.js';
import { spawn, advance, along } from '../public/freeride.js'; import { touching } from '../public/roam.js'; import { events, keep } from '../public/sound.js';
await loadRun('freeway');
const worlds = {}; for (const p of PEAKS) { await loadRun(p.run); worlds[p.id] = [buildPeak(p.id), makeCourse(RUNS[p.run])]; }
let [land, c] = worlds.leviathan;
// Each check below runs on every made-up mountain.
const everywhere = (name, check) => { for (const p of PEAKS) test(`${p.id}: ${name}`, t => { [land, c] = worlds[p.id]; return check(p, t); }); };
test('a made-up mountain is offered as one, and the real ones are not', () => {
  for (const p of PEAKS) { assert.ok(MOUNTAINS.find(m => m.id === p.id).made); assert.equal(roamOf(p.id), p.run); assert.equal(mountainOf(p.run), p.id); assert.ok(RUNS[p.run].open); }
  assert.ok(MOUNTAINS.filter(m => !PEAKS.some(p => p.id === m.id)).every(m => !m.made)); assert.equal(makeCourse(RUNS.freeway).float ?? 1, 1); assert.equal(makeCourse(RUNS.freeway).cushion ?? 1, 1);
});
everywhere('every way down goes down all the way, and there is nowhere to get stuck', p => {
  // Craters and rolls may lift you a little, which any speed at all carries you over.
  for (const [id, , , , , line] of land.trails) { let was = 1e9; for (const [s, x] of line) { const y = c.ground(s, x); assert.ok(y < was + (p.id === 'leviathan' ? .05 : 1), `${id} at ${s}`); was = y; } }
  const { H, rows, cols } = land; for (let r = 0; r < rows - 1; r++) for (let q = 2; q < cols - 2; q++) assert.ok([-2, -1, 0, 1, 2].some(j => H[(r + 1) * cols + q + j] < H[r * cols + q]), `a hole at ${r * 8}, ${q}`);
});
everywhere('scenery keeps off the lines you ride', () => {
  for (const h of c.hits.filter(h => h.giant)) for (const [s, x, r] of land.blocks) assert.ok(s < h.s - 20 || s > h.s + h.end + 60 || Math.abs(x - h.x) > h.width / 2 + r + 1, `${h.name} has a pillar at ${s | 0}, ${x | 0}`);
  for (const f of c.rails) if (f.giant) for (const [s, x, r] of land.blocks) { const d = s - f.s; if (d > 0 && d < f.end) assert.ok(Math.abs(x - f.x - (f.bend?.(d) || 0)) > r + 1.2, `${f.name} has a pillar at ${s | 0}`); }
  for (const o of c.pads) if (!o.mid) for (const [s, x, r] of land.blocks) assert.ok(!touching(o, s, x, r + 1), `${o.kind} at ${o.s | 0} has a pillar`);
  assert.ok(land.sights.length > 60);
});
// A simple robot: it points itself at `x` and otherwise lets the hill do the work.
const steer = (p, x) => { const d = Math.atan2(x - p.x, 25) - p.base - p.turn; p.move = p.surface === 'air' ? 0 : Math.max(-1, Math.min(1, 2.2 * Math.atan2(Math.sin(d), Math.cos(d)))); };
const drop = (s, x, v, level) => { const p = Object.assign(spawn(c, s, x), { going: true, level, own: true, v }); c.at(p); return p; };
for (const board of [false, true]) everywhere(`every giant jump is landed ${board ? 'on a board' : 'on skis'}`, () => {
  let best = 0; for (const h of c.hits.filter(h => h.giant)) for (const v of [15, 24]) { const p = drop(h.s - 25, h.x, v, 'beginner'); let from = null, to = null;
    for (let t = 0; t < 30 && to === null; t += 1 / 60) { steer(p, h.x); advance(p, c, 1 / 60, board); if (from === null && p.surface === 'air' && p.s > h.s + 5) from = p.s; if (from !== null && p.surface !== 'air') to = p.s; }
    assert.ok(from !== null && to !== null, `${h.name} at ${v} was not jumped`); assert.equal(p.stats.falls, 0, `${h.name} at ${v}`); best = Math.max(best, to - from); }
  assert.ok(best > 55, `the longest was ${best | 0} m`);
});
for (const board of [false, true]) everywhere(`every long rail is ridden to its end ${board ? 'on a board' : 'on skis'}`, () => {
  for (const f of c.rails.filter(f => f.giant)) for (const v of [12, 28]) { const p = drop(f.s - 25, f.x, v, 'beginner'); let far = 0;
    for (let t = 0; t < 40 && p.s < f.s + f.end + 40; t += 1 / 60) { if (p.rail) p.move = Math.max(-1, Math.min(1, -(p.tip * 3 + p.tipV * .9))); else steer(p, f.x); advance(p, c, 1 / 60, board); if (p.rail === f) far = along(f, p); }
    assert.ok(far > f.off - 3, `${f.name} at ${v}: left it after ${far | 0} of ${f.off | 0} m`); }
});
everywhere('nothing slows you down for a giant rail', () => {
  for (const f of c.rails.filter(f => f.giant)) { const p = drop(f.s - 60, f.x, 26, 'beginner'); let on = 0, far = 0;
    for (let t = 0; t < 30 && p.s < f.s + f.end + 40; t += 1 / 60) { p.move = p.rail ? Math.max(-1, Math.min(1, -(p.tip * 3 + p.tipV * .9))) : 0; advance(p, c, 1 / 60, false); if (p.rail === f) { on ||= p.v; far = along(f, p); } }
    assert.ok(on > 20, `${f.name} was met at ${on.toFixed(1)} m/s`); assert.ok(far > f.off - 3, `${f.name} ended after ${far | 0} m`); assert.equal(p.stats.falls, 0, f.name); }
});
everywhere('the trail map has every way down, drawn inside the mountain', p => { const m = peakMap(p.id); assert.equal(m.lines.length, land.trails.length); for (const l of m.lines) for (const p of l[7].split(' ')) { const [x, y] = p.split(',').map(Number); assert.ok(x > -1 && x < 2401 && y > -1 && y < 6001, l[2]); } });

for (const board of [false, true]) everywhere(`everything that throws you puts you down on your feet ${board ? 'on a board' : 'on skis'}`, () => {
  for (const o of c.pads) if (!o.mid && o.kind !== 'boost') { const p = drop(o.s - (o.r || o.l / 2) - 14, o.x, 14, 'beginner'); let hit = 0, up = 0, was = o.hits;
    for (let t = 0; t < 25; t += 1 / 60) { steer(p, o.x); advance(p, c, 1 / 60, board); if (o.hits > was) hit = 1; if (p.surface === 'air') up = Math.max(up, p.y - c.ground(p.s, p.x)); if (hit && p.surface === 'snow' && p.s > o.s + 12) break; }
    assert.ok(hit, `${o.kind} at ${o.s | 0} did nothing`); assert.ok(up > 1.5, `${o.kind} at ${o.s | 0} only threw you ${up.toFixed(1)} m`); assert.equal(p.stats.falls, 0, `${o.kind} at ${o.s | 0}`); }
});
everywhere('nothing here turns you: a hands-off rider keeps their own line through every feature', () => {
  for (const o of c.pads) if (!o.mid) { const p = drop(o.s - (o.r || o.l / 2) - 6, o.x, 14, 'beginner'), was = o.hits; let way = null;
    for (let t = 0; t < 4; t += 1 / 120) { p.move = 0; const before = p.turn + p.base; advance(p, c, 1 / 120, false); if (o.hits > was) { way = Math.abs(p.turn + p.base - before); break; } }
    assert.ok(way !== null && way < .02, `${o.kind} at ${o.s | 0} turned you ${way}`); }
});
test('what stands in the way of a flight breaks, and is heard breaking', () => {
  let count = 0; for (const p of PEAKS) { [land, c] = worlds[p.id]; for (const o of c.panes) { count++; const r = drop(o.s - 1, o.x, 16, 'beginner'); Object.assign(r, { surface: 'air', y: o.y + o.h / 2, vy: 0, airTime: .5 }); const before = keep(r); for (let i = 0; i < 12; i++) advance(r, c, 1 / 60, false);
      assert.equal(r.stats.smashed, 1, `${p.id} ${o.kind} at ${o.s | 0}`); assert.ok(events(before, r).some(e => e[0] === 'smash')); } }
  assert.ok(count > 25, `only ${count}`);
});
test('low gravity is on the moon only', () => { const f = PEAKS.map(p => worlds[p.id][1].float); assert.equal(f.filter(v => v < .5).length, 1); assert.ok(worlds.moon[1].float < .5); });
