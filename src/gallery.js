// The gallery of worlds players built (public/gallery.js). Nothing is shown before the owner says yes, and nobody's name, email or profile is sent out.
import { HIDE_AFTER, REASONS, SEEN, notify } from './safety.js';
const HEAD = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }, DAY = 864e5;
const json = (b, status = 200) => Response.json(b, { status, headers: HEAD }), fail = (error, status = 400) => json({ error }, status);
const WORLD = /^own2[0-9A-Za-z]{20,900}$/, UUID = /^[0-9a-f-]{36}$/, note = v => typeof v === 'string' ? v.trim().slice(0, 300) : '';
const WAITING = 0, SHOWN = 1, DOWN = 2, HIDDEN = 3, BACK = 4;
export const PAGE = 24, MOST = 40, A_DAY = 5; // worlds on a page, from one person in all, and from one person in a day

/* What a builder is called in the gallery: two words worked out from their account, so nobody types a name here and nothing leads back to a person. */
const FIRST = ['Frosty', 'Cosmic', 'Turbo', 'Mellow', 'Lucky', 'Electric', 'Sneaky', 'Golden', 'Midnight', 'Rocket', 'Fuzzy', 'Stormy', 'Neon', 'Mighty', 'Breezy', 'Dizzy', 'Velvet', 'Thunder', 'Sunny', 'Wobbly', 'Copper', 'Silent', 'Jolly', 'Icy', 'Speedy', 'Sleepy', 'Brave', 'Crispy', 'Lunar', 'Wild', 'Swift', 'Cloudy'];
const SECOND = ['Marmot', 'Yeti', 'Falcon', 'Moose', 'Penguin', 'Otter', 'Lynx', 'Badger', 'Comet', 'Snowcat', 'Pinecone', 'Walrus', 'Raven', 'Fox', 'Glacier', 'Husky', 'Icicle', 'Puffin', 'Bison', 'Owl', 'Mammoth', 'Avocado', 'Waffle', 'Hare', 'Ptarmigan', 'Gecko', 'Narwhal', 'Pancake', 'Goat', 'Magpie', 'Beaver', 'Seal'];
export async function maker(userId) { const b = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('maker:' + userId))); return `${FIRST[b[0] % 32]} ${SECOND[b[1] % 32]} ${10 + b[2] % 90}`; }

