import test from 'node:test'; import assert from 'node:assert/strict';
import { DAY, RATE, START, clean, partOf, read, rests, says, stamp, until } from '../public/clock.js';
import { DARK, airAt, airAtHour, isDark, litHour, SKIES } from '../public/weather.js';

test('a day goes from morning to night and back in 48 minutes of play', () => {
  assert.equal(DAY / RATE / 60, 48); assert.equal(stamp(START), 'Day 1, 8:30 am'); assert.equal(stamp(DAY + 19 * 60 + 5), 'Day 2, 7:05 pm'); assert.equal(says(0), '12:00 am'); assert.equal(says(720), '12:00 pm');
  const parts = []; for (let m = 6 * 60; m < 30 * 60; m += 5) { const p = read(m).part; if (parts.at(-1) !== p) parts.push(p); } assert.deepEqual(parts, ['morning', 'day', 'evening', 'night']); assert.equal(partOf(6), 'morning');
  for (const bad of [undefined, null, NaN, -4, 'x', Infinity]) assert.equal(clean(bad), START);
});
test('resting always takes you forward, to the next time it is that hour', () => {
  for (let now = 0; now < 2 * DAY; now += 7) { const r = rests(now); assert.equal(r.length, 4); let last = now;
    for (const [, , t] of r) { assert.ok(t >= now + 30 && t <= now + 30 + DAY && t >= last); last = t; } }
  assert.equal(until(20 * 60, 7.5), DAY + 450);
});
test('the light moves on smoothly through the day, in every weather', () => {
  const flat = o => Object.entries(o).flatMap(([k, v]) => Array.isArray(v) ? v.map((x, i) => [k + i, x]) : typeof v === 'number' ? [[k, v]] : []);
  for (const sky of Object.keys(SKIES)) { let was = null;
    for (let h = 6; h < 19; h += .05) { const a = airAtHour(h, sky, 0, 620), now = flat(a); assert.ok(a.sun[1] > .1, `${sky} ${h}: the light comes from above`); assert.ok(Math.abs(Math.hypot(...a.sun) - Math.hypot(...airAt({ time: 'day', sky }, 0, 620).sun)) < .5);
      for (const [k, v] of now) assert.ok(Number.isFinite(v), `${sky} ${h}: ${k}`);
      if (was) for (const [k, v] of now) assert.ok(Math.abs(v - was[k]) <= .15 * Math.max(1, Math.abs(v), Math.abs(was[k])), `${sky} ${h.toFixed(2)}: ${k} jumps from ${was[k]} to ${v}`);
      was = Object.fromEntries(now); } }
});
test('until you stand still, night waits at dusk', () => { assert.equal(isDark(18.9), false); assert.equal(isDark(19), true); assert.equal(isDark(5.9), true); assert.equal(isDark(6), false); assert.equal(litHour(21, false), DARK); assert.equal(litHour(12, false), 12); assert.equal(litHour(21, true), 21); });
