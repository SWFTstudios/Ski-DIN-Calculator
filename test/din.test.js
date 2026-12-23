const test = require('node:test'), eq = require('node:assert').strictEqual, D = require('../public/din.js');
const base = { lb: 190, inches: 71.75, age: 'mid', type: 3, bsl: 315 };
const z = o => D.calc({ ...base, ...o });
test('190 lb, 5\'11¾" is code L, then one or two rows for type', () => {
  eq(z({ type: 1 }).code, 'L'); eq(z({ type: 1 }).z, 6);
  eq(z({ type: 2 }).z, 7); eq(z({}).z, 8.5); eq(z({ bsl: 305 }).z, 9.5);
});
test('lower of weight and height wins', () => {
  eq(z({ type: 1, inches: 66 }).code, 'K'); eq(z({ type: 1, lb: 140 }).code, 'J');
});
test('kids and 50+ drop one row', () => {
  eq(z({ age: 'fifty' }).code, 'M'); eq(z({ lb: 50, inches: 46, type: 1, age: 'kid', bsl: 230 }).code, 'C');
});
test('code A is never raised or lowered', () => {
  eq(z({ lb: 25, inches: 36, type: 3, age: 'kid', bsl: 200 }).code, 'A');
  eq(z({ lb: 25, inches: 36, type: 3, bsl: 200 }).code, 'A');
});
test('weight, height and sole band edges', () => {
  const c = o => z({ type: 1, inches: 80, ...o }).code;
  eq(c({ lb: 174 }), 'K'); eq(c({ lb: 175 }), 'L'); eq(c({ lb: 209 }), 'L'); eq(c({ lb: 210 }), 'M');
  const h = i => z({ type: 1, lb: 300, inches: i }).code;
  eq(h(58), 'H'); eq(h(59), 'I'); eq(h(61), 'I'); eq(h(62), 'J'); eq(h(65), 'J'); eq(h(66), 'K'); eq(h(70), 'K'); eq(h(71), 'L'); eq(h(76), 'L'); eq(h(77), 'M');
  eq(D.bandOf(310), 4); eq(D.bandOf(311), 5); eq(D.bandOf(330), 5); eq(D.bandOf(331), 6);
});
test('no number without data or outside the chart', () => {
  for (const o of [{ bsl: null }, { lb: null }, { lb: 15 }, { bsl: 240 }, { bsl: 31.5 }, { type: 9 }, { age: '' }]) { eq(z(o).ok, false); eq(z(o).z, undefined); }
});
test('chart never rises as soles get longer or falls as codes rise', () => {
  D.ROWS.forEach((r, i) => r.z.forEach((v, j) => {
    if (v !== null && r.z[j + 1] != null) eq(v >= r.z[j + 1], true);
    const up = D.ROWS[i + 1]?.z[j]; if (v !== null && up != null) eq(up >= v, true);
  }));
});
test('photo measuring', () => {
  const p = (x, y = 0) => ({ x, y });
  eq(D.mountFromPoints(p(0), p(180), p(93), 180), -3);
  eq(D.widthFromCard(p(0), p(85.6), p(0), p(0, 88)), 88);
});
test('under 48 lb goes up one row at most', () => {
  const kid = { inches: 46, bsl: 220 };
  eq(z({ ...kid, lb: 45, type: 3 }).code, 'D'); eq(z({ ...kid, lb: 48, type: 3 }).code, 'F');
});
test('reference torque follows the final code', () => { const r = z({}); eq(D.ROWS[r.final].nm.join('/'), '78/320'); });
