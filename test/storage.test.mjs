import test from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module'; import { DatabaseSync } from 'node:sqlite'; import { readFileSync, readdirSync } from 'node:fs';
import { oldEnough } from '../src/api.js'; import { clips, publicClips } from '../src/clips.js';
const P = createRequire(import.meta.url)('../public/project.js'), now = Date.UTC(2026, 11, 26);

test('a project comes back exactly as it was saved', () => {
  const take = { id: 'x', at: 5, edit: { title: 'Día 1 ❄', clips: [{ from: 0, to: 2.5 }] }, me: { cols: ['s'], data: Float32Array.of(1.5, -2, 3), time: new Float32Array(new Float32Array([9, 8, 7]).buffer, 4, 2), words: [[0, '{}']] }, bots: [{ data: new Float32Array(0) }], big: Float64Array.of(Math.PI) };
  assert.deepEqual(P.unpack(P.pack(take)), take);
});
test('a damaged project is refused, not half opened', () => {
  const b = P.pack({ id: 'x', d: new Float32Array(100) });
  for (const x of [b.slice(0, b.byteLength - 40), b.slice(0, 5), new ArrayBuffer(50)]) assert.throws(() => P.unpack(x), e => e.known === true);
});
test('accounts are for 13 and older', () => {
  for (const [year, month, ok] of [[2013, 11, true], [2013, 12, false], [2014, 1, false], [1980, 6, true], [2027, 1, false], [1800, 1, false]]) assert.equal(oldEnough({ year, month }, now), ok, `${year}-${month}`);
  for (const b of [undefined, true, {}, { year: '2000', month: 1 }, { year: 2000, month: 13 }]) assert.equal(oldEnough(b, now), false);
});

// The Worker's storage, on a real SQLite database and a pretend bucket.
function world() {
  const lite = new DatabaseSync(':memory:'); const dir = new URL('../migrations/', import.meta.url); for (const f of readdirSync(dir).sort()) lite.exec(readFileSync(new URL(f, dir), 'utf8'));
  const st = (sql, a = []) => { const go = m => { const nums = /\?\d/.test(sql), q = lite.prepare(sql); return q[m](...(nums ? [Object.fromEntries(a.map((v, i) => [String(i + 1), v]))] : a)); };
    return { bind: (...b) => st(sql, b), first: async () => go('get') ?? null, all: async () => ({ results: go('all') }), run: async () => ({ meta: { changes: Number(go('run').changes) } }) }; };
  const files = new Map(), up = new Map();
  const CLIPS = { createMultipartUpload: async key => { const uploadId = 'u' + up.size; up.set(uploadId, { key, parts: {} }); return { uploadId, abort: async () => {} }; },
    resumeMultipartUpload: (key, id) => ({ uploadPart: async (n, d) => { up.get(id).parts[n] = d; return { etag: 'e' + n }; }, complete: async () => files.set(key, up.get(id).parts), abort: async () => {} }), delete: async ks => ks.forEach(k => files.delete(k)), put: async (k, d) => files.set(k, d), head: async k => files.get(k) || null };
  lite.exec("INSERT INTO users (id, email, created) VALUES ('me', 'a@b.co', 0), ('you', 'c@d.co', 0)");
  return { lite, files, env: { DB: { prepare: s => st(s) }, CLIPS, CLIP_LIMIT: { limit: async () => ({ success: true }) } } };
}
const call = async (w, method, path, body, user = 'me', at = now) => { const raw = body instanceof ArrayBuffer; const r = await clips(new Request('https://x/api/' + path, raw ? { method, body, headers: { 'content-length': String(body.byteLength) } } : { method }), w.env, path, { id: user }, raw ? {} : body || {}, at); return { status: r.status, ...await r.json() }; };
const keep = async (w, take, more, user, at) => { const data = P.pack(take), id = crypto.randomUUID(); const s = await call(w, 'POST', 'clips', { id, trick: 'line', kind: 'landed', at: 1, type: P.TYPE, size: data.byteLength, ref: take.id, name: 'My line', ...more }, user, at);
  if (s.error) return s; const p = await call(w, 'PUT', `clips/${id}/1`, data, user); if (p.error) return p; return { id, ...await call(w, 'POST', `clips/${id}/done`, { shown: true }, user) }; };
const take = () => ({ id: crypto.randomUUID(), d: new Float32Array(50) });

test('a project is kept, listed apart from clips, counted, and never shown to others', async () => {
  const w = world(), a = await keep(w, take()); assert.ok(a.ok, JSON.stringify(a));
  const l = await call(w, 'GET', 'clips'); assert.equal(l.clips.length, 0); assert.ok(l.used > 200);
  assert.deepEqual((await call(w, 'GET', 'projects')).projects.map(p => [p.id, p.name]), [[a.id, 'My line']]);
  await call(w, 'PUT', 'clips/' + a.id, { shown: true }); assert.equal((await publicClips(w.env, 'me')).length, 0);
  assert.equal((await call(w, 'GET', 'projects', null, 'you')).projects.length, 0); assert.equal((await call(w, 'DELETE', 'clips/' + a.id, null, 'you')).status, 404);
});
test('saving a run again replaces the old save, and only that one', async () => {
  const w = world(), t = take(), other = await keep(w, take()), theirs = await keep(w, t, {}, 'you'), one = await keep(w, t), two = await keep(w, t, {}, 'me', now + 5);
  assert.deepEqual((await call(w, 'GET', 'projects')).projects.map(p => p.id).sort(), [other.id, two.id].sort()); assert.ok(![...w.files.keys()].some(k => k.includes(one.id))); assert.equal((await call(w, 'GET', 'projects', null, 'you')).projects[0].id, theirs.id);
});
test('a full account and a file that is not a project are refused', async () => {
  const w = world(); assert.equal((await keep(w, take(), { ref: 'no' })).error, 'json');
  w.lite.exec("INSERT INTO clips (id, user_id, trick, kind, type, size, at, started, ready) VALUES ('c', 'me', 'line', 'landed', 'video/mp4', 999999999, 1, 1, 1)"); assert.equal((await keep(w, take())).error, 'full');
  const id = crypto.randomUUID(); await call(w, 'POST', 'clips', { id, trick: 'line', kind: 'landed', at: 1, type: P.TYPE, size: 200, ref: id }, 'you'); assert.equal((await call(w, 'PUT', `clips/${id}/1`, new ArrayBuffer(200), 'you')).error, 'type');
});
