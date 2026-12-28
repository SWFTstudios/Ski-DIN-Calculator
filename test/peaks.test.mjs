/* The made-up mountains: downhill all the way, every giant jump can be landed, every long rail ridden to its end, and real mountains ride as before. */
import {liftLine,HANG} from '../public/liftline.js';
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
// Metres along a feature and to its left, whichever way it points.
const seen = (f, s, x) => [(s - f.s) * f.c + (x - f.x) * f.n, (x - f.x) * f.c - (s - f.s) * f.n];
everywhere('scenery keeps off the lines you ride', () => {
  for (const h of c.hits.filter(h => h.giant)) for (const [s, x, r] of land.blocks) { const [u, v] = seen(h, s, x); assert.ok(u < -20 || u > h.end + 60 || Math.abs(v) > h.width / 2 + r + 1, `${h.name} has a pillar at ${s | 0}, ${x | 0}`); }
  for (const f of c.rails) if (f.giant) for (const [s, x, r] of land.blocks) { const [d, v] = seen(f, s, x); if (d > 0 && d < f.end) assert.ok(Math.abs(v - (f.side?.(d) || 0)) > r + 1.2, `${f.name} has a pillar at ${s | 0}`); }
  for (const o of c.pads) if (!o.mid) for (const [s, x, r] of land.blocks) assert.ok(!touching(o, s, x, r + 1), `${o.kind} at ${o.s | 0} has a pillar`);
  assert.ok(land.sights.length > 60);
});
// A simple robot: it points itself down the middle of `f`, or at `x`, and otherwise lets the hill do the work.
const steer = (p, f) => { const d = (f.c === undefined ? Math.atan2(f - p.x, 25) : f.way + Math.atan2(-seen(f, p.s, p.x)[1], 25)) - p.base - p.turn; p.move = p.surface === 'air' ? 0 : Math.max(-1, Math.min(1, 2.2 * Math.atan2(Math.sin(d), Math.cos(d)))); };
const drop = (s, x, v, level, base = 0) => { const p = Object.assign(spawn(c, s, x), { going: true, level, own: true, v, base }); c.at(p); return p; }, before = (f, d, v) => drop(f.s - d * f.c, f.x - d * f.n, v, 'beginner', f.way);
for (const board of [false, true]) everywhere(`every giant jump is landed ${board ? 'on a board' : 'on skis'}`, () => {
  let best = 0; for (const h of c.hits.filter(h => h.giant)) for (const v of [15, 24]) { const p = before(h, 25, v); let from = null, to = null;
    for (let t = 0; t < 30 && to === null; t += 1 / 60) { steer(p, h); advance(p, c, 1 / 60, board); const u = seen(h, p.s, p.x)[0]; if (from === null && p.surface === 'air' && u > 5) from = u; if (from !== null && p.surface !== 'air') to = u; }
    assert.ok(from !== null && to !== null, `${h.name} at ${v} was not jumped`); assert.equal(p.stats.falls, 0, `${h.name} at ${v}`); best = Math.max(best, to - from); }
  if (!c.decor.wild) assert.ok(best > 55, `the longest was ${best | 0} m`);
});
for (const board of [false, true]) everywhere(`every long rail is ridden to its end ${board ? 'on a board' : 'on skis'}`, () => {
  for (const f of c.rails.filter(f => f.giant)) for (const v of [12, 28]) { const p = before(f, 25, v); let far = 0;
    for (let t = 0; t < 40 && far < f.off - 3; t += 1 / 60) { if (p.rail) p.move = Math.max(-1, Math.min(1, -(p.tip * 3 + p.tipV * .9))); else steer(p, f); advance(p, c, 1 / 60, board); if (p.rail === f) far = along(f, p); }
    assert.ok(far > f.off - 3, `${f.name} at ${v}: left it after ${far | 0} of ${f.off | 0} m`); }
});
everywhere('nothing slows you down for a giant rail', () => {
  for (const f of c.rails.filter(f => f.giant)) { const p = before(f, 60, 26); let on = 0, far = 0;
    for (let t = 0; t < 30 && far < f.off - 3; t += 1 / 60) { p.move = p.rail ? Math.max(-1, Math.min(1, -(p.tip * 3 + p.tipV * .9))) : 0; advance(p, c, 1 / 60, false); if (p.rail === f) { on ||= p.v; far = along(f, p); } }
    assert.ok(on > 20, `${f.name} was met at ${on.toFixed(1)} m/s`); assert.ok(far > f.off - 3, `${f.name} ended after ${far | 0} m`); assert.equal(p.stats.falls, 0, f.name); }
});
everywhere('the trail map has every way down, drawn inside the mountain', p => { const m = peakMap(p.id); assert.equal(m.lines.length, land.trails.length); for (const l of m.lines) for (const p of l[7].split(' ')) { const [x, y] = p.split(',').map(Number); assert.ok(x > -1 && x < land.cols * land.step + 1 && y > -1 && y < land.rows * land.step + 1, l[2]); } });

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

