// Friends, and the feed of clips they show each other. docs/friends.md says why it works the way it does.
// Someone is only ever found through the link they sent, both sides say yes, and nobody can write anything: a cheer is one of three words.
import { publicLook } from './api.js';
import { REASONS, SEEN, notify, fileReport } from './safety.js';
const LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789', CODE = /^[a-hjkmnp-z2-9]{10}$/, UUID = /^[0-9a-f-]{36}$/;
export const CHEERS = ['stoked', 'steezy', 'gnarly'], MOST = 200, WAITING = 50; // friends, and questions still open, per person and direction
const HEAD = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
const json = (b, status = 200) => Response.json(b, { status, headers: HEAD }), fail = (error, status = 400) => json({ error }, status);
const newCode = () => { let s = ''; while (s.length < 10) for (const b of crypto.getRandomValues(new Uint8Array(16))) if (b < 248 && s.length < 10) s += LETTERS[b % 31]; return s; };
// Two people who both said yes, with no block between them.
export const PALS = (a, b) => `(EXISTS (SELECT 1 FROM friends f WHERE f.yes = 1 AND ((f.asker = ${a} AND f.asked = ${b}) OR (f.asker = ${b} AND f.asked = ${a}))) AND ${SEEN(a, b)})`;
export const unpal = (env, a, b) => env.DB.prepare('DELETE FROM friends WHERE (asker = ?1 AND asked = ?2) OR (asker = ?2 AND asked = ?1)').bind(a, b).run();

/* What a friend, or someone deciding about one, sees of a person. The username only when the profile is public anyway. */
function person(u) {
  let p; try { p = JSON.parse(u.data).p; } catch {} p = p && typeof p === 'object' ? p : {};
  return { name: typeof p.name === 'string' ? p.name.slice(0, 24) : '', sport: p.sport === 'board' ? 'board' : 'ski', flag: publicLook(p).flag, handle: u.public && !u.held ? u.handle : null };
}
const WHO = 'u.handle, u.public, u.held, u.data';

async function list(env, user) {
  const { results } = await env.DB.prepare(`SELECT f.id, f.yes, f.asker = ?1 AS mine, ${WHO} FROM friends f JOIN users u ON u.id = CASE WHEN f.asker = ?1 THEN f.asked ELSE f.asker END WHERE (f.asker = ?1 OR f.asked = ?1) AND ${SEEN('?1', 'u.id')} ORDER BY f.at DESC`).bind(user.id).all();
  const pick = f => results.filter(f).map(r => ({ id: r.id, ...person(r) })), code = await env.DB.prepare('SELECT code FROM friend_codes WHERE user_id = ?').bind(user.id).first();
  return json({ code: code?.code || null, friends: pick(r => r.yes), asks: pick(r => !r.yes && !r.mine), sent: pick(r => !r.yes && r.mine) });
}

async function link(env, user, b, now) { // one link per person; a new one stops the old one
  await env.DB.prepare(`INSERT INTO friend_codes VALUES (?1, ?2, ?3) ON CONFLICT(user_id) DO ${b.fresh === true ? 'UPDATE SET code = ?2, at = ?3' : 'NOTHING'}`).bind(user.id, newCode(), now).run();
  return json(await env.DB.prepare('SELECT code FROM friend_codes WHERE user_id = ?').bind(user.id).first());
}

/* {code} tells whose link it is, {code, ask: true} asks them. When they had already asked you, that is the yes. */
async function ask(env, user, b, now) {
  const db = env.DB, code = String(b.code || '').trim().toLowerCase(), u = CODE.test(code) && await db.prepare(`SELECT u.id, ${WHO} FROM friend_codes c JOIN users u ON u.id = c.user_id WHERE c.code = ?1 AND u.held = 0 AND ${SEEN('?2', 'u.id')}`).bind(code, user.id).first();
  if (!u) return fail('missing', 404); if (u.id === user.id) return fail('self');
  const pair = () => db.prepare('SELECT * FROM friends WHERE (asker = ?1 AND asked = ?2) OR (asker = ?2 AND asked = ?1)').bind(user.id, u.id).first(), state = f => !f ? 'new' : f.yes ? 'friends' : f.asker === user.id ? 'sent' : 'asked';
  let f = await pair(); if (b.ask !== true || f?.yes) return json({ ...person(u), state: state(f) });
  if (user.held) return fail('held', 403);
  if (f) { if (f.asked === user.id) { const r = await yes(env, user, f.id, now); if (r.status !== 200) return r; } }
  else { // the limits and the insert are one statement, so two taps can't slip past together
    const r = await db.prepare(`INSERT INTO friends (id, asker, asked, at) SELECT ?1, ?2, ?3, ?4 WHERE (SELECT COUNT(*) FROM friends WHERE yes = 0 AND asker = ?2) < ${WAITING} AND (SELECT COUNT(*) FROM friends WHERE yes = 0 AND asked = ?3) < ${WAITING} ON CONFLICT DO NOTHING`).bind(crypto.randomUUID(), user.id, u.id, now).run();
    if (!r.meta.changes && !await pair()) return fail('full', 409);
  }
  return json({ ...person(u), state: state(await pair()) });
}
async function yes(env, user, id, now) { // only the one who was asked can say yes
  const many = who => `(SELECT COUNT(*) FROM friends x WHERE x.yes = 1 AND (x.asker = ${who} OR x.asked = ${who})) < ${MOST}`;
  const r = await env.DB.prepare(`UPDATE friends SET yes = 1, at = ?3 WHERE id = ?1 AND asked = ?2 AND yes = 0 AND ${many('friends.asker')} AND ${many('friends.asked')}`).bind(id, user.id, now).run();
  return r.meta.changes ? json({ ok: true }) : fail('full', 409);
}

