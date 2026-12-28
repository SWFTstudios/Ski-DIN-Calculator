import test from 'node:test';
import assert from 'node:assert/strict';
import { BOOTS, BINDS, KEYS, DIALS, fitted, pair, closed, both, setOf } from '../public/fitted.js';
import { boot, binding, shaft } from '../public/boots.js';
import { createRequire } from 'node:module';
const W = createRequire(import.meta.url)('../public/wardrobe.js');

test('Nothing chosen, or the standard pair, leaves the ride exactly as it was', () => {
  for (const board of [false, true]) for (const look of [{}, board ? { boardboot: 'lace', boardbind: 'strap' } : { skiboot: 'four', skibind: 'pivot' }]) {
    const f = fitted(look, undefined, board); assert.equal(f.ride, null); assert.equal(f.mount, null); assert.equal(f.give, 1); assert.equal(f.soft, 1); assert.equal(f.quick, false);
    const own = { hold: 1.1 }; assert.equal(both(own, f.ride), own);
  }
});
test('Stiff boots hold an edge better, soft ones press and land easier, and no setting goes too far', () => {
  for (const board of [false, true]) { const k = board ? 'board' : 'ski', [a, b] = KEYS[k];
    const D = DIALS[k], at = i => Object.fromEntries(Object.entries(D).map(([n, d]) => [n, n === 'lean' ? d[2] : d[i]])), soft = fitted({}, at(0), board).ride, stiff = fitted({}, at(1), board).ride;
    assert.ok(stiff.hold > 1 && soft.hold < 1); assert.ok(soft.butters > 1 && stiff.butters < 1); assert.ok(soft.landing > 1 && stiff.landing < 1);
    for (const boots of Object.keys(BOOTS[k])) for (const binds of Object.keys(BINDS[k])) for (const i of [0, 1]) for (const lean of D.lean) {
      const f = fitted({ [a]: boots, [b]: binds }, { ...at(i), lean }, board); for (const [n, v] of Object.entries(f.ride || {})) assert.ok(v > .84 && v < 1.16, `${boots} ${binds} ${n} ${v}`); }
  }
  assert.ok(fitted({}, { flex: 1, bind: 10 }, true).ride.hold < fitted({}, { flex: 5.5, bind: 5.5 }, true).ride.hold); // they work against each other
});
test('Odd numbers and unknown kinds from a saved outfit fall back to something sound', () => {
  assert.deepEqual(setOf({ flex: 'x', lean: 999 }, false), { flex: 100, lean: 18 }); assert.deepEqual(setOf(null, true), { flex: 5, bind: 5, lean: 10 });
  assert.equal(fitted({ skiboot: 'constructor' }, undefined, false).boot, 'four');
});
test('Step-in boots and bindings come as a pair', () => {
  assert.equal(pair({ boardboot: 'lace', boardbind: 'cleat' }, 'boardbind').boardboot, 'cleat'); assert.equal(pair({ boardboot: 'dial', boardbind: 'cleat' }, 'boardboot').boardbind, 'strap');
  const o = { boardboot: 'dial', boardbind: 'rear' }; assert.equal(pair(o, 'boardbind'), o);
});
test('Every kind can be picked in the wardrobe', () => {
  for (const [k, [a, b]] of Object.entries(KEYS)) { assert.deepEqual(Object.keys(W.SLOTS[a].items), Object.keys(BOOTS[k])); assert.deepEqual(Object.keys(W.SLOTS[b].items), Object.keys(BINDS[k])); }
});
test('Getting in shuts one binding, then the other, and getting out opens them again', () => {
  for (const board of [false, true]) for (const quick of [false, true]) for (const foot of [true, false]) { let last = null, uneven = 0;
    for (let i = 0; i <= 100; i++) { const { bind } = closed({ board, foot, goofy: false, lost: 0, fix: { what: 'bindings', t: i / 100, time: 1 } }, quick);
      if (last) bind.forEach((v, j) => assert.ok(foot ? v >= last[j] : v <= last[j])); if (Math.abs(bind[0] - bind[1]) > .9) uneven++; last = bind; }
    assert.deepEqual(last, foot ? [1, 1] : [0, 0]); assert.ok(uneven > 5, `${board} ${quick} ${foot} ${uneven}`); }
  assert.deepEqual(closed({ foot: true, lost: 0 }).bind, [0, 0]); assert.deepEqual(closed({ lost: 2 }).bind, [1, 0]); assert.deepEqual(closed({ lost: 0 }), { bind: [1, 1], boot: [1, 1] });
});
test('Every boot and binding has parts that really move, and none of it is broken geometry', () => {
  const nums = g => [...g.attributes.position.array], look = { boots: '#d9d6cc', binds: '#c8432b' };
  for (const board of [false, true]) { const k = board ? 'board' : 'ski';
    const check = (g, name) => { const shut = nums(g); assert.ok(shut.every(Number.isFinite), name); if (!g.userData.open) return 0; g.userData.open(1); const open = nums(g); assert.ok(open.every(Number.isFinite), name + ' open'); g.userData.open(0); nums(g).forEach((v, i) => assert.ok(Math.abs(v - shut[i]) < 1e-5, name + ' shuts again')); return shut.reduce((m, v, i) => Math.max(m, Math.abs(v - open[i])), 0); };
    for (const q of [1, -1]) { for (const kind of Object.keys(BINDS[k])) assert.ok(check(geo(binding(board, .29, look, false, false, kind, q)), kind) > .02, kind + ' moves');
      for (const kind of Object.keys(BOOTS[k])) { check(geo(boot(board, .29, .075, look, false, kind, q)), kind); check(geo(shaft(board, look, false, kind, q)), kind); } } }
});
const geo = o => o.isBufferGeometry ? o : o.geometry;
