import test from 'node:test'; import assert from 'node:assert/strict'; import { createHmac } from 'node:crypto'; import { createRequire } from 'node:module'; import { DatabaseSync } from 'node:sqlite'; import { readFileSync, readdirSync } from 'node:fs';
import { hook, isPro, pay, selling, signed } from '../src/pay.js'; import { api } from '../src/api.js';
const MARK = createRequire(import.meta.url)('../public/mark.js'), now = Date.UTC(2026, 11, 26), SECRET = 'whsec_x';

// The real tables, and a pretend Stripe that remembers its payment pages.
function world(set = {}) {
  const lite = new DatabaseSync(':memory:'), dir = new URL('../migrations/', import.meta.url); for (const f of readdirSync(dir).sort()) lite.exec(readFileSync(new URL(f, dir), 'utf8'));
  lite.exec("INSERT INTO users (id, email, created) VALUES ('me', 'kai@b.co', 0), ('you', 'c@d.co', 0)");
  const st = (sql, a = []) => ({ bind: (...b) => st(sql, b), first: async () => lite.prepare(sql).get(...a) ?? null, all: async () => ({ results: lite.prepare(sql).all(...a) }), run: async () => ({ meta: { changes: Number(lite.prepare(sql).run(...a).changes) } }) });
  const pages = new Map(), asked = [];
  globalThis.fetch = async (url, o) => { const path = url.replace('https://api.stripe.com/v1/checkout/sessions', ''); asked.push([o.method, path, o]); const id = path.split('/')[1];
    if (!path) { const f = Object.fromEntries(new URLSearchParams(o.body)), s = { id: 'cs_' + pages.size, status: 'open', payment_status: 'unpaid', livemode: false, url: 'https://pay/' + pages.size, amount_subtotal: +f['line_items[0][price_data][unit_amount]'], amount_total: 1999, currency: f['line_items[0][price_data][currency]'], payment_intent: null, metadata: { sells: f['metadata[sells]'], user: f['metadata[user]'] } }; pages.set(s.id, s); return Response.json(s); }
    const s = pages.get(id); if (path.endsWith('/expire')) s.status = 'expired'; return Response.json(s); };
  const env = { DB: { prepare: s => st(s) }, LIMIT: { limit: async () => ({ success: true }) }, PAY: 'test', STRIPE_KEY: 'rk_test_1', STRIPE_HOOK: SECRET, ...set };
  const go = async (path, body = {}, user) => { const r = await pay(new Request('https://x/api/' + path, { method: 'POST' }), env, path, user && lite.prepare('SELECT * FROM users WHERE id = ?').get(user), body, now, 'https://x'); return { status: r.status, ...await r.json() }; };
  const tell = async (type, object, { live = false, secret = SECRET, at = now } = {}) => { const body = JSON.stringify({ type, livemode: live, data: { object } }), t = Math.floor(at / 1000); return (await hook(new Request('https://x', { method: 'POST', body, headers: { 'stripe-signature': `t=${t},v1=${createHmac('sha256', secret).update(`${t}.${body}`).digest('hex')}` } }), env, now)).status; };
  const paid = id => Object.assign(pages.get(id), { status: 'complete', payment_status: 'paid', payment_intent: 'pi_' + id });
  return { lite, env, go, tell, pages, paid, asked };
}

