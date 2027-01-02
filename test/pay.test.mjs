import test from 'node:test'; import assert from 'node:assert/strict'; import { createHmac } from 'node:crypto'; import { createRequire } from 'node:module'; import { DatabaseSync } from 'node:sqlite'; import { readFileSync, readdirSync } from 'node:fs';
import { download, gameSale, hasGame, hook, isPro, pay, selling, signed } from '../src/pay.js'; import { api } from '../src/api.js';
const MARK = createRequire(import.meta.url)('../public/mark.js'), now = Date.UTC(2026, 11, 26), SECRET = 'whsec_x';

// The real tables, and a pretend Stripe that remembers its payment pages.
function world(set = {}) {
  const lite = new DatabaseSync(':memory:'), dir = new URL('../migrations/', import.meta.url); for (const f of readdirSync(dir).sort()) lite.exec(readFileSync(new URL(f, dir), 'utf8'));
  lite.exec("INSERT INTO users (id, email, created) VALUES ('me', 'kai@b.co', 0), ('you', 'c@d.co', 0)");
  const st = (sql, a = []) => ({ bind: (...b) => st(sql, b), first: async () => lite.prepare(sql).get(...a) ?? null, all: async () => ({ results: lite.prepare(sql).all(...a) }), run: async () => ({ meta: { changes: Number(lite.prepare(sql).run(...a).changes) } }) });
  const pages = new Map(), asked = [], back = [];
  globalThis.fetch = async (url, o) => { if (url.endsWith('/v1/refunds')) { back.push(new URLSearchParams(o.body).get('payment_intent')); return Response.json({ id: 're_1' }); } const path = url.replace('https://api.stripe.com/v1/checkout/sessions', ''); asked.push([o.method, path, o]); const id = path.split('/')[1];
    if (!path) { const f = Object.fromEntries(new URLSearchParams(o.body)), s = { id: 'cs_' + pages.size, status: 'open', payment_status: 'unpaid', livemode: false, url: 'https://pay/' + pages.size, amount_subtotal: +f['line_items[0][price_data][unit_amount]'], amount_total: 1999, currency: f['line_items[0][price_data][currency]'], payment_intent: null, metadata: { sells: f['metadata[sells]'], user: f['metadata[user]'], guest: f['metadata[guest]'], cents: f['metadata[cents]'] } }; pages.set(s.id, s); return Response.json(s); }
    const s = pages.get(id); if (path.endsWith('/expire')) s.status = 'expired'; return Response.json(s); };
  const env = { DB: { prepare: s => st(s), batch: async l => { for (const x of l) await x.run(); } }, LIMIT: { limit: async () => ({ success: true }) }, PAY: 'test', STRIPE_KEY: 'rk_test_1', STRIPE_HOOK: SECRET, ...set };
  const go = async (path, body = {}, user) => { const r = await pay(new Request('https://x/api/' + path, { method: 'POST' }), env, path, user && lite.prepare('SELECT * FROM users WHERE id = ?').get(user), body, now, 'https://x'); return { status: r.status, ...await r.json() }; };
  const tell = async (type, object, { live = false, secret = SECRET, at = now } = {}) => { const body = JSON.stringify({ type, livemode: live, data: { object } }), t = Math.floor(at / 1000); return (await hook(new Request('https://x', { method: 'POST', body, headers: { 'stripe-signature': `t=${t},v1=${createHmac('sha256', secret).update(`${t}.${body}`).digest('hex')}` } }), env, now)).status; };
  const paid = id => Object.assign(pages.get(id), { status: 'complete', payment_status: 'paid', payment_intent: 'pi_' + id });
  return { lite, env, go, tell, pages, paid, asked, back };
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
  assert.deepEqual(await w.go('pay/look', { token }), { status: 200, who: 'k•••@b.co', item: 'pro', cents: 1999, test: true, paid: false });
  assert.equal((await w.go('pay/start', { token })).error, 'adult'); assert.equal((await w.go('pay/start', { token: 'no', adult: true })).error, 'expired');
  const a = await w.go('pay/start', { token, adult: true }), b = await w.go('pay/start', { token, adult: true }); assert.equal(a.url, b.url); assert.equal(w.pages.size, 1);
  const sent = w.asked.find(x => x[1] === '')[2].body; assert.ok(!sent.includes('kai')); assert.ok(sent.includes('SWFT+SNOW')); assert.ok(!sent.includes('payment_method_types'));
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
const GAME = { GAME_CENTS: '1999', GAME_PRO: '1' }, buy = async (w, item = 'game', user = 'me') => { const { token } = await w.go('pay/ask', { item }, user), r = await w.go('pay/start', { token, adult: true }), id = [...w.pages.keys()].at(-1); await w.tell('checkout.session.completed', w.paid(id)); return { token, r, id }; };
test('the game is only for sale once it has a price', async () => {
  assert.equal(gameSale(world().env), null); assert.equal(gameSale(world({ ...GAME, PAY: undefined }).env), null); assert.equal(gameSale(world({ GAME_CENTS: 'free' }).env), null);
  assert.deepEqual(gameSale(world(GAME).env), { cents: 1999, pro: true }); assert.deepEqual(gameSale(world({ GAME_CENTS: '1499' }).env), { cents: 1499, pro: false });
  assert.equal((await world().go('pay/ask', { item: 'game' }, 'me')).status, 404); assert.equal((await download(world().env, 'download', { id: 'me' })).status, 404);
});
test('the full game with Pro in it is one purchase, and a refund takes both back', async () => {
  const w = world(GAME), { token } = await w.go('pay/ask', { item: 'pro' }, 'me'); assert.equal((await w.go('pay/look', { token })).item, 'all', 'Pro alone is not sold');
  const { id } = await buy(w); assert.equal(await hasGame(w.env, 'me'), true); assert.equal(await isPro(w.env, 'me'), true); assert.equal(await hasGame(w.env, 'you'), false);
  assert.equal((await w.go('pay/ask', { item: 'game' }, 'me')).error, 'have'); assert.ok(w.asked.find(x => x[1] === '')[2].body.includes('full+game'));
  await w.tell('charge.refunded', { payment_intent: 'pi_' + id, refunded: true }); assert.equal(await hasGame(w.env, 'me'), false); assert.equal(await isPro(w.env, 'me'), false);
});
test('sold apart, the game and Pro do not unlock each other', async () => {
  const w = world({ GAME_CENTS: '1499' }); await buy(w, 'game'); assert.deepEqual([await hasGame(w.env, 'me'), await isPro(w.env, 'me')], [true, false]);
  await buy(w, 'pro', 'you'); assert.deepEqual([await hasGame(w.env, 'you'), await isPro(w.env, 'you')], [false, true]);
});
test('a new price makes a new payment page, and whoever was already paying keeps what they paid for', async () => {
  const w = world(GAME), { token } = await w.go('pay/ask', { item: 'game' }, 'me'); await w.go('pay/start', { token, adult: true }); w.env.GAME_CENTS = '2499';
  assert.equal((await w.go('pay/look', { token })).cents, 2499); await w.go('pay/start', { token, adult: true });
  assert.deepEqual([...w.pages.values()].map(p => [p.status, p.amount_subtotal]), [['expired', 1999], ['open', 2499]]);
  await w.tell('checkout.session.completed', w.paid('cs_0')); assert.equal(await hasGame(w.env, 'me'), true);
});
test('only an owner of the game can download it', async () => {
  const w = world(GAME), files = { 'apps/SWFT-SNOW-mac.dmg': { size: 3, body: 'abc' } }; w.env.CLIPS = { head: async k => files[k] || null, get: async k => files[k] || null };
  const get = (path, id) => download(w.env, path, id && w.lite.prepare('SELECT * FROM users WHERE id = ?').get(id));
  assert.equal((await get('download/mac')).status, 401); assert.equal((await get('download/mac', 'me')).status, 403); await buy(w);
  assert.deepEqual((await (await get('download', 'me')).json()).files, { mac: 3, windows: null }); const r = await get('download/mac', 'me'); assert.equal(await r.text(), 'abc'); assert.match(r.headers.get('content-disposition'), /SWFT-SNOW-mac\.dmg/);
  for (const bad of ['download/windows', 'download/constructor', 'download/']) assert.equal((await get(bad, 'me')).status, 404);
  w.lite.exec("UPDATE users SET role = 'owner' WHERE id = 'you'"); assert.equal((await get('download/mac', 'you')).status, 200);
});
// Through the whole server, the way a browser with cookies does it.
const browser = w => { let jar = ''; w.env.LIMIT = { limit: async () => ({ success: true }) }; w.env.ORIGIN = 'https://x';
  return async (path, body) => { const r = await api(new Request('https://x/api/' + path, { method: body ? 'POST' : 'GET', body: body && JSON.stringify(body), headers: { origin: 'https://x', 'content-type': 'application/json', ...(jar ? { cookie: jar } : {}) } }), w.env); const c = r.headers.get('set-cookie'); if (c) jar = c.split(';')[0]; return { status: r.status, ...await r.json() }; }; };
const guest = async (w, go, email) => { const { url } = await go('pay/buy', { item: 'game', adult: true }), id = [...w.pages.keys()].at(-1), body = new URLSearchParams(w.asked.findLast(x => x[1] === '')[2].body); assert.ok(url); w.paid(id).customer_details = { email }; return { id, token: body.get('success_url').split('#')[1] }; };
test('somebody new pays first, and the email from the payment makes their account and signs them in once', async () => {
  const w = world(GAME), go = browser(w); assert.equal((await go('pay/buy', { item: 'game' })).error, 'adult'); const { id, token } = await guest(w, go, ' New@B.co ');
  const r = await go('pay/look', { token }); assert.deepEqual([r.paid, r.signed, r.again, r.who, r.item], [true, true, false, 'new@b.co', 'all']);
  const me = await go('me'); assert.equal(me.user.email, 'new@b.co'); assert.equal(me.user.game, true); await w.tell('checkout.session.completed', w.pages.get(id)); assert.equal(w.lite.prepare('SELECT COUNT(*) n FROM purchases').get().n, 1); assert.deepEqual(w.back, []);
  const other = await browser(w)('pay/look', { token }); assert.deepEqual([other.signed, other.who], [false, 'n•••@b.co'], 'the address of the page lets nobody else in');
});
test('before the payment arrives the page says so, and signs nobody in', async () => {
  const w = world(GAME), go = browser(w), { id, token } = await guest(w, go, 'new@b.co'); Object.assign(w.pages.get(id), { payment_status: 'unpaid' }); assert.equal((await go('pay/look', { token })).paid, false); assert.equal((await go('me')).user, null);
});
test('paying with an email that has an account opens the game there, but only its owner gets in', async () => {
  const w = world(GAME), go = browser(w), { token } = await guest(w, go, 'kai@b.co'), r = await go('pay/look', { token });
  assert.deepEqual([r.paid, r.signed, r.who], [true, false, 'k•••@b.co']); assert.equal((await go('me')).user, null); assert.equal(await hasGame(w.env, 'me'), true);
});
test('paying twice for the same account sends the second payment back', async () => {
  const w = world(GAME); await buy(w); const go = browser(w), { id, token } = await guest(w, go, 'kai@b.co'), r = await go('pay/look', { token });
  assert.deepEqual([r.again, r.signed], [true, false]); await w.tell('charge.refunded', { payment_intent: 'pi_' + id, refunded: true }); await w.tell('checkout.session.completed', w.pages.get(id));
  assert.deepEqual(w.back, ['pi_' + id]); assert.equal(await hasGame(w.env, 'me'), true);
});
test('a mistyped email lets its real owner in later, and the one who typed it out', async () => {
  const w = world(GAME), payer = browser(w), owner = browser(w), { token } = await guest(w, payer, 'real@b.co'); assert.equal((await payer('pay/look', { token })).signed, true);
  const key = 'ab'.repeat(32), hash = (await import('node:crypto')).createHash('sha256').update(key).digest('hex'), cols = w.lite.prepare('PRAGMA table_info(logins)').all(), row = Object.fromEntries(cols.filter(c => c.notnull || c.pk).map(c => [c.name, /INT/i.test(c.type) ? 0 : 'x'])); Object.assign(row, { email: 'real@b.co', token_hash: hash, expires: Date.now() + 1e6 });
  w.lite.prepare(`INSERT INTO logins (${Object.keys(row)}) VALUES (${Object.keys(row).map(() => '?')})`).run(...Object.values(row));
  assert.equal((await owner('verify', { token: key })).user.email, 'real@b.co'); assert.equal((await payer('me')).user, null); assert.equal((await owner('me')).user.game, true); assert.equal((await payer('pay/look', { token })).signed, false);
});
test('the mark stays on the picture, moves at each cut, and keeps off the speed and the trick', () => {
  for (const [w, h] of [[1920, 1080], [1080, 1920], [1080, 1080], [1080, 1350], [1440, 1080]]) { const u = Math.min(w, h) / 100, at = [0, 1, 2].map(i => MARK.spot(w, h, i));
    assert.equal(new Set(at.map(s => `${s.x},${s.y}`)).size, 3); for (const s of at) { assert.ok(s.x >= 5 * u && s.x + s.w <= w - 5 * u && s.y >= 5 * u && s.y + s.h <= h - 20 * u, `${w}x${h}`); } }
});