/* Leviathan Peak is built out of whole courses (level.js), so whole courses are what gets checked: docs/made-up-mountains.md has the rules. */
const giant = f => { [land, c] = worlds.leviathan; return f(); };
// Rides down a line from its top, looking ahead and never helped.
const follow = (line, { gas = 0, board = false, off = 0 } = {}) => {
  const at = s => { const i = Math.max(0, Math.min(line.length - 2, line.findIndex(q => q[0] > s) - 1)), [a, b] = [line[i], line[i + 1]]; return a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, (s - a[0]) / (b[0] - a[0]))); }, [s0, x0] = line[1];
  const p = drop(s0, x0, 6, 'beginner', Math.atan2(line[2][1] - x0, line[2][0] - s0)), end = line.at(-1)[0] - 15; let t = 0, out = 0, slow = 99;
  for (; t < 420 && p.s < end; t += 1 / 60) { const ahead = 21 + p.v * .28, d = Math.atan2(at(p.s + ahead) + off - p.x, ahead) - p.base - p.turn; p.gas = p.surface === 'air' ? 0 : gas;
    p.move = p.rail ? Math.max(-1, Math.min(1, -(p.tip * 3 + p.tipV * .9))) : p.surface === 'air' ? 0 : Math.max(-1, Math.min(1, 2.2 * Math.atan2(Math.sin(d), Math.cos(d)))); advance(p, c, 1 / 60, board); if ((c.near(p.s, p.x)?.edge ?? 99) > 6) out += 1 / 60; if (t > 15) slow = Math.min(slow, p.v); }
  return { t, out, slow, falls: p.stats.falls, done: p.s >= end };
};
test('leviathan: three peaks with the same five kinds of course, each one off a station and down to the next', () => giant(() => {
  assert.equal(c.courses.length, 15); const peaks = [...new Set(c.courses.map(o => o.peak))]; assert.equal(peaks.length, 3); assert.equal(c.village.bases.length, 3);
  for (const k of peaks) assert.deepEqual(c.courses.filter(o => o.peak === k).map(o => o.course).sort(), ['air', 'pipe', 'race', 'slope', 'wild']);
  const races = c.courses.filter(o => o.course === 'race'); races.slice(1).forEach((o, i) => assert.ok(Math.hypot(o.start[0] - races[i].finish[0], o.start[1] - races[i].finish[1]) < 30, o.title + ' starts where the one above ends'));
  for (const o of c.courses) { assert.ok(c.trails.find(t => t.id === o.id)); for (const [s, x] of o.checks) assert.ok(c.near(s, x).edge < 0, `${o.title}: a check off the course at ${s}`); }
}));
for (const board of [false, true]) test(`leviathan: every course is ridden top to bottom ${board ? 'on a board' : 'on skis'}, tucked or not`, () => giant(() => {
  for (const [id, title, , , , line] of land.trails) for (const gas of [0, 1]) { if (id === 'levlong' && gas) continue; const r = follow(line, { gas, board }), race = c.courses.find(o => o.id === id)?.course === 'race';
    if (id !== 'levlong') assert.ok(r.done, `${title} was not finished`); assert.equal(r.falls, 0, title); assert.ok(r.out < 1.5, `${title}: ${r.out.toFixed(1)} s off it`); assert.ok(r.slow > 3.5, `${title}: down to ${r.slow.toFixed(1)} m/s`); if (race) assert.ok(r.t > 135 && r.t < 215, `${title} took ${r.t | 0} s`); }
}));
test('leviathan: every hidden way can be ridden, joins its course again, and has something big between it and the way beside it', () => giant(() => {
  assert.equal(land.links.length, 15); for (const l of land.links) { const [a, b] = [l[0], l.at(-1)]; for (const [s, x] of [a, b]) assert.ok(land.trails.some(t => t[5].some((q, i) => Math.hypot(q[0] - s, q[1] - x) < t[6][i] + 6)), `a hidden way hangs loose at ${s}, ${x}`);
    const r = follow([...l]); assert.ok(r.done && !r.falls, `the hidden way at ${a}`); }
}));
test('leviathan: you can ride in and out of the superpipes and get air out of them', () => giant(() => {
  assert.equal(c.pipes.length, 3); for (const f of c.pipes) for (const base of [0, .15]) { const p = drop(f.s - 20, f.x, 14, 'beginner', base); let walls = 0, up = false;
    for (let t = 0; t < 60 && p.s < f.s + f.end + 40; t += 1 / 60) { p.move = p.pipe && p.surface === 'snow' && Math.abs(p.turn) < .4 ? .95 : 0; advance(p, c, 1 / 60, false); if (p.pipe && p.surface === 'air' && !up) walls++; up = p.surface === 'air'; } assert.ok(walls >= 2, f.name + ' ' + walls); assert.ok(p.s > f.s + f.end + 39 && !p.pipe && !p.stats.falls, f.name); }
}));
test('no lift on a made-up mountain has a tower on a way down or a cabin through a gate',()=>{
  for(const m of MOUNTAINS.filter(m=>m.made)){const c=makeCourse(RUNS[roamOf(m.id)]);for(const l of c.lifts){
    for(const p of l.posts)assert.ok(!(c.near(...p)?.edge<2.5),`${m.id}: ${l.name} has a tower on a way down at ${p.map(Math.round)}`);
    const L=liftLine(c,l);for(const o of c.sights.filter(o=>o.wide&&o.tall))for(let k=-1;k<=1;k+=.1){const s=o.s-Math.sin(o.way||0)*k*o.wide/2, x=o.x+Math.cos(o.way||0)*k*o.wide/2;let least=99, y=0;
      for(let a=0;a<L.long;a+=3){const q=L.at(a,0), d=Math.hypot(q[2]-s,q[0]-x);if(d<least){least=d;y=q[1];}}assert.ok(least>5||y-HANG-1.5>c.ground(o.s,o.x)+o.tall,`${m.id}: ${l.name} goes through ${o.text||o.kind}`);}
  }}
});
// The worlds built to be full: the Toy Store and the mall.
for (const id of ['toys', 'mall']) {
test(`${id}: every run and every hidden way is ridden top to bottom, tucked or not`, () => { [land, c] = worlds[id];
  for (const [, title, , , , line] of land.trails) for (const gas of [0, 1]) { const r = follow(line, { gas }); assert.ok(r.done, `${title} was not finished`); assert.equal(r.falls, 0, title); assert.ok(r.slow > 3.5, `${title}: down to ${r.slow.toFixed(1)} m/s`); }
  for (const l of land.links) { const r = follow([...l]); assert.ok(r.done && !r.falls, `the hidden way at ${l[0]}`); } });
test(`${id}: there is something to look at close by, all the way down every run`, () => { [land, c] = worlds[id];
  const things = c.sights.flatMap(o => o.line ? o.line.map(q => [q[0], q[1]]) : o.list ? o.list.map(q => [q.s ?? q[0], q.x ?? q[1]]) : [[o.s, o.x]]);
  for (const [, title, , , , line] of land.trails) for (const [s, x] of line) if (s > 230 && s < 3750) { const n = things.filter(q => Math.hypot(q[0] - s, q[1] - x) < 60).length; assert.ok(n >= 12, `${title} is bare at ${s | 0}: ${n} things within 60 m`); } });
}
test('mall: the back rooms are closed in, lit, and have a wall to break at both ends; lamps and dim places are told to the light', () => { [land, c] = worlds.mall;
  const halls = c.sights.filter(o => o.kind === 'corridor'), walls = c.panes.filter(o => o.kind === 'wall'); assert.equal(walls.length, 4); assert.ok(halls.length > 40);
  for (const w of walls) assert.ok(halls.some(o => Math.hypot(o.s - w.s, o.x - w.x) < 30), 'a wall that leads nowhere'); assert.ok(c.lights.length > 150); assert.ok(c.lights.every(l => [l.s, l.x, l.up, l.power, l.reach].every(Number.isFinite) && /^#[0-9a-f]{6}$/.test(l.colour) && l.kind)); assert.ok(c.dark.length); });
test('toys: ride into a small toy and it goes flying, and later it stands there again', async () => { [land, c] = worlds.toys; const { TOYS } = await import('../public/toyview.js');
  const [s, x] = [1000, 20], g = TOYS.crowd[0]({ ...c, ground: () => 0, here: () => ({ y: 0 }) }, { line: [[s, x, 'duck', 2.1, 0, 1]] }), at = () => { const m = g.children[0]; return [m.instanceMatrix.array[12], m.instanceMatrix.array[13], m.instanceMatrix.array[14]]; };
  let t = 0; for (; t < 2; t += 1 / 60) g.tick(t, { s: s - 20 + 8 * t, x }); let up = 0; for (; t < 5; t += 1 / 60) { g.tick(t, { s: s - 20 + 8 * t, x }); up = Math.max(up, at()[1]); } assert.ok(up > 2, 'it only rose ' + up); for (; t < 20; t += 1 / 60) g.tick(t, { s: s + 40, x }); assert.ok(Math.hypot(at()[2] - s, at()[0] - x) < .1); });