/* The first sieve for the one thing a player types. It can't know every bad word, which is why the owner still looks at each world. */
const INSIDE = /fuck|shit|cunt|nigg|fagg|bitch|whore|penis|vagina|dildo|p[o0]rn|hitler|nazi|kkk|rapist|pussy|wank|jizz|blowjob|handjob|killyourself|suicid|molest|retard|asshole|bastard|wetback/;
const ALONE = /^(ass|arse|cum|cock|dick|tits?|boobs?|sex|sexy|rape|rapes|raping|fag|fags|dyke|spic|coon|gook|kike|homo|slut|sluts|anal|anus|nude|nudes|cocaine|heroin|meth|xxx|slave|slaves|isis|paki|twat|prick|pedos?|kys|chinks?|tranny|beaners?)$/;
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', 9: 'g', '@': 'a', $: 's', '!': 'i', '|': 'i', '+': 't' };
export function goodName(raw) {
  const name = String(raw ?? '').normalize('NFKC').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim(); if (!name || [...name].length > 24 || !/[\p{L}\p{N}]/u.test(name)) return null;
  if (/https?:|www\.|\w\.(com|net|org|gg|io|co|me|tv|ly|app|xyz)\b|@\w|#\d{4}/i.test(name) || (name.match(/\p{N}/gu) || []).length > 4) return null; // web addresses, usernames and phone numbers
  const plain = name.toLowerCase().normalize('NFD').replace(/\p{M}/gu, ''), read = [...plain].map(c => LEET[c] || c).join('');
  for (const s of [plain, read]) { // word by word, so "Push it" is fine, but letters set apart are read as one word
    const words = s.split(/[^a-z]+/).filter(Boolean), spelled = s.replace(/[^a-z]+/g, ' ').replace(/\b([a-z]) (?=[a-z]\b)/g, '$1').split(' '), tight = s.split(/\s+/).map(w => w.replace(/[^a-z]/g, ''));
    if ([...words, ...spelled, ...tight].some(w => ALONE.test(w) || INSIDE.test(w) || INSIDE.test(w.replace(/(.)\1+/g, '$1')))) return null;
  }
  return name;
}

const open = async (r, mine) => ({ id: r.id, run: r.run, name: r.name, maker: await maker(r.user_id), rides: r.rides, at: r.shown_at || r.at, ...mine ? { state: r.state } : {} });
const SHOW = `w.state = ${SHOWN} AND u.held = 0 AND ${SEEN('?1', 'w.user_id')}`;

export async function gallery(req, env, path, user, b, now, url) {
  const db = env.DB, ip = req.headers.get('cf-connecting-ip'), what = path.slice(8), method = req.method; // after 'gallery/'
  if (method === 'GET' && !what) {
    const page = Math.max(0, Math.min(400, Math.floor(+url.searchParams.get('page')) || 0)), by = url.searchParams.get('by') === 'rides' ? 'w.rides DESC, w.shown_at DESC' : 'w.shown_at DESC';
    const { results } = await db.prepare(`SELECT w.* FROM worlds w JOIN users u ON u.id = w.user_id WHERE ${SHOW} ORDER BY ${by}, w.id LIMIT ?2 OFFSET ?3`).bind(user?.id || '', PAGE + 1, page * PAGE).all();
    return json({ worlds: await Promise.all(results.slice(0, PAGE).map(r => open(r))), more: results.length > PAGE });
  }
  if (method === 'POST' && ['ride', 'report'].includes(what)) { // no account needed
    if (!(await env.LIMIT.limit({ key: `world-${what}:${ip}` })).success) return fail('slow', 429);
    if (!UUID.test(b.id)) return fail('missing', 404);
    if (what === 'ride') { await db.prepare(`UPDATE worlds SET rides = rides + 1 WHERE id = ?1 AND state = ${SHOWN} AND user_id != ?2`).bind(b.id, user?.id || '').run(); return json({ ok: true }); }
    if (!REASONS.includes(b.reason)) return fail('reason');
    const w = await db.prepare(`SELECT w.id, w.user_id FROM worlds w JOIN users u ON u.id = w.user_id WHERE w.id = ?2 AND ${SHOW}`).bind(user?.id || '', b.id).first(); if (!w) return fail('missing', 404); if (w.user_id === user?.id) return fail('self');
    await db.prepare('INSERT INTO world_reports (id, world_id, reporter, reason, note, at) SELECT ?1, ?2, ?3, ?4, ?5, ?6 WHERE (SELECT COUNT(*) FROM world_reports WHERE open = 1 AND world_id = ?2) < 50 ON CONFLICT DO NOTHING').bind(crypto.randomUUID(), w.id, user?.id || null, b.reason, note(b.note), now).run();
    await db.prepare(`UPDATE worlds SET state = ${HIDDEN} WHERE id = ?1 AND state = ${SHOWN} AND cleared = 0 AND (SELECT COUNT(DISTINCT reporter) FROM world_reports WHERE open = 1 AND world_id = ?1) >= ${HIDE_AFTER}`).bind(w.id).run();
    await notify(env, now, url.origin); return json({ ok: true });
  }
  if (!user) return fail('signed_out', 401);
  if (method === 'GET' && what === 'mine') { const { results } = await db.prepare(`SELECT * FROM worlds WHERE user_id = ? AND state != ${BACK} ORDER BY at DESC`).bind(user.id).all(); return json({ maker: await maker(user.id), worlds: await Promise.all(results.map(r => open(r, true))) }); }
  if (method === 'POST' && !what) {
    if (!(await env.CLIP_LIMIT.limit({ key: user.id })).success) return fail('slow', 429);
    if (user.held) return fail('held', 403); if (!WORLD.test(b.run)) return fail('json');
    const name = goodName(b.name); if (!name) return fail('name');
    const had = await db.prepare('SELECT user_id FROM worlds WHERE run = ?').bind(b.run).first(); if (had) return fail(had.user_id === user.id ? 'already' : 'taken', 409);
    // the counts and the insert are one statement, so two phones can't slip past together
    const r = await db.prepare(`INSERT INTO worlds (id, user_id, run, name, at) SELECT ?1, ?2, ?3, ?4, ?5 WHERE (SELECT COUNT(*) FROM worlds WHERE user_id = ?2) < ${MOST} AND (SELECT COUNT(*) FROM worlds WHERE user_id = ?2 AND at > ?6) < ${A_DAY} ON CONFLICT DO NOTHING`).bind(crypto.randomUUID(), user.id, b.run, name, now, now - DAY).run();
    if (!r.meta.changes) return fail('full', 409);
    await notify(env, now, url.origin, 'world'); return json({ ok: true, state: WAITING });
  }
  if (method === 'POST' && what === 'appeal') { // someone whose world was refused or taken down asks for another look, once until it's answered
    const w = UUID.test(b.id) && await db.prepare(`SELECT id FROM worlds WHERE id = ? AND user_id = ? AND state IN (${DOWN}, ${HIDDEN})`).bind(b.id, user.id).first(); if (!w) return fail('missing', 404);
    await db.prepare("INSERT INTO world_reports (id, world_id, reporter, reason, note, at) VALUES (?, ?, ?, 'appeal', ?, ?) ON CONFLICT DO NOTHING").bind(crypto.randomUUID(), w.id, user.id, note(b.note), now).run(); await notify(env, now, url.origin); return json({ ok: true });
  }
  if (method === 'DELETE' && UUID.test(what)) { // a refused one stays on record, or it could simply be sent again. One with a report leaves the gallery now and goes for good once the owner has looked
    const r = await db.prepare(`DELETE FROM worlds WHERE id = ? AND user_id = ? AND state IN (${WAITING}, ${SHOWN}) AND NOT EXISTS (SELECT 1 FROM world_reports r WHERE r.world_id = worlds.id AND r.open = 1)`).bind(what, user.id).run();
    if (r.meta.changes) return json({ ok: true });
    const down = await db.prepare(`UPDATE worlds SET state = ${BACK} WHERE id = ? AND user_id = ? AND state IN (${WAITING}, ${SHOWN}, ${HIDDEN})`).bind(what, user.id).run(); return down.meta.changes ? json({ ok: true }) : fail('missing', 404);
  }
  if (what === 'review' && user.role === 'owner') return method === 'GET' ? queue(db) : method === 'POST' ? decide(db, user, b, now) : fail('missing', 404);
  return fail('missing', 404);
}

/* ---------- owner only ---------- */
async function queue(db) {
  const [w, r] = await db.batch([
    db.prepare(`SELECT w.*, u.held FROM worlds w JOIN users u ON u.id = w.user_id WHERE w.state IN (${WAITING}, ${HIDDEN}) OR EXISTS (SELECT 1 FROM world_reports r WHERE r.world_id = w.id AND r.open = 1) ORDER BY w.at LIMIT 200`),
    db.prepare('SELECT world_id, reason, note, at, reporter IS NOT NULL AS signed FROM world_reports WHERE open = 1 ORDER BY at LIMIT 1000')]);
  const down = (await db.prepare(`SELECT w.* FROM worlds w WHERE w.state = ${DOWN} AND NOT EXISTS (SELECT 1 FROM world_reports r WHERE r.world_id = w.id AND r.open = 1) ORDER BY w.at DESC LIMIT 50`).all()).results, up = (await db.prepare(`SELECT w.* FROM worlds w WHERE w.state = ${SHOWN} ORDER BY w.shown_at DESC LIMIT 100`).all()).results;
  const full = async x => ({ ...await open(x, true), user: x.user_id, reports: r.results.filter(q => q.world_id === x.id).map(q => ({ reason: q.reason, note: q.note, at: q.at, signed: !!q.signed })) });
  const all = await Promise.all(w.results.map(full));
  return json({ reported: all.filter(x => x.reports.length || x.state === HIDDEN), waiting: all.filter(x => !x.reports.length && x.state === WAITING), up: await Promise.all(up.map(full)), down: await Promise.all(down.map(full)) });
}
async function decide(db, owner, b, now) {
  const w = UUID.test(b.id) && await db.prepare('SELECT id, user_id, state FROM worlds WHERE id = ?').bind(b.id).first(); if (!w) return fail('missing', 404);
  const work = b.action === 'show' && w.state === BACK ? db.prepare('DELETE FROM worlds WHERE id = ?').bind(w.id) // nothing wrong with it, but its builder took it back
    : b.action === 'show' ? db.prepare(`UPDATE worlds SET state = ${SHOWN}, shown_at = COALESCE(shown_at, ?2), cleared = CASE WHEN state = ${WAITING} THEN 0 ELSE 1 END WHERE id = ?1`).bind(w.id, now)
    : b.action === 'down' ? db.prepare(`UPDATE worlds SET state = ${DOWN} WHERE id = ?`).bind(w.id) : null; if (!work) return fail('action');
  await db.batch([work, db.prepare('UPDATE world_reports SET open = 0 WHERE world_id = ?').bind(w.id), db.prepare('INSERT INTO mod_log VALUES (?, ?, ?, ?, ?)').bind(now, owner.id, 'world-' + b.action, w.user_id, w.id)]);
  return json({ ok: true });
}
