import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { DatabaseSync } from 'node:sqlite';
import tally, { sums } from '../src/tally.js';
const db = new DatabaseSync(':memory:'); db.exec(fs.readFileSync(new URL('../migrations/0014_tally.sql', import.meta.url), 'utf8'));
const env = { CF_BEACON: 'b', DB: { prepare: q => { const s = db.prepare(q); return { bind: (...a) => ({ run: async () => s.run(...a), all: async () => ({ results: s.all(...a).map(r => ({ ...r })) }) }) }; } } }, NOW = Date.UTC(2027, 0, 2);
const post = (body, origin = 'https://g.test') => new Request('https://g.test/api/tally', { method: 'POST', headers: { origin }, body: typeof body === 'string' ? body : JSON.stringify(body) });
test('visits, presses and apps are added up by day and device, and nothing else is kept', async () => {
  for (const [name, device] of [['visit', 'ios'], ['visit', 'ios'], ['press', 'ios'], ['kept', 'mac'], ['beta', 'ios']]) assert.equal((await tally(post({ name, device, who: 'me' }), env, NOW)).status, 204);
  assert.deepEqual(db.prepare('SELECT * FROM tally ORDER BY name').all().map(r => Object.values(r).join()), ['2027-01-02,beta,ios,1', '2027-01-02,kept,mac,1', '2027-01-02,press,ios,1', '2027-01-02,visit,ios,2']);
  assert.equal((await sums(env, NOW)).find(r => r.name === 'visit').n, 2); assert.deepEqual(await sums(env, NOW + 40 * 864e5), []);
});
test('odd names, other sites and broken calls are refused', async () => {
  for (const b of [{ name: 'secret', device: 'ios' }, { name: 'visit', device: 'a@b.c' }, 'x', 'null']) assert.equal((await tally(post(b), env, NOW)).status, 400);
  assert.equal((await tally(post({ name: 'visit', device: 'ios' }, 'https://else.test'), env, NOW)).status, 403); assert.equal((await tally(new Request('https://g.test/api/tally'), env)).status, 405);
  assert.equal((await tally(post({ name: 'visit', device: 'ios' }), { CF_BEACON: 'b', DB: { prepare() { throw Error('no table'); } } }, NOW)).status, 204, 'the page never fails because of a count');
});
