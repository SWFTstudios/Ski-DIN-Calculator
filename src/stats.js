/* Play counts. How it works and what is never sent: docs/stats.md.
   GET /api/stats says which counters are switched on. POST passes a few counts on to PostHog, so a player's browser never talks to PostHog and PostHog never gets their internet address.
   Only the events and fields named here get through, whatever the page sends. */
const json = (b, status = 200) => Response.json(b, { status, headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
export const EVENTS = { page: ['page'], loaded: ['seconds'], load_failed: [], menu: ['page'], run: ['place', 'sport', 'points'], lesson: ['name', 'sport'], welcome: ['level', 'sport'], click: ['name', 'page'], get_app: ['device', 'way', 'from'], app_added: ['device'] };
const HOSTS = { us: 'https://us.i.posthog.com', eu: 'https://eu.i.posthog.com' }, MOST = 20;
export const counters = env => ({ cloudflare: /^[0-9a-f]{32}$/.test(env.CF_BEACON) ? env.CF_BEACON : '', google: /^G-[A-Z0-9]{4,16}$/.test(env.GA_ID) ? env.GA_ID : '', posthog: /^phc_\w{20,80}$/.test(env.POSTHOG_KEY) });
const fine = v => typeof v === 'number' ? Number.isFinite(v) && v >= 0 && v < 1e7 : typeof v === 'string' && /^[\w-]{1,32}$/.test(v);
export function tidy(b) {
  if (!/^[0-9a-f]{32}$/.test(b?.id) || !Array.isArray(b.events)) return null;
  return b.events.slice(0, MOST).filter(e => e && Object.hasOwn(EVENTS, e.event)).map(e => ({ event: e.event, distinct_id: b.id,
    properties: { ...Object.fromEntries(EVENTS[e.event].filter(k => fine(e[k])).map(k => [k, e[k]])), $process_person_profile: false, $geoip_disable: true } }));
}
export default async function stats(req, env, send = fetch) {
  const on = counters(env);
  if (req.method === 'GET') return json(on);
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: { allow: 'GET, POST' } });
  if (!on.posthog) return new Response(null, { status: 204 });
  if (req.headers.get('origin') !== new URL(req.url).origin) return json({ error: 'origin' }, 403);
  if (+req.headers.get('content-length') > 8000) return json({ error: 'long' }, 413);
  if (env.CLIP_LIMIT && !(await env.CLIP_LIMIT.limit({ key: `stats:${req.headers.get('cf-connecting-ip')}` })).success) return json({ error: 'slow' }, 429);
  let batch = null; try { const t = await req.text(); if (t.length <= 8000) batch = tidy(JSON.parse(t)); } catch {}
  if (!batch) return json({ error: 'json' }, 400);
  if (batch.length) try { const r = await send(`${HOSTS[env.POSTHOG_REGION] || HOSTS.us}/batch/`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ api_key: env.POSTHOG_KEY, batch }), signal: AbortSignal.timeout(4000) }); if (!r.ok) console.warn('PostHog', r.status); } catch (e) { console.warn('PostHog', e?.message); }
  return new Response(null, { status: 204 });
}
