import { SEEN } from './safety.js';
import { PALS } from './pals.js';
// Backed-up clips. Files sit in a private R2 bucket and are only ever read through serve(), which checks who's asking.
export const PART = 5 * 1024 * 1024, MAX_CLIP = 250e6, MAX_PERSON = 1e9;
const MAX_APP = 100e9, STALE = 2 * 864e5; // MAX_APP caps the storage bill: 100 GB is under $2 a month (R2, 2027 price)
const PROJECT = 'application/x-steez', UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/; // a recorded run and its edit, see public/project.js
const HEAD = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
const json = (b, status = 200) => Response.json(b, { status, headers: HEAD }), fail = (error, status = 400) => json({ error }, status);
const key = c => `${c.user_id}/${c.id}`, thumbKey = c => key(c) + '.jpg';
const TYPES = { 'video/mp4': b => String.fromCharCode(...b.slice(4, 8)) === 'ftyp', 'image/jpeg': b => b[0] === 255 && b[1] === 216 && b[2] === 255, [PROJECT]: b => String.fromCharCode(...b.slice(0, 4)) === 'STZ1' };
const abort = (env, c) => c.upload ? env.CLIPS.resumeMultipartUpload(key(c), c.upload).abort().catch(() => {}) : null;
export const isRaw = (method, path) => method === 'POST' && path === 'gallery/time' || method === 'PUT' && /^clips\/[0-9a-f-]{36}\/(\d{1,3}|thumb)$/.test(path);
export const publicClips = async (env, userId) => (await env.DB.prepare('SELECT id, trick, kind, type, thumb FROM clips WHERE user_id = ? AND shown = 1 AND ready = 1 AND removed = 0 ORDER BY at DESC LIMIT 60').bind(userId).all()).results;

async function remove(env, c) { await abort(env, c); await env.CLIPS.delete([key(c), thumbKey(c)]); await env.DB.prepare('DELETE FROM clips WHERE id = ?').bind(c.id).run(); }
export async function removeAll(env, userId) { // files first, so a failure never leaves files without an owner
  const { results } = await env.DB.prepare('SELECT * FROM clips WHERE user_id = ? AND ready = 0').bind(userId).all(); for (const c of results) await abort(env, c);
  for (;;) { const l = await env.CLIPS.list({ prefix: userId + '/' }); if (l.objects.length) await env.CLIPS.delete(l.objects.map(o => o.key)); if (!l.truncated) break; }
}

async function begin(env, user, b, now) {
  if (!(await env.CLIP_LIMIT.limit({ key: user.id })).success) return fail('slow', 429);
  if (!UUID.test(b.id) || (b.type === PROJECT && !UUID.test(b.ref)) || !/^[a-z0-9-]{1,24}$/i.test(b.trick) || !['landed', 'progress'].includes(b.kind) || !TYPES[b.type] || !Number.isInteger(b.size) || b.size < 100 || !Number.isFinite(b.at)) return fail('json');
  if (b.size > MAX_CLIP) return fail('big', 413);
  const db = env.DB, old = await db.prepare('SELECT * FROM clips WHERE id = ?').bind(b.id).first();
  if (old && old.user_id !== user.id) return fail('taken', 409);
  if (old?.ready) return json({ ready: true });
  if (old && old.size === b.size && old.type === b.type && now - old.started < STALE) return json({ part: PART, done: (await db.prepare('SELECT n FROM clip_parts WHERE clip_id = ?').bind(b.id).all()).results.map(r => r.n) });
  if (old) await remove(env, old);
  for (const c of (await db.prepare('SELECT * FROM clips WHERE ready = 0 AND started < ? LIMIT 5').bind(now - STALE).all()).results) await remove(env, c); // uploads nobody finished
  const up = await env.CLIPS.createMultipartUpload(`${user.id}/${b.id}`, { httpMetadata: { contentType: b.type } });
  // the space checks and the insert are one statement, so two phones can't slip past together
  const r = await db.prepare(`INSERT INTO clips (id, user_id, trick, kind, type, size, at, upload, started, name, ref) SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11
    WHERE (SELECT COALESCE(SUM(size), 0) FROM clips WHERE user_id = ?2) + ?6 <= ${MAX_PERSON} AND (SELECT COALESCE(SUM(size), 0) FROM clips) + ?6 <= ${MAX_APP}`)
    .bind(b.id, user.id, b.trick, b.kind, b.type, b.size, Math.round(b.at), up.uploadId, now, typeof b.name === 'string' ? b.name.trim().slice(0, 60) : '', b.type === PROJECT ? b.ref : null).run();
  if (!r.meta.changes) { await up.abort().catch(() => {}); return fail('full', 413); }
  return json({ part: PART, done: [] });
}

