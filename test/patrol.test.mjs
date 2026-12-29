/* Ski patrol: what is closed, what it costs, and that nobody is ever stuck. */
import test from 'node:test';
import assert from 'node:assert/strict';
const box = {}; globalThis.localStorage = { getItem: k => box[k] ?? null, setItem: (k, v) => { box[k] = String(v); }, removeItem: k => { box[k] = null; } };
const R = await import('../public/patrol.js'), W = await import('../public/wallet.js'), C = await import('../public/course.js'), K = await import('../public/closed.js');
const hills = C.MOUNTAINS.map(m => [m.id, R.closable(m.id, C)]).filter(h => h[1].length);

test('every big mountain closes a few trails, not many, and the same ones all through a slot', () => {
  assert.ok(hills.length >= 9);
  for (const [h, g] of hills) for (let s = 0; s < 12; s++) {
    const a = R.closures(h, g, s, []), total = g.flatMap(x => x[1]).length;
    assert.ok(a.size >= 1 && a.size < total * .4, `${h} closed ${a.size} of ${total}`); assert.deepEqual([...a], [...R.closures(h, g, s, [])]);
    for (const [r, why] of a) { assert.ok(C.RUNS[r], r); assert.ok(why); }
  }
});
test('it changes with the hours, and never shuts a trail you need', () => {
  const [h, g] = hills[0], sets = new Set();
  for (let s = 0; s < 10; s++) { const a = R.closures(h, g, s, []); sets.add([...a.keys()].join()); for (const r of a.keys()) assert.ok(!R.closures(h, g, s, [r]).has(r)); }
  assert.ok(sets.size > 5); assert.notEqual(R.slotOf(0), R.slotOf(R.SLOT));
});
test('the fine is about a third of what you have, so you only get away with it so often', () => {
  const f = R.fine(150, { stops: 0 }); assert.ok(f >= 40 && f <= 60, `fine ${f}`);
  assert.ok(R.fine(150, { stops: 2 }) > f); assert.ok(R.fine(150, { stops: 0, fled: true }) > f); assert.ok(R.fine(150, { stops: 0, cut: .5 }) < f);
  let cash = 150, n = 0; while (n < 20) { const f = R.fine(cash, { stops: n }); if (n >= R.STRIKES - 1 || f > cash) break; cash -= f; n++; } assert.ok(n >= 2 && n <= R.STRIKES, `${n} times`);
  assert.ok(R.fine(0, { stops: 0 }) > 0);
});
test('talking works on some of them, and strict ones never let you off for words or money', () => {
  for (const m of Object.keys(R.MOODS)) for (const [k] of R.SAYS) { const t = R.talk(m, k, 0); assert.ok(t.say); assert.ok(t.off || t.cut > 0); }
  assert.ok(R.SAYS.some(([k]) => R.talk('cool', k, 0).off)); assert.ok(!R.SAYS.some(([k]) => R.talk('strict', k, 0).off));
  assert.ok(!R.cashLine('strict').off); assert.equal(new Set(R.PATROL.map(p => p.mood)).size, 3);
});
test('the test has six pictures, each with one right answer that is on the card', () => {
  for (let i = 0; i < 40; i++) { const q = R.quiz(); assert.equal(q.length, R.ASK); for (const x of q) { assert.ok(x.say.includes(x.right)); assert.ok(x.why); assert.equal(new Set(x.say).size, x.say.length); } }
  assert.ok(R.NEED < R.ASK);
});
test('what you earn pays the resort first, and you can buy nothing until it is paid', () => {
  const c0 = W.cash(); if (c0) W.spend(c0, 'x'); W.earn(30, 'tips'); assert.equal(W.cash(), 30);
  W.owe(W.cash() + 50, 'resort'); assert.equal(W.cash(), 0); assert.equal(W.owes(), 50);
  W.earn(20, 'tips'); assert.equal(W.cash(), 0); assert.equal(W.owes(), 30); assert.ok(!W.spend(1, 'cola'));
  W.repay(R.SHIFT); assert.equal(W.owes(), 30 - R.SHIFT); W.earn(25, 'tips'); assert.equal(W.owes(), 0); assert.equal(W.cash(), 25 - (30 - R.SHIFT));
});
test('an old or broken save is mended', () => {
  for (const o of [null, {}, { day: 'x', pocket: ['beer', 3], held: {}, stops: -4 }]) { const c = R.patrol(o); assert.deepEqual(c.pocket, []); assert.equal(c.held, null); assert.ok(c.stops >= 0); }
});
test('nothing here has alcohol or smoking in it', () => {
  assert.ok(!/\bbeers?\b|\bwine\b|alcohol|smok|cigar|vodka/i.test(JSON.stringify([R.GOODS, R.SAYS, R.PATROL, R.CODE, R.LOITER, R.RESTING]).replace(/root beer/gi, ''))); assert.equal(R.GOODS.rootbeer[0], 'root beer');
});
test('the maps ask closed.js', () => {
  K.setClosed(new Map([['a', 'Wind']])); assert.equal(K.closedWhy('a'), 'Wind'); const n = K.closedTurn(); K.setClosed(null); assert.ok(!K.closedWhy('a')); assert.notEqual(K.closedTurn(), n);
});