test('nothing is sold unless it is switched on, and a real key never works in test mode', () => {
  const on = { PAY: 'test', STRIPE_KEY: 'rk_test_1', STRIPE_HOOK: 'w' };
  assert.equal(selling(on), 'test'); for (const off of [{}, { PAY: '' }, { STRIPE_KEY: '' }, { STRIPE_HOOK: '' }, { STRIPE_KEY: 'sk_live_1' }, { PAY: 'live' }]) assert.equal(selling(off.PAY === undefined && !Object.keys(off).length ? {} : { ...on, ...off }), null);
});
test('while it is off the game answers as before, without touching the new tables', async () => {
  const w = world({ PAY: undefined }); w.lite.exec('DROP TABLE purchases; DROP TABLE asks');
  const r = await api(new Request('https://x/api/me'), w.env); assert.deepEqual(await r.json(), { user: null, pay: null });
  assert.equal((await w.go('pay/ask', {}, 'me')).status, 404); assert.equal(await isPro(w.env, 'me'), false); assert.equal(await w.tell('checkout.session.completed', {}), 404);
});
test('a player asks, an adult pays, and Stripe’s message turns Pro on once', async () => {
  const w = world(), { token } = await w.go('pay/ask', {}, 'me'); assert.equal((await w.go('pay/ask')).status, 401);
  assert.deepEqual(await w.go('pay/look', { token }), { status: 200, who: 'k•••@b.co', cents: 1999, test: true, paid: false });
  assert.equal((await w.go('pay/start', { token })).error, 'adult'); assert.equal((await w.go('pay/start', { token: 'no', adult: true })).error, 'expired');
  const a = await w.go('pay/start', { token, adult: true }), b = await w.go('pay/start', { token, adult: true }); assert.equal(a.url, b.url); assert.equal(w.pages.size, 1);
  const sent = w.asked.find(x => x[1] === '')[2].body; assert.ok(!sent.includes('kai')); assert.ok(sent.includes('STEEZ+PRO')); assert.ok(!sent.includes('payment_method_types'));
  await w.tell('checkout.session.completed', { ...w.pages.get('cs_0') }); assert.equal(await isPro(w.env, 'me'), false, 'not paid yet');
  w.paid('cs_0'); for (let i = 0; i < 2; i++) assert.equal(await w.tell('checkout.session.completed', w.pages.get('cs_0')), 200);
  assert.equal(await isPro(w.env, 'me'), true); assert.equal(await isPro(w.env, 'you'), false); assert.equal(w.lite.prepare('SELECT COUNT(*) n FROM purchases').get().n, 1);
  assert.equal((await w.go('pay/ask', {}, 'me')).error, 'have'); assert.equal((await w.go('pay/start', { token, adult: true })).error, 'have');
});
test('the buyer’s page finds the payment even if Stripe’s message is late', async () => {
  const w = world(), { token } = await w.go('pay/ask', {}, 'me'); await w.go('pay/start', { token, adult: true }); w.paid('cs_0'); assert.equal((await w.go('pay/look', { token })).paid, true);
});
test('a second link closes the first payment page', async () => {
  const w = world(), one = await w.go('pay/ask', {}, 'me'), two = await w.go('pay/ask', {}, 'me'); await w.go('pay/start', { token: one.token, adult: true }); await w.go('pay/start', { token: two.token, adult: true });
  assert.deepEqual([...w.pages.values()].map(p => p.status), ['expired', 'open']);
});
test('refunds and disputes take Pro back, a won dispute returns it', async () => {
  const w = world(), { token } = await w.go('pay/ask', {}, 'me'); await w.go('pay/start', { token, adult: true }); await w.tell('checkout.session.completed', w.paid('cs_0')); const payment_intent = 'pi_cs_0';
  await w.tell('charge.refunded', { payment_intent, refunded: false }); assert.equal(await isPro(w.env, 'me'), true);
  await w.tell('charge.dispute.created', { payment_intent }); assert.equal(await isPro(w.env, 'me'), false); await w.tell('charge.dispute.closed', { payment_intent, status: 'won' }); assert.equal(await isPro(w.env, 'me'), true);
  await w.tell('charge.refunded', { payment_intent, refunded: true }); assert.equal(await isPro(w.env, 'me'), false); await w.tell('charge.dispute.closed', { payment_intent, status: 'won' }); assert.equal(await isPro(w.env, 'me'), false);
});
test('forged, old, live and wrongly priced messages do nothing', async () => {
  const w = world(), { token } = await w.go('pay/ask', {}, 'me'); await w.go('pay/start', { token, adult: true }); const s = w.paid('cs_0');
  assert.equal(await w.tell('checkout.session.completed', s, { secret: 'other' }), 400); assert.equal(await w.tell('checkout.session.completed', s, { at: now - 6e5 }), 400);
  await w.tell('checkout.session.completed', s, { live: true }); await w.tell('checkout.session.completed', { ...s, amount_subtotal: 1 }); await w.tell('checkout.session.completed', { ...s, livemode: true }); await w.tell('checkout.session.completed', { ...s, metadata: {} });
  assert.equal(await isPro(w.env, 'me'), false); assert.equal(await signed(SECRET, '', 'x', now), false);
});
test('the mark stays on the picture, moves at each cut, and keeps off the speed and the trick', () => {
  for (const [w, h] of [[1920, 1080], [1080, 1920], [1080, 1080], [1080, 1350], [1440, 1080]]) { const u = Math.min(w, h) / 100, at = [0, 1, 2].map(i => MARK.spot(w, h, i));
    assert.equal(new Set(at.map(s => `${s.x},${s.y}`)).size, 3); for (const s of at) { assert.ok(s.x >= 5 * u && s.x + s.w <= w - 5 * u && s.y >= 5 * u && s.y + s.h <= h - 20 * u, `${w}x${h}`); } }
});