async function finish(env, c, b, now) {
  if (c.ready) return json({ ok: true });
  const parts = (await env.DB.prepare('SELECT n AS partNumber, etag FROM clip_parts WHERE clip_id = ? ORDER BY n').bind(c.id).all()).results;
  if (parts.length !== Math.ceil(c.size / PART)) return fail('parts', 409);
  try { await env.CLIPS.resumeMultipartUpload(key(c), c.upload).complete(parts); } catch (e) { if (!await env.CLIPS.head(key(c))) throw e; } // another tab may have finished it
  const r = await env.DB.prepare('UPDATE clips SET ready = 1, upload = NULL, shown = ?, pals = ? WHERE id = ?').bind(b.shown === true && c.type !== PROJECT ? 1 : 0, b.pals === true && c.type !== PROJECT ? now : 0, c.id).run();
  if (!r.meta.changes) { await env.CLIPS.delete([key(c), thumbKey(c)]); return fail('missing', 404); } // deleted while uploading
  await env.DB.prepare('DELETE FROM clip_parts WHERE clip_id = ?').bind(c.id).run();
  // the new save is safe, so older saves of the same run can go
  if (c.type === PROJECT) for (const o of (await env.DB.prepare('SELECT * FROM clips WHERE user_id = ? AND ref = ? AND id != ? AND started <= ?').bind(c.user_id, c.ref, c.id, c.started).all()).results) await remove(env, o);
  return json({ ok: true });
}

export async function clips(req, env, path, user, body, now) {
  const m = req.method, db = env.DB, [, id, sub] = path.split('/');
  if (path === 'projects') return m === 'GET' ? json({ projects: (await db.prepare('SELECT id, name, ref, size, at, thumb FROM clips WHERE user_id = ? AND ready = 1 AND type = ? ORDER BY at DESC').bind(user.id, PROJECT).all()).results }) : fail('missing', 404);
  if (!id) {
    if (m === 'POST') return begin(env, user, body, now); if (m !== 'GET') return fail('missing', 404);
    const { results } = await db.prepare('SELECT id, trick, kind, type, size, at, shown, pals, thumb, removed FROM clips WHERE user_id = ? AND ready = 1 AND type != ? ORDER BY at DESC').bind(user.id, PROJECT).all();
    const { used } = await db.prepare('SELECT COALESCE(SUM(size), 0) AS used FROM clips WHERE user_id = ?').bind(user.id).first(); return json({ clips: results, used, max: MAX_PERSON });
  }
  const c = await db.prepare('SELECT * FROM clips WHERE id = ? AND user_id = ?').bind(id, user.id).first(); if (!c) return fail('missing', 404);
  if (m === 'DELETE' && !sub) { await remove(env, c); return json({ ok: true }); }
  if (m === 'PUT' && !sub && 'pals' in body) { // showing it again later puts it back on top; hiding it takes its cheers along
    const on = body.pals === true && c.type !== PROJECT; await db.prepare('UPDATE clips SET pals = CASE WHEN ?1 = 0 THEN 0 WHEN pals > 0 THEN pals ELSE ?1 END WHERE id = ?2').bind(on ? now : 0, id).run();
    if (!on) await db.prepare('DELETE FROM cheers WHERE clip_id = ?').bind(id).run(); return json({ ok: true }); }
  if (m === 'PUT' && !sub) { await db.prepare('UPDATE clips SET shown = ? WHERE id = ?').bind(body.shown === true && c.type !== PROJECT ? 1 : 0, id).run(); return json({ ok: true }); }
  if (m === 'POST' && sub === 'done') return finish(env, c, body, now);
  if (m === 'PUT' && sub) {
    const n = +sub, want = sub === 'thumb' ? 0 : n >= 1 && n <= Math.ceil(c.size / PART) ? Math.min(PART, c.size - (n - 1) * PART) : -1, len = +req.headers.get('content-length');
    if (want < 0 || !len || (want ? len !== want : len > 150000)) return fail('size'); if (want && c.ready) return json({ ok: true });
    const data = await req.arrayBuffer(); if (data.byteLength !== len) return fail('size');
    if ((!want || n === 1) && !TYPES[want ? c.type : 'image/jpeg'](new Uint8Array(data, 0, 12))) return fail('type', 415);
    if (!want) { await env.CLIPS.put(thumbKey(c), data, { httpMetadata: { contentType: 'image/jpeg' } }); await db.prepare('UPDATE clips SET thumb = 1 WHERE id = ?').bind(id).run(); return json({ ok: true }); }
    const p = await env.CLIPS.resumeMultipartUpload(key(c), c.upload).uploadPart(n, data);
    await db.prepare('INSERT INTO clip_parts VALUES (?, ?, ?) ON CONFLICT DO UPDATE SET etag = excluded.etag').bind(id, n, p.etag).run(); return json({ ok: true });
  }
  return fail('missing', 404);
}

