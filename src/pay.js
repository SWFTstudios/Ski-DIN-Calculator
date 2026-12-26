/* Buying STEEZ! Pro through Stripe's own payment page. The card never touches the game.
   Selling is off unless PAY is 'test' or 'live' and STRIPE_KEY and STRIPE_HOOK are set, and a real key only works when PAY is 'live'. */
export const PRO = { cents: 1999, currency: 'usd', name: 'STEEZ! Pro' };
const VERSION = '2026-12-16.endive', TAG = 'steez-pro-qzvmtkwa', ASK_LIFE = 7 * 864e5, LATE = 300;
const HEAD = { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: HEAD }), fail = (error, status = 400) => json({ error }, status);
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));

export function selling(env) {
  if ((env.PAY !== 'test' && env.PAY !== 'live') || !env.STRIPE_HOOK) return null;
  return new RegExp(`^(sk|rk)_${env.PAY}_`).test(env.STRIPE_KEY || '') ? env.PAY : null;
}
export async function isPro(env, id) {
  const mode = selling(env); if (!mode) return false;
  return !!await env.DB.prepare("SELECT 1 AS yes FROM purchases WHERE user_id = ? AND state = 'paid' AND live = ? LIMIT 1").bind(id, mode === 'live' ? 1 : 0).first();
}

async function stripe(env, method, path, form, once) {
  const r = await fetch('https://api.stripe.com/v1/' + path, { method, headers: { authorization: 'Bearer ' + env.STRIPE_KEY, 'stripe-version': VERSION, ...(form ? { 'content-type': 'application/x-www-form-urlencoded' } : {}), ...(once ? { 'idempotency-key': once } : {}) }, body: form ? new URLSearchParams(form).toString() : undefined });
  const j = await r.json().catch(() => ({})); if (!r.ok) { console.error('stripe', r.status, j.error?.code || j.error?.type || ''); throw new Error('stripe'); } return j;
}

// Writes down a paid session, once, however many times Stripe or the buyer's page tells us about it.
async function settle(env, s, now) {
  const mode = selling(env), user = s?.metadata?.user;
  if (s?.metadata?.sells !== 'pro' || !user || s.payment_status !== 'paid' || !!s.livemode !== (mode === 'live')) return false;
  if (s.amount_subtotal !== PRO.cents || s.currency !== PRO.currency) { console.error('a Pro payment with the wrong price'); return false; }
  await env.DB.prepare('INSERT INTO purchases (session, user_id, payment, amount, currency, live, at) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(session) DO NOTHING')
    .bind(s.id, user, typeof s.payment_intent === 'string' ? s.payment_intent : s.payment_intent?.id || null, s.amount_total, s.currency, s.livemode ? 1 : 0, now).run();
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
    case 'charge.refunded': if (o.refunded === true) await mark('refunded'); break; // part of the money back keeps Pro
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
    if (!user) return fail('signed_out', 401); if (await isPro(env, user.id)) return fail('have', 409);
    const token = hex(crypto.getRandomValues(new Uint8Array(32)));
    await db.prepare('DELETE FROM asks WHERE expires < ?').bind(now).run();
    await db.prepare('INSERT INTO asks (hash, user_id, expires) VALUES (?, ?, ?)').bind(await sha(token), user.id, now + ASK_LIFE).run();
    return json({ token });
  }
  const hash = await sha(String(body.token || '')), ask = await db.prepare('SELECT a.*, u.email, u.handle FROM asks a JOIN users u ON u.id = a.user_id WHERE a.hash = ? AND a.expires > ?').bind(hash, now).first();
  if (!ask) return fail('expired', 404);
  const have = () => isPro(env, ask.user_id), session = async id => id ? stripe(env, 'GET', 'checkout/sessions/' + encodeURIComponent(id)).catch(() => null) : null;
  if (path === 'pay/look') { // also what the page asks after paying, in case Stripe's own message is slow
    let paid = await have(); if (!paid && ask.session) { await settle(env, await session(ask.session), now); paid = await have(); }
    return json({ who: ask.handle ? '@' + ask.handle : hidden(ask.email), cents: PRO.cents, test: mode === 'test', paid });
  }
  if (path === 'pay/start') {
    if (body.adult !== true) return fail('adult');
    const was = await session(ask.session); if (was) await settle(env, was, now);
    if (await have()) return fail('have', 409);
    if (was?.status === 'open' && was.url) return json({ url: was.url });
    // Only one payment page per player stays open, so two people can't both pay for the same Pro.
    for (const o of (await db.prepare('SELECT session FROM asks WHERE user_id = ? AND session IS NOT NULL AND hash != ?').bind(ask.user_id, hash).all()).results) await stripe(env, 'POST', `checkout/sessions/${encodeURIComponent(o.session)}/expire`, {}).catch(() => {});
    const back = `${origin}/pro.html`, s = await stripe(env, 'POST', 'checkout/sessions', {
      mode: 'payment', 'line_items[0][quantity]': '1', 'line_items[0][price_data][currency]': PRO.currency, 'line_items[0][price_data][unit_amount]': String(PRO.cents),
      'line_items[0][price_data][product_data][name]': PRO.name, 'line_items[0][price_data][product_data][description]': 'One payment, no subscription. Films save without the STEEZ! mark.',
      'metadata[sells]': 'pro', 'metadata[user]': ask.user_id, client_reference_id: ask.user_id, integration_identifier: TAG,
      // The Stripe account has its own business name, so the page and the card statement say STEEZ too. Banks allow 22 letters in all.
      'branding_settings[display_name]': 'STEEZ!', 'payment_intent_data[statement_descriptor_suffix]': 'STEEZ PRO',
      success_url: `${back}?paid=1#${body.token}`, cancel_url: `${back}#${body.token}` }, `${hash.slice(0, 40)}-${was ? was.id.slice(-20) : 'first'}`);
    await db.prepare('UPDATE asks SET session = ? WHERE hash = ?').bind(s.id, hash).run();
    return json({ url: s.url });
  }
  return fail('missing', 404);
}
