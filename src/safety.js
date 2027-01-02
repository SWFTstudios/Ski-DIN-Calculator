// Reports, blocks and takedowns.
import { out } from './entry.js';
import { palClip, unpal } from './pals.js';
const HEAD = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
const json = (b, status = 200) => Response.json(b, { status, headers: HEAD }), fail = (error, status = 400) => json({ error }, status);
const id = () => crypto.randomUUID(), UUID = /^[0-9a-f-]{36}$/;
export const REASONS = ['sexual', 'minor', 'violence', 'bullying', 'privacy', 'mine', 'spam', 'other'];
export const HIDE_AFTER = 3; // different signed-in people reporting one clip or world hides it until the owner looks

// Can this viewer see this person's public things? Blocks work in both directions.
export const SEEN = (viewer, owner) => `NOT EXISTS (SELECT 1 FROM blocks b WHERE (b.blocker = ${viewer} AND b.blocked = ${owner}) OR (b.blocker = ${owner} AND b.blocked = ${viewer}))`;

export async function report(env, viewer, b, now, origin) {
  const db = env.DB; if (!REASONS.includes(b.reason)) return fail('reason');
  if (b.pal === true) { // a clip in the friends' feed: go by the clip, since the profile may be private
    const c = viewer && UUID.test(b.clip) && await palClip(env, viewer.id, b.clip); if (!c) return fail('missing', 404);
    await fileReport(env, viewer, c.user_id, c.id, b, now); await notify(env, now, origin); return json({ ok: true });
  }
  const u = await db.prepare(`SELECT id FROM users WHERE handle = ?1 AND public = 1 AND held = 0 AND ${SEEN('?2', 'users.id')}`).bind(String(b.handle || '').toLowerCase(), viewer?.id || '').first(); if (!u) return fail('missing', 404);
  if (viewer?.id === u.id) return fail('self');
  let clip = null; if (b.clip) { if (!UUID.test(b.clip)) return fail('missing', 404); clip = await db.prepare('SELECT id FROM clips WHERE id = ? AND user_id = ? AND shown = 1 AND ready = 1 AND removed = 0').bind(b.clip, u.id).first(); if (!clip) return fail('missing', 404); }
  await fileReport(env, viewer, u.id, clip?.id, b, now); await notify(env, now, origin); return json({ ok: true });
}
// one open report per person, and a ceiling so nobody can flood the queue. Enough of them hide a clip until the owner looks
export async function fileReport(env, viewer, uid, clip, b, now) {
  const db = env.DB, note = typeof b.note === 'string' ? b.note.trim().slice(0, 300) : '';
  await db.prepare(`INSERT INTO reports (id, user_id, clip_id, reporter, reason, note, at) SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7 WHERE (SELECT COUNT(*) FROM reports WHERE open = 1 AND user_id = ?2) < 50 ON CONFLICT DO NOTHING`).bind(id(), uid, clip || null, viewer?.id || null, b.reason, note, now).run();
  if (clip) await db.prepare(`UPDATE clips SET removed = 2 WHERE id = ?1 AND removed = 0 AND cleared = 0 AND (SELECT COUNT(DISTINCT reporter) FROM reports WHERE open = 1 AND clip_id = ?1 AND reason != 'appeal') >= ${HIDE_AFTER}`).bind(clip).run();
}

export async function notify(env, now, origin, world) { // at most one email an hour about reports and one every 12 hours about new worlds, with no details in it
  const { results } = await env.DB.prepare("SELECT email FROM users WHERE role = 'owner'").all(); if (!results.length) return;
  const r = await env.DB.prepare('INSERT INTO settings VALUES (?3, ?1) ON CONFLICT(key) DO UPDATE SET value = ?1 WHERE CAST(value AS INTEGER) < ?2').bind(String(now), now - (world ? 12 : 1) * 36e5, world ? 'notified_world' : 'notified').run(); if (!r.meta.changes) return;
  const [subject, line, link] = world ? ['A new world is waiting on SWFT SNOW', 'A player sent a world for the gallery. It shows once you say yes.', 'Look at worlds'] : ['Something was reported on SWFT SNOW', 'There’s a new report to look at.', 'Open reports'];
  for (const o of results) await env.EMAIL.send({ from: { email: env.MAIL_FROM, name: 'SWFT SNOW' }, to: o.email, subject, text: `${line}\n${origin}/review.html`, html: `<p>${line}</p><p><a href="${origin}/review.html">${link}</a></p>` }).catch(e => console.error('report email failed', e?.code || e?.name));
}

