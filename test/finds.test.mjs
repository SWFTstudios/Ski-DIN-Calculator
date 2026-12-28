import test from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
const store = {}; globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
const C = await import('../public/course.js'), F = await import('../public/finds.js'), W = await import('../public/wallet.js'), { makeChimes, climb, note } = await import('../public/chimes.js');
const LODGE = createRequire(import.meta.url)('../public/lodge.js'), WORLDS = ['mallroam', 'toyroam', 'levroam', 'cinroam', 'tiltroam', 'moonroam', 'sugroam'];
const clear = () => { delete store['steez-wallet']; }, courseOf = async id => { await C.loadRun(id); return C.makeCourse(C.wayOf(id)); };
const rider = (c, s, x) => ({ s, x, y: c.height(s, x), v: 10, points: 0, surface: 'snow', chain: [], stats: {}, time: 0 });
const courses = {}; for (const id of WORLDS) courses[id] = await courseOf(id);

test('every trunk holds a real piece that is not for sale, and every pair of mittens is a pair of gloves', () => {
  const all = [...Object.values(F.TRUNKS), ...Object.values(F.RARE), ...F.PAIRS]; assert.equal(new Set(all).size, all.length);
  for (const id of all) { assert.equal(LODGE.items[id]?.price, null, id); assert.ok(LODGE.items[id].how, id); } for (const id of F.PAIRS) assert.equal(LODGE.items[id].slot, 'hands');
  for (const run of Object.keys(F.TRUNKS)) assert.ok(C.wayOf(run), run);
});
test('every mountain has something hidden, on open snow you can ride to, in the same place each time', async () => {
  const gear = new Set(); for (const id of Object.keys(C.RUNS)) { const c = courses[id] || await courseOf(id), list = F.hiddenOf(c, id), root = id.split('~')[0];
    for (const o of list) { assert.ok([o.s, o.x, o.y].every(Number.isFinite), id); assert.ok(Math.abs(c.room(o.s, o.x) - o.x) < .02, id + ' is out of reach'); assert.ok(!c.block?.(o.s, o.x), id + ' is in a tree'); assert.ok(o.s > 40 && o.s < (c.open ? c.length : c.finish), id); if (o.kind === 'gear') gear.add(o.item || o.id); }
    assert.deepEqual(F.hiddenOf(c, id), list); assert.equal(new Set(list.map(o => o.id)).size, list.length); if (c.open && c.decor.wild) assert.equal(list.length, 6, id); else if (c.open) { const two = F.LONE.root === root; assert.equal(list.length, two ? 9 : 8, id); const gold = list.filter(o => o.rare), g = gold[0]; assert.equal(gold.length, two ? 2 : 1, id); if (two) assert.equal(gold[1].id, F.LONE.id); assert.equal(g.item, F.RARE[root]);
      let near = '', least = 1e9; for (const t of c.trails) if (t.title) for (const p of t.p) { const d = Math.hypot(p[0] - g.s, p[1] - g.x); if (d < least) { least = d; near = t.title; } } assert.ok(LODGE.items[g.item].how.endsWith(near), `${id}: the clue should name ${near}`); assert.ok(least < 130, id); }; if (root === 'academy') assert.equal(list.length, 0); }
  assert.deepEqual([...gear].sort(), [...Object.values(F.TRUNKS), ...Object.values(F.RARE), F.LONE.id].sort());
  assert.deepEqual(Object.keys(LODGE.items).filter(id => LODGE.items[id].rare).sort(), Object.values(F.RARE).sort());
});
test('nothing is hidden in parks players built, and only made-up worlds have pom-poms', async () => {
  assert.deepEqual(F.hiddenOf(courses.toyroam, 'own1abc'), []); assert.equal(F.pomsOf(await courseOf('laps')), null); assert.equal(F.pomsOf(await courseOf('copproam')), null);
});
test('poms hang where a rider passes: over the snow, off the ramps, never inside a tree or a wall', () => {
  for (const id of WORLDS) { const c = courses[id], P = F.pomsOf(c); assert.ok(P.list.length > 800, id); assert.equal(P, F.pomsOf(c)); assert.equal(P.strings.reduce((a, b) => a + b), P.list.length);
    for (const o of P.list) { assert.ok([o.s, o.x, o.y].every(Number.isFinite)); assert.ok(o.y > c.height(o.s, o.x) + .3, `${id} ${o.s} ${o.x}`); } }
});
test('a string pays for each pom and more for all of it, once, when you are back on the snow', () => {
  const c = courses.toyroam, hunt = F.makeHunt(); hunt.enter(c, 'toyroam'); const P = hunt.poms, g = P.strings.indexOf(9), line = P.list.filter(o => o.g === g), p = rider(c, line[0].s - 3, line[0].x), seen = [];
  const go = (s, x, y = c.height(s, x)) => { Object.assign(p, { s, x, y }); p.time += 1 / 60; for (const e of hunt.step(p, 1 / 60)) seen.push(e.kind); };
  go(p.s, p.x); for (const o of line) for (let i = 0; i < 4; i++) go(o.s, o.x, o.y - 1); assert.equal(seen.filter(k => k === 'pom').length, 9); assert.equal(seen.filter(k => k === 'string').length, 1); assert.equal(p.points, 0);
  const at = line.at(-1); for (let i = 0; i < 90; i++) go(at.s, at.x); assert.equal(p.points, 9 * F.EACH + F.STRING); assert.match(p.msg, /9 pom-poms/); assert.ok(!seen.includes('points'), 'the pay is not heard twice'); assert.equal(hunt.total, 9);
  for (let i = 0; i < 90; i++) go(at.s, at.x); assert.equal(p.points, 9 * F.EACH + F.STRING);
});
test('in a contest poms pay nothing, and a replay earns and keeps nothing', () => {
  clear(); const c = courses.toyroam, hunt = F.makeHunt(); hunt.enter(c, 'toyroam'); const o = hunt.poms.list[0], p = rider(c, o.s, o.x); p.y = o.y - 1;
  for (let i = 0; i < 99; i++) assert.deepEqual(hunt.step(p, 1 / 60, { pay: false, hide: false }), []); let popped = 0; for (let i = 0; i < 99; i++) popped += hunt.step(p, 1 / 60, { live: false }).length; assert.ok(popped > 0); assert.equal(p.points, 0);
  const h = hunt.hidden[0]; Object.assign(p, { s: h.s, x: h.x, y: h.y }); hunt.step(p, 1 / 60, { live: false }); hunt.step(p, 1 / 60, { live: false }); assert.deepEqual(W.mine(), []);
});
test('riding past something hidden makes it yours, once', () => {
  clear(); const c = courses.moonroam, hunt = F.makeHunt(), heard = [], stop = F.onFind(f => heard.push(f.item)); hunt.enter(c, 'moonroam'); const o = hunt.hidden.find(o => o.kind === 'gear'), p = rider(c, o.s - 20, o.x);
  hunt.step(p, 1 / 60); assert.equal(hunt.closest(p)?.o, o); Object.assign(p, { s: o.s, x: o.x + 1, y: o.y }); assert.deepEqual(hunt.step(p, 1 / 60).map(e => e.kind), ['found']); assert.ok(W.owns('gear:moonsuit')); assert.equal(p.found.item, 'moonsuit'); assert.deepEqual(hunt.step(p, 1 / 60), []); assert.deepEqual(heard, ['moonsuit']); stop();
});
test('two mittens make a pair, in order, and later ones pay a little', () => {
  clear(); for (let i = 1; i <= 12; i++) { const f = F.take({ id: 'found:t' + i, kind: 'mitten', item: '' }); assert.equal(f.item, i % 2 ? '' : F.PAIRS[i / 2 - 1]); } assert.equal(F.pairs(), 6); const cash = W.cash(); F.take({ id: 'found:t13', kind: 'mitten' }); assert.equal(W.cash(), cash + F.THANKS); assert.equal(F.take({ id: 'found:t13', kind: 'mitten' }), null);
});
test('a mission can hide its own thing, only while it is wanted', () => {
  clear(); const c = courses.sugroam; let on = false; F.EXTRA.push({ id: 'found:letter', run: 'sugroam', kind: 'mitten', name: 'A letter', s: 900, x: 0, when: () => on }); const hunt = F.makeHunt(); hunt.enter(c, 'sugroam'); const p = rider(c, 900, 0);
  assert.deepEqual(hunt.step(p, .1).filter(e => e.kind === 'found'), []); on = true; assert.equal(hunt.step(p, .1).find(e => e.kind === 'found').f.title, 'A letter'); F.EXTRA.length = 0;
});
test('every chime is made of real numbers, stays in key and is never too loud or shrill', () => {
  let sum = 0; const ok = (t, o) => { for (const v of Object.values(o)) if (typeof v === 'number') assert.ok(Number.isFinite(v)); assert.ok(t >= 0 && (o.hz || 90) < 9000, o.hz); sum += o.gain; }, H = makeChimes({ tone: ok, puff: ok });
  for (const [name, f] of Object.entries(H)) for (const x of [undefined, { row: 40, n: 9, pan: 1, kind: 'wafer' }, { row: 0, n: 5000, kind: 'glass' }, { n: 0, kind: 'paper' }]) { sum = 0; f(0, 1, x); assert.ok(sum > 0 && sum < 8.5, name + sum); }
  for (let i = 0; i < 60; i++) assert.ok(note(climb(i)) < 1800); assert.ok(climb(3) > climb(2));
});

