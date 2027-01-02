import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { WAYS, VISTAS, ALSO, vistaOf } from '../public/vista.js';
import { LEAFLESS, leafless, shareOf, sprouts } from '../public/wild.js';
import { STEPS } from '../public/graphics.js';
const at = f => new URL('../public/' + f, import.meta.url), size = f => { const b = fs.readFileSync(at(f)), k = b.toString('latin1', 12, 16); return k === 'VP8X' ? [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)] : [b.readUInt16LE(26) & 16383, b.readUInt16LE(28) & 16383]; };
const worker = fs.readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8');
test('every real range has its picture, and the worker serves it', () => { for (const id of VISTAS) { assert.deepEqual(size(`ranges/${id}.webp`), [4096, 1920], id); assert.ok(worker.includes(`'/ranges/${id}.webp'`), id); } });
test('all the ranges together stay a small download', () => { const all = VISTAS.reduce((n, id) => n + fs.statSync(at(`ranges/${id}.webp`)).size, 0); assert.ok(all < 1.4e6, all + ' bytes'); });
test('each trail has a compass bearing', () => { for (const [run, way] of Object.entries(WAYS)) assert.ok(way >= 0 && way < 360, run); });
test('a trail shows the range of its own mountain, and a made-up one none', () => {
  const run = Object.keys(WAYS).find(k => k.startsWith('copp')); assert.deepEqual(vistaOf(run, 'copper'), { id: 'copper', way: WAYS[run] }); assert.equal(vistaOf('payday', null).id, ALSO.payday); assert.equal(vistaOf('laps', null), null);
});
test('the credits the height data asks for are on the site', () => { for (const f of ['home.html', 'train.html']) { const t = fs.readFileSync(at(f), 'utf8'); for (const w of ['U.S. Geological Survey', 'Open Government Licence – Canada', 'EU-DEM']) assert.ok(t.includes(w), f + ': ' + w); } });
test('the plant pictures are the sizes the game cuts them by', () => { assert.deepEqual(size('aspens.webp'), [960, 640]); assert.deepEqual(size('grass.webp'), [1280, 320]); });
test('about as many trees are bare as each mountain asks for, in the same places every time', () => {
  for (const [id, share] of Object.entries(LEAFLESS)) { let n = 0, all = 0; for (let x = 0; x < 900; x += 6.3) for (let z = 0; z < 900; z += 6.7) { all++; n += leafless(x, z, share); } assert.ok(Math.abs(n / all - share) < .1 && (share || !n), id + ' ' + n / all); }
  assert.equal(leafless(12, 34, .3), leafless(12, 34, .3)); assert.ok(shareOf('nowhere') < .2);
});
test('grass grows off the groomed snow only, never indoors, and comes back the same', () => {
  const hill = soft => ({ decor: {}, length: 900, snow: (s, x) => Math.abs(x) > 12 ? soft : 0 }), grow = c => Array.from({ length: 40 }, (_, i) => sprouts(c, i % 8 + 1, (i / 8 | 0) - 2)).flat();
  const some = grow(hill(.5)); assert.ok(some.length > 60, some.length + ''); assert.ok(some.every(o => Math.abs(o.x) > 12 && o.pick >= 0 && o.pick < 4)); assert.deepEqual(some, grow(hill(.5)));
  assert.ok(grow(hill(.95)).length < some.length); assert.equal(grow({ ...hill(.5), decor: { indoor: true } }).length, 0); assert.equal(grow({ ...hill(.5), city: {} }).length, 0);
});
test('a stronger device gets more grass, the weakest none', () => { assert.equal(STEPS[0].grass[0], 0); for (let i = 1; i < STEPS.length; i++) { assert.ok(STEPS[i].grass[0] >= STEPS[i - 1].grass[0]); assert.ok(STEPS[i].grass[1] > STEPS[i - 1].grass[1]); } });
test('the top rows of a range hold only a smear of the picture above, so the sky leaves them out', () => { // or it stretches them into stripes overhead
  const t = fs.readFileSync(at('mountain.js'), 'utf8'), m = t.match(/seen=smoothstep\(\.10,\.20,what\.r\)\*\(1\.-smoothstep\((\.\d+),(\.\d+),u\.y\)\)/); assert.ok(m); assert.ok(+m[1] > .9 && +m[2] < .99); // ten rows of 640 at least
});
test('the sky gets a plain number, also on a mountain that never says how far its land goes', () => { // `wide` is missing on every run but the open mountains, and a missing number painted the whole sky black
  const src = fs.readFileSync(at('mountain.js'), 'utf8'), set = src.match(/far\.wide = (v => \{[^}]*\})/)[1], u = { wide: {} }, f = Function('u', 'return ' + set)(u);
  for (const [v, want] of [[undefined, 0], [false, 0], [true, 1]]) { f(v); assert.equal(u.wide.value, want); }
});
