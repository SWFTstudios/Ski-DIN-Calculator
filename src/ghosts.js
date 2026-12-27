// Lines shared as ghosts (public/ghostline.js). No account needed, so a file is small, gets a link nobody can guess, and is deleted after 90 days.
import { card, stranger } from './room.js';
const LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789', LIFE = 90 * 864e5, BIG = 400e3, MOST = 5e9; // MOST caps what all of them together may take
export const GHOST = /^[a-hjkmnp-z2-9]{20}$/;
const RUN = /^(own1[a-z0-9]{1,241}|own2[a-z0-9]{20,900}|[a-z0-9]{1,20}(~[0-9.]{1,10}~[a-z0-9]{1,20}~[0-9.]{1,10}){0,20})$/i; // own1: a park someone built, see public/parks.js. own2: a world, see public/realm.js
const HEAD = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
const json = (b, status = 200) => Response.json(b, { status, headers: HEAD }), no = (error, status) => json({ error }, status);
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const newId = () => { let s = ''; while (s.length < 20) for (const b of crypto.getRandomValues(new Uint8Array(32))) if (b < 248 && s.length < 20) s += LETTERS[b % 31]; return s; };
const num = (v, most) => Number.isFinite(v) ? Math.max(0, Math.min(most, v)) : 0;

/* The text part again, field by field, so nothing else someone's phone sends gets passed on. Null if it isn't a line. */
// `as` puts a made-up name and a stranger's look on it, for lines anyone may open.
export function clean(buf, as) {
  const b = new Uint8Array(buf); if (b.length < 100 || String.fromCharCode(...b.subarray(0, 4)) !== 'STG1') return null;
  const n = new DataView(buf).getUint32(4); if (n > 16384 || 8 + n >= b.length) return null;
  let h; try { h = JSON.parse(new TextDecoder().decode(b.subarray(8, 8 + n))); } catch { return null; }
  const words = (l, most) => Array.isArray(l) && l.length > 0 && l.length <= most && l.every(k => typeof k === 'string' && /^[\w-]{1,24}$/.test(k));
  if (!h || h.v !== 1 || h.hz !== 15 || !Number.isInteger(h.n) || h.n < 15 || h.n > 4502 || !RUN.test(h.run) || !words(h.cols, 200) || !words(h.grabs, 100)) return null;
  const rails = {}; for (const [k, r] of Object.entries(h.rails && typeof h.rails === 'object' ? h.rails : {}).slice(0, 200)) if (/^\d{1,4}$/.test(k) && Array.isArray(r) && r.length === 2 && r.every(Number.isFinite)) rails[k] = r;
  const { run, ...who } = as ? stranger(card(h), as) : card(h), text = new TextEncoder().encode(JSON.stringify({ v: 1, hz: 15, n: h.n, cols: h.cols, grabs: h.grabs, rails, points: Math.round(num(h.points, 1e7)), top: num(h.top, 100), ...who, run: h.run }));
  const out = new Uint8Array(8 + text.length + b.length - 8 - n); out.set(b.subarray(0, 4)); new DataView(out.buffer).setUint32(4, text.length); out.set(text, 8); out.set(b.subarray(8 + n), 8 + text.length);
  return out;
}
async function tidy(env, now) { // a few old ones each time a new one comes in
  for (const g of (await env.DB.prepare('SELECT id FROM ghosts WHERE at < ? LIMIT 20').bind(now - LIFE).all()).results) await remove(env, g.id);
}
const remove = async (env, id) => { await env.CLIPS.delete('ghosts/' + id); await env.DB.prepare('DELETE FROM ghosts WHERE id = ?').bind(id).run(); };

export async function ghosts(req, env, now = Date.now()) {
  const url = new URL(req.url), id = url.pathname.split('/')[3] || '', ip = req.headers.get('cf-connecting-ip'), db = env.DB;
  if (req.method === 'GET') {
    if (!GHOST.test(id)) return no('missing', 404); if (!(await env.CLIP_LIMIT.limit({ key: `ghost:${ip}` })).success) return no('slow', 429);
    const g = await db.prepare('SELECT at FROM ghosts WHERE id = ? AND at > ?').bind(id, now - LIFE).first(), o = g && await env.CLIPS.get('ghosts/' + id);
    return o ? new Response(o.body, { headers: { ...HEAD, 'content-type': 'application/octet-stream', 'content-security-policy': "default-src 'none'; sandbox", 'cross-origin-resource-policy': 'same-origin' } }) : no('missing', 404);
  }
  if (req.headers.get('origin') !== url.origin) return no('origin', 403);
  if (!(await env.LIMIT.limit({ key: `ghost:${ip}` })).success) return no('slow', 429);
  if (req.method === 'DELETE') {
    const g = GHOST.test(id) && await db.prepare('SELECT key_hash FROM ghosts WHERE id = ?').bind(id).first(); if (!g) return json({ ok: true }); // already gone
    if (g.key_hash !== await sha(req.headers.get('x-ghost-key') || '')) return no('key', 403);
    await remove(env, id); return json({ ok: true });
  }
  if (req.method !== 'POST' || id) return no('missing', 404);
  if (!(+req.headers.get('content-length') <= BIG)) return no('big', 413);
  const sent = await req.arrayBuffer(); if (sent.byteLength > BIG) return no('big', 413);
  const file = clean(sent); if (!file) return no('line', 415);
  await tidy(env, now);
  const g = newId(), key = hex(crypto.getRandomValues(new Uint8Array(16)));
  // the space check and the insert are one statement, so two phones can't slip past together
  const r = await db.prepare(`INSERT INTO ghosts (id, key_hash, size, at) SELECT ?1, ?2, ?3, ?4 WHERE (SELECT COALESCE(SUM(size), 0) FROM ghosts) + ?3 <= ${MOST}`).bind(g, await sha(key), file.byteLength, now).run();
  if (!r.meta.changes) return no('full', 507);
  try { await env.CLIPS.put('ghosts/' + g, file); } catch (e) { await db.prepare('DELETE FROM ghosts WHERE id = ?').bind(g).run(); throw e; }
  return json({ id: g, key });
}
