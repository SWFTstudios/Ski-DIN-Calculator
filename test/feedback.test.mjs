import test from 'node:test'; import assert from 'node:assert/strict'; import { DatabaseSync } from 'node:sqlite'; import { readFileSync, readdirSync } from 'node:fs'; import { api } from '../src/api.js';
function world() {
  const lite = new DatabaseSync(':memory:'), dir = new URL('../migrations/', import.meta.url); for (const f of readdirSync(dir).sort()) lite.exec(readFileSync(new URL(f, dir), 'utf8'));
  const st = (sql, a = []) => ({ bind: (...b) => st(sql, b), first: async () => lite.prepare(sql).get(...a) ?? null, all: async () => ({ results: lite.prepare(sql).all(...a) }), run: async () => ({ meta: { changes: Number(lite.prepare(sql).run(...a).changes) } }) });
  const mail = [], env = { DB: { prepare: s => st(s), batch: async l => { for (const s of l) await s.run(); } }, LIMIT: { limit: async () => ({ success: true }) }, EMAIL: { send: async m => { mail.push(m); } }, MAIL_FROM: 'a@b.co', CLIPS: { list: async () => ({ objects: [] }), delete: async () => {} } };
  const go = async (method, path, body, cookie = '') => { const r = await api(new Request('https://x/api/' + path, { method, headers: { origin: 'https://x', cookie }, body: body && JSON.stringify(body) }), env); return { status: r.status, cookie: r.headers.get('set-cookie')?.split(';')[0], ...await r.json() }; };
  const enter = async (email, more) => { const { rid } = await go('POST', 'login', { email, born: { year: 1990, month: 1 }, ...more }), before = lite.prepare('SELECT COUNT(*) n FROM testers').get().n; return { before, ...await go('POST', 'verify', { rid, code: mail.at(-1).subject.slice(0, 6) }) }; };
  return { lite, go, enter };
}
const KEY = 'ab'.repeat(16);
test('a review is stars and words with no name, and sending again replaces it', async () => {
  const w = world(); for (const stars of [0, 6, 2.5, '5', null]) assert.equal((await w.go('POST', 'stars', { key: KEY, stars })).status, 400);
  assert.equal((await w.go('POST', 'stars', { key: 'x', stars: 5 })).status, 400);
  assert.ok((await w.go('POST', 'stars', { key: KEY, stars: 3, note: ' ok ', lang: 'fr' })).ok); assert.ok((await w.go('POST', 'stars', { key: KEY, stars: 5, note: 'x'.repeat(900) })).ok);
  const all = w.lite.prepare('SELECT * FROM game_reviews').all(); assert.equal(all.length, 1); assert.equal(all[0].stars, 5); assert.equal(all[0].note.length, 600); assert.notEqual(all[0].id, KEY);
});
test('only somebody who said yes and opened the email is a beta tester', async () => {
  const w = world(), no = await w.enter('no@x.co'); assert.equal(no.user.beta, false);
  assert.equal((await w.enter('sly@x.co', { beta: 'yes' })).user.beta, false);
  const yes = await w.enter('yes@x.co', { beta: true }); assert.equal(yes.before, 0, 'not before the code'); assert.equal(yes.user.beta, true);
  assert.equal((await w.enter('yes@x.co')).user.beta, true, 'signing in again without the box does not take you off');
  assert.equal((await w.go('PUT', 'beta', { on: true })).status, 401);
  assert.equal((await w.go('PUT', 'beta', { on: true }, no.cookie)).beta, true); assert.equal((await w.go('PUT', 'beta', { on: false }, yes.cookie)).beta, false);
  assert.equal((await w.go('GET', 'me', undefined, yes.cookie)).user.beta, false);
  await w.go('POST', 'delete', {}, no.cookie); assert.equal(w.lite.prepare('SELECT COUNT(*) n FROM testers').get().n, 0, 'gone with the account');
});
test('only the owner reads the reviews and the list', async () => {
  const w = world(), me = await w.enter('me@x.co', { beta: true }); await w.go('POST', 'stars', { key: KEY, stars: 4 });
  assert.equal((await w.go('GET', 'feedback')).status, 401); assert.equal((await w.go('GET', 'feedback', undefined, me.cookie)).status, 404);
  w.lite.exec("UPDATE users SET role = 'owner'"); const r = await w.go('GET', 'feedback', undefined, me.cookie); assert.equal(r.count, 1); assert.equal(r.stars, 4); assert.deepEqual(r.testers.map(t => t.email), ['me@x.co']);
});