/* Your friends' clips and your own, newest first. You see who cheered for yours; for theirs only how many did, since you may not know those people. */
async function feed(env, user) {
  const db = env.DB, { results } = await db.prepare(`SELECT c.id, c.trick, c.kind, c.type, c.thumb, c.pals AS at, c.user_id = ?1 AS mine, ${WHO},
    (SELECT kind FROM cheers WHERE clip_id = c.id AND user_id = ?1) AS cheer, (SELECT json_group_object(kind, n) FROM (SELECT kind, COUNT(*) AS n FROM cheers WHERE clip_id = c.id GROUP BY kind)) AS cheers
    FROM clips c JOIN users u ON u.id = c.user_id WHERE c.pals > 0 AND c.ready = 1 AND c.removed = 0 AND (c.user_id = ?1 OR (u.held = 0 AND ${PALS('?1', 'c.user_id')})) ORDER BY c.pals DESC LIMIT 40`).bind(user.id).all();
  const from = {}; for (const r of (await db.prepare(`SELECT h.clip_id, h.kind, ${WHO} FROM cheers h JOIN clips c ON c.id = h.clip_id JOIN users u ON u.id = h.user_id WHERE c.user_id = ?1 AND c.pals > 0 AND ${PALS('?1', 'h.user_id')} ORDER BY h.at DESC LIMIT 400`).bind(user.id).all()).results) (from[r.clip_id] ||= []).push({ name: person(r).name, kind: r.kind });
  return json({ clips: results.map(r => ({ id: r.id, trick: r.trick, kind: r.kind, type: r.type, thumb: r.thumb, at: r.at, mine: !!r.mine, who: person(r), cheer: r.cheer, cheers: JSON.parse(r.cheers), ...r.mine ? { from: from[r.id] || [] } : {} })) });
}
async function cheer(env, user, b, now) { // the same cheer again, or none, takes it back
  if (b.kind !== null && !CHEERS.includes(b.kind) || !UUID.test(b.clip)) return fail('json'); if (user.held) return fail('held', 403);
  const c = await env.DB.prepare(`SELECT c.id FROM clips c JOIN users u ON u.id = c.user_id WHERE c.id = ?1 AND c.user_id != ?2 AND c.pals > 0 AND c.ready = 1 AND c.removed = 0 AND u.held = 0 AND ${PALS('?2', 'c.user_id')}`).bind(b.clip, user.id).first(); if (!c) return fail('missing', 404);
  await (b.kind ? env.DB.prepare('INSERT INTO cheers VALUES (?, ?, ?, ?) ON CONFLICT DO UPDATE SET kind = excluded.kind').bind(c.id, user.id, b.kind, now) : env.DB.prepare('DELETE FROM cheers WHERE clip_id = ? AND user_id = ?').bind(c.id, user.id)).run();
  return json({ ok: true });
}

export async function pals(env, method, path, user, b, now, origin) {
  const [, id, sub] = path.split('/'), at = `${method} ${id || ''}`;
  if (at === 'GET ') return list(env, user); if (at === 'GET feed') return feed(env, user);
  if (at === 'POST ' || at === 'POST link') return !(await env.LIMIT.limit({ key: `friend:${user.id}` })).success ? fail('slow', 429) : id ? link(env, user, b, now) : ask(env, user, b, now); // guessing links is hopeless, and this keeps it that way
  if (at === 'PUT cheer') return (await env.CLIP_LIMIT.limit({ key: `cheer:${user.id}` })).success ? cheer(env, user, b, now) : fail('slow', 429);
  const f = UUID.test(id) && await env.DB.prepare('SELECT * FROM friends WHERE id = ?1 AND (asker = ?2 OR asked = ?2)').bind(id, user.id).first(); if (!f) return fail('missing', 404);
  const them = f.asker === user.id ? f.asked : f.asker;
  if (method === 'PUT' && !sub) return user.held ? fail('held', 403) : yes(env, user, id, now);
  if (method === 'DELETE' && !sub) { await unpal(env, user.id, them); return json({ ok: true }); } // no, take it back, or not friends any more
  if (method === 'POST' && sub === 'block') { await env.DB.prepare('INSERT INTO blocks SELECT ?1, ?2, ?3, ?4 WHERE (SELECT COUNT(*) FROM blocks WHERE blocker = ?2) < 1000 ON CONFLICT DO NOTHING').bind('pal-' + crypto.randomUUID(), user.id, them, now).run(); await unpal(env, user.id, them); return json({ ok: true }); }
  if (method === 'POST' && sub === 'report') { if (!REASONS.includes(b.reason)) return fail('reason'); await fileReport(env, user, them, null, b, now); await notify(env, now, origin); return json({ ok: true }); }
  return fail('missing', 404);
}
// A clip in the feed, reported by a friend who can see it. Its owner's profile may well be private.
export const palClip = (env, uid, clip) => env.DB.prepare(`SELECT c.id, c.user_id FROM clips c WHERE c.id = ?1 AND c.user_id != ?2 AND c.pals > 0 AND c.ready = 1 AND c.removed = 0 AND ${PALS('?2', 'c.user_id')}`).bind(clip, uid).first();
