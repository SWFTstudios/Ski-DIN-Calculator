// How somebody rides, sent to friends so a computer rider can ride that way in their game (public/style.js, public/guests.js).
// No account needed. Each card has a link nobody can guess, can be changed or taken back only with its key, and goes 90 days after its last change.
import { card } from './room.js';
const LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789', LIFE = 90 * 864e5, BIG = 8192, MOST = 200000; // MOST caps how many cards there are
export const GUEST = /^[a-hjkmnp-z2-9]{20}$/;
const json = (b, status = 200) => Response.json(b, { status, headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } }), no = (error, status) => json({ error }, status);
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const newId = () => { let s = ''; while (s.length < 20) for (const b of crypto.getRandomValues(new Uint8Array(32))) if (b < 248 && s.length < 20) s += LETTERS[b % 31]; return s; };
/* The same limits as RANGE in public/style.js, which the Worker can't load. test/guests.test.mjs checks that they agree. */
export const RANGE = { pace: [3, 26], top: [4, 34], sweep: [.05, 1.4], wide: [.5, 40], secs: [.4, 12], edge: [0, 1.3], side: [-1.3, 1.3], back: [0, 1], tuck: [0, 1], woods: [0, 1], butters: [0, 30], nose: [0, 1], pops: [0, 30], steel: [0, 1], hits: [0, 40], falls: [0, 30], miss: [0, 1], able: [0, 1] };
const within = (v, a, b) => Math.max(a, Math.min(b, v));
function style(o) {
  if (!o || typeof o !== 'object' || o.v !== 1) return null; const s = { v: 1 };
  for (const [k, [a, b]] of Object.entries(RANGE)) { if (!Number.isFinite(o[k])) return null; s[k] = within(o[k], a, b); }
  s.bag = (Array.isArray(o.bag) ? o.bag : []).filter(t => Array.isArray(t) && t.length === 5 && t.every(Number.isFinite)).slice(0, 16).map(([h, g, f, n, air]) => [within(Math.round(h), -8, 8), within(Math.round(g), -1, 15), within(Math.round(f), -2, 2), within(n, 0, 1e4), within(air, .4, 9)]);
  s.places = (Array.isArray(o.places) ? o.places : []).filter(p => typeof p === 'string' && /^[a-z0-9]{1,20}$/i.test(p)).slice(0, 12);
  return s;
}
// Field by field, so nothing else someone's phone sends gets passed on. Null if it isn't a card.
export function clean(o) {
  if (!o || typeof o !== 'object') return null; const s = style(o.style); if (!s) return null;
  const { run, ...who } = card(o); if (who.look.wear?.body) { delete who.look.wear.body.tall; delete who.look.wear.body.build; } // the rider's own height and build stay home
  return { ...who, style: s };
}
export async function guests(req, env, now = Date.now()) {
  const url = new URL(req.url), id = url.pathname.split('/')[3] || '', ip = req.headers.get('cf-connecting-ip'), db = env.DB;
  if (req.method === 'GET') {
    if (!GUEST.test(id)) return no('missing', 404); if (!(await env.CLIP_LIMIT.limit({ key: `guest:${ip}` })).success) return no('slow', 429);
    const g = await db.prepare('SELECT card FROM guests WHERE id = ? AND at > ?').bind(id, now - LIFE).first(); return g ? json(JSON.parse(g.card)) : no('missing', 404);
  }
  if (req.headers.get('origin') !== url.origin) return no('origin', 403);
  if (!(await env.LIMIT.limit({ key: `guest:${ip}` })).success) return no('slow', 429);
  if (req.method === 'DELETE' || req.method === 'PUT') {
    const g = GUEST.test(id) && await db.prepare('SELECT key_hash, at FROM guests WHERE id = ?').bind(id).first(), del = req.method === 'DELETE';
    if (!g) return del ? json({ ok: true }) : no('missing', 404); // already gone
    if (g.key_hash !== await sha(req.headers.get('x-guest-key') || '')) return no('key', 403);
    if (del) { await db.prepare('DELETE FROM guests WHERE id = ?').bind(id).run(); return json({ ok: true }); }
    if (g.at <= now - LIFE) return no('missing', 404);
  } else if (req.method !== 'POST' || id) return no('missing', 404);
  if (!(+req.headers.get('content-length') <= BIG)) return no('big', 413);
  const text = await req.text(); if (text.length > BIG) return no('big', 413);
  let c; try { c = clean(JSON.parse(text)); } catch {} if (!c) return no('card', 415);
  if (id) { await db.prepare('UPDATE guests SET card = ?, at = ? WHERE id = ?').bind(JSON.stringify(c), now, id).run(); return json({ ok: true }); }
  await db.prepare('DELETE FROM guests WHERE at < ?').bind(now - LIFE).run();
  const n = newId(), key = hex(crypto.getRandomValues(new Uint8Array(16)));
  // the count and the insert are one statement, so two phones can't slip past together
  const r = await db.prepare(`INSERT INTO guests (id, key_hash, card, at) SELECT ?1, ?2, ?3, ?4 WHERE (SELECT COUNT(*) FROM guests) < ${MOST}`).bind(n, await sha(key), JSON.stringify(c), now).run();
  return r.meta.changes ? json({ id: n, key }) : no('full', 507);
}
