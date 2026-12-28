const test = require('node:test'), assert = require('node:assert').strict, T = require('../public/tricks.js');
const KINDS = 'jump rail drop carve short gates wedge slip leaf stop switch flat butter bumps powder skin pipe'.split(' ');
test('every trick is complete and its needs exist, same sport, no harder', () => {
  assert.equal(new Set(T.all.map(t => t.id)).size, T.all.length);
  for (const t of T.all) {
    assert.ok(T.DISC[t.disc] && t.level >= 1 && t.level <= 5 && t.how.length === 3 && t.fix, t.id);
    assert.ok(KINDS.includes(t.motion.kind), t.id + ' ' + t.motion.kind);
    for (const n of t.needs) { assert.ok(T.byId[n], t.id + ' needs ' + n); assert.equal(T.byId[n].sport, t.sport); assert.ok(T.byId[n].level <= t.level, t.id + ' < ' + n); }
    assert.ok(T.path(t.id).length);
  }
});
test('rail tricks finish pointing downhill or switch', () => { for (const t of T.all.filter(t => t.motion.kind === 'rail')) assert.equal(Math.abs((t.motion.in + t.motion.out + (t.motion.swap || 0) + (t.motion.second || 0)) % 180), 0, t.id); });
test('inverted tricks carry a safety note', () => { for (const t of T.all.filter(t => t.motion.flip || t.motion.cork)) assert.match(t.note, /coach/); });
test('attributes run 0 to 100 and level needs the levels below', () => {
  const none = T.attributes('ski', {}); assert.ok(none.every(a => a[1] === 0));
  const full = Object.fromEntries(T.all.map(t => [t.id, 2])); for (const s of ['ski', 'board']) { assert.ok(T.attributes(s, full).every(a => a[1] === 100), s); assert.equal(T.levelOf(s, 'park', full), 5); }
  assert.equal(T.levelOf('ski', 'park', {}), 0); assert.equal(T.levelOf('ski', 'park', { 720: 2, 900: 2 }), 0);
  assert.equal(T.next('ski', 'park', {})[0].id, 'wedge');
});
test('every named spin is there, in every direction, and none of the new ones hold a level back', () => {
  for (const n of [180, 360, 540, 720, 900, 1080]) { for (const id of [n, n + '-right', 'sw' + n, 'sw' + n + '-right']) assert.equal(Math.abs(T.byId[id].motion.spin), n, String(id)); }
  for (const n of ['270on', '270out', '450on', '450out', 'pretz2']) { const a = T.byId[n].motion, b = T.byId[n + '-right'].motion; assert.equal(a.in, -b.in); assert.equal(a.out, -b.out); }
  for (const id of ['cork5', 'cork7', 'cork9', 'cork10', 'misty5', 'misty7', 'misty9', 'flat3', 'flat5', 'flat7']) assert.ok(T.byId[id] && T.byId[id + '-right'], id);
  for (const n of [180, 360, 540]) for (const w of ['left', 'right']) assert.equal(T.byId['ao' + n + '-' + w].motion.kind, 'pipe');
  assert.equal(T.byId.zero.motion.sw, 1); assert.ok(!T.byId.zero.motion.spin);
  assert.equal(T.all.filter(t => !t.more).length, 141);
  const old = Object.fromEntries(T.all.filter(t => !t.more).map(t => [t.id, 2])); assert.equal(T.levelOf('ski', 'park', old), 5); assert.ok(T.attributes('ski', old).every(a => a[1] === 100));
});
