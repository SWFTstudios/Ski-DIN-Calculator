/* From a visit to the game on your device, counted as plain sums for each day. Everybody is in it, because nothing says who: no number, no cookie, no address is kept.
   visit: the landing page was opened. press: Get the app was pressed. kept: the game was opened from a home screen or dock for the first time on that device. beta: Join the beta testers was pressed. */
export const NAMES = ['visit', 'press', 'kept', 'beta'], DEVICES = ['ios', 'android', 'mac', 'windows', 'other'];
const done = status => new Response(null, { status, headers: { 'cache-control': 'no-store' } });
export default async function tally(req, env, now = Date.now()) {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: { allow: 'POST' } });
  if (req.headers.get('origin') !== new URL(req.url).origin) return done(403);
  if (env.CLIP_LIMIT && !(await env.CLIP_LIMIT.limit({ key: `tally:${req.headers.get('cf-connecting-ip')}` })).success) return done(429);
  let b = null; try { const t = await req.text(); if (t.length < 200) b = JSON.parse(t); } catch {}
  if (!NAMES.includes(b?.name) || !DEVICES.includes(b.device)) return done(400);
  if (!env.CF_BEACON) return done(204); // a branch preview: only the real site counts, like docs/stats.md
  try { await env.DB.prepare('INSERT INTO tally (day, name, device, n) VALUES (?, ?, ?, 1) ON CONFLICT(day, name, device) DO UPDATE SET n = n + 1').bind(new Date(now).toISOString().slice(0, 10), b.name, b.device).run(); } catch (e) { console.warn('tally', e?.message); }
  return done(204);
}
// For the owner's page: the last 30 days, by device.
export async function sums(env, now = Date.now()) {
  try { return (await env.DB.prepare('SELECT name, device, SUM(n) AS n FROM tally WHERE day > ? GROUP BY name, device').bind(new Date(now - 30 * 864e5).toISOString().slice(0, 10)).all()).results; } catch { return []; }
}