test('something hidden is heard as you come near and once more beside it, then never again, and not while you stand', () => {
  clear(); const c = courses.moonroam, hunt = F.makeHunt(); hunt.enter(c, 'moonroam'); const o = hunt.hidden[4], alone = hunt.hidden.filter(h => h !== o && Math.hypot(h.s - o.s, h.x - o.x) < 60).length, p = { ...rider(c, o.s - 20, o.x), v: 0 };
  assert.equal(alone, 0); const heard = s => { let n = 0; for (let i = 0; i < s * 10; i++) if (hunt.whisper(p, .1)) n++; return n; };
  assert.equal(heard(30), 0, 'standing'); p.v = 5; assert.equal(heard(60), 1, 'near'); p.s = o.s - 5; assert.equal(heard(60), 1, 'beside'); p.s = o.s - 20; assert.equal(heard(600), 0, 'again');
  p.s = o.s - 200; hunt.whisper(p, 300); p.s = o.s - 20; assert.equal(heard(5), 1, 'back much later');
});
test('points for a trick are heard on a real mountain too, and sound lower than a pom-pom', async () => {
  const c = await courseOf('laps'), hunt = F.makeHunt(); hunt.enter(c, 'laps'); const p = rider(c, 50, 0); hunt.step(p, .1); p.points = 240; assert.deepEqual(hunt.step(p, .1).map(e => [e.kind, e.n]), [['points', 240]]); assert.deepEqual(hunt.step(p, .1), []);
  const top = name => { let hz = 0; makeChimes({ tone: (t, o) => { hz = Math.max(hz, o.hz); }, puff() {} })[name](0, 1, { n: 5000, row: 0 }); return hz; }; assert.ok(top('points') < 700 && top('pom') > 1000);
});
