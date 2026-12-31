/* Buying the full game or STEEZ! Pro through Stripe's own payment page. The card never touches the game.
   The full game is only for sale once GAME_CENTS has its price; GAME_PRO '1' puts Pro in it, and then Pro isn't sold alone. Until then everybody has the full game.
   Selling is off unless PAY is 'test' or 'live' and STRIPE_KEY and STRIPE_HOOK are set, and a real key only works when PAY is 'live'. */
export const PRO = { cents: 1999, currency: 'usd', name: 'STEEZ! Pro' };
const ABOUT = { pro: 'One payment, no subscription. Films save without the STEEZ! mark.', game: 'One payment, no subscription. Every mountain and mode in the browser, and the Mac and Windows downloads.', all: 'One payment, no subscription. Every mountain and mode in the browser, the Mac and Windows downloads, and films without the STEEZ! mark.' };
const VERSION = '2026-12-16.endive', TAG = 'steez-pro-qzvmtkwa', ASK_LIFE = 7 * 864e5, LATE = 300;
const HEAD = { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: HEAD }), fail = (error, status = 400) => json({ error }, status);
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));

export function selling(env) {
  if ((env.PAY !== 'test' && env.PAY !== 'live') || !env.STRIPE_HOOK) return null;
  return new RegExp(`^(sk|rk)_${env.PAY}_`).test(env.STRIPE_KEY || '') ? env.PAY : null;
}
// The full game's price, or nothing while it isn't for sale.
export function gameSale(env) {
  const cents = /^\d{3,5}$/.test(env.GAME_CENTS || '') ? +env.GAME_CENTS : 0;
  return selling(env) && cents ? { cents, pro: env.GAME_PRO === '1' } : null;
}
// What a player asking for Pro or the game would really buy: { item, cents, name }, or nothing if it isn't for sale.
function sold(env, want) {
  const g = gameSale(env); if (g && (want !== 'pro' || g.pro)) return { item: g.pro ? 'all' : 'game', cents: g.cents, name: 'STEEZ! full game' };
  return want === 'pro' ? { item: 'pro', cents: PRO.cents, name: PRO.name } : null;
}
async function has(env, id, one) {
  const mode = selling(env); if (!mode) return false;
  return !!await env.DB.prepare("SELECT 1 AS yes FROM purchases WHERE user_id = ? AND item IN (?, 'all') AND state = 'paid' AND live = ? LIMIT 1").bind(id, one, mode === 'live' ? 1 : 0).first();
}
export const isPro = (env, id) => has(env, id, 'pro'), hasGame = (env, id) => has(env, id, 'game');

async function stripe(env, method, path, form, once) {
  const r = await fetch('https://api.stripe.com/v1/' + path, { method, headers: { authorization: 'Bearer ' + env.STRIPE_KEY, 'stripe-version': VERSION, ...(form ? { 'content-type': 'application/x-www-form-urlencoded' } : {}), ...(once ? { 'idempotency-key': once } : {}) }, body: form ? new URLSearchParams(form).toString() : undefined });
  const j = await r.json().catch(() => ({})); if (!r.ok) { console.error('stripe', r.status, j.error?.code || j.error?.type || ''); throw new Error('stripe'); } return j;
}

// Writes down a paid session, once, however many times Stripe or the buyer's page tells us about it.
async function settle(env, s, now) {
  const mode = selling(env), user = s?.metadata?.user;
  const item = s?.metadata?.sells; if (!Object.hasOwn(ABOUT, item || '') || !user || s.payment_status !== 'paid' || !!s.livemode !== (mode === 'live')) return false;
  // The price written on the payment page when we made it, so a price change never loses somebody who was already paying.
  if (s.amount_subtotal !== +(s.metadata.cents || PRO.cents) || s.currency !== PRO.currency) { console.error('a payment with the wrong price'); return false; }
  await env.DB.prepare('INSERT INTO purchases (session, user_id, payment, amount, currency, live, at, item) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(session) DO NOTHING')
    .bind(s.id, user, typeof s.payment_intent === 'string' ? s.payment_intent : s.payment_intent?.id || null, s.amount_total, s.currency, s.livemode ? 1 : 0, now, item).run();
  return true;
}