// People always see their own clips. Anyone else needs the clip shown, the profile public, nothing taken down and no block between them, or to be a friend it was shown to.
// The app owner can also open clips that are shown, reported or taken down, and no others.
export async function serve(req, env, path, user) {
  const m = path.match(/^clip\/([0-9a-f-]{36})(\/thumb)?$/), c = m && await env.DB.prepare(`SELECT c.*, u.public, u.held, ${SEEN('?2', 'c.user_id')} AS clear, ${PALS('?2', 'c.user_id')} AS pal, EXISTS (SELECT 1 FROM reports r WHERE r.clip_id = c.id AND r.open = 1) AS reported FROM clips c JOIN users u ON u.id = c.user_id WHERE c.id = ?1 AND c.ready = 1`).bind(m[1], user?.id || '').first();
  if (!c || !(user?.id === c.user_id || (c.shown && c.public && !c.held && !c.removed && c.clear) || (c.pals && c.pal && !c.held && !c.removed) || (user?.role === 'owner' && ((c.shown && c.public) || c.reported || c.removed)))) return fail('missing', 404);
  const h = { ...HEAD, 'cache-control': 'private, max-age=300', 'content-security-policy': "default-src 'none'; sandbox", 'cross-origin-resource-policy': 'same-origin' };
  if (m[2]) { const o = await env.CLIPS.get(thumbKey(c)); return o ? new Response(o.body, { headers: { ...h, 'content-type': 'image/jpeg' } }) : fail('missing', 404); }
  Object.assign(h, { 'content-type': c.type, 'accept-ranges': 'bytes' });
  const r = req.headers.get('range')?.match(/^bytes=(\d*)-(\d*)$/); let from = 0, to = c.size - 1;
  if (r && (r[1] || r[2])) { if (r[1]) { from = +r[1]; if (r[2]) to = Math.min(to, +r[2]); } else from = Math.max(0, c.size - r[2]); if (from > to) return new Response(null, { status: 416, headers: { ...h, 'content-range': `bytes */${c.size}` } }); }
  const o = await env.CLIPS.get(key(c), { range: { offset: from, length: to - from + 1 } }); if (!o) return fail('missing', 404);
  h['content-length'] = String(to - from + 1); if (r) h['content-range'] = `bytes ${from}-${to}/${c.size}`; return new Response(o.body, { status: r ? 206 : 200, headers: h });
}