// Someone whose clip or profile was taken down asks for another look.
export async function appeal(env, user, b, now, origin) {
  const c = b.clip ? await env.DB.prepare('SELECT id FROM clips WHERE id = ? AND user_id = ? AND removed > 0').bind(String(b.clip), user.id).first() : null; if (b.clip ? !c : !user.held) return fail('missing', 404);
  await env.DB.prepare("INSERT INTO reports (id, user_id, clip_id, reporter, reason, note, at) VALUES (?, ?, ?, ?, 'appeal', ?, ?) ON CONFLICT DO NOTHING").bind(id(), user.id, c?.id || null, user.id, typeof b.note === 'string' ? b.note.trim().slice(0, 300) : '', now).run();
  await notify(env, now, origin); return json({ ok: true });
}

/* ---------- the shared mountain (lobby.js) ----------
   People there only know each other by a made-up name, so these go by account and never tell anyone whose it is. */
export const OUT_AFTER = 3; // how many people's open reports keep someone out until the owner looks
const RODE = 'Shared mountain, riding as ';
export const crossed = async (env, uid) => (await env.DB.prepare('SELECT blocked AS id FROM blocks WHERE blocker = ?1 UNION SELECT blocker FROM blocks WHERE blocked = ?1').bind(uid).all()).results.map(x => x.id);
export const ridersReports = async (env, uid) => (await env.DB.prepare('SELECT COUNT(DISTINCT reporter) AS n FROM reports WHERE open = 1 AND user_id = ? AND note LIKE ?').bind(uid, RODE + '%').first()).n;
export const blockRider = (env, uid, them, now) => env.DB.prepare('INSERT INTO blocks SELECT ?1, ?2, ?3, ?4 WHERE (SELECT COUNT(*) FROM blocks WHERE blocker = ?2) < 1000 ON CONFLICT DO NOTHING').bind('shared-' + id(), uid, them, now).run();
export async function reportRider(env, uid, them, name, reason, now, origin) {
  await env.DB.prepare('INSERT INTO reports (id, user_id, clip_id, reporter, reason, note, at) SELECT ?1, ?2, NULL, ?3, ?4, ?5, ?6 WHERE (SELECT COUNT(*) FROM reports WHERE open = 1 AND user_id = ?2) < 50 ON CONFLICT DO NOTHING').bind(id(), them, uid, reason, RODE + name, now).run();
  if (await ridersReports(env, them) >= OUT_AFTER) await out(env, them);
  await notify(env, now, origin);
}
// Something the owner has to look at that no player reported.
export async function flag(env, uid, reason, note, now, origin) { await env.DB.prepare('INSERT INTO reports (id, user_id, clip_id, reporter, reason, note, at) VALUES (?, ?, NULL, NULL, ?, ?, ?)').bind(id(), uid, reason, note, now).run(); await notify(env, now, origin); }

export async function blocks(env, method, path, user, b, now) {
  const db = env.DB;
  if (method === 'GET') return json({ blocks: (await db.prepare("SELECT b.id, u.handle, json_extract(u.data, '$.p.name') AS name FROM blocks b JOIN users u ON u.id = b.blocked WHERE b.blocker = ? ORDER BY b.at DESC").bind(user.id).all()).results.map(x => x.id.startsWith('shared-') ? { id: x.id, handle: null, name: 'Someone from the shared mountain' } : { id: x.id, handle: x.id.startsWith('pal-') ? null : x.handle, name: String(x.name || '').slice(0, 24) }) });
  if (method === 'POST') { const u = await db.prepare('SELECT id FROM users WHERE handle = ? AND public = 1').bind(String(b.handle || '').toLowerCase()).first(); if (!u) return fail('missing', 404); if (u.id === user.id) return fail('self');
    await db.prepare('INSERT INTO blocks SELECT ?1, ?2, ?3, ?4 WHERE (SELECT COUNT(*) FROM blocks WHERE blocker = ?2) < 1000 ON CONFLICT DO NOTHING').bind(id(), user.id, u.id, now).run(); await unpal(env, user.id, u.id); return json({ ok: true }); }
  if (method === 'DELETE') { await db.prepare('DELETE FROM blocks WHERE id = ? AND blocker = ?').bind(path.split('/')[1] || '', user.id).run(); return json({ ok: true }); }
  return fail('missing', 404);
}

