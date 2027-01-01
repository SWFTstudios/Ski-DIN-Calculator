/* Friends, the clips they show each other and the cheers (src/pals.js). */
import test from 'node:test'; import assert from 'node:assert/strict'; import { DatabaseSync } from 'node:sqlite'; import { readFileSync, readdirSync } from 'node:fs'; import { api } from '../src/api.js'; import { MOST } from '../src/pals.js';
function world() {
  const lite = new DatabaseSync(':memory:'), dir = new URL('../migrations/', import.meta.url); for (const f of readdirSync(dir).sort()) lite.exec(readFileSync(new URL(f, dir), 'utf8'));
  // D1 takes ?1 twice from one value, node:sqlite does too as long as the numbers are given by name
  const st = (sql, a = []) => ({ bind: (...b) => st(sql, b), first: async () => lite.prepare(sql).get(...a) ?? null, all: async () => ({ results: lite.prepare(sql).all(...a) }), run: async () => ({ meta: { changes: Number(lite.prepare(sql).run(...a).changes) } }) });
  const mail = [], ok = { limit: async () => ({ success: true }) }, env = { DB: { prepare: s => st(s), batch: async l => { for (const s of l) await s.run(); } }, LIMIT: ok, CLIP_LIMIT: ok, EMAIL: { send: async m => { mail.push(m); } }, MAIL_FROM: 'a@b.co', CLIPS: { get: async () => ({ body: 'film' }), list: async () => ({ objects: [] }), delete: async () => {} } };
  const raw = (method, path, body, cookie = '') => api(new Request('https://x/api/' + path, { method, headers: { origin: 'https://x', cookie }, body: body && JSON.stringify(body) }), env);
  const enter = async name => { const { rid } = await (await raw('POST', 'login', { email: name + '@x.co', born: { year: 2010, month: 1 } })).json(), r = await raw('POST', 'verify', { rid, code: mail.at(-1).subject.slice(0, 6) }), cookie = r.headers.get('set-cookie').split(';')[0], { user } = await r.json();
    const go = async (m, p, b) => { const r = await raw(m, p, b, cookie); return { status: r.status, ...await r.json() }; }; await go('PUT', 'data', { rev: 0, data: { p: { name, sport: 'ski', height: '180' }, g: { lb: 150 } } });
    return { id: user.id, go, sees: async clip => (await raw('GET', 'clip/' + clip, undefined, cookie)).status,
      clip: () => { const id = crypto.randomUUID(); lite.prepare("INSERT INTO clips (id, user_id, trick, kind, type, size, at, ready, started) VALUES (?, ?, 'pop', 'landed', 'video/mp4', 4, 1, 1, 1)").run(id, user.id); return id; } }; };
  const pair = async (a, b) => { const { code } = await a.go('POST', 'friends/link', {}); assert.equal((await b.go('POST', 'friends', { code, ask: true })).state, 'sent'); const { asks } = await a.go('GET', 'friends'); assert.equal((await a.go('PUT', 'friends/' + asks[0].id, {})).status, 200); };
  return { lite, env, raw, enter, pair };
}
test('two people are friends only once both said yes, through a link', async () => {
  const w = world(), ana = await w.enter('Ana'), ben = await w.enter('Ben'), cat = await w.enter('Cat'), { code } = await ana.go('POST', 'friends/link', {});
  assert.match(code, /^[a-hjkmnp-z2-9]{10}$/); assert.equal((await ana.go('POST', 'friends/link', {})).code, code);
  assert.equal((await ana.go('POST', 'friends', { code, ask: true })).error, 'self'); assert.equal((await ben.go('POST', 'friends', { code: 'aaaaaaaaaa' })).status, 404); assert.equal((await w.raw('GET', 'friends')).status, 401);
  const look = await ben.go('POST', 'friends', { code }); assert.deepEqual([look.name, look.state, look.handle], ['Ana', 'new', null]); assert.ok(!/@x\.co|180|150/.test(JSON.stringify(look)), 'no email, height or weight');
  assert.equal((await ana.go('GET', 'friends')).asks.length, 0, 'looking is not asking');
  await ben.go('POST', 'friends', { code, ask: true }); await ben.go('POST', 'friends', { code, ask: true }); const [q] = (await ana.go('GET', 'friends')).asks; assert.equal(q.name, 'Ben');
  assert.notEqual((await ben.go('PUT', 'friends/' + q.id, {})).status, 200, 'nobody answers their own question'); assert.equal((await cat.go('PUT', 'friends/' + q.id, {})).status, 404);
  await ana.go('PUT', 'friends/' + q.id, {}); assert.equal((await ben.go('GET', 'friends')).friends[0].name, 'Ana');
  const fresh = (await ana.go('POST', 'friends/link', { fresh: true })).code; assert.notEqual(fresh, code); assert.equal((await cat.go('POST', 'friends', { code })).status, 404, 'the old link stopped');
  await ben.go('DELETE', 'friends/' + q.id, {}); assert.equal((await ana.go('GET', 'friends')).friends.length, 0);
});
test('asking someone who already asked you is a yes', async () => {
  const w = world(), a = await w.enter('A'), b = await w.enter('B'), ca = (await a.go('POST', 'friends/link', {})).code, cb = (await b.go('POST', 'friends/link', {})).code;
  await a.go('POST', 'friends', { code: cb, ask: true }); assert.equal((await b.go('POST', 'friends', { code: ca, ask: true })).state, 'friends'); assert.equal(w.lite.prepare('SELECT COUNT(*) n FROM friends').get().n, 1);
});
test('a clip is seen by friends it was shown to and by nobody else', async () => {
  const w = world(), ana = await w.enter('Ana'), ben = await w.enter('Ben'), cat = await w.enter('Cat'), id = ana.clip(); await w.pair(ana, ben);
  assert.equal(await ben.sees(id), 404); assert.equal((await ben.go('GET', 'friends/feed')).clips.length, 0);
  await ana.go('PUT', 'clips/' + id, { pals: true }); assert.equal(await ben.sees(id), 200); assert.equal(await cat.sees(id), 404); assert.equal((await w.raw('GET', 'clip/' + id)).status, 404); assert.equal((await cat.go('GET', 'friends/feed')).clips.length, 0);
  const [c] = (await ben.go('GET', 'friends/feed')).clips; assert.deepEqual([c.who.name, c.mine, c.cheer], ['Ana', false, null]); assert.equal((await ana.go('GET', 'clips')).clips[0].shown, 0, 'not on the public profile');
  await ana.go('PUT', 'clips/' + id, { shown: true }); assert.equal(await ben.sees(id), 200, 'one switch leaves the other alone');
  await ana.go('PUT', 'clips/' + id, { pals: false }); assert.equal(await ben.sees(id), 404);
});
test('a cheer is one of three words, from a friend, and only the owner sees whose it is', async () => {
  const w = world(), ana = await w.enter('Ana'), ben = await w.enter('Ben'), cat = await w.enter('Cat'), id = ana.clip(); await w.pair(ana, ben); await ana.go('PUT', 'clips/' + id, { pals: true });
  assert.equal((await ben.go('PUT', 'friends/cheer', { clip: id, kind: 'you suck' })).status, 400); assert.equal((await cat.go('PUT', 'friends/cheer', { clip: id, kind: 'stoked' })).status, 404); assert.equal((await ana.go('PUT', 'friends/cheer', { clip: id, kind: 'stoked' })).status, 404, 'not your own');
  await ben.go('PUT', 'friends/cheer', { clip: id, kind: 'stoked' }); await ben.go('PUT', 'friends/cheer', { clip: id, kind: 'gnarly' });
  const his = (await ben.go('GET', 'friends/feed')).clips[0], hers = (await ana.go('GET', 'friends/feed')).clips[0]; assert.deepEqual(his.cheers, { gnarly: 1 }); assert.equal(his.cheer, 'gnarly'); assert.equal(his.from, undefined); assert.deepEqual(hers.from, [{ name: 'Ben', kind: 'gnarly' }]);
  await ben.go('PUT', 'friends/cheer', { clip: id, kind: null }); assert.deepEqual((await ana.go('GET', 'friends/feed')).clips[0].cheers, {});
});
test('blocking, reports, holds and leaving all cut it off', async () => {
  const w = world(), ana = await w.enter('Ana'), id = ana.clip(), pals = []; for (const n of ['Ben', 'Cat', 'Dan', 'Eve']) { const p = await w.enter(n); await w.pair(ana, p); pals.push(p); } const [ben, cat, dan, eve] = pals; await ana.go('PUT', 'clips/' + id, { pals: true });
  const stranger = await w.enter('Zed'); assert.equal((await stranger.go('POST', 'report', { pal: true, clip: id, reason: 'other' })).status, 404);
  const f = (await ben.go('GET', 'friends')).friends[0].id; await ben.go('POST', `friends/${f}/block`, {}); assert.equal(await ben.sees(id), 404); assert.ok(!(await ana.go('GET', 'friends')).friends.some(p => p.name === 'Ben'));
  assert.equal((await ben.go('POST', 'friends', { code: (await ana.go('POST', 'friends/link', {})).code })).status, 404, 'a block outlasts the link'); assert.deepEqual((await ben.go('GET', 'blocks')).blocks.map(b => [b.name, b.handle]), [['Ana', null]]);
  assert.equal((await cat.go('POST', `friends/${(await cat.go('GET', 'friends')).friends[0].id}/report`, { reason: 'bullying' })).status, 200);
  w.lite.prepare('UPDATE users SET held = 1 WHERE id = ?').run(ana.id); assert.equal(await cat.sees(id), 404); assert.equal((await cat.go('GET', 'friends/feed')).clips.length, 0); w.lite.exec('UPDATE users SET held = 0');
  for (const p of [cat, dan]) assert.equal((await p.go('POST', 'report', { pal: true, clip: id, reason: 'other' })).status, 200); assert.equal(await eve.sees(id), 200);
  await eve.go('POST', 'report', { pal: true, clip: id, reason: 'other' }); assert.equal(await eve.sees(id), 404, 'three friends hide it until the owner looks');
  await ana.go('POST', 'delete', {}); for (const t of ['friends', 'friend_codes', 'cheers', 'clips']) assert.equal(w.lite.prepare(`SELECT COUNT(*) n FROM ${t} WHERE 1`).get().n, 0, t);
});
test('there is a most to friends', async () => {
  const w = world(), ana = await w.enter('Ana'), ben = await w.enter('Ben'), add = w.lite.prepare('INSERT INTO users (id, email, created) VALUES (?1, ?1, 1)'), tie = w.lite.prepare('INSERT INTO friends VALUES (?1, ?2, ?1, 1, 1)');
  for (let i = 0; i < MOST; i++) { add.run('u' + i); tie.run('u' + i, ana.id); } const { code } = await ana.go('POST', 'friends/link', {}); await ben.go('POST', 'friends', { code, ask: true });
  assert.equal((await ana.go('PUT', 'friends/' + (await ana.go('GET', 'friends')).asks[0].id, {})).error, 'full');
});
test('A friend link opens its page for someone who has never played', async () => {
  const hub = (await import('node:fs')).readFileSync(new URL('../public/hub.js', import.meta.url), 'utf8'), open = hub.match(/function openPals\(\).*/)[0];
  assert.ok(!open.includes('S.intro'), 'the welcome comes later, so the link must not wait for it');
});
