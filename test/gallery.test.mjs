// The gallery of worlds, on a real SQLite database: who can see what, and when.
import test from 'node:test'; import assert from 'node:assert/strict'; import { DatabaseSync } from 'node:sqlite'; import { readFileSync, readdirSync } from 'node:fs'; import { createHash } from 'node:crypto';
import { api } from '../src/api.js'; import { goodName, maker, A_DAY, PAGE } from '../src/gallery.js'; import { dream, encode } from '../public/realm.js';
const dir = new URL('../migrations/', import.meta.url), token = id => createHash('sha256').update('t' + id).digest('hex'), sha = s => createHash('sha256').update(s).digest('hex'), run = n => encode(dream(n));
function app() {
  const lite = new DatabaseSync(':memory:'); for (const f of readdirSync(dir).sort()) lite.exec(readFileSync(new URL(f, dir), 'utf8'));
  const st = (sql, a = []) => { const go = m => { const nums = /\?\d/.test(sql), q = lite.prepare(sql); return q[m](...(nums ? [Object.fromEntries(a.map((v, i) => [String(i + 1), v]))] : a)); };
    return { bind: (...b) => st(sql, b), first: async () => go('get') ?? null, all: async () => ({ results: go('all') }), run: async () => ({ meta: { changes: Number(go('run').changes) } }) }; };
  const mail = [], ok = { limit: async () => ({ success: true }) };
  for (const id of ['boss', 'ana', 'ben', 'cy', 'di', 'eli']) lite.prepare('INSERT INTO users (id, email, created, role) VALUES (?, ?, 0, ?)').run(id, id + '@x.co', id === 'boss' ? 'owner' : null), lite.prepare('INSERT INTO sessions VALUES (?, ?, 9e15)').run(sha(token(id)), id);
  const env = { DB: { prepare: s => st(s), batch: async l => { const out = []; for (const q of l) out.push(await q.all()); return out; } }, LIMIT: ok, CLIP_LIMIT: ok, EMAIL: { send: async m => mail.push(m) }, MAIL_FROM: 'a@b.co', CLIPS: { list: async () => ({ objects: [] }) } };
  const call = async (who, method, path, body, origin = 'https://x') => { const r = await api(new Request('https://x/api/' + path, { method, headers: { origin, ...who ? { cookie: '__Host-laps=' + token(who) } : {} }, body: body && JSON.stringify(body) }), env); return { status: r.status, ...await r.json() }; };
  const shown = async (who, q = '') => (await call(who, 'GET', 'gallery' + q)).worlds;
  const up = async (who, n, name = 'World ' + n) => { assert.equal((await call(who, 'POST', 'gallery', { run: run(n), name })).ok, true); const w = lite.prepare('SELECT id FROM worlds WHERE run = ?').get(run(n)); assert.equal((await call('boss', 'POST', 'gallery/review', { id: w.id, action: 'show' })).ok, true); return w.id; };
  return { lite, mail, call, shown, up };
}
test('nothing shows until the owner says yes, and then anyone can see it without an account', async () => {
  const a = app(); assert.equal((await a.call('', 'POST', 'gallery', { run: run(1), name: 'One' })).error, 'signed_out');
  assert.equal((await a.call('ana', 'POST', 'gallery', { run: run(1), name: 'One' })).state, 0); assert.equal(a.mail.length, 1); assert.ok(!JSON.stringify(a.mail).includes('ana'));
  assert.deepEqual(await a.shown(''), []); assert.deepEqual(await a.shown('ana'), []); assert.equal((await a.call('ana', 'GET', 'gallery/mine')).worlds[0].state, 0);
  const q = await a.call('boss', 'GET', 'gallery/review'); assert.equal(q.waiting.length, 1);
  assert.equal((await a.call('boss', 'POST', 'gallery/review', { id: q.waiting[0].id, action: 'show' })).ok, true);
  const [w] = await a.shown(''); assert.equal(w.run, run(1)); assert.equal(w.name, 'One'); assert.deepEqual(Object.keys(w).sort(), ['at', 'here', 'id', 'maker', 'name', 'rides', 'run'], 'no account, email or handle goes out');
  assert.equal(w.maker, await maker('ana')); assert.ok(!JSON.stringify(w).includes('ana@'));
});
test('only the owner reaches the review, and other sites reach nothing', async () => {
  const a = app(); for (const who of ['', 'ana']) for (const m of ['GET', 'POST']) assert.ok((await a.call(who, m, 'gallery/review', m === 'POST' ? {} : undefined)).status >= 401);
  assert.equal((await a.call('ana', 'POST', 'gallery', { run: run(1), name: 'One' }, 'https://evil.example')).error, 'origin');
});
test('a refused world stays out: it can’t be deleted and sent again, but its builder can ask once more', async () => {
  const a = app(); await a.call('ana', 'POST', 'gallery', { run: run(1), name: 'One' }); const id = (await a.call('ana', 'GET', 'gallery/mine')).worlds[0].id;
  await a.call('boss', 'POST', 'gallery/review', { id, action: 'down' }); assert.equal((await a.call('ana', 'DELETE', 'gallery/' + id)).status, 404); assert.equal((await a.call('ana', 'POST', 'gallery', { run: run(1), name: 'Two' })).error, 'already');
  assert.equal((await a.call('ben', 'POST', 'gallery/appeal', { id })).status, 404); await a.call('ana', 'POST', 'gallery/appeal', { id, note: 'Please' }); await a.call('ana', 'POST', 'gallery/appeal', { id });
  const q = await a.call('boss', 'GET', 'gallery/review'); assert.equal(q.reported.length, 1); assert.equal(q.reported[0].reports.length, 1); assert.equal(q.reported[0].reports[0].note, 'Please');
  await a.call('boss', 'POST', 'gallery/review', { id, action: 'show' }); assert.equal((await a.shown('')).length, 1);
});
test('three different signed-in people hide a world, one person or strangers can’t', async () => {
  const a = app(), id = await a.up('ana', 1), say = who => a.call(who, 'POST', 'gallery/report', { id, reason: 'bullying' });
  for (let i = 0; i < 5; i++) { await say('ben'); await say(''); } assert.equal((await a.shown('')).length, 1); assert.equal((await say('ana')).error, 'self');
  await say('cy'); assert.equal((await a.shown('')).length, 1); await say('di'); assert.equal((await a.shown('')).length, 0); assert.equal((await a.call('ana', 'GET', 'gallery/mine')).worlds[0].state, 3);
  assert.equal((await a.call('ana', 'DELETE', 'gallery/' + id)).ok, true); assert.equal((await a.call('boss', 'GET', 'gallery/review')).reported.length, 1, 'taking it back does not hide it from the owner'); assert.deepEqual((await a.call('ana', 'GET', 'gallery/mine')).worlds, []);
  await a.call('boss', 'POST', 'gallery/review', { id, action: 'show' }); assert.equal((await a.shown('')).length, 0, 'the owner can’t put back what its builder took down');
});
test('once the owner has cleared a world, reports no longer hide it by themselves', async () => {
  const a = app(), id = await a.up('ana', 1); for (const w of ['ben', 'cy', 'di']) await a.call(w, 'POST', 'gallery/report', { id, reason: 'spam' });
  await a.call('boss', 'POST', 'gallery/review', { id, action: 'show' }); for (const w of ['ben', 'cy', 'di', 'eli']) await a.call(w, 'POST', 'gallery/report', { id, reason: 'spam' });
  assert.equal((await a.shown('')).length, 1); assert.equal((await a.call('boss', 'GET', 'gallery/review')).reported[0].reports.length, 4);
});
test('builders take their own back, and a held or deleted account or a block takes worlds away', async () => {
  const a = app(), one = await a.up('ana', 1); await a.up('ana', 2); assert.equal((await a.call('ben', 'DELETE', 'gallery/' + one)).status, 404); assert.equal((await a.call('ana', 'DELETE', 'gallery/' + one)).ok, true); assert.equal((await a.shown('')).length, 1);
  a.lite.exec("INSERT INTO blocks VALUES ('b', 'ben', 'ana', 0)"); assert.equal((await a.shown('ben')).length, 0); assert.equal((await a.shown('cy')).length, 1);
  a.lite.exec("UPDATE users SET held = 1 WHERE id = 'ana'"); assert.equal((await a.shown('')).length, 0); assert.equal((await a.call('ana', 'POST', 'gallery', { run: run(3), name: 'Three' })).error, 'held'); a.lite.exec("UPDATE users SET held = 0 WHERE id = 'ana'");
  assert.equal((await a.call('ana', 'POST', 'delete', {})).ok, true); assert.equal((await a.shown('')).length, 0); assert.equal(a.lite.prepare('SELECT COUNT(*) AS n FROM worlds').get().n, 0);
});
test('a person sends a few a day, the same world goes in once, and nonsense is refused', async () => {
  const a = app(); for (let i = 1; i <= A_DAY; i++) assert.equal((await a.call('ana', 'POST', 'gallery', { run: run(i), name: 'W' + i })).ok, true);
  assert.equal((await a.call('ana', 'POST', 'gallery', { run: run(9), name: 'Nine' })).error, 'full'); assert.equal((await a.call('ben', 'POST', 'gallery', { run: run(1), name: 'Mine now' })).error, 'taken');
  for (const r of [undefined, 'laps', 'own2', 'own1ab', run(8) + '"><b>', 'own2' + 'a'.repeat(2000)]) assert.equal((await a.call('ben', 'POST', 'gallery', { run: r, name: 'Hi' })).error, 'json'); assert.equal((await a.call('ben', 'POST', 'gallery', { run: run(8), name: 'shit' })).error, 'name');
});
test('pages, most ridden first, and a builder’s own rides don’t count', async () => {
  const a = app(), ids = []; for (let i = 0; i < PAGE + 2; i++) { ids.push(await a.up(['ana', 'ben', 'cy', 'di', 'eli', 'boss'][i % 6], i + 1)); }
  const p = await a.call('', 'GET', 'gallery'), n = await a.call('', 'GET', 'gallery?page=1'); assert.equal(p.worlds.length, PAGE); assert.equal(p.more, true); assert.equal(n.worlds.length, 2); assert.equal(n.more, false); assert.equal(new Set([...p.worlds, ...n.worlds].map(w => w.id)).size, PAGE + 2);
  await a.call('ana', 'POST', 'gallery/ride', { id: ids[0] }); await a.call('', 'POST', 'gallery/ride', { id: ids[7] }); const [top] = await a.shown('', '?by=rides'); assert.equal(top.id, ids[7]); assert.equal(top.rides, 1); assert.equal(a.lite.prepare('SELECT SUM(rides) AS n FROM worlds').get().n, 1);
});
test('the name sieve stops the obvious and lets ordinary names through', () => {
  for (const n of ['Push it', 'Moss hit', 'Husky Snow', 'Risky Summit', 'Torpedo Alley', 'Scraping By', 'Class Act', 'Año Nuevo', '雪の山', 'Peak 2026', 'Grass & Glass', 'Cocktail Hour', 'My world 3', '  Big   Air ']) assert.ok(goodName(n), n);
  for (const n of ['', '   ', '!!!', 'x'.repeat(25), 'Shit show', 'sh1t', 'f u c k', 'f.u.c.k', 'FUUUCK', 'big ass', 'call 555 1234', 'steez.com', 'https://x.y', '@ana_99', 'ana#1234', 'p0rn', 'k.y.s', null, undefined]) assert.equal(goodName(n), null, String(n));
  assert.equal(goodName('Big\u202eAir'), 'BigAir');
});