/* ---------- owner only ---------- */
export async function claimOwner(env, user, hash) { // a one-time code, used up by whoever enters it first
  const r = await env.DB.prepare("DELETE FROM settings WHERE key = 'owner_code' AND value = ? RETURNING key").bind(hash).first(); if (!r) return fail('code', 403);
  await env.DB.prepare("UPDATE users SET role = 'owner' WHERE id = ?").bind(user.id).run(); return json({ ok: true });
}

export async function queue(env) {
  const db = env.DB, name = "u.handle, json_extract(u.data, '$.p.name') AS name, u.held";
  const [r, c, h, l] = await db.batch([
    db.prepare(`SELECT r.id, r.user_id, r.clip_id, r.reason, r.note, r.at, r.reporter IS NOT NULL AS signed, ${name}, c.trick, c.type, c.thumb, c.removed, c.id AS clip FROM reports r JOIN users u ON u.id = r.user_id LEFT JOIN clips c ON c.id = r.clip_id WHERE r.open = 1 ORDER BY r.at LIMIT 500`),
    db.prepare(`SELECT c.id AS clip, c.user_id, c.trick, c.type, c.thumb, c.removed, ${name} FROM clips c JOIN users u ON u.id = c.user_id WHERE c.removed = 1 ORDER BY c.at DESC LIMIT 200`),
    db.prepare(`SELECT u.id AS user_id, ${name} FROM users u WHERE u.held = 1 LIMIT 200`),
    db.prepare(`SELECT l.at, l.action, l.clip_id, u.handle FROM mod_log l LEFT JOIN users u ON u.id = l.user_id ORDER BY l.at DESC LIMIT 30`)]);
  const items = {}; for (const x of r.results) { if (x.clip_id && !x.clip) continue; // the clip has since been deleted
    const i = items[x.clip_id || x.user_id] ||= { user: x.user_id, clip: x.clip_id, handle: x.handle, name: x.name, held: x.held, trick: x.trick, type: x.type, thumb: x.thumb, removed: x.removed, reports: [] }; i.reports.push({ reason: x.reason, note: x.note, at: x.at, signed: !!x.signed }); }
  const first = i => i.reports.some(x => x.reason === 'minor' || x.reason === 'sexual') ? 0 : 1;
  return json({ items: Object.values(items).sort((a, b) => first(a) - first(b) || a.reports[0].at - b.reports[0].at), down: c.results, held: h.results, log: l.results });
}

export async function moderate(env, owner, b, now) {
  const db = env.DB, clip = b.clip ? await db.prepare('SELECT id, user_id FROM clips WHERE id = ?').bind(String(b.clip)).first() : null, uid = clip?.user_id || (b.clip ? '' : String(b.user || ''));
  const u = await db.prepare('SELECT id, role FROM users WHERE id = ?').bind(uid).first(); if (!u) return fail('missing', 404);
  const closeClip = () => db.prepare('UPDATE reports SET open = 0 WHERE clip_id = ?').bind(clip.id), closeUser = only => db.prepare(`UPDATE reports SET open = 0 WHERE user_id = ? ${only ? 'AND clip_id IS NULL' : ''}`).bind(u.id), log = db.prepare('INSERT INTO mod_log VALUES (?, ?, ?, ?, ?)').bind(now, owner.id, b.action, u.id, clip?.id || null);
  let work = null;
  if (clip) work = { keep: [db.prepare('UPDATE clips SET removed = 0, cleared = 1 WHERE id = ?').bind(clip.id), closeClip()], take: [db.prepare('UPDATE clips SET removed = 1 WHERE id = ?').bind(clip.id), closeClip()], leave: [db.prepare('UPDATE clips SET removed = 1 WHERE id = ? AND removed = 2').bind(clip.id), closeClip()] }[b.action];
  else { if (b.action === 'hold' && u.role === 'owner') return fail('self'); work = { keep: [db.prepare('UPDATE users SET held = 0 WHERE id = ?').bind(u.id), closeUser(true)], hold: [db.prepare('UPDATE users SET held = 1 WHERE id = ?').bind(u.id), closeUser(false)], leave: [closeUser(true)] }[b.action]; }
  if (!work) return fail('action'); await db.batch([...work, log]); if (b.action === 'hold') await out(env, u.id); return json({ ok: true });
}