/* ---------- messages from Stripe ---------- */
export async function signed(secret, header, body, now) {
  const parts = String(header || '').split(',').map(x => x.trim().split('=')), t = parts.find(p => p[0] === 't')?.[1];
  if (!/^\d+$/.test(t || '') || Math.abs(now / 1000 - t) > LATE) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const want = hex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${t}.${body}`)));
  return parts.some(([k, v]) => { if (k !== 'v1' || v?.length !== want.length) return false; let off = 0; for (let i = 0; i < want.length; i++) off |= v.charCodeAt(i) ^ want.charCodeAt(i); return off === 0; });
}
export async function hook(req, env, now) {
  const mode = selling(env); if (!mode) return fail('missing', 404);
  const body = await req.text(); if (body.length > 300000 || !await signed(env.STRIPE_HOOK, req.headers.get('stripe-signature'), body, now)) return fail('signature');
  let e; try { e = JSON.parse(body); } catch { return fail('json'); } const o = e.data?.object;
  if (!o || !!e.livemode !== (mode === 'live')) return json({ ok: true });
  const mark = (state, only) => env.DB.prepare(`UPDATE purchases SET state = ? WHERE payment = ? AND state ${only ? '= ?' : '!= ?'}`).bind(state, String(o.payment_intent), only || state).run();
  switch (e.type) {
    case 'checkout.session.completed': case 'checkout.session.async_payment_succeeded': await settle(env, o, now); break;
    case 'charge.refunded': if (o.refunded === true) await mark('refunded'); break; // part of the money back keeps it
    case 'charge.dispute.created': await mark('disputed', 'paid'); break;
    case 'charge.dispute.closed': if (o.status === 'won') await mark('paid', 'disputed'); break;
  }
  return json({ ok: true });
}

/* ---------- the player and the person paying ---------- */
const hidden = email => email.replace(/^(.)[^@]*/, '$1•••');
export async function pay(req, env, path, user, body, now, origin) {
  const mode = selling(env), db = env.DB; if (!mode || req.method !== 'POST') return fail('missing', 404);
  if (path === 'pay/ask') {
    if (!user) return fail('signed_out', 401); const it = sold(env, body.item === 'game' ? 'game' : 'pro'); if (!it) return fail('missing', 404); if (await has(env, user.id, it.item === 'pro' ? 'pro' : 'game')) return fail('have', 409);
    const token = hex(crypto.getRandomValues(new Uint8Array(32)));
    await db.prepare('DELETE FROM asks WHERE expires < ?').bind(now).run();
    await db.prepare('INSERT INTO asks (hash, user_id, expires, item) VALUES (?, ?, ?, ?)').bind(await sha(token), user.id, now + ASK_LIFE, it.item).run();
    return json({ token });
  }
  const hash = await sha(String(body.token || '')), ask = await db.prepare('SELECT a.*, u.email, u.handle FROM asks a JOIN users u ON u.id = a.user_id WHERE a.hash = ? AND a.expires > ?').bind(hash, now).first();
  if (!ask) return fail('expired', 404);
  const it = sold(env, ask.item === 'pro' ? 'pro' : 'game'); if (!it) return fail('expired', 404);
  const have = () => has(env, ask.user_id, it.item === 'pro' ? 'pro' : 'game'), session = async id => id ? stripe(env, 'GET', 'checkout/sessions/' + encodeURIComponent(id)).catch(() => null) : null;
  if (path === 'pay/look') { // also what the page asks after paying, in case Stripe's own message is slow
    let paid = await have(); if (!paid && ask.session) { await settle(env, await session(ask.session), now); paid = await have(); }
    return json({ who: ask.handle ? '@' + ask.handle : hidden(ask.email), item: it.item, cents: it.cents, test: mode === 'test', paid });
  }
  if (path === 'pay/start') {
    if (body.adult !== true) return fail('adult');
    const was = await session(ask.session); if (was) await settle(env, was, now);
    if (await have()) return fail('have', 409);
    if (was?.status === 'open' && was.url) {
      if (was.amount_subtotal === it.cents && was.metadata?.sells === it.item) return json({ url: was.url });
      await stripe(env, 'POST', `checkout/sessions/${encodeURIComponent(was.id)}/expire`, {}); // the price has changed since
    }
    // Only one payment page per player stays open, so two people can't both pay for the same thing.
    for (const o of (await db.prepare('SELECT session FROM asks WHERE user_id = ? AND session IS NOT NULL AND hash != ?').bind(ask.user_id, hash).all()).results) await stripe(env, 'POST', `checkout/sessions/${encodeURIComponent(o.session)}/expire`, {}).catch(() => {});
    const back = `${origin}/pro.html`, s = await stripe(env, 'POST', 'checkout/sessions', {
      mode: 'payment', 'line_items[0][quantity]': '1', 'line_items[0][price_data][currency]': PRO.currency, 'line_items[0][price_data][unit_amount]': String(it.cents),
      'line_items[0][price_data][product_data][name]': it.name, 'line_items[0][price_data][product_data][description]': ABOUT[it.item],
      'metadata[sells]': it.item, 'metadata[cents]': String(it.cents), 'metadata[user]': ask.user_id, client_reference_id: ask.user_id, integration_identifier: TAG,
      // The Stripe account has its own business name, so the page and the card statement say STEEZ too. Banks allow 22 letters in all.
      'branding_settings[display_name]': 'STEEZ!', 'payment_intent_data[statement_descriptor_suffix]': it.item === 'pro' ? 'STEEZ PRO' : 'STEEZ GAME',
      success_url: `${back}?paid=1#${body.token}`, cancel_url: `${back}#${body.token}` }, `${hash.slice(0, 40)}-${was ? was.id.slice(-20) : 'first'}`);
    await db.prepare('UPDATE asks SET session = ? WHERE hash = ?').bind(s.id, hash).run();
    return json({ url: s.url });
  }
  return fail('missing', 404);
}

/* ---------- the computer downloads ---------- */
// The installers wait in the laps-clips bucket. Only somebody who owns the game can fetch one.
const APPS = { mac: ['apps/STEEZ-mac.dmg', 'application/x-apple-diskimage'], windows: ['apps/STEEZ-windows.exe', 'application/vnd.microsoft.portable-executable'] };
export async function download(env, path, user) {
  if (!gameSale(env)) return fail('missing', 404); if (!user) return fail('signed_out', 401);
  if (user.role !== 'owner' && !await hasGame(env, user.id)) return fail('buy', 403);
  if (path === 'download') { const out = {}; for (const [k, [key]] of Object.entries(APPS)) { const o = await env.CLIPS.head(key); out[k] = o ? o.size : null; } return json({ files: out }); }
  const app = Object.hasOwn(APPS, path.slice(9)) && APPS[path.slice(9)], o = app && await env.CLIPS.get(app[0]); if (!o) return fail('missing', 404);
  return new Response(o.body, { headers: { 'content-type': app[1], 'content-length': String(o.size), 'content-disposition': `attachment; filename="${app[0].slice(5)}"`, 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff' } });
}
