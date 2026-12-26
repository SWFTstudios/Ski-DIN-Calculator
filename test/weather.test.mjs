import test from 'node:test'; import assert from 'node:assert/strict';
import { airAt, skyAt, clean, TIMES, SKIES, FRONT, ROUND, SHIFT } from '../public/weather.js';
import { FLAKES } from '../public/snowfall.js'; import { STEPS } from '../public/graphics.js';

const flat = o => Object.entries(o).flatMap(([k, v]) => Array.isArray(v) ? v.map((x, i) => [k + i, x]) : typeof v === 'number' ? [[k, v]] : []);

test('every time of day and weather gives a complete, sane picture', () => {
  for (const time of Object.keys(TIMES)) for (const sky of Object.keys(SKIES)) for (const t of [0, 100, 200, ROUND - 1]) {
    const a = airAt({ time, sky }, t, 620), at = `${time} ${sky} ${t}`;
    for (const [k, v] of flat(a)) assert.ok(Number.isFinite(v), `${at}: ${k} is ${v}`);
    for (const k of ['cover', 'fall', 'gone', 'veil']) assert.ok(a[k] >= 0 && a[k] <= 1, `${at}: ${k}`);
    assert.ok(a.sun[1] > .1, `${at}: the light comes from above`);
    assert.ok(a.see >= 40 && a.see <= 621, `${at}: a rider can still see ${a.see} m`);
    assert.ok(a.clear < a.see / 2, `${at}: the haze starts before it ends`);
    assert.equal(a.night, time === 'night');
  }
});
test('worse weather means more snow and less to see', () => {
  const see = s => skyAt(s, 0).see, fall = s => skyAt(s, 0).fall;
  assert.deepEqual(['blue', 'cloud', 'snow', 'storm', 'white'].sort((a, b) => see(b) - see(a)), ['blue', 'cloud', 'snow', 'storm', 'white']);
  assert.equal(fall('blue') + fall('cloud'), 0); assert.ok(fall('storm') > fall('snow'));
});
test('changing weather passes through every kind without a jump, and comes round again', () => {
  assert.ok(FRONT.every(([k, s]) => k in SKIES && s > SHIFT)); let last = skyAt('change', 0), most = 0, least = 1e9;
  for (let t = .5; t <= ROUND * 2; t += .5) { const s = skyAt('change', t); for (const k of ['cover', 'fall', 'gone', 'veil']) assert.ok(Math.abs(s[k] - last[k]) < .08, `${k} jumps at ${t}`); assert.ok(Math.abs(Math.log(s.see / last.see)) < .16, `the view jumps at ${t}`); most = Math.max(most, s.fall); least = Math.min(least, s.see); last = s; }
  assert.equal(most, 1); assert.ok(least < 45);
  assert.deepEqual(skyAt('change', 10), skyAt('change', 10 + ROUND)); assert.ok(Number.isFinite(skyAt('change', -7).see));
});
test('weaker graphics get fewer flakes', () => {
  assert.equal(FLAKES.length, STEPS.length); FLAKES.reduce((a, b) => (assert.ok(b > a), b));
});
test('a saved choice that makes no sense becomes the ordinary day', () => {
  for (const o of [null, undefined, {}, { time: 'noon', sky: 'toString' }]) assert.deepEqual(clean(o), { time: 'own', sky: 'blue' });
  assert.deepEqual(clean({ time: 'evening', sky: 'storm', x: 1 }), { time: 'evening', sky: 'storm' });
});
test('a storm lands on the goggles and gets wiped off, and light snow only leaves specks', async () => {
  const { makeWet } = await import('../public/wet.js'), p = { surface: 'snow', v: 12, soft: 0 };
  const ride = fall => { const w = makeWet(); let wipes = 0, was = false, most = 0; for (let i = 0; i < 60 * 60; i++) { const o = w.step(1 / 60, p, { fall }); if (w.wiping && !was) wipes++; was = w.wiping; most = Math.max(most, o.snow + o.wet); } return { wipes, most }; };
  const clear = ride(0), light = ride(.45), storm = ride(1);
  assert.equal(clear.most, 0); assert.ok(light.most > .05 && light.most < .3, `light ${light.most}`); assert.equal(light.wipes, 0);
  assert.ok(storm.wipes >= 1 && storm.wipes <= 4, `storm wiped ${storm.wipes} times`);
});
