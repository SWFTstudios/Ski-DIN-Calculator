const test = require('node:test'), assert = require('node:assert').strict, T = require('../public/tricks.js'), F = require('../public/find.js');
const ski = T.all.filter(t => t.sport === 'ski'), board = T.all.filter(t => t.sport === 'board');
const ids = (pool, f, st) => F.filter(pool, { ...F.EMPTY, ...f }, st).map(t => t.id);
test('every trick has a known obstacle and group, and no chip is empty for either sport', () => {
  for (const t of T.all) { assert.ok(F.PLACES[F.of(t).place], t.id); assert.ok(F.GROUPS[F.of(t).group], t.id); assert.ok(F.about(t), t.id); }
  for (const pool of [ski, board]) for (const k of ['type', 'place']) for (const [v, n] of Object.entries(F.counts(pool, F.EMPTY, k))) assert.ok(n > 0, pool[0].sport + ' ' + v);
});
test('grabs, spins and combos hold what they say', () => {
  const grabs = ids(ski, { type: 'grab' }), spins = ids(ski, { type: 'spin' }), combos = ids(ski, { type: 'combo' });
  assert.ok(grabs.includes('mute') && grabs.includes('360safety')); assert.ok(!grabs.includes('daffy') && !grabs.includes('eagle') && !grabs.includes('seaman'));
  assert.ok(spins.includes('360') && spins.includes('270on') && !spins.includes('mute') && !spins.includes('cork5') && !spins.includes('rail'));
  assert.ok(combos.includes('360safety') && combos.includes('cork7') && !combos.includes('mute') && !combos.includes('360'));
});
test('trick type and obstacle work together', () => {
  assert.ok(ids(ski, { type: 'spin', place: 'rail' }).includes('270out')); assert.ok(ids(ski, { type: 'spin', place: 'rail' }).every(id => T.byId[id].motion.kind === 'rail'));
  assert.equal(F.counts(ski, { ...F.EMPTY, place: 'rail' }, 'type').grab, 0);
});
test('spin size matches the number in the name', () => {
  for (const t of T.all) { const n = t.name.match(/\b(180|270|360|450|540|720|900|1080)\b/); if (n) assert.ok(F.of(t).size.includes(+n[1]), t.id + ' ' + F.of(t).size); }
  assert.ok(ids(ski, { size: '540' }).includes('misty5'));
});
test('search takes words in any order and keeps 180 apart from 1080', () => {
  assert.ok(ids(ski, { q: 'mute 720' }).includes('720')); assert.ok(ids(ski, { q: '720 with mute grab' }).includes('720'));
  assert.ok(!ids(ski, { q: '180' }).some(id => id.includes('1080'))); assert.ok(ids(ski, { q: 'cork7' }).includes('cork7'));
  assert.ok(ids(ski, { q: 'boxes' }).includes('box')); assert.ok(ids(board, { q: 'fs 540' }).includes('b-540')); assert.ok(ids(board, { q: 'cab 540' }).includes('b-switch-fs540'));
  assert.ok(ids(board, { q: '5050' }).includes('b-fs-50')); assert.ok(ids(board, { q: '50-50' }).includes('b-5050')); assert.ok(ids(ski, { q: 'k-fed' }).includes('kfed'));
  for (const t of T.all) assert.ok(ids([t], { q: t.name }).length, t.name);
  assert.equal(ids(ski, { q: 'zzz' }).length, 0);
});
test('progress filter reads the rider’s own status', () => {
  const st = id => ({ mute: 2, 360: 1 })[id] || 0;
  assert.deepEqual(ids(ski, { status: 'landed' }, st), ['mute']); assert.deepEqual(ids(ski, { status: 'learning' }, st), ['360']); assert.equal(ids(ski, { status: 'new' }, st).length, ski.length - 2);
});
test('sorting keeps every trick, once, under one heading each', () => {
  for (const s of Object.keys(F.SORTS)) { const g = F.group(ski, s); assert.equal(g.flatMap(x => x[1]).length, ski.length, s); assert.equal(new Set(g.map(x => x[0])).size, g.length, s); }
  assert.deepEqual(F.group(ski, 'level').map(x => x[0]), T.LEVELS.slice(1)); assert.deepEqual(F.group(ski, 'hard').map(x => x[0]), T.LEVELS.slice(1).reverse());
  assert.equal(F.group(ski, 'spin')[0][0], '180°'); assert.equal(F.group(ski, 'spin').at(-1)[0], 'No spin');
});
