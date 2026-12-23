const test = require('node:test'), assert = require('node:assert').strict, T = require('../public/tricks.js');
const KINDS = 'jump rail drop carve short gates wedge slip leaf stop switch flat butter bumps powder skin'.split(' ');
test('every trick is complete and its needs exist, same sport, no harder', () => {
  assert.equal(new Set(T.all.map(t => t.id)).size, T.all.length);
  for (const t of T.all) {
    assert.ok(T.DISC[t.disc] && t.level >= 1 && t.level <= 5 && t.how.length === 3 && t.fix, t.id);
    assert.ok(KINDS.includes(t.motion.kind), t.id + ' ' + t.motion.kind);
    for (const n of t.needs) { assert.ok(T.byId[n], t.id + ' needs ' + n); assert.equal(T.byId[n].sport, t.sport); assert.ok(T.byId[n].level <= t.level, t.id + ' < ' + n); }
    assert.ok(T.path(t.id).length);
  }
});
test('rail tricks finish pointing downhill or switch', () => { for (const t of T.all.filter(t => t.motion.kind === 'rail')) assert.equal(Math.abs((t.motion.in + t.motion.out) % 180), 0, t.id); });
test('inverted tricks carry a safety note', () => { for (const t of T.all.filter(t => t.motion.flip || t.motion.cork)) assert.match(t.note, /coach/); });
test('attributes run 0 to 100 and level needs the levels below', () => {
  const none = T.attributes('ski', {}); assert.ok(none.every(a => a[1] === 0));
  const full = Object.fromEntries(T.all.map(t => [t.id, 2])); for (const s of ['ski', 'board']) { assert.ok(T.attributes(s, full).every(a => a[1] === 100), s); assert.equal(T.levelOf(s, 'park', full), 5); }
  assert.equal(T.levelOf('ski', 'park', {}), 0); assert.equal(T.levelOf('ski', 'park', { 720: 2, 900: 2 }), 0);
  assert.equal(T.next('ski', 'park', {})[0].id, 'wedge');
});
