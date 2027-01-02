import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { createRequire } from 'node:module';
import { makeRider } from '../public/rider.js'; import { publicLook } from '../src/api.js'; import line, { tidy } from '../src/kiosk.js';
const req = createRequire(import.meta.url), W = req('../public/wardrobe.js'), KIOSK = req('../public/kiosk.js'), all = Object.entries(KIOSK.items), slotOf = o => Object.keys(KIOSK.SLOTS).find(k => KIOSK.SLOTS[k] === o.slot);
test('every KIOSK piece in every color can be worn, saved and seen by friends', () => {
  for (const [id, o] of all) o.ways.forEach((w, i) => { const wear = { [slotOf(o)]: `${id}.${i}` }; assert.deepEqual(W.clean(wear), wear, id); assert.deepEqual(publicLook({ wear }).wear, wear, id);
    const look = W.dress({ ...W.kit('night'), jacket: '#888888', pants: '#888888', helmet: '#888888', ...wear }), r = makeRider({ ...look, sport: i % 2 ? 'board' : 'ski' }); r.pose({ crouch: .3 }); r.dispose();
    if (o.slot === 'top') { assert.equal(look.jacket, w.color); assert.ok(Number.isInteger(w.cell)); } });
});
test('only real pieces in the right place are kept', () => { assert.deepEqual(W.clean({ ktop: 'cap-kmark.0', khat: 'nope.0', kneck: 'acc-chain.9' }), {}); assert.deepEqual(W.clean({ ktop: 'constructor.0', khat: 4 }), {}); assert.deepEqual(publicLook({ wear: { ktop: '<b>.0' } }).wear, {}); });
test('an outfit without KIOSK is left exactly as it was', () => { const k = W.kit('retro'); assert.deepEqual(W.dress(k), k); });
test('the shop list is checked before it is used', async () => {
  assert.deepEqual(tidy({ items: [{ id: 'ess-tee', status: 'available', title: '<b>' }, { id: 'x"y', status: 'soon' }, null, { id: 'cap-kmark', status: 'soon' }] }), { 'ess-tee': true, 'cap-kmark': false }); assert.equal(tidy({}), null);
  const real = globalThis.fetch, get = async f => { globalThis.fetch = f; try { return await (await line(new Request('https://x/api/kiosk'))).json(); } finally { globalThis.fetch = real; } };
  assert.deepEqual(await get(async () => { throw Error('down'); }), { open: null, sale: null }); assert.deepEqual(await get(async () => new Response('<html>')), { open: null, sale: null }); assert.deepEqual(await get(async () => Response.json({ items: [{ id: 'ess-tee', status: 'available' }] })), { open: true, sale: { 'ess-tee': true } });
  // A shop that can't take money yet says so, and a color can be out later than its piece.
  assert.deepEqual(await get(async u => /cart/.test(u) ? new Response('{}', { status: 503 }) : Response.json({ items: [{ id: 'ess-tee', status: 'available' }] })), { open: false, sale: { 'ess-tee': true } });
  assert.deepEqual(KIOSK.items['ess-tee'].ways.map(w => !!w.soon), [false, false, true, true]);
});
test('the way to the shop is marked, opens apart from the game and sends nothing about the player', () => { const hub = fs.readFileSync(new URL('../public/hub.js', import.meta.url), 'utf8'), a = hub.match(/<a class="btn" target="_blank" rel="noopener" href="\$\{KIOSK\.shop\}[^"]*">[^<]*/)[0]; assert.match(a, /KIOSK shop/); assert.ok(!/S\.|name|age/.test(a.match(/href="([^"]*)"/)[1].replace('KIOSK.shop', ''))); });
