// What players tell us: reviews of the game, and the list of beta testers. Nobody is on the list without saying yes, and leaving is one press.
import { sums } from './tally.js';
const json = (b, status = 200) => Response.json(b, { status, headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } }), fail = (error, status = 400) => json({ error }, status);
const DAY = 864e5, MOST = 500; // reviews a day, so nobody can fill the database

export async function review(env, b, key, now) {
  const note = typeof b.note === 'string' ? b.note.trim().slice(0, 600) : '', lang = /^[a-z]{2}$/.test(b.lang) ? b.lang : '';
  if (!Number.isInteger(b.stars) || b.stars < 1 || b.stars > 5) return fail('stars');
  const r = await env.DB.prepare(`INSERT INTO game_reviews (id, stars, note, lang, at) SELECT ?1, ?2, ?3, ?4, ?5 WHERE (SELECT COUNT(*) FROM game_reviews WHERE at > ?6) < ${MOST} ON CONFLICT(id) DO UPDATE SET stars = ?2, note = ?3, lang = ?4, at = ?5`).bind(key, b.stars, note, lang, now, now - DAY).run();
  return r.meta.changes ? json({ ok: true }) : fail('slow', 429);
}

export const isTester = async (env, uid) => !!await env.DB.prepare('SELECT 1 AS yes FROM testers WHERE user_id = ?').bind(uid).first();
export const join = (env, uid, now) => env.DB.prepare('INSERT INTO testers VALUES (?, ?) ON CONFLICT DO NOTHING').bind(uid, now).run();
export async function beta(env, user, b, now) {
  if (typeof b.on !== 'boolean') return fail('json');
  if (b.on) await join(env, user.id, now); else await env.DB.prepare('DELETE FROM testers WHERE user_id = ?').bind(user.id).run();
  return json({ beta: b.on });
}

// For the owner's page only.
export async function all(env) {
  const db = env.DB, sum = await db.prepare('SELECT COUNT(*) AS n, AVG(stars) AS stars FROM game_reviews').first();
  const { results: reviews } = await db.prepare('SELECT stars, note, lang, at FROM game_reviews ORDER BY at DESC LIMIT 200').all();
  const { results: testers } = await db.prepare('SELECT u.email, t.at FROM testers t JOIN users u ON u.id = t.user_id ORDER BY t.at DESC').all();
  return json({ count: sum.n, stars: sum.stars, reviews, testers, app: await sums(env) });
}
